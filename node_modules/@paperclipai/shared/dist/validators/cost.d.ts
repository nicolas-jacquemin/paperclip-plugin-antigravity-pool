import { z } from "zod";
export declare const createCostEventSchema: z.ZodPipe<z.ZodObject<{
    idempotencyKey: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    agentId: z.ZodString;
    issueId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    projectId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    goalId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    heartbeatRunId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    billingCode: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    provider: z.ZodString;
    biller: z.ZodOptional<z.ZodString>;
    billingType: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        credits: "credits";
        fixed: "fixed";
        metered_api: "metered_api";
        subscription_included: "subscription_included";
        subscription_overage: "subscription_overage";
        unknown: "unknown";
    }>>>;
    costStatus: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        estimated: "estimated";
        reported: "reported";
        unpriced: "unpriced";
    }>>>;
    model: z.ZodString;
    inputTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    cachedInputTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    outputTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    costCents: z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>;
    providerRequestId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    pricingProvenance: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        source: z.ZodDefault<z.ZodEnum<{
            operator: "operator";
            provider_invoice: "provider_invoice";
            provider_reported: "provider_reported";
            rate_card: "rate_card";
            unknown: "unknown";
        }>>;
        version: z.ZodOptional<z.ZodString>;
        evidence: z.ZodOptional<z.ZodString>;
        inputCentsPerMillion: z.ZodOptional<z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>>;
        cachedInputCentsPerMillion: z.ZodOptional<z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>>;
        outputCentsPerMillion: z.ZodOptional<z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>>;
        cacheWriteCentsPerMillion: z.ZodOptional<z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>>;
        serviceTier: z.ZodOptional<z.ZodString>;
        contextTier: z.ZodOptional<z.ZodEnum<{
            long: "long";
            short: "short";
        }>>;
    }, z.core.$strip>>>;
    occurredAt: z.ZodString;
}, z.core.$strip>, z.ZodTransform<{
    idempotencyKey?: string | null | undefined;
    agentId: string;
    issueId?: string | null | undefined;
    projectId?: string | null | undefined;
    goalId?: string | null | undefined;
    heartbeatRunId?: string | null | undefined;
    billingCode?: string | null | undefined;
    provider: string;
    billingType: "credits" | "fixed" | "metered_api" | "subscription_included" | "subscription_overage" | "unknown";
    costStatus: "estimated" | "reported" | "unpriced";
    model: string;
    inputTokens: number;
    cachedInputTokens: number;
    outputTokens: number;
    costCents: string;
    providerRequestId?: string | null | undefined;
    pricingProvenance?: {
        source: "operator" | "provider_invoice" | "provider_reported" | "rate_card" | "unknown";
        version?: string | undefined;
        evidence?: string | undefined;
        inputCentsPerMillion?: string | undefined;
        cachedInputCentsPerMillion?: string | undefined;
        outputCentsPerMillion?: string | undefined;
        cacheWriteCentsPerMillion?: string | undefined;
        serviceTier?: string | undefined;
        contextTier?: "long" | "short" | undefined;
    } | null | undefined;
    occurredAt: string;
    biller: string;
}, {
    idempotencyKey?: string | null | undefined;
    agentId: string;
    issueId?: string | null | undefined;
    projectId?: string | null | undefined;
    goalId?: string | null | undefined;
    heartbeatRunId?: string | null | undefined;
    billingCode?: string | null | undefined;
    provider: string;
    biller?: string | undefined;
    billingType: "credits" | "fixed" | "metered_api" | "subscription_included" | "subscription_overage" | "unknown";
    costStatus: "estimated" | "reported" | "unpriced";
    model: string;
    inputTokens: number;
    cachedInputTokens: number;
    outputTokens: number;
    costCents: string;
    providerRequestId?: string | null | undefined;
    pricingProvenance?: {
        source: "operator" | "provider_invoice" | "provider_reported" | "rate_card" | "unknown";
        version?: string | undefined;
        evidence?: string | undefined;
        inputCentsPerMillion?: string | undefined;
        cachedInputCentsPerMillion?: string | undefined;
        outputCentsPerMillion?: string | undefined;
        cacheWriteCentsPerMillion?: string | undefined;
        serviceTier?: string | undefined;
        contextTier?: "long" | "short" | undefined;
    } | null | undefined;
    occurredAt: string;
}>>;
/** Internal service receipts; the public reporting endpoint retains its required agent. */
export declare const createServiceCostEventSchema: z.ZodPipe<z.ZodObject<{
    idempotencyKey: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    issueId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    projectId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    goalId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    heartbeatRunId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    billingCode: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    provider: z.ZodString;
    biller: z.ZodOptional<z.ZodString>;
    billingType: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        credits: "credits";
        fixed: "fixed";
        metered_api: "metered_api";
        subscription_included: "subscription_included";
        subscription_overage: "subscription_overage";
        unknown: "unknown";
    }>>>;
    costStatus: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        estimated: "estimated";
        reported: "reported";
        unpriced: "unpriced";
    }>>>;
    model: z.ZodString;
    inputTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    cachedInputTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    outputTokens: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
    costCents: z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>;
    providerRequestId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    pricingProvenance: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        source: z.ZodDefault<z.ZodEnum<{
            operator: "operator";
            provider_invoice: "provider_invoice";
            provider_reported: "provider_reported";
            rate_card: "rate_card";
            unknown: "unknown";
        }>>;
        version: z.ZodOptional<z.ZodString>;
        evidence: z.ZodOptional<z.ZodString>;
        inputCentsPerMillion: z.ZodOptional<z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>>;
        cachedInputCentsPerMillion: z.ZodOptional<z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>>;
        outputCentsPerMillion: z.ZodOptional<z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>>;
        cacheWriteCentsPerMillion: z.ZodOptional<z.ZodPipe<z.ZodUnion<readonly [z.ZodString, z.ZodNumber]>, z.ZodTransform<string, string | number>>>;
        serviceTier: z.ZodOptional<z.ZodString>;
        contextTier: z.ZodOptional<z.ZodEnum<{
            long: "long";
            short: "short";
        }>>;
    }, z.core.$strip>>>;
    occurredAt: z.ZodString;
    agentId: z.ZodNullable<z.ZodString>;
    usageKind: z.ZodEnum<{
        decision: "decision";
        fast_response: "fast_response";
        prompt_injection: "prompt_injection";
        responsibility_summary: "responsibility_summary";
    }>;
    responsibleUserId: z.ZodNullable<z.ZodString>;
}, z.core.$strip>, z.ZodTransform<{
    idempotencyKey?: string | null | undefined;
    issueId?: string | null | undefined;
    projectId?: string | null | undefined;
    goalId?: string | null | undefined;
    heartbeatRunId?: string | null | undefined;
    billingCode?: string | null | undefined;
    provider: string;
    billingType: "credits" | "fixed" | "metered_api" | "subscription_included" | "subscription_overage" | "unknown";
    costStatus: "estimated" | "reported" | "unpriced";
    model: string;
    inputTokens: number;
    cachedInputTokens: number;
    outputTokens: number;
    costCents: string;
    providerRequestId?: string | null | undefined;
    pricingProvenance?: {
        source: "operator" | "provider_invoice" | "provider_reported" | "rate_card" | "unknown";
        version?: string | undefined;
        evidence?: string | undefined;
        inputCentsPerMillion?: string | undefined;
        cachedInputCentsPerMillion?: string | undefined;
        outputCentsPerMillion?: string | undefined;
        cacheWriteCentsPerMillion?: string | undefined;
        serviceTier?: string | undefined;
        contextTier?: "long" | "short" | undefined;
    } | null | undefined;
    occurredAt: string;
    agentId: string | null;
    usageKind: "decision" | "fast_response" | "prompt_injection" | "responsibility_summary";
    responsibleUserId: string | null;
    biller: string;
}, {
    idempotencyKey?: string | null | undefined;
    issueId?: string | null | undefined;
    projectId?: string | null | undefined;
    goalId?: string | null | undefined;
    heartbeatRunId?: string | null | undefined;
    billingCode?: string | null | undefined;
    provider: string;
    biller?: string | undefined;
    billingType: "credits" | "fixed" | "metered_api" | "subscription_included" | "subscription_overage" | "unknown";
    costStatus: "estimated" | "reported" | "unpriced";
    model: string;
    inputTokens: number;
    cachedInputTokens: number;
    outputTokens: number;
    costCents: string;
    providerRequestId?: string | null | undefined;
    pricingProvenance?: {
        source: "operator" | "provider_invoice" | "provider_reported" | "rate_card" | "unknown";
        version?: string | undefined;
        evidence?: string | undefined;
        inputCentsPerMillion?: string | undefined;
        cachedInputCentsPerMillion?: string | undefined;
        outputCentsPerMillion?: string | undefined;
        cacheWriteCentsPerMillion?: string | undefined;
        serviceTier?: string | undefined;
        contextTier?: "long" | "short" | undefined;
    } | null | undefined;
    occurredAt: string;
    agentId: string | null;
    usageKind: "decision" | "fast_response" | "prompt_injection" | "responsibility_summary";
    responsibleUserId: string | null;
}>>;
export type CreateCostEvent = z.input<typeof createCostEventSchema>;
export declare const updateBudgetSchema: z.ZodObject<{
    budgetMonthlyCents: z.ZodNumber;
}, z.core.$strip>;
export type UpdateBudget = z.infer<typeof updateBudgetSchema>;
//# sourceMappingURL=cost.d.ts.map