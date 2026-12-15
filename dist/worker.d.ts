export type PoolAccountStatus = "active" | "standby" | "below_threshold" | "cooldown" | "auth_required";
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
export declare function parseAgyQuotaOutput(output: string): PoolQuotaEntry[];
export declare function getPoolState({ companyId }: {
    companyId: string;
}): Promise<PoolState>;
export declare function refreshQuotas({ companyId, accountId, }: {
    companyId: string;
    accountId?: string;
}): Promise<PoolState>;
export declare function updateAccountConfig({ companyId, accountId, label, priority, minQuotaPercent, minQuotaByGroup, }: {
    companyId: string;
    accountId: string;
    label?: string;
    priority?: number;
    minQuotaPercent?: number;
    minQuotaByGroup?: Record<string, number>;
}): Promise<PoolState>;
export declare function setActiveAccount({ companyId, accountId, }: {
    companyId: string;
    accountId: string;
}): Promise<PoolState>;
export declare function clearAccountCooldown({ companyId, accountId, }: {
    companyId: string;
    accountId: string;
}): Promise<PoolState>;
export declare function setPaused({ companyId, paused, }: {
    companyId: string;
    paused: boolean;
}): Promise<PoolState>;
export declare function addAccount({ companyId, id, label, priority, minQuotaPercent, }: {
    companyId: string;
    id: string;
    label?: string;
    priority?: number;
    minQuotaPercent?: number;
}): Promise<{
    state: PoolState;
    authUrl: string;
}>;
export declare function startOAuthFlow({ companyId, accountId, }: {
    companyId: string;
    accountId: string;
}): Promise<{
    authUrl: string;
}>;
export declare function completeOAuthFlow({ companyId, accountId, callbackInput, }: {
    companyId: string;
    accountId: string;
    callbackInput: string;
}): Promise<PoolState>;
export declare function removeAccount({ companyId, accountId, }: {
    companyId: string;
    accountId: string;
}): Promise<PoolState>;
export declare function disconnectAccount({ companyId, accountId, }: {
    companyId: string;
    accountId: string;
}): Promise<PoolState>;
export declare function listModels({ companyId }: {
    companyId: string;
}): Promise<DiscoveredModel[]>;
export declare function startBackgroundQuotaSync(): void;
declare const plugin: import("@paperclipai/plugin-sdk").PaperclipPlugin;
export default plugin;
