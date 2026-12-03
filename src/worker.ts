import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { definePlugin, runWorker } from "@paperclipai/plugin-sdk";

const pexecFile = promisify(execFile);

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
          label: "Compte Principal",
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
      : /weekly/i.test(windowLabel)
        ? "Weekly"
        : windowLabel;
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

export async function refreshQuotas(accountId?: string): Promise<PoolState> {
  const state = await readState();
  for (let i = 0; i < state.accounts.length; i++) {
    const acc = state.accounts[i];
    if (accountId && acc.id !== accountId) continue;
    try {
      const { stdout, stderr } = await pexecFile(AGY_BIN, ["usage"], {
        env: { ...process.env, HOME: acc.homeDir, NO_BROWSER: "1" },
        timeout: 15_000,
      });
      const combined = `${stdout}\n${stderr}`;
      if (/auth|login|unauthenticated/i.test(combined)) {
        acc.status = "auth_required";
      } else {
        const parsed = parseAgyQuotaOutput(combined);
        if (parsed.length > 0) acc.quotas = parsed;
        acc.status = evaluateAccountEligibility(acc, acc.id === state.activeAccountId);
      }
      acc.lastQuotaCheck = new Date().toISOString();
    } catch {
      acc.lastQuotaCheck = new Date().toISOString();
    }
  }
  await writeStateAtomic(state);
  return state;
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

export async function removeAccount(id: string): Promise<PoolState> {
  const state = await readState();
  state.accounts = state.accounts.filter((a) => a.id !== id);
  if (state.activeAccountId === id && state.accounts.length > 0) {
    state.activeAccountId = state.accounts[0].id;
  }
  await writeStateAtomic(state);
  return state;
}

// Lightweight 5-minute periodic refresh if a run happened recently (last 30m)
let refreshTimer: ReturnType<typeof setInterval> | null = null;
export function startBackgroundQuotaSync(): void {
  if (refreshTimer) return;
  refreshTimer = setInterval(async () => {
    try {
      const state = await readState();
      if (!state.lastRunAt) return;
      const elapsed = Date.now() - Date.parse(state.lastRunAt);
      if (elapsed <= 30 * 60 * 1000) {
        await refreshQuotas();
      }
    } catch {
      // Ignore background errors
    }
  }, 5 * 60 * 1000);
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
    startBackgroundQuotaSync();
  },
  async onHealth() {
    return { status: "ok" };
  },
});

export default plugin;
runWorker(plugin, import.meta.url);
