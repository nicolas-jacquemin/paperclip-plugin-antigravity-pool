import { z } from "zod";
export const DEFAULT_AGENT_OBSERVABILITY_CAPTURE = {
    userPrompts: true,
    assistantResponses: true,
    toolDetails: true,
    toolContent: true,
};
export const agentObservabilityCaptureSchema = z.strictObject({
    userPrompts: z.boolean(), assistantResponses: z.boolean(),
    toolDetails: z.boolean(), toolContent: z.boolean(),
});
export function normalizeOtlpBaseUrl(value) {
    const url = new URL(value);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
        throw new Error("Use an HTTP or HTTPS base URL without credentials, query, or fragment.");
    }
    url.pathname = url.pathname.replace(/\/+$/, "");
    if (/\/v1\/(?:logs|traces|metrics)$/i.test(url.pathname)) {
        throw new Error("Enter the OTLP base URL, without /v1/logs or /v1/traces.");
    }
    return url.toString().replace(/\/+$/, "");
}
const baseUrl = z.string().max(2048).transform((value, ctx) => {
    try {
        return normalizeOtlpBaseUrl(value);
    }
    catch {
        ctx.addIssue({ code: "custom", message: "Enter an HTTP or HTTPS OTLP base URL without credentials, query, fragment, or signal path." });
        return z.NEVER;
    }
});
export const agentObservabilityDestinationSchema = z.discriminatedUnion("provider", [
    z.strictObject({ provider: z.literal("braintrust"), projectId: z.string().uuid() }),
    z.strictObject({ provider: z.literal("otlp"), endpointBaseUrl: baseUrl }),
]);
/** Saved custom credentials belong to their HTTP origin, including scheme and port. */
export function isSameOtlpOrigin(previous, next) {
    if (previous.provider !== "otlp" || next.provider !== "otlp")
        return false;
    try {
        return new URL(previous.endpointBaseUrl).origin === new URL(next.endpointBaseUrl).origin;
    }
    catch {
        return false;
    }
}
const forbiddenHeaders = new Set(["host", "content-length", "content-type", "connection", "transfer-encoding", "accept", "accept-encoding"]);
const headerName = z.string().min(1).max(128).regex(/^[!#$%&'*+.^_`|~0-9A-Za-z-]+$/)
    .transform(value => value.toLowerCase()).refine(value => !forbiddenHeaders.has(value), "This header is managed by the transport.");
const headerValue = z.string().min(1).refine(value => !/[\x00-\x1f\x7f-\x9f]/.test(value), "Header values cannot contain control characters.")
    .refine(value => { try {
    encodeURIComponent(value);
    return true;
}
catch {
    return false;
} }, "Header values must contain valid Unicode.")
    .refine(value => new TextEncoder().encode(value).length <= 4096, "Header values must be at most 4096 bytes.")
    .refine(value => !/^(?:\*{3,}|•{3,}|<redacted>|\[redacted\])$/i.test(value), "Enter the credential rather than a masked placeholder.");
export const agentObservabilityHeadersSchema = z.array(z.strictObject({ name: headerName, value: headerValue.optional() })).max(16)
    .superRefine((headers, ctx) => {
    if (new Set(headers.map(row => row.name)).size !== headers.length)
        ctx.addIssue({ code: "custom", message: "Header names must be unique." });
    if (headers.reduce((sum, row) => sum + new TextEncoder().encode(row.name + (row.value ?? "")).length, 0) > 16384) {
        ctx.addIssue({ code: "custom", message: "Headers must total at most 16 KiB." });
    }
});
const common = {
    expectedRevision: z.string().uuid().nullable(), enabled: z.boolean(),
    capture: agentObservabilityCaptureSchema.default(DEFAULT_AGENT_OBSERVABILITY_CAPTURE),
};
const keep = z.strictObject({ mode: z.literal("keep") });
export const updateAgentObservabilitySchema = z.union([
    z.strictObject({ ...common,
        destination: z.strictObject({ provider: z.literal("braintrust"), projectId: z.string().uuid() }),
        credentials: z.discriminatedUnion("mode", [keep, z.strictObject({ mode: z.literal("replace"), apiKey: headerValue })]),
    }),
    z.strictObject({ ...common,
        destination: z.strictObject({ provider: z.literal("otlp"), endpointBaseUrl: baseUrl }),
        credentials: z.discriminatedUnion("mode", [keep, z.strictObject({ mode: z.literal("replace"), headers: agentObservabilityHeadersSchema })]),
    }),
]);
export const agentObservabilityRevisionSchema = z.strictObject({ expectedRevision: z.string().uuid() });
export function agentObservabilityStatus(settings) {
    if (!settings)
        return { configured: false, enabled: false, provider: null, credentialsConfigured: false, updatedAt: null, lastTest: null };
    return { configured: true, enabled: settings.enabled, provider: settings.destination.provider,
        credentialsConfigured: settings.credentialsConfigured, updatedAt: settings.updatedAt,
        lastTest: settings.lastTest ? { status: settings.lastTest.status, finishedAt: settings.lastTest.finishedAt } : null };
}
//# sourceMappingURL=agent-observability.js.map