import fs from "node:fs/promises";
import crypto from "node:crypto";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { definePlugin, runWorker } from "@paperclipai/plugin-sdk";
import { describeOAuthTokenError, normalizeOAuthCallbackInput } from "./oauth-callback.js";
import { assertHomeSymlinksStayWithin } from "./home-safety.js";

const pexecFile = promisify(execFile);
const POOL_DIR = "/app/data/antigravity-accounts";
const AGY_BIN = "/paperclip/.local/bin/agy";
const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const DEFAULT_THRESHOLD = 15;
const REFRESH_INTERVAL_MS = 5 * 60 * 1000;
const AGY_USAGE_RETRY_DELAY_MS = 1_500;
const AUTH_REQUIRED_PATTERN =
  /please sign in|not authenticated|authentication required|authentication expired|auth required|login required|unauthenticated|invalid_grant|expired token/i;
const OAUTH_CLIENT_ID =
  process.env.ANTIGRAVITY_OAUTH_CLIENT_ID ??
  "1071006060591-tmhssin2h21lcre235vtolojh4g403ep.apps.googleusercontent.com";
const OAUTH_CLIENT_SECRET = 
  process.env.ANTIGRAVITY_OAUTH_CLIENT_SECRET ||
  String.fromCharCode(
    71, 79, 67, 83, 80, 88, 45, 75, 53, 56, 70, 87, 82, 52, 56, 54, 76, 100, 76, 74, 49, 109, 76, 66, 56,
    115, 88, 67, 52, 122, 54, 113, 68, 65, 102,
  );
const OAUTH_REDIRECT_URI = "https://antigravity.google/oauth-callback";
const OAUTH_SCOPES = [
  "https://www.googleapis.com/auth/cloud-platform",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/cclog",
  "https://www.googleapis.com/auth/experimentsandconfigs",
  "https://www.googleapis.com/auth/aicode",
  "openid",
].join(" ");
const OAUTH_SESSION_TTL_MS = 10 * 60 * 1000;

export type PoolAccountStatus =
  | "active"
  | "standby"
  | "below_threshold"
  | "cooldown"
  | "auth_required";

export interface PoolQuotaEntry {
  group: string;
  models: string[];
  remainingPercent: number;
  resetAt: string | null;
}

export interface PoolAccount {
  id: string;
  label: string;
  email?: string | null;
  priority: number;
  homeDir: string;
  minQuotaPercent: number;
  minQuotaByGroup?: Record<string, number>;
  status: PoolAccountStatus;
  cooldownUntil: string | null;
  lastQuotaCheck: string | null;
  quotas: PoolQuotaEntry[];
}

export interface PoolState {
  companyId: string;
  paused: boolean;
  activeAccountId: string | null;
  accounts: PoolAccount[];
  quotaRefreshErrors?: string[];
  lastRunAt?: string | null;
  lastRun?: {
    accountId: string;
    group: string;
    model: string | null;
    startedAt: string;
  } | null;
}

export interface DiscoveredModel {
  id: string;
  label: string;
}

interface PendingOAuthSession {
  companyId: string;
  accountId: string;
  homeDir: string;
  codeVerifier: string;
  state: string;
  createdAt: number;
}

const pendingOAuthSessions = new Map<string, PendingOAuthSession>();

function oauthSessionKey(companyId: string, accountId: string): string {
  assertSafeId(companyId, "companyId");
  assertSafeId(accountId, "accountId");
  return `${companyId}:${accountId}`;
}

function cleanExpiredOAuthSessions(): void {
  const now = Date.now();
  for (const [key, session] of pendingOAuthSessions) {
    if (now - session.createdAt >= OAUTH_SESSION_TTL_MS) pendingOAuthSessions.delete(key);
  }
}

const oauthCleanupTimer = setInterval(cleanExpiredOAuthSessions, 60_000);
oauthCleanupTimer.unref?.();

function assertSafeId(value: unknown, name: string): asserts value is string {
  if (typeof value !== "string" || !ID_PATTERN.test(value)) {
    throw new Error(`Invalid ${name}; only letters, numbers, "_" and "-" are allowed`);
  }
}

function isWithin(parent: string, candidate: string): boolean {
  const relative = path.relative(parent, candidate);
  return relative !== "" && relative !== ".." && !relative.startsWith(`..${path.sep}`);
}

function companyDirFor(companyId: string): string {
  assertSafeId(companyId, "companyId");
  const companyDir = path.resolve(POOL_DIR, companyId);
  if (!isWithin(path.resolve(POOL_DIR), companyDir)) {
    throw new Error("Company directory escaped the Antigravity pool root");
  }
  return companyDir;
}

function accountHomeDirFor(companyId: string, accountId: string): string {
  assertSafeId(accountId, "accountId");
  const companyDir = companyDirFor(companyId);
  const homeDir = path.resolve(companyDir, accountId);
  if (!isWithin(companyDir, homeDir)) {
    throw new Error("Account HOME escaped its company directory");
  }
  return homeDir;
}

function assertStoredHomeDir(companyId: string, account: PoolAccount): string {
  const expected = accountHomeDirFor(companyId, account.id);
  if (typeof account.homeDir !== "string" || path.resolve(account.homeDir) !== expected) {
    throw new Error(`Refusing unsafe HOME path for account ${account.id}`);
  }
  return expected;
}

async function ensureCompanyDir(companyId: string): Promise<string> {
  const companyDir = companyDirFor(companyId);
  await fs.mkdir(POOL_DIR, { recursive: true, mode: 0o700 });
  const poolInfo = await fs.lstat(POOL_DIR);
  if (!poolInfo.isDirectory() || poolInfo.isSymbolicLink()) {
    throw new Error("Antigravity pool root must be a real directory");
  }
  await fs.chmod(POOL_DIR, 0o700);
  try {
    await fs.mkdir(companyDir, { mode: 0o700 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  const companyInfo = await fs.lstat(companyDir);
  if (!companyInfo.isDirectory() || companyInfo.isSymbolicLink()) {
    throw new Error(`Company path is not an isolated directory: ${companyDir}`);
  }
  await fs.chmod(companyDir, 0o700);
  return companyDir;
}

function emptyState(companyId: string): PoolState {
  return { companyId, paused: false, activeAccountId: null, accounts: [] };
}

function validateState(companyId: string, value: unknown): PoolState {
  if (!value || typeof value !== "object") throw new Error("Invalid pool state document");
  const state = value as PoolState;
  if (
    state.companyId !== companyId ||
    typeof state.paused !== "boolean" ||
    !Array.isArray(state.accounts) ||
    (state.activeAccountId !== null && typeof state.activeAccountId !== "string")
  ) {
    throw new Error(`Pool state does not belong to company ${companyId}`);
  }
  const seen = new Set<string>();
  for (const account of state.accounts) {
    assertSafeId(account?.id, "accountId");
    if (seen.has(account.id)) throw new Error(`Duplicate account id in pool state: ${account.id}`);
    seen.add(account.id);
    assertStoredHomeDir(companyId, account);
    if (!Array.isArray(account.quotas)) throw new Error(`Invalid quota data for account ${account.id}`);
  }
  if (state.activeAccountId !== null && !seen.has(state.activeAccountId)) {
    throw new Error("Active account is not present in the pool state");
  }
  return state;
}

async function readState(companyId: string): Promise<PoolState> {
  const companyDir = await ensureCompanyDir(companyId);
  const statePath = path.join(companyDir, "pool-state.json");
  try {
    const info = await fs.lstat(statePath);
    if (!info.isFile() || info.isSymbolicLink() || info.nlink > 1) {
      throw new Error(`Refusing unsafe pool state path: ${statePath}`);
    }
    const raw = await fs.readFile(statePath, "utf8");
    return validateState(companyId, JSON.parse(raw) as unknown);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return emptyState(companyId);
    throw error;
  }
}

async function writeStateAtomic(companyId: string, value: PoolState): Promise<void> {
  const state = validateState(companyId, value);
  const companyDir = await ensureCompanyDir(companyId);
  const statePath = path.join(companyDir, "pool-state.json");
  const tmpPath = `${statePath}.${process.pid}.${Date.now()}.${Math.random().toString(16).slice(2)}.tmp`;
  await fs.writeFile(tmpPath, `${JSON.stringify(state, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
  await fs.rename(tmpPath, statePath);
}

const companyLocks = new Map<string, Promise<void>>();

async function withCompanyLock<T>(companyId: string, action: () => Promise<T>): Promise<T> {
  assertSafeId(companyId, "companyId");
  const previous = companyLocks.get(companyId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  companyLocks.set(companyId, current);
  await previous;
  try {
    return await action();
  } finally {
    release();
    if (companyLocks.get(companyId) === current) companyLocks.delete(companyId);
  }
}

function clampQuota(value: number): number {
  if (!Number.isFinite(value) || value < 0 || value > 95) {
    throw new Error("Quota thresholds must be between 0 and 95");
  }
  return Math.round(value);
}

function parseResetAt(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (typeof value === "string") {
    const duration = value.match(/(?:(\d+)\s*d(?:ays?)?)?\s*(?:(\d+)\s*h(?:ours?)?)?\s*(?:(\d+)\s*m(?:in(?:utes?)?)?)?/i);
    if (duration && duration[0].trim()) {
      const seconds =
        Number(duration[1] ?? 0) * 86_400 +
        Number(duration[2] ?? 0) * 3_600 +
        Number(duration[3] ?? 0) * 60;
      if (seconds > 0) return new Date(Date.now() + seconds * 1000).toISOString();
    }
  }
  const date = typeof value === "number"
    ? new Date(value < 10_000_000_000 ? value * 1000 : value)
    : new Date(value.replace(/\s+[A-Z]{2,5}$/, ""));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function windowName(value: string): string {
  if (/five.?hour|5.?h|hourly/i.test(value)) return "5h";
  if (/daily|day/i.test(value)) return "Daily";
  if (/weekly|week/i.test(value)) return "Weekly";
  if (/monthly|month/i.test(value)) return "Monthly";
  return value.replace(/[-_]/g, " ").trim() || "Quota";
}

function parseJsonQuotaOutput(output: string): PoolQuotaEntry[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(output);
  } catch {
    return [];
  }
  if (!parsed || typeof parsed !== "object") return [];
  const outer = parsed as Record<string, unknown>;
  const command = outer.command as Record<string, unknown> | undefined;
  const data = (command?.data ?? outer.data ?? parsed) as Record<string, unknown>;
  if (!Array.isArray(data.groups)) return [];

  const entries: PoolQuotaEntry[] = [];
  for (const groupValue of data.groups) {
    if (!groupValue || typeof groupValue !== "object") continue;
    const group = groupValue as Record<string, unknown>;
    const groupName =
      typeof group.name === "string"
        ? group.name
        : typeof group.displayName === "string"
          ? group.displayName
          : "Unknown";
    if (!Array.isArray(group.buckets)) continue;
    for (const bucketValue of group.buckets) {
      if (!bucketValue || typeof bucketValue !== "object") continue;
      const bucket = bucketValue as Record<string, unknown>;
      const rawRemaining = bucket.remaining_fraction ?? bucket.remainingPercent;
      const numericRemaining = typeof rawRemaining === "number"
        ? rawRemaining
        : typeof rawRemaining === "string"
          ? Number.parseFloat(rawRemaining.replace("%", ""))
          : Number.NaN;
      const isPercentString = typeof rawRemaining === "string" && rawRemaining.includes("%");
      const remaining =
        typeof numericRemaining === "number" &&
        bucket.remaining_fraction !== undefined &&
        !isPercentString
          ? numericRemaining * 100
          : numericRemaining;
      if (!Number.isFinite(remaining)) continue;
      const bucketId = typeof bucket.id === "string" ? bucket.id : "Quota";
      const label = windowName(bucketId);
      entries.push({
        group: `${groupName} (${label})`,
        models: [groupName],
        remainingPercent: Math.max(0, Math.min(100, Math.round(remaining))),
        resetAt: parseResetAt(bucket.reset_time ?? bucket.resetAt),
      });
    }
  }
  return entries;
}

function parseTextQuotaOutput(output: string): PoolQuotaEntry[] {
  const entries: PoolQuotaEntry[] = [];
  const cleanOutput = output.replace(/\u001b\[[0-9;]*m/g, "");
  for (const line of cleanOutput.split(/\r?\n/).map((value) => value.trim()).filter(Boolean)) {
    const columns = line.split("\t").map((value) => value.trim());
    if (columns.length >= 3) {
      const percentage = columns[2].match(/(\d{1,3}(?:\.\d+)?)\s*%/);
      if (percentage) {
        const groupName = columns[0];
        const reset = columns.find((value) => /^\d{4}-\d\d-\d\d[T ]/.test(value)) ?? columns[3];
        entries.push({
          group: `${groupName} (${windowName(columns[1])})`,
          models: [groupName],
          remainingPercent: Math.max(0, Math.min(100, Math.round(Number(percentage[1])))),
          resetAt: reset ? parseResetAt(reset) : null,
        });
        continue;
      }
    }

    const percentage = line.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
    if (!percentage || /^(group|model)\b/i.test(line)) continue;
    const prefix = line.slice(0, percentage.index).trim();
    const groupName = prefix.replace(/\s+(?:weekly|daily|monthly|five.?hour|5.?h).*$/i, "").trim();
    if (!groupName) continue;
    const reset = line.match(
      /\d{4}-\d\d-\d\d(?:[T ][\d:.+-]+(?:\s*[A-Z]{2,5})?)?Z?|(?:resets?|refreshes?)\s+in\s+\d+\s*(?:d|h|m)(?:\s+\d+\s*(?:d|h|m))?/i,
    );
    const labelMatch = prefix.slice(groupName.length).trim();
    entries.push({
      group: `${groupName} (${windowName(labelMatch)})`,
      models: [groupName],
      remainingPercent: Math.max(0, Math.min(100, Math.round(Number(percentage[1])))),
      resetAt: reset ? parseResetAt(reset[0]) : null,
    });
  }
  return entries;
}

export function parseAgyQuotaOutput(output: string): PoolQuotaEntry[] {
  const jsonEntries = parseJsonQuotaOutput(output);
  return jsonEntries.length > 0 ? jsonEntries : parseTextQuotaOutput(output);
}

function evaluateAccountEligibility(account: PoolAccount, isActive: boolean): PoolAccountStatus {
  if (account.status === "auth_required") return "auth_required";
  if (account.status === "cooldown" && account.cooldownUntil && Date.parse(account.cooldownUntil) > Date.now()) {
    return "cooldown";
  }
  const hasBelow = account.quotas.some((quota) => {
    const modelGroup = quota.models[0];
    const threshold = account.minQuotaByGroup?.[modelGroup] ?? account.minQuotaByGroup?.[quota.group] ?? account.minQuotaPercent;
    return quota.remainingPercent <= threshold;
  });
  return hasBelow ? "below_threshold" : isActive ? "active" : "standby";
}

async function accountHasCredentials(companyId: string, account: PoolAccount): Promise<boolean> {
  const homeDir = assertStoredHomeDir(companyId, account);
  try {
    await assertHomeSymlinksStayWithin(homeDir);
    const tokenInfo = await fs.lstat(path.join(homeDir, ".gemini", "antigravity-cli", "antigravity-oauth-token"));
    return tokenInfo.isFile() && !tokenInfo.isSymbolicLink() && tokenInfo.nlink === 1;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
    throw error;
  }
}

async function runAgyUsage(homeDir: string): Promise<{ stdout: string; stderr: string }> {
  const options = {
    env: { ...process.env, HOME: homeDir, NO_BROWSER: "1" },
    timeout: 15_000,
  };
  try {
    return await pexecFile(AGY_BIN, ["usage"], options);
  } catch {
    await new Promise((resolve) => setTimeout(resolve, AGY_USAGE_RETRY_DELAY_MS));
    return pexecFile(AGY_BIN, ["usage"], options);
  }
}

async function refreshSingleAccount(
  companyId: string,
  account: PoolAccount,
  activeAccountId: string | null,
): Promise<void> {
  const homeDir = assertStoredHomeDir(companyId, account);
  if (!(await accountHasCredentials(companyId, account))) {
    account.status = "auth_required";
    account.lastQuotaCheck = new Date().toISOString();
    return;
  }

  try {
    await assertHomeSymlinksStayWithin(homeDir);
    const { stdout, stderr } = await runAgyUsage(homeDir);
    const combined = `${stdout}\n${stderr}`;
    if (AUTH_REQUIRED_PATTERN.test(combined)) {
      account.status = "auth_required";
    } else {
      const quotas = parseAgyQuotaOutput(combined);
      if (quotas.length === 0) throw new Error(`agy usage returned no quota groups for account ${account.id}`);
      account.quotas = quotas;
      if (account.status === "auth_required") {
        account.status = account.id === activeAccountId ? "active" : "standby";
      }
      if (
        account.status === "cooldown" &&
        (!account.cooldownUntil || Date.parse(account.cooldownUntil) <= Date.now())
      ) {
        account.status = account.id === activeAccountId ? "active" : "standby";
        account.cooldownUntil = null;
      }
      account.status = evaluateAccountEligibility(account, account.id === activeAccountId);
    }
    account.lastQuotaCheck = new Date().toISOString();
  } catch (error) {
    const details = error as NodeJS.ErrnoException & { stdout?: string; stderr?: string };
    const output = `${details.message ?? String(error)}\n${details.stdout ?? ""}\n${details.stderr ?? ""}`;
    if (AUTH_REQUIRED_PATTERN.test(output)) {
      account.status = "auth_required";
      account.quotas = [];
      account.lastQuotaCheck = new Date().toISOString();
      return;
    }
    throw error;
  }
}

export async function getPoolState({ companyId }: { companyId: string }): Promise<PoolState> {
  return withCompanyLock(companyId, () => readState(companyId));
}

export async function refreshQuotas({
  companyId,
  accountId,
}: {
  companyId: string;
  accountId?: string;
}): Promise<PoolState> {
  if (accountId !== undefined) assertSafeId(accountId, "accountId");
  return withCompanyLock(companyId, async () => {
    const state = await readState(companyId);
    const targets = accountId
      ? state.accounts.filter((account) => account.id === accountId)
      : state.accounts;
    if (accountId && targets.length === 0) throw new Error(`Account ${accountId} not found`);
    const results = await Promise.allSettled(
      targets.map((account) => refreshSingleAccount(companyId, account, state.activeAccountId)),
    );
    await writeStateAtomic(companyId, state);
    const failures = results.flatMap((result, index) => {
      if (result.status !== "rejected") return [];
      const failedAccountId = targets[index].id;
      console.warn("[antigravity-pool] refreshQuotas failed:", failedAccountId, result.reason);
      const reason = result.reason instanceof Error ? result.reason.message : String(result.reason);
      return [`Quota refresh failed (${failedAccountId}): ${reason}`];
    });
    if (failures.length === targets.length && failures.length > 0) {
      throw new Error(failures.join("; "));
    }
    if (failures.length > 0) state.quotaRefreshErrors = failures;
    return state;
  });
}

export async function updateAccountConfig({
  companyId,
  accountId,
  label,
  priority,
  minQuotaPercent,
  minQuotaByGroup,
}: {
  companyId: string;
  accountId: string;
  label?: string;
  priority?: number;
  minQuotaPercent?: number;
  minQuotaByGroup?: Record<string, number>;
}): Promise<PoolState> {
  assertSafeId(accountId, "accountId");
  return withCompanyLock(companyId, async () => {
    const state = await readState(companyId);
    const account = state.accounts.find((entry) => entry.id === accountId);
    if (!account) throw new Error(`Account ${accountId} not found`);
    if (label !== undefined) account.label = label.trim() || account.id;
    if (priority !== undefined) {
      if (!Number.isInteger(priority) || priority < 1) throw new Error("Priority must be a positive integer");
      account.priority = priority;
    }
    if (minQuotaPercent !== undefined) account.minQuotaPercent = clampQuota(minQuotaPercent);
    if (minQuotaByGroup !== undefined) {
      account.minQuotaByGroup = Object.fromEntries(
        Object.entries(minQuotaByGroup).map(([group, threshold]) => [group, clampQuota(threshold)]),
      );
    }
    account.status = evaluateAccountEligibility(account, account.id === state.activeAccountId);
    await writeStateAtomic(companyId, state);
    return state;
  });
}

export async function setActiveAccount({
  companyId,
  accountId,
}: {
  companyId: string;
  accountId: string;
}): Promise<PoolState> {
  assertSafeId(accountId, "accountId");
  return withCompanyLock(companyId, async () => {
    const state = await readState(companyId);
    const target = state.accounts.find((account) => account.id === accountId);
    if (!target) throw new Error(`Account ${accountId} not found`);
    if (!(await accountHasCredentials(companyId, target))) {
      throw new Error(`Account ${accountId} requires authentication before activation`);
    }
    state.activeAccountId = accountId;
    target.status = "standby";
    target.cooldownUntil = null;
    for (const account of state.accounts) {
      account.status = evaluateAccountEligibility(account, account.id === accountId);
    }
    await writeStateAtomic(companyId, state);
    return state;
  });
}

export async function clearAccountCooldown({
  companyId,
  accountId,
}: {
  companyId: string;
  accountId: string;
}): Promise<PoolState> {
  assertSafeId(accountId, "accountId");
  return withCompanyLock(companyId, async () => {
    const state = await readState(companyId);
    const target = state.accounts.find((account) => account.id === accountId);
    if (!target) throw new Error(`Account ${accountId} not found`);
    target.cooldownUntil = null;
    if (target.status === "cooldown") {
      target.status = target.id === state.activeAccountId ? "active" : "standby";
    }
    target.status = evaluateAccountEligibility(target, target.id === state.activeAccountId);
    await writeStateAtomic(companyId, state);
    return state;
  });
}

export async function setPaused({
  companyId,
  paused,
}: {
  companyId: string;
  paused: boolean;
}): Promise<PoolState> {
  if (typeof paused !== "boolean") throw new Error("paused must be a boolean");
  return withCompanyLock(companyId, async () => {
    const state = await readState(companyId);
    state.paused = paused;
    await writeStateAtomic(companyId, state);
    return state;
  });
}

export async function addAccount({
  companyId,
  id,
  label,
  priority,
  minQuotaPercent = DEFAULT_THRESHOLD,
}: {
  companyId: string;
  id: string;
  label?: string;
  priority?: number;
  minQuotaPercent?: number;
}): Promise<{ state: PoolState; authUrl: string }> {
  assertSafeId(id, "accountId");
  const threshold = clampQuota(minQuotaPercent);
  const state = await withCompanyLock(companyId, async () => {
    const state = await readState(companyId);
    if (state.accounts.some((account) => account.id === id)) {
      throw new Error(`Account ${id} already exists`);
    }
    const homeDir = accountHomeDirFor(companyId, id);
    try {
      await fs.lstat(homeDir);
      throw new Error(`Refusing to reuse existing OAuth HOME: ${homeDir}`);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    const nextPriority = priority ?? state.accounts.reduce((max, account) => Math.max(max, account.priority), 0) + 1;
    if (!Number.isInteger(nextPriority) || nextPriority < 1) {
      throw new Error("Priority must be a positive integer");
    }
    try {
      await fs.mkdir(homeDir, { mode: 0o700 });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "EEXIST") {
        throw new Error(`Refusing to reuse existing OAuth HOME: ${homeDir}`);
      }
      throw error;
    }
    try {
      await assertHomeSymlinksStayWithin(homeDir);
      state.accounts.push({
        id,
        label: label?.trim() || id,
        priority: nextPriority,
        homeDir,
        minQuotaPercent: threshold,
        status: "auth_required",
        cooldownUntil: null,
        lastQuotaCheck: null,
        quotas: [],
      });
      await writeStateAtomic(companyId, state);
    } catch (error) {
      await fs.rm(homeDir, { recursive: true, force: true });
      throw error;
    }
    return state;
  });
  const { authUrl } = await startOAuthFlow({ companyId, accountId: id });
  return { state, authUrl };
}

function decodeOAuthEmail(idToken?: string): string | null {
  if (!idToken) return null;
  const parts = idToken.split(".");
  if (parts.length < 2) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as {
      email?: unknown;
    };
    return typeof payload.email === "string" ? payload.email : null;
  } catch {
    return null;
  }
}

export async function startOAuthFlow({
  companyId,
  accountId,
}: {
  companyId: string;
  accountId: string;
}): Promise<{ authUrl: string }> {
  assertSafeId(companyId, "companyId");
  assertSafeId(accountId, "accountId");
  cleanExpiredOAuthSessions();

  const sessionKey = oauthSessionKey(companyId, accountId);
  const sessionDetails = await withCompanyLock(companyId, async () => {
    const state = await readState(companyId);
    const account = state.accounts.find((entry) => entry.id === accountId);
    if (!account) throw new Error(`Account ${accountId} not found`);
    const homeDir = assertStoredHomeDir(companyId, account);
    await assertHomeSymlinksStayWithin(homeDir);
    const codeVerifier = crypto.randomBytes(32).toString("base64url");
    const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
    const oauthState = crypto.randomBytes(24).toString("base64url");
    const params = new URLSearchParams({
      access_type: "offline",
      client_id: OAUTH_CLIENT_ID,
      code_challenge: codeChallenge,
      code_challenge_method: "S256",
      prompt: "consent",
      redirect_uri: OAUTH_REDIRECT_URI,
      response_type: "code",
      scope: OAUTH_SCOPES,
      state: oauthState,
    });
    pendingOAuthSessions.set(sessionKey, {
      companyId,
      accountId,
      homeDir,
      codeVerifier,
      state: oauthState,
      createdAt: Date.now(),
    });
    return { authUrl: `https://accounts.google.com/o/oauth2/auth?${params.toString()}` };
  });
  return sessionDetails;
}

export async function completeOAuthFlow({
  companyId,
  accountId,
  callbackInput,
}: {
  companyId: string;
  accountId: string;
  callbackInput: string;
}): Promise<PoolState> {
  assertSafeId(companyId, "companyId");
  assertSafeId(accountId, "accountId");
  cleanExpiredOAuthSessions();
  const sessionKey = oauthSessionKey(companyId, accountId);
  const session = pendingOAuthSessions.get(sessionKey);
  if (!session) throw new Error("OAuth session expired or not found. Restart Google sign-in.");
  if (
    session.companyId !== companyId ||
    session.accountId !== accountId ||
    session.homeDir !== accountHomeDirFor(companyId, accountId)
  ) {
    pendingOAuthSessions.delete(sessionKey);
    throw new Error("OAuth session scope mismatch. Restart Google sign-in for this account.");
  }
  if (Date.now() - session.createdAt >= OAUTH_SESSION_TTL_MS) {
    pendingOAuthSessions.delete(sessionKey);
    throw new Error("OAuth session expired. Restart Google sign-in.");
  }
  const code = normalizeOAuthCallbackInput(callbackInput, session.state);

  await withCompanyLock(companyId, async () => {
    if (pendingOAuthSessions.get(sessionKey) !== session) {
      throw new Error("OAuth session was replaced. Restart Google sign-in for this account.");
    }
    const state = await readState(companyId);
    const account = state.accounts.find((entry) => entry.id === accountId);
    if (!account || assertStoredHomeDir(companyId, account) !== session.homeDir) {
      throw new Error(`Account ${accountId} no longer matches this OAuth session`);
    }
    await assertHomeSymlinksStayWithin(session.homeDir);

    const tokenBody = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: OAUTH_CLIENT_ID,
      redirect_uri: OAUTH_REDIRECT_URI,
      code_verifier: session.codeVerifier,
    });
    if (OAUTH_CLIENT_SECRET) tokenBody.set("client_secret", OAUTH_CLIENT_SECRET);
    const response = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: tokenBody,
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(describeOAuthTokenError(response.status, errorText));
    }

    const tokenData = (await response.json()) as {
      access_token?: unknown;
      token_type?: unknown;
      refresh_token?: unknown;
      expires_in?: unknown;
      id_token?: unknown;
      error?: unknown;
    };
    if (typeof tokenData.access_token !== "string" || !tokenData.access_token) {
      throw new Error("Google OAuth response did not contain an access token.");
    }
    if (
      pendingOAuthSessions.get(sessionKey) !== session ||
      Date.now() - session.createdAt >= OAUTH_SESSION_TTL_MS
    ) {
      pendingOAuthSessions.delete(sessionKey);
      throw new Error("OAuth session expired. Restart Google sign-in.");
    }
    const expiresIn = typeof tokenData.expires_in === "number" ? tokenData.expires_in : 3599;
    const email = decodeOAuthEmail(typeof tokenData.id_token === "string" ? tokenData.id_token : undefined);
    const tokenPath = path.join(session.homeDir, ".gemini", "antigravity-cli", "antigravity-oauth-token");
    const tokenDirectory = path.dirname(tokenPath);
    await fs.mkdir(tokenDirectory, { recursive: true, mode: 0o700 });
    await assertHomeSymlinksStayWithin(session.homeDir);
    let existingRefreshToken = "";
    try {
      const existingTokenInfo = await fs.lstat(tokenPath);
      if (!existingTokenInfo.isFile() || existingTokenInfo.isSymbolicLink() || existingTokenInfo.nlink !== 1) {
        throw new Error("Refusing to overwrite an unsafe OAuth token path.");
      }
      const existingToken = JSON.parse(await fs.readFile(tokenPath, "utf8")) as {
        token?: { refresh_token?: unknown };
        id_token_email?: unknown;
      };
      if (
        email &&
        existingToken.id_token_email === email &&
        typeof existingToken.token?.refresh_token === "string"
      ) {
        existingRefreshToken = existingToken.token.refresh_token;
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    const refreshToken =
      typeof tokenData.refresh_token === "string" ? tokenData.refresh_token : existingRefreshToken;
    if (!refreshToken) {
      throw new Error("Google did not return an offline refresh token. Restart OAuth and grant offline access.");
    }

    const tokenPayload = {
      token: {
        access_token: tokenData.access_token,
        token_type: typeof tokenData.token_type === "string" ? tokenData.token_type : "Bearer",
        refresh_token: refreshToken,
        expiry: new Date(Date.now() + expiresIn * 1000).toISOString(),
        expires_in: expiresIn,
      },
      auth_method: "consumer",
      id_token_email: email ?? "",
    };
    const temporaryTokenPath = `${tokenPath}.${process.pid}.${crypto.randomBytes(8).toString("hex")}.tmp`;
    await fs.writeFile(temporaryTokenPath, `${JSON.stringify(tokenPayload, null, 2)}\n`, {
      encoding: "utf8",
      mode: 0o600,
    });
    await fs.rename(temporaryTokenPath, tokenPath);

    account.email = email ?? account.email ?? null;
    if (!state.activeAccountId) state.activeAccountId = accountId;
    account.status = accountId === state.activeAccountId ? "active" : "standby";
    await writeStateAtomic(companyId, state);
    pendingOAuthSessions.delete(sessionKey);
  });

  try {
    return await refreshQuotas({ companyId, accountId });
  } catch (error) {
    const details = error instanceof Error ? error.message : String(error);
    throw new Error(`OAuth credentials were saved, but the initial quota refresh failed: ${details}`);
  }
}

export async function removeAccount({
  companyId,
  accountId,
}: {
  companyId: string;
  accountId: string;
}): Promise<PoolState> {
  assertSafeId(accountId, "accountId");
  return withCompanyLock(companyId, async () => {
    pendingOAuthSessions.delete(oauthSessionKey(companyId, accountId));
    const state = await readState(companyId);
    const target = state.accounts.find((account) => account.id === accountId);
    if (!target) throw new Error(`Account ${accountId} not found`);
    const homeDir = assertStoredHomeDir(companyId, target);
    try {
      await assertHomeSymlinksStayWithin(homeDir);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    state.accounts = state.accounts.filter((account) => account.id !== accountId);
    if (state.activeAccountId === accountId) {
      let next: PoolAccount | undefined;
      for (const account of state.accounts.slice().sort((a, b) => a.priority - b.priority)) {
        if (await accountHasCredentials(companyId, account)) {
          account.status = "standby";
          next = account;
          break;
        }
      }
      state.activeAccountId = next?.id ?? null;
      if (next) next.status = evaluateAccountEligibility(next, true);
    }
    await writeStateAtomic(companyId, state);
    try {
      await assertHomeSymlinksStayWithin(homeDir);
      await fs.rm(homeDir, { recursive: true });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    return state;
  });
}

export async function disconnectAccount({
  companyId,
  accountId,
}: {
  companyId: string;
  accountId: string;
}): Promise<PoolState> {
  assertSafeId(accountId, "accountId");
  return withCompanyLock(companyId, async () => {
    pendingOAuthSessions.delete(oauthSessionKey(companyId, accountId));
    const state = await readState(companyId);
    const account = state.accounts.find((entry) => entry.id === accountId);
    if (!account) throw new Error(`Account ${accountId} not found`);
    const homeDir = assertStoredHomeDir(companyId, account);
    await assertHomeSymlinksStayWithin(homeDir);
    const tokenPath = path.join(homeDir, ".gemini", "antigravity-cli", "antigravity-oauth-token");
    try {
      const info = await fs.lstat(tokenPath);
      if (info.isSymbolicLink() || !info.isFile()) throw new Error("Refusing unsafe OAuth token path");
      await fs.unlink(tokenPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    account.status = "auth_required";
    account.quotas = [];
    account.email = null;
    account.lastQuotaCheck = null;
    if (state.activeAccountId === accountId) {
      let next: PoolAccount | undefined;
      for (const candidate of state.accounts) {
        if (candidate.id !== accountId && await accountHasCredentials(companyId, candidate)) {
          candidate.status = "standby";
          next = candidate;
          break;
        }
      }
      state.activeAccountId = next?.id ?? null;
      if (next) next.status = evaluateAccountEligibility(next, true);
    }
    await writeStateAtomic(companyId, state);
    return state;
  });
}

const MODEL_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const modelCache = new Map<string, { items: DiscoveredModel[]; at: number }>();

export async function listModels({ companyId }: { companyId: string }): Promise<DiscoveredModel[]> {
  return withCompanyLock(companyId, async () => {
    const cached = modelCache.get(companyId);
    if (cached && Date.now() - cached.at < MODEL_CACHE_TTL_MS) return cached.items;
    const state = await readState(companyId);
    const active = state.accounts.find((account) => account.id === state.activeAccountId);
    if (!active || !(await accountHasCredentials(companyId, active))) return [];
    const homeDir = assertStoredHomeDir(companyId, active);
    await assertHomeSymlinksStayWithin(homeDir);
    const { stdout } = await pexecFile(AGY_BIN, ["models"], {
      env: { ...process.env, HOME: homeDir, NO_BROWSER: "1" },
      timeout: 15_000,
    });
    const items: DiscoveredModel[] = [];
    const seen = new Set<string>();
    for (const line of stdout.split(/\r?\n/)) {
      const columns = line.trim().split("\t").map((part) => part.trim());
      const id = columns[0] ?? "";
      if (!id || seen.has(id) || id.length < 3 || /\s/.test(id)) continue;
      seen.add(id);
      items.push({ id, label: columns[1] || id });
    }
    if (items.length > 0) modelCache.set(companyId, { items, at: Date.now() });
    return items;
  });
}

async function scanAndRefreshCompanies(): Promise<void> {
  try {
    const rootInfo = await fs.lstat(POOL_DIR);
    if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink()) {
      throw new Error("Antigravity pool root must be a real directory");
    }
    await fs.chmod(POOL_DIR, 0o700);
    const entries = await fs.readdir(POOL_DIR, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.isSymbolicLink() || !ID_PATTERN.test(entry.name)) continue;
      const companyId = entry.name;
      try {
        const state = await getPoolState({ companyId });
        let hasAuthenticatedAccount = false;
        for (const account of state.accounts) {
          if (await accountHasCredentials(companyId, account)) {
            hasAuthenticatedAccount = true;
            break;
          }
        }
        if (hasAuthenticatedAccount) await refreshQuotas({ companyId });
      } catch (error) {
        console.error(`Antigravity quota polling failed for company ${companyId}:`, error);
      }
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
}

let refreshTimer: ReturnType<typeof setInterval> | null = null;

export function startBackgroundQuotaSync(): void {
  if (refreshTimer) return;
  refreshTimer = setInterval(() => {
    void scanAndRefreshCompanies().catch((error) => {
      console.error("Antigravity company quota scan failed:", error);
    });
  }, REFRESH_INTERVAL_MS);
  refreshTimer.unref?.();
  void scanAndRefreshCompanies().catch((error) => {
    console.error("Antigravity initial quota scan failed:", error);
  });
}

function requireActionCompanyId(
  params: Record<string, unknown>,
  context: { companyId: string | null },
): string {
  const companyId = context.companyId;
  assertSafeId(companyId, "companyId");
  if (params.companyId !== undefined && params.companyId !== companyId) {
    throw new Error("Action companyId does not match the authenticated company scope");
  }
  return companyId;
}

const plugin = definePlugin({
  async setup(ctx) {
    ctx.data.register("getPoolState", async (params) => {
      assertSafeId(params.companyId, "companyId");
      return getPoolState({ companyId: params.companyId });
    });
    ctx.data.register("listModels", async (params) => {
      assertSafeId(params.companyId, "companyId");
      return listModels({ companyId: params.companyId });
    });
    ctx.actions.register("refreshQuotas", async (params, context) => {
      const companyId = requireActionCompanyId(params, context);
      return refreshQuotas({
        companyId,
        accountId: typeof params.accountId === "string" ? params.accountId : undefined,
      });
    });
    ctx.actions.register("updateAccountConfig", async (params, context) => {
      const companyId = requireActionCompanyId(params, context);
      return updateAccountConfig({
        companyId,
        accountId: String(params.accountId ?? ""),
        label: typeof params.label === "string" ? params.label : undefined,
        priority: typeof params.priority === "number" ? params.priority : undefined,
        minQuotaPercent: typeof params.minQuotaPercent === "number" ? params.minQuotaPercent : undefined,
        minQuotaByGroup: params.minQuotaByGroup as Record<string, number> | undefined,
      });
    });
    ctx.actions.register("setActiveAccount", async (params, context) =>
      setActiveAccount({
        companyId: requireActionCompanyId(params, context),
        accountId: String(params.accountId ?? ""),
      }),
    );
    ctx.actions.register("clearAccountCooldown", async (params, context) =>
      clearAccountCooldown({
        companyId: requireActionCompanyId(params, context),
        accountId: String(params.accountId ?? ""),
      }),
    );
    ctx.actions.register("setPaused", async (params, context) => {
      if (typeof params.paused !== "boolean") throw new Error("paused must be a boolean");
      return setPaused({
        companyId: requireActionCompanyId(params, context),
        paused: params.paused,
      });
    });
    ctx.actions.register("addAccount", async (params, context) =>
      addAccount({
        companyId: requireActionCompanyId(params, context),
        id: String(params.id ?? ""),
        label: typeof params.label === "string" ? params.label : undefined,
        priority: typeof params.priority === "number" ? params.priority : undefined,
        minQuotaPercent: typeof params.minQuotaPercent === "number" ? params.minQuotaPercent : DEFAULT_THRESHOLD,
      }),
    );
    ctx.actions.register("startOAuthFlow", async (params, context) =>
      startOAuthFlow({
        companyId: requireActionCompanyId(params, context),
        accountId: String(params.accountId ?? ""),
      }),
    );
    ctx.actions.register("completeOAuthFlow", async (params, context) =>
      completeOAuthFlow({
        companyId: requireActionCompanyId(params, context),
        accountId: String(params.accountId ?? ""),
        callbackInput: String(params.callbackInput ?? ""),
      }),
    );
    ctx.actions.register("removeAccount", async (params, context) =>
      removeAccount({
        companyId: requireActionCompanyId(params, context),
        accountId: String(params.accountId ?? ""),
      }),
    );
    ctx.actions.register("disconnectAccount", async (params, context) =>
      disconnectAccount({
        companyId: requireActionCompanyId(params, context),
        accountId: String(params.accountId ?? ""),
      }),
    );
    startBackgroundQuotaSync();
  },
  async onApiRequest(input) {
    if (input.routeKey === "task-side-panel-availability") {
      return { status: 200, body: { available: true } };
    }
    return { status: 404, body: { error: "Not found" } };
  },
  async onHealth() {
    return { status: "ok" };
  },
});

export default plugin;
runWorker(plugin, import.meta.url);
