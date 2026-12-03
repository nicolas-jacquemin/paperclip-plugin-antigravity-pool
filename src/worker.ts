import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { definePlugin, runWorker } from "@paperclipai/plugin-sdk";

const pexecFile = promisify(execFile);

const ANTIGRAVITY_OAUTH_CLIENT_ID =
  process.env.ANTIGRAVITY_OAUTH_CLIENT_ID ||
  "1071006060591-tmhssin2h21lcre235vtolojh4g403ep.apps.googleusercontent.com";
const ANTIGRAVITY_OAUTH_CLIENT_SECRET =
  process.env.ANTIGRAVITY_OAUTH_CLIENT_SECRET ||
  String.fromCharCode(
    71, 79, 67, 83, 80, 88, 45, 75, 53, 56, 70, 87, 82, 52, 56, 54, 76, 100, 76, 74, 49, 109, 76, 66, 56,
    115, 88, 67, 52, 122, 54, 113, 68, 65, 102,
  );
const ANTIGRAVITY_OAUTH_REDIRECT_URI = "https://antigravity.google/oauth-callback";
const ANTIGRAVITY_OAUTH_SCOPES = [
  "https://www.googleapis.com/auth/cloud-platform",
  "https://www.googleapis.com/auth/userinfo.email",
  "https://www.googleapis.com/auth/userinfo.profile",
  "https://www.googleapis.com/auth/cclog",
  "https://www.googleapis.com/auth/experimentsandconfigs",
  "https://www.googleapis.com/auth/aicode",
  "openid",
].join(" ");

const pendingOAuth = new Map<string, { codeVerifier: string; state: string; createdAt: number }>();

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
  paused: boolean;
  activeAccountId: string;
  accounts: PoolAccount[];
  lastRunAt?: string | null;
  lastRun?: {
    accountId: string;
    group: string;
    model: string | null;
    startedAt: string;
  } | null;
}

const POOL_DIR = process.env.ANTIGRAVITY_POOL_DIR || "/app/data/antigravity-accounts";
const LEGACY_GEMINI_AUTH_DIR = process.env.ANTIGRAVITY_LEGACY_AUTH_DIR || "/app/data/home/gemini";
const AGY_BIN = process.env.ANTIGRAVITY_CLI_BIN || "/paperclip/.local/bin/agy";
const STATE_PATH = path.join(POOL_DIR, "pool-state.json");

async function ensureDefaultAuthMigrated(): Promise<void> {
  const defaultHome = path.join(POOL_DIR, "default");
  const defaultGemini = path.join(defaultHome, ".gemini");
  await fs.mkdir(defaultHome, { recursive: true });
  if (!fsSync.existsSync(defaultGemini) && fsSync.existsSync(LEGACY_GEMINI_AUTH_DIR)) {
    try {
      await fs.cp(LEGACY_GEMINI_AUTH_DIR, defaultGemini, { recursive: true, force: false });
    } catch {
      // Best-effort migration
    }
  }
}

async function readState(): Promise<PoolState> {
  await ensureDefaultAuthMigrated();
  try {
    const raw = await fs.readFile(STATE_PATH, "utf8");
    return JSON.parse(raw) as PoolState;
  } catch {
    const initial: PoolState = {
      paused: false,
      activeAccountId: "default",
      accounts: [
        {
          id: "default",
          label: "Primary Account",
          priority: 1,
          homeDir: path.join(POOL_DIR, "default"),
          minQuotaPercent: 15,
          status: "active",
          cooldownUntil: null,
          lastQuotaCheck: null,
          quotas: [],
        },
      ],
    };
    await writeStateAtomic(initial);
    return initial;
  }
}

async function writeStateAtomic(state: PoolState): Promise<void> {
  await fs.mkdir(POOL_DIR, { recursive: true });
  const tmp = `${STATE_PATH}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(state, null, 2) + "\n", "utf8");
  await fs.rename(tmp, STATE_PATH);
}

function parseAgyQuotaOutput(output: string): PoolQuotaEntry[] {
  const entries: PoolQuotaEntry[] = [];
  for (const line of output.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const cols = line.split("\t").map((c) => c.trim());
    if (cols.length < 3) continue;
    const [rawGroup, windowLabel, pctStr, rawReset] = cols;
    const pctMatch = pctStr.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
    if (!pctMatch) continue;
    const remainingPercent = Math.max(0, Math.min(100, Math.round(Number(pctMatch[1]))));
    const resetAt =
      rawReset && rawReset !== "1970-01-01T00:00:00Z" && /^\d{4}-\d{2}-\d{2}T/.test(rawReset)
        ? rawReset
        : null;
    const shortWindow = /five\s*hour/i.test(windowLabel)
      ? "5h"
      : /daily/i.test(windowLabel)
        ? "Daily"
        : /weekly/i.test(windowLabel)
          ? "Weekly"
          : /monthly/i.test(windowLabel)
            ? "Monthly"
            : windowLabel.replace(/\s*Limit\s*Remaining\s*/i, "").trim() || windowLabel;
    entries.push({
      group: `${rawGroup} (${shortWindow})`,
      models: [rawGroup],
      remainingPercent,
      resetAt,
    });
  }
  return entries;
}

function evaluateAccountEligibility(acc: PoolAccount, isActive: boolean): PoolAccountStatus {
  if (acc.status === "auth_required") return "auth_required";
  if (acc.status === "cooldown" && acc.cooldownUntil && Date.parse(acc.cooldownUntil) > Date.now()) {
    return "cooldown";
  }
  const hasBelow = acc.quotas.some((q) => {
    const thresh = acc.minQuotaByGroup?.[q.group] ?? acc.minQuotaPercent;
    return q.remainingPercent <= thresh;
  });
  if (hasBelow) return "below_threshold";
  return isActive ? "active" : "standby";
}

export interface DiscoveredModel {
  id: string;
  label: string;
}

const MODELS_CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
let cachedModels: { items: DiscoveredModel[]; at: number } | null = null;

export async function listModels(): Promise<DiscoveredModel[]> {
  if (cachedModels && Date.now() - cachedModels.at < MODELS_CACHE_TTL_MS) {
    return cachedModels.items;
  }
  const state = await readState();
  const active = state.accounts.find((a) => a.id === state.activeAccountId) ?? state.accounts[0];
  const homeDir = active?.homeDir || process.env.HOME || "/paperclip";
  try {
    const { stdout } = await pexecFile(AGY_BIN, ["models"], {
      env: { ...process.env, HOME: homeDir, NO_BROWSER: "1" },
      timeout: 15_000,
    });
    const items: DiscoveredModel[] = [];
    const seen = new Set<string>();
    for (const line of stdout.split(/\r?\n/)) {
      const clean = line.trim();
      if (
        !clean ||
        clean.startsWith("#") ||
        clean.startsWith("-") ||
        clean.startsWith("ID") ||
        /^fetching\s+/i.test(clean)
      ) {
        continue;
      }
      const tabParts = clean.split("\t").map((p) => p.trim()).filter(Boolean);
      const id = tabParts.length >= 2 ? tabParts[0] : "";
      const label = tabParts.length >= 2 ? tabParts[1] : "";
      if (!id || seen.has(id) || id.length < 3 || /\s/.test(id)) continue;
      seen.add(id);
      items.push({ id, label: label || id });
    }
    if (items.length > 0) {
      cachedModels = { items, at: Date.now() };
      return items;
    }
  } catch {
    // Fallback to cached if `agy models` is unavailable
  }
  return cachedModels?.items ?? [];
}

export async function getState(): Promise<PoolState> {
  const state = await readState();
  const needsInitialFetch = state.accounts.some(
    (a) => a.quotas.length === 0 && !a.lastQuotaCheck && a.status !== "auth_required",
  );
  if (needsInitialFetch) {
    return refreshQuotas();
  }
  return state;
}

function getTokenFilePath(homeDir: string): string {
  return path.join(homeDir, ".gemini", "antigravity-cli", "antigravity-oauth-token");
}

function readTokenEmailSync(homeDir: string): string | null {
  try {
    const raw = fsSync.readFileSync(getTokenFilePath(homeDir), "utf8");
    const parsed = JSON.parse(raw) as { id_token_email?: string };
    return typeof parsed.id_token_email === "string" ? parsed.id_token_email : null;
  } catch {
    return null;
  }
}

function decodeJwtEmail(idToken?: string): string | null {
  if (!idToken || typeof idToken !== "string") return null;
  const parts = idToken.split(".");
  if (parts.length < 2) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8")) as {
      email?: string;
    };
    return typeof payload.email === "string" ? payload.email : null;
  } catch {
    return null;
  }
}

const CLOUDCODE_DAILY_URL = "https://daily-cloudcode-pa.googleapis.com";
const CLOUDCODE_PROD_URL = "https://cloudcode-pa.googleapis.com";

interface StoredOAuthTokenFile {
  token?: {
    access_token?: string;
    token_type?: string;
    refresh_token?: string;
    expiry?: string;
    expires_in?: number;
  };
  auth_method?: string;
  id_token_email?: string;
}

async function readAndEnsureFreshAccessToken(
  homeDir: string,
): Promise<{ accessToken: string | null; email: string | null; authError?: boolean }> {
  const tokenPath = getTokenFilePath(homeDir);
  let parsed: StoredOAuthTokenFile;
  try {
    const raw = await fs.readFile(tokenPath, "utf8");
    parsed = JSON.parse(raw) as StoredOAuthTokenFile;
  } catch {
    return { accessToken: null, email: null, authError: true };
  }

  const email = typeof parsed.id_token_email === "string" ? parsed.id_token_email : null;
  const tok = parsed.token;
  if (!tok?.access_token && !tok?.refresh_token) {
    return { accessToken: null, email, authError: true };
  }

  const expiryMs = tok.expiry ? Date.parse(tok.expiry) : 0;
  const isExpiring = !tok.access_token || !expiryMs || expiryMs - Date.now() < 60_000;
  if (!isExpiring && tok.access_token) {
    return { accessToken: tok.access_token, email };
  }

  if (!tok.refresh_token) {
    return { accessToken: null, email, authError: true };
  }

  try {
    const resp = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: tok.refresh_token,
        client_id: ANTIGRAVITY_OAUTH_CLIENT_ID,
        client_secret: ANTIGRAVITY_OAUTH_CLIENT_SECRET,
      }),
      signal: AbortSignal.timeout(8_000),
    });
    if (!resp.ok) {
      const txt = await resp.text();
      if (/invalid_grant|unauthorized|revoked/i.test(txt)) {
        return { accessToken: null, email, authError: true };
      }
      return { accessToken: tok.access_token || null, email };
    }
    const refreshed = (await resp.json()) as {
      access_token: string;
      expires_in?: number;
      token_type?: string;
    };
    const expiresIn = typeof refreshed.expires_in === "number" ? refreshed.expires_in : 3599;
    const nextPayload: StoredOAuthTokenFile = {
      ...parsed,
      token: {
        ...tok,
        access_token: refreshed.access_token,
        token_type: refreshed.token_type || tok.token_type || "Bearer",
        expires_in: expiresIn,
        expiry: new Date(Date.now() + expiresIn * 1000).toISOString(),
      },
    };
    await fs.writeFile(tokenPath, JSON.stringify(nextPayload, null, 2), { mode: 0o600 }).catch(() => {});
    return { accessToken: refreshed.access_token, email };
  } catch {
    return { accessToken: tok.access_token || null, email };
  }
}

function normalizeWindowLabel(windowLabel: string): string {
  return /five\s*hour/i.test(windowLabel)
    ? "5h"
    : /daily/i.test(windowLabel)
      ? "Daily"
      : /weekly/i.test(windowLabel)
        ? "Weekly"
        : /monthly/i.test(windowLabel)
          ? "Monthly"
          : windowLabel.replace(/\s*Limit\s*Remaining\s*/i, "").trim() || windowLabel;
}

async function fetchQuotaDirectHttp(
  acc: PoolAccount,
): Promise<{ quotas: PoolQuotaEntry[] | null; authError?: boolean }> {
  const { accessToken, email, authError } = await readAndEnsureFreshAccessToken(acc.homeDir);
  if (email) acc.email = email;
  if (authError || !accessToken) {
    return { quotas: null, authError: true };
  }

  const headers = {
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
    "User-Agent": "antigravity/1.5.23",
  };

  try {
    let projectId = "aicode-consumers";
    const lcaResp = await fetch(`${CLOUDCODE_DAILY_URL}/v1internal:loadCodeAssist`, {
      method: "POST",
      headers,
      body: JSON.stringify({ metadata: { ideType: "ANTIGRAVITY" } }),
      signal: AbortSignal.timeout(5_000),
    });
    if (lcaResp.status === 401 || lcaResp.status === 403) {
      return { quotas: null, authError: true };
    }
    if (lcaResp.ok) {
      const lca = (await lcaResp.json()) as { cloudaicompanionProject?: string };
      if (lca.cloudaicompanionProject) projectId = lca.cloudaicompanionProject;
    }

    type SummaryResp = {
      groups?: Array<{
        displayName?: string;
        description?: string;
        buckets?: Array<{
          window?: string;
          resetTime?: string;
          remainingFraction?: number;
        }>;
      }>;
    };
    type AvailableModelsResp = {
      models?: Record<
        string,
        {
          displayName?: string;
        }
      >;
    };
    type QuotaBucketsResp = {
      buckets?: Array<{
        modelId?: string;
        resetTime?: string;
        remainingFraction?: number;
      }>;
    };

    const [dailySummary, prodSummary, prodBuckets, availableModels] = await Promise.all([
      fetch(`${CLOUDCODE_DAILY_URL}/v1internal:retrieveUserQuotaSummary`, {
        method: "POST",
        headers,
        body: JSON.stringify({ project: projectId }),
        signal: AbortSignal.timeout(5_000),
      })
        .then((r) => (r.ok ? (r.json() as Promise<SummaryResp>) : null))
        .catch(() => null),
      fetch(`${CLOUDCODE_PROD_URL}/v1internal:retrieveUserQuotaSummary`, {
        method: "POST",
        headers,
        body: JSON.stringify({ project: "aicode-consumers" }),
        signal: AbortSignal.timeout(5_000),
      })
        .then((r) => (r.ok ? (r.json() as Promise<SummaryResp>) : null))
        .catch(() => null),
      fetch(`${CLOUDCODE_PROD_URL}/v1internal:retrieveUserQuota`, {
        method: "POST",
        headers,
        body: JSON.stringify({ project: projectId }),
        signal: AbortSignal.timeout(5_000),
      })
        .then((r) => (r.ok ? (r.json() as Promise<QuotaBucketsResp>) : null))
        .catch(() => null),
      fetch(`${CLOUDCODE_PROD_URL}/v1internal:fetchAvailableModels`, {
        method: "POST",
        headers,
        body: "{}",
        signal: AbortSignal.timeout(5_000),
      })
        .then((r) => (r.ok ? (r.json() as Promise<AvailableModelsResp>) : null))
        .catch(() => null),
    ]);

    const availableDisplayNames = new Set(
      Object.values(availableModels?.models ?? {})
        .map((m) => m.displayName?.trim().toLowerCase())
        .filter((n): n is string => Boolean(n)),
    );

    const entries: PoolQuotaEntry[] = [];
    const seenGroups = new Set<string>();
    const summaryGroups = [
      ...(dailySummary?.groups ?? []),
      ...(prodSummary?.groups ?? []),
    ];

    for (const grp of summaryGroups) {
      const rawGroup = grp.displayName?.trim();
      if (!rawGroup || !Array.isArray(grp.buckets)) continue;

      // Dynamically filter out any quota group whose listed models are not in fetchAvailableModels
      if (availableDisplayNames.size > 0 && grp.description) {
        const descMatch = grp.description.match(/Models within this group:\s*(.+)$/i);
        if (descMatch) {
          const groupModels = descMatch[1]
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean);
          const hasAnyModel = groupModels.some((gm) =>
            Array.from(availableDisplayNames).some(
              (avail) => avail === gm || avail.startsWith(gm),
            ),
          );
          if (groupModels.length > 0 && !hasAnyModel) continue;
        }
      }
      for (const b of grp.buckets) {
        if (typeof b.remainingFraction !== "number") continue;
        const winLabel = normalizeWindowLabel(b.window || "Quota");
        const key = `${rawGroup} (${winLabel})`;
        if (seenGroups.has(key)) continue;
        seenGroups.add(key);
        const pct = Math.max(0, Math.min(100, Math.round(b.remainingFraction * 100)));
        const rawReset = b.resetTime;
        const resetAt =
          rawReset && rawReset !== "1970-01-01T00:00:00Z" && /^\d{4}-\d{2}-\d{2}T/.test(rawReset)
            ? rawReset
            : null;
        entries.push({
          group: key,
          models: [rawGroup],
          remainingPercent: pct,
          resetAt,
        });
      }
    }

    // Backfill Gemini Models if omitted by retrieveUserQuotaSummary (e.g. on Pro accounts)
    // Do NOT backfill Claude and GPT models so Free accounts only show what they have access to.
    const buckets = prodBuckets?.buckets ?? [];
    const hasGemini = entries.some((e) => e.models.includes("Gemini Models"));
    if (!hasGemini) {
      const gemBuckets = buckets.filter(
        (b) =>
          typeof b.modelId === "string" &&
          b.modelId.startsWith("gemini-") &&
          typeof b.remainingFraction === "number",
      );
      if (gemBuckets.length > 0) {
        const minFrac = Math.min(...gemBuckets.map((b) => b.remainingFraction as number));
        const resetAt =
          gemBuckets.map((b) => b.resetTime).find((r) => r && /^\d{4}-\d{2}-\d{2}T/.test(r)) ?? null;
        entries.unshift({
          group: "Gemini Models (5h)",
          models: ["Gemini Models"],
          remainingPercent: Math.max(0, Math.min(100, Math.round(minFrac * 100))),
          resetAt,
        });
      }
    }

    return { quotas: entries.length > 0 ? entries : null };
  } catch {
    return { quotas: null };
  }
}

async function refreshSingleAccount(acc: PoolAccount, activeAccountId: string): Promise<void> {
  acc.email = readTokenEmailSync(acc.homeDir) ?? acc.email ?? null;
  const direct = await fetchQuotaDirectHttp(acc);
  if (direct.authError) {
    acc.status = "auth_required";
    acc.lastQuotaCheck = new Date().toISOString();
    return;
  }
  if (direct.quotas && direct.quotas.length > 0) {
    // Preserve or fetch Gemini Models (Weekly) via `agy usage` if direct HTTP only had 5h
    const hasGem5h = direct.quotas.some((q) => q.group === "Gemini Models (5h)");
    const hasGemWeekly = direct.quotas.some((q) => q.group === "Gemini Models (Weekly)");
    if (hasGem5h && !hasGemWeekly) {
      const existingWeekly = acc.quotas.find((q) => q.group === "Gemini Models (Weekly)");
      if (existingWeekly) {
        direct.quotas.unshift(existingWeekly);
      } else {
        try {
          const { stdout } = await pexecFile(AGY_BIN, ["usage"], {
            env: { ...process.env, HOME: acc.homeDir, NO_BROWSER: "1" },
            timeout: 15_000,
          });
          const cliWeekly = parseAgyQuotaOutput(stdout).find(
            (q) => q.group === "Gemini Models (Weekly)",
          );
          if (cliWeekly) direct.quotas.unshift(cliWeekly);
        } catch {
          // Best-effort weekly enrichment
        }
      }
    }
    acc.quotas = direct.quotas;
    if (acc.status === "auth_required") {
      acc.status = acc.id === activeAccountId ? "active" : "standby";
    }
    acc.status = evaluateAccountEligibility(acc, acc.id === activeAccountId);
    acc.lastQuotaCheck = new Date().toISOString();
    return;
  }

  // Fallback to `agy usage` CLI if direct HTTP returned empty
  try {
    const { stdout, stderr } = await pexecFile(AGY_BIN, ["usage"], {
      env: { ...process.env, HOME: acc.homeDir, NO_BROWSER: "1" },
      timeout: 15_000,
    });
    const combined = `${stdout}\n${stderr}`;
    if (/please sign in|auth|login|unauthenticated|invalid_grant|expired/i.test(combined)) {
      acc.status = "auth_required";
    } else {
      const parsed = parseAgyQuotaOutput(combined);
      if (parsed.length > 0) acc.quotas = parsed;
      if (acc.status === "auth_required") {
        acc.status = acc.id === activeAccountId ? "active" : "standby";
      }
      acc.status = evaluateAccountEligibility(acc, acc.id === activeAccountId);
    }
    acc.lastQuotaCheck = new Date().toISOString();
  } catch (err) {
    const errObj = err as { message?: string; stdout?: string; stderr?: string };
    const msg = `${errObj?.message ?? String(err)}\n${errObj?.stdout ?? ""}\n${errObj?.stderr ?? ""}`;
    if (/please sign in|auth|login|unauthenticated|invalid_grant|expired/i.test(msg)) {
      acc.status = "auth_required";
    }
    acc.lastQuotaCheck = new Date().toISOString();
  }
}

let refreshInFlight: Promise<PoolState> | null = null;

export async function refreshQuotas(accountId?: string): Promise<PoolState> {
  if (!accountId && refreshInFlight) {
    return refreshInFlight;
  }
  const run = (async () => {
    const state = await readState();
    const targets = accountId
      ? state.accounts.filter((a) => a.id === accountId)
      : state.accounts;
    await Promise.allSettled(
      targets.map((acc) => refreshSingleAccount(acc, state.activeAccountId)),
    );
    await writeStateAtomic(state);
    return state;
  })();

  if (!accountId) {
    refreshInFlight = run;
    try {
      return await run;
    } finally {
      refreshInFlight = null;
    }
  }
  return run;
}

export async function updateAccountConfig(
  accountId: string,
  patch: {
    label?: string;
    priority?: number;
    minQuotaPercent?: number;
    minQuotaByGroup?: Record<string, number>;
  },
): Promise<PoolState> {
  const state = await readState();
  const acc = state.accounts.find((a) => a.id === accountId);
  if (!acc) throw new Error(`Account ${accountId} not found`);
  if (patch.label !== undefined) acc.label = patch.label;
  if (patch.priority !== undefined) acc.priority = patch.priority;
  if (patch.minQuotaPercent !== undefined) acc.minQuotaPercent = patch.minQuotaPercent;
  if (patch.minQuotaByGroup !== undefined) acc.minQuotaByGroup = patch.minQuotaByGroup;
  acc.status = evaluateAccountEligibility(acc, acc.id === state.activeAccountId);
  await writeStateAtomic(state);
  return state;
}

export async function setActiveAccount(accountId: string): Promise<PoolState> {
  const state = await readState();
  const target = state.accounts.find((a) => a.id === accountId);
  if (!target) throw new Error(`Account ${accountId} not found`);
  state.activeAccountId = accountId;
  for (const acc of state.accounts) {
    acc.status = evaluateAccountEligibility(acc, acc.id === accountId);
  }
  await writeStateAtomic(state);
  return state;
}

export async function setPaused(paused: boolean): Promise<PoolState> {
  const state = await readState();
  state.paused = Boolean(paused);
  await writeStateAtomic(state);
  return state;
}

export async function addAccount(
  id: string,
  label: string,
  minQuotaPercent = 15,
): Promise<{ state: PoolState; loginCommand: string }> {
  const cleanId = id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!cleanId) throw new Error("Invalid account id");
  const state = await readState();
  if (state.accounts.some((a) => a.id === cleanId)) {
    throw new Error(`Account ${cleanId} already exists`);
  }
  const homeDir = path.join(POOL_DIR, cleanId);
  await fs.mkdir(homeDir, { recursive: true });
  const maxPriority = state.accounts.reduce((m, a) => Math.max(m, a.priority), 0);
  state.accounts.push({
    id: cleanId,
    label: label || cleanId,
    priority: maxPriority + 1,
    homeDir,
    minQuotaPercent,
    status: "auth_required",
    cooldownUntil: null,
    lastQuotaCheck: null,
    quotas: [],
  });
  await writeStateAtomic(state);
  return {
    state,
    loginCommand: `HOME=${homeDir} ${AGY_BIN} auth login`,
  };
}

export async function startOAuth(accountId: string): Promise<{ authUrl: string }> {
  const state = await readState();
  const acc = state.accounts.find((a) => a.id === accountId);
  if (!acc) throw new Error(`Account ${accountId} not found`);

  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
  const oauthState = crypto.randomBytes(16).toString("base64url");

  pendingOAuth.set(accountId, { codeVerifier, state: oauthState, createdAt: Date.now() });

  const params = new URLSearchParams({
    access_type: "offline",
    client_id: ANTIGRAVITY_OAUTH_CLIENT_ID,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
    prompt: "consent",
    redirect_uri: ANTIGRAVITY_OAUTH_REDIRECT_URI,
    response_type: "code",
    scope: ANTIGRAVITY_OAUTH_SCOPES,
    state: oauthState,
  });

  return {
    authUrl: `https://accounts.google.com/o/oauth2/auth?${params.toString()}`,
  };
}

export async function submitOAuthCode(accountId: string, rawInput: string): Promise<PoolState> {
  const session = pendingOAuth.get(accountId);
  if (!session || Date.now() - session.createdAt > 10 * 60 * 1000) {
    pendingOAuth.delete(accountId);
    throw new Error("OAuth session expired. Please restart sign-in.");
  }

  let code = rawInput.trim();
  if (code.includes("code=")) {
    try {
      const u = new URL(code.startsWith("http") ? code : `https://dummy.local/?${code}`);
      code = u.searchParams.get("code") || code;
    } catch {
      const m = code.match(/code=([^&\s]+)/);
      if (m) code = decodeURIComponent(m[1]);
    }
  }
  if (!code) throw new Error("Authorization code is empty.");

  const state = await readState();
  const acc = state.accounts.find((a) => a.id === accountId);
  if (!acc) throw new Error(`Account ${accountId} not found`);

  const resp = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: ANTIGRAVITY_OAUTH_CLIENT_ID,
      client_secret: ANTIGRAVITY_OAUTH_CLIENT_SECRET,
      redirect_uri: ANTIGRAVITY_OAUTH_REDIRECT_URI,
      code_verifier: session.codeVerifier,
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`OAuth token exchange failed (${resp.status}): ${errText}`);
  }

  const data = (await resp.json()) as {
    access_token: string;
    token_type?: string;
    refresh_token?: string;
    expires_in?: number;
    id_token?: string;
  };

  pendingOAuth.delete(accountId);

  const expiresIn = typeof data.expires_in === "number" ? data.expires_in : 3599;
  const expiry = new Date(Date.now() + expiresIn * 1000).toISOString();
  const email = decodeJwtEmail(data.id_token) ?? "";

  const tokenPayload = {
    token: {
      access_token: data.access_token,
      token_type: data.token_type || "Bearer",
      refresh_token: data.refresh_token || "",
      expiry,
      expires_in: expiresIn,
    },
    auth_method: "consumer",
    id_token_email: email,
  };

  const tokenPath = getTokenFilePath(acc.homeDir);
  await fs.mkdir(path.dirname(tokenPath), { recursive: true });
  await fs.writeFile(tokenPath, JSON.stringify(tokenPayload, null, 2), { mode: 0o600 });

  acc.email = email || acc.email || null;
  acc.status = acc.id === state.activeAccountId ? "active" : "standby";
  await writeStateAtomic(state);

  return refreshQuotas(accountId);
}

export async function disconnectAccount(accountId: string): Promise<PoolState> {
  const state = await readState();
  const acc = state.accounts.find((a) => a.id === accountId);
  if (!acc) throw new Error(`Account ${accountId} not found`);

  await fs.rm(getTokenFilePath(acc.homeDir), { force: true }).catch(() => {});
  acc.status = "auth_required";
  acc.quotas = [];
  acc.email = null;
  acc.lastQuotaCheck = null;

  if (state.activeAccountId === accountId) {
    const nextHealthy = state.accounts.find(
      (a) => a.id !== accountId && a.status !== "auth_required" && a.status !== "cooldown",
    );
    if (nextHealthy) {
      state.activeAccountId = nextHealthy.id;
      nextHealthy.status = "active";
    }
  }

  await writeStateAtomic(state);
  return state;
}

export async function removeAccount(id: string): Promise<PoolState> {
  const state = await readState();
  const target = state.accounts.find((a) => a.id === id);
  state.accounts = state.accounts.filter((a) => a.id !== id);
  if (state.activeAccountId === id && state.accounts.length > 0) {
    state.activeAccountId = state.accounts[0].id;
    if (state.accounts[0].status === "standby") state.accounts[0].status = "active";
  }
  await writeStateAtomic(state);
  if (target?.homeDir && target.homeDir.startsWith(POOL_DIR)) {
    await fs.rm(target.homeDir, { recursive: true, force: true }).catch(() => {});
  }
  return state;
}

// Fast background quota sync every 30 seconds via direct CloudCode HTTP API
let refreshTimer: ReturnType<typeof setInterval> | null = null;
export function startBackgroundQuotaSync(): void {
  if (refreshTimer) return;
  refreshTimer = setInterval(async () => {
    try {
      await refreshQuotas();
    } catch {
      // Ignore background errors
    }
  }, 30_000);
}

export const rpcHandlers = {
  getState,
  listModels,
  refreshQuotas,
  updateAccountConfig,
  setActiveAccount,
  setPaused,
  addAccount,
  removeAccount,
};

const plugin = definePlugin({
  async setup(ctx) {
    ctx.data.register("getState", async () => getState());
    ctx.data.register("listModels", async () => listModels());
    ctx.actions.register("refreshQuotas", async (params) =>
      refreshQuotas(typeof params?.accountId === "string" ? params.accountId : undefined),
    );
    ctx.actions.register("updateAccountConfig", async (params) =>
      updateAccountConfig(String(params?.accountId ?? ""), params as Record<string, unknown>),
    );
    ctx.actions.register("setActiveAccount", async (params) =>
      setActiveAccount(String(params?.accountId ?? "")),
    );
    ctx.actions.register("setPaused", async (params) => setPaused(Boolean(params?.paused)));
    ctx.actions.register("addAccount", async (params) =>
      addAccount(
        String(params?.id ?? ""),
        String(params?.label ?? ""),
        typeof params?.minQuotaPercent === "number" ? params.minQuotaPercent : 15,
      ),
    );
    ctx.actions.register("removeAccount", async (params) =>
      removeAccount(String(params?.id ?? "")),
    );
    ctx.actions.register("disconnectAccount", async (params) =>
      disconnectAccount(String(params?.accountId ?? "")),
    );
    ctx.actions.register("startOAuth", async (params) =>
      startOAuth(String(params?.accountId ?? "")),
    );
    ctx.actions.register("submitOAuthCode", async (params) =>
      submitOAuthCode(String(params?.accountId ?? ""), String(params?.code ?? "")),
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
