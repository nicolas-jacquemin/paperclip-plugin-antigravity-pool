import { type PluginEnvironmentResumeErrorDiagnostic } from "./environment-resume-error.js";
/**
 * Diagnostic evidence for a refused `environmentAcquireLease`: the provider's
 * HTTP status or a closed errno code. It crosses the worker RPC boundary as
 * structured error data because a JSON-RPC error carries only a message and a
 * numeric RPC code. Provider text and identifiers never cross. The host uses it
 * only to decide whether a bounded retry is worthwhile; ownership of any
 * provisional allocation stays with the creation-cleanup envelope.
 */
export type PluginEnvironmentAcquireErrorDiagnostic = PluginEnvironmentResumeErrorDiagnostic;
/**
 * Worker side: the RPC error data for a failed acquisition. A creation whose
 * cleanup could not be confirmed keeps its ownership envelope and adds the
 * status of the create call only, never of the compensating lookup or delete.
 */
export declare function environmentAcquireErrorData(error: unknown): unknown;
/** Host side: read and re-validate the provider diagnostic from an RPC error. */
export declare function readEnvironmentAcquireErrorDiagnostic(error: unknown): PluginEnvironmentAcquireErrorDiagnostic | null;
//# sourceMappingURL=environment-acquire-error.d.ts.map