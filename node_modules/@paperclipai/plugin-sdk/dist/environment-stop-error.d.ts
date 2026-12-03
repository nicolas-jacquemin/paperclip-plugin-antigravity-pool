declare const REASONS: readonly ["resource_unrecoverable", "recovery_failed", "recovery_incomplete"];
export type PluginEnvironmentStopFailureReason = typeof REASONS[number];
export interface PluginEnvironmentStopFailure {
    reason: PluginEnvironmentStopFailureReason;
    terminal: boolean;
}
export declare class PluginEnvironmentStopError extends Error {
    readonly failure: PluginEnvironmentStopFailure | null;
    constructor(reason: PluginEnvironmentStopFailureReason);
}
export declare function environmentStopErrorData(error: unknown): unknown;
export declare function readEnvironmentStopFailure(error: unknown): PluginEnvironmentStopFailure | null;
export {};
//# sourceMappingURL=environment-stop-error.d.ts.map