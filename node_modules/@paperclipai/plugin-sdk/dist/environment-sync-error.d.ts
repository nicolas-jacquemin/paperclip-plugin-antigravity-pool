/** Diagnostic evidence only. Never use this envelope to authorize cleanup or retry. */
export interface PluginEnvironmentSyncErrorDiagnostic {
    errorCode: string;
    httpStatus?: number;
    exitCode?: number;
    transferStep?: EnvironmentSyncTransferStep;
    transferFailureKind?: EnvironmentSyncTransferFailureKind;
}
declare const TRANSFER_STEPS: Set<"archive_create" | "archive_download" | "archive_extract" | "archive_validate" | "file_download" | "file_finalize" | "sandbox_access" | "sandbox_guard">;
export type EnvironmentSyncTransferStep = typeof TRANSFER_STEPS extends Set<infer T> ? T : never;
declare const TRANSFER_FAILURE_KINDS: Set<"command_failed" | "download_failed" | "download_missing" | "listing_byte_limit" | "listing_entry_limit" | "listing_line_limit" | "listing_stderr_limit" | "listing_timeout" | "unsafe_archive">;
export type EnvironmentSyncTransferFailureKind = typeof TRANSFER_FAILURE_KINDS extends Set<infer T> ? T : never;
/** Scope evidence to one outbound RPC, including its error serialization. */
export declare function withEnvironmentSyncErrorCapture<T>(operation: () => Promise<T>): Promise<T>;
/** Producer-owned evidence only; never mutate, wrap, or retain a raw cause. */
export declare function recordEnvironmentSyncError<T>(error: T, diagnostic: Partial<PluginEnvironmentSyncErrorDiagnostic>): T;
/** A nested failing stage wins; a later attempt gets fresh attribution. */
export declare function withEnvironmentSyncTransferStep<T>(step: EnvironmentSyncTransferStep, operation: () => Promise<T>): Promise<T>;
export declare function environmentSyncErrorData(error: unknown): unknown;
/** Retain bounded evidence across an existing wrapper, without adding a raw cause. */
export declare function preserveEnvironmentSyncErrorDiagnostic<T>(wrapper: T, source: unknown): T;
/** Revalidate the worker envelope before adapting it into host-only diagnostics. */
export declare function readEnvironmentSyncErrorDiagnostic(error: unknown): PluginEnvironmentSyncErrorDiagnostic | undefined;
export {};
//# sourceMappingURL=environment-sync-error.d.ts.map