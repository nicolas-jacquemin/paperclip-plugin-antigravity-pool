/**
 * Diagnostic evidence for a refused `environmentResumeLease`. It crosses the
 * worker RPC boundary as structured error data, because the JSON-RPC error
 * carries only a message and a numeric RPC code. Never use it to authorize
 * replacement or cleanup: a refusal does not prove that a sandbox is lost.
 */
export interface PluginEnvironmentResumeErrorDiagnostic {
    httpStatus?: number;
    errorCode?: string;
}
/**
 * Where a retry would go. `first_acquisition` may target a host that was never
 * reached, so a name that does not resolve is not retried. `known_host` resumes
 * an exact lease that this run already reached, so a failed lookup is an outage.
 */
export type EnvironmentRetryScope = "first_acquisition" | "known_host";
/** Whether a provider errno is worth a bounded retry in this scope. */
export declare function isRetryableEnvironmentErrorCode(code: unknown, scope?: EnvironmentRetryScope): boolean;
/** Whether a provider HTTP status is worth a bounded retry. */
export declare function isRetryableEnvironmentHttpStatus(status: unknown): boolean;
/** Shared with the acquisition envelope: the same closed status/errno fields. */
export declare function sanitizeProviderErrorDiagnostic(input: {
    httpStatus?: unknown;
    errorCode?: unknown;
}): PluginEnvironmentResumeErrorDiagnostic | null;
/** Derive the closed status/errno fields from a thrown provider error and its causes. */
export declare function providerErrorDiagnostic(error: unknown): PluginEnvironmentResumeErrorDiagnostic | null;
/** Worker side: derive safe fields from a thrown provider error and its causes. */
export declare function environmentResumeErrorData(error: unknown): {
    schema: string;
    diagnostic: PluginEnvironmentResumeErrorDiagnostic;
} | undefined;
/** Host side: read and re-validate the envelope from an RPC error. */
export declare function readEnvironmentResumeErrorDiagnostic(error: unknown): PluginEnvironmentResumeErrorDiagnostic | null;
//# sourceMappingURL=environment-resume-error.d.ts.map