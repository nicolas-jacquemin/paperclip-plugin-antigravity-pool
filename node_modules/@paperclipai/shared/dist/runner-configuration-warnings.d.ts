export interface AgentConfigurationWarning {
    code: "runner_option_ignored" | "protected_environment_variable";
    field: string;
    message: string;
}
export declare function normalizeClaudeRunnerOptions(config: Record<string, unknown>): {
    config: Record<string, unknown>;
    warnings: AgentConfigurationWarning[];
};
//# sourceMappingURL=runner-configuration-warnings.d.ts.map