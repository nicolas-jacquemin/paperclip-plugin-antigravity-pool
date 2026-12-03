import { z } from "zod";
export declare const DEFAULT_AGENT_OBSERVABILITY_CAPTURE: {
    readonly userPrompts: true;
    readonly assistantResponses: true;
    readonly toolDetails: true;
    readonly toolContent: true;
};
export declare const agentObservabilityCaptureSchema: z.ZodObject<{
    userPrompts: z.ZodBoolean;
    assistantResponses: z.ZodBoolean;
    toolDetails: z.ZodBoolean;
    toolContent: z.ZodBoolean;
}, z.core.$strict>;
export type AgentObservabilityCapture = z.infer<typeof agentObservabilityCaptureSchema>;
export declare function normalizeOtlpBaseUrl(value: string): string;
export declare const agentObservabilityDestinationSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    provider: z.ZodLiteral<"braintrust">;
    projectId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    provider: z.ZodLiteral<"otlp">;
    endpointBaseUrl: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
}, z.core.$strict>], "provider">;
export type AgentObservabilityDestination = z.infer<typeof agentObservabilityDestinationSchema>;
/** Saved custom credentials belong to their HTTP origin, including scheme and port. */
export declare function isSameOtlpOrigin(previous: AgentObservabilityDestination, next: AgentObservabilityDestination): boolean;
export declare const agentObservabilityHeadersSchema: z.ZodArray<z.ZodObject<{
    name: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    value: z.ZodOptional<z.ZodString>;
}, z.core.$strict>>;
export declare const updateAgentObservabilitySchema: z.ZodUnion<readonly [z.ZodObject<{
    expectedRevision: z.ZodNullable<z.ZodString>;
    enabled: z.ZodBoolean;
    capture: z.ZodDefault<z.ZodObject<{
        userPrompts: z.ZodBoolean;
        assistantResponses: z.ZodBoolean;
        toolDetails: z.ZodBoolean;
        toolContent: z.ZodBoolean;
    }, z.core.$strict>>;
    destination: z.ZodObject<{
        provider: z.ZodLiteral<"braintrust">;
        projectId: z.ZodString;
    }, z.core.$strict>;
    credentials: z.ZodDiscriminatedUnion<[z.ZodObject<{
        mode: z.ZodLiteral<"keep">;
    }, z.core.$strict>, z.ZodObject<{
        mode: z.ZodLiteral<"replace">;
        apiKey: z.ZodString;
    }, z.core.$strict>], "mode">;
}, z.core.$strict>, z.ZodObject<{
    expectedRevision: z.ZodNullable<z.ZodString>;
    enabled: z.ZodBoolean;
    capture: z.ZodDefault<z.ZodObject<{
        userPrompts: z.ZodBoolean;
        assistantResponses: z.ZodBoolean;
        toolDetails: z.ZodBoolean;
        toolContent: z.ZodBoolean;
    }, z.core.$strict>>;
    destination: z.ZodObject<{
        provider: z.ZodLiteral<"otlp">;
        endpointBaseUrl: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
    }, z.core.$strict>;
    credentials: z.ZodDiscriminatedUnion<[z.ZodObject<{
        mode: z.ZodLiteral<"keep">;
    }, z.core.$strict>, z.ZodObject<{
        mode: z.ZodLiteral<"replace">;
        headers: z.ZodArray<z.ZodObject<{
            name: z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>;
            value: z.ZodOptional<z.ZodString>;
        }, z.core.$strict>>;
    }, z.core.$strict>], "mode">;
}, z.core.$strict>]>;
export type UpdateAgentObservabilityRequest = z.infer<typeof updateAgentObservabilitySchema>;
export declare const agentObservabilityRevisionSchema: z.ZodObject<{
    expectedRevision: z.ZodString;
}, z.core.$strict>;
export type OtlpSignalTestResult = {
    status: "accepted" | "rejected" | "failed";
    httpStatus: number | null;
    rejectedRecords: number;
    errorCode: string | null;
    message: string | null;
    durationMs: number;
};
export type AgentObservabilityTestReceipt = {
    revision: string;
    marker: string;
    source: "control_plane";
    startedAt: string;
    finishedAt: string;
    status: "accepted" | "partial" | "failed";
    signals: {
        logs: OtlpSignalTestResult;
        traces: OtlpSignalTestResult;
    };
};
export type AgentObservabilitySettings = {
    companyId: string;
    revision: string;
    enabled: boolean;
    destination: AgentObservabilityDestination;
    capture: AgentObservabilityCapture;
    credentialsConfigured: boolean;
    headerNames: string[];
    updatedAt: string;
    lastTest: AgentObservabilityTestReceipt | null;
};
export type AgentObservabilitySettingsResponse = {
    canManage: boolean;
    settings: AgentObservabilitySettings | null;
};
/**
 * Whether the company exports agent traces, without the destination or any
 * credential. Readable by the company's agents and every member, so an agent
 * can answer from saved settings instead of guessing from its own config.
 */
export type AgentObservabilityStatus = {
    configured: boolean;
    enabled: boolean;
    provider: AgentObservabilityDestination["provider"] | null;
    credentialsConfigured: boolean;
    updatedAt: string | null;
    lastTest: {
        status: AgentObservabilityTestReceipt["status"];
        finishedAt: string;
    } | null;
};
export declare function agentObservabilityStatus(settings: AgentObservabilitySettings | null): AgentObservabilityStatus;
export type AgentObservabilityUnavailableReason = "configuration_invalid" | "credentials_unavailable" | "unsupported_harness" | "unsupported_home_mode";
export type AgentObservabilityErrorCode = "observability_revision_conflict" | "observability_credentials_required" | "observability_header_value_required" | AgentObservabilityUnavailableReason | "timeout" | "network_error" | "receiver_rejected" | "partial_rejection" | "invalid_response";
//# sourceMappingURL=agent-observability.d.ts.map