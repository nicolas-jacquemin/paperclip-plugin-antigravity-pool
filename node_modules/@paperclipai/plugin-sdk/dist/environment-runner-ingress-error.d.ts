declare const PHASES: readonly ["sandbox_lookup", "sandbox_start", "sandbox_refresh", "private_preview"];
export interface PluginEnvironmentRunnerIngressFailure {
    phase: typeof PHASES[number];
    httpStatus: number;
}
export declare class PluginEnvironmentRunnerIngressError extends Error {
    readonly failure: PluginEnvironmentRunnerIngressFailure | null;
    constructor(failure: PluginEnvironmentRunnerIngressFailure);
}
export declare function environmentRunnerIngressErrorData(error: unknown): unknown;
export declare function readEnvironmentRunnerIngressFailure(error: unknown): PluginEnvironmentRunnerIngressFailure | null;
export {};
//# sourceMappingURL=environment-runner-ingress-error.d.ts.map