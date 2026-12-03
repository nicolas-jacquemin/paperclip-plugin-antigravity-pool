/** Diagnostic only. A refusal never authorizes replacement, retry or cleanup. */
export interface PluginEnvironmentTaskErrorDiagnostic {
    httpStatus: 409;
    errorCode: "SESSION_STATE_UNAVAILABLE";
    reason: "unresolved_operation" | "source_state_unverified";
}
/** Worker side: copy only the closed refusal fields, never provider text or identities. */
export declare function environmentTaskErrorData(error: unknown): {
    schema: string;
    diagnostic: PluginEnvironmentTaskErrorDiagnostic;
} | undefined;
/** Host side: validate the envelope again after the worker RPC. */
export declare function readEnvironmentTaskErrorDiagnostic(error: unknown): PluginEnvironmentTaskErrorDiagnostic | null;
export declare const ENVIRONMENT_TASK_ERROR_CODES: readonly ["runner_revision_mismatch"];
export type PluginEnvironmentTaskErrorCode = typeof ENVIRONMENT_TASK_ERROR_CODES[number];
export declare class PluginEnvironmentTaskError extends Error {
    readonly errorCode: PluginEnvironmentTaskErrorCode;
    constructor(errorCode: PluginEnvironmentTaskErrorCode);
}
export declare function environmentTaskErrorCodeData(error: unknown): {
    schema: string;
    errorCode: PluginEnvironmentTaskErrorCode;
} | undefined;
export declare function readEnvironmentTaskErrorCode(error: unknown): PluginEnvironmentTaskErrorCode | null;
//# sourceMappingURL=environment-task-error.d.ts.map