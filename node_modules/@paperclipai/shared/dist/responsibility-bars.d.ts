import { z } from "zod";
import { type ResponsibilityHealth, type ResponsibilityMetricDirection } from "./constants.js";
import type { ProposeResponsibilityBarInteraction } from "./types/issue.js";
import { type ResponsibilityMetricDefinition, type ResponsibilityMetricDisplay } from "./responsibility-metrics.js";
/**
 * Bar templates for responsibilities (experimental, `enableResponsibilities`).
 *
 * A responsibility's bar is a sentence plus a metric. The metric follows one
 * template, and each template has its own inputs, its own reading and its own
 * rule for status. Everything a template means lives in this file: add a kind
 * to `RESPONSIBILITY_METRIC_KINDS` and an entry to `RESPONSIBILITY_BAR_TEMPLATES`
 * (TypeScript then points at every switch that must learn it). Status for every
 * template comes from one attainment figure (1 means the bar is met):
 * attainment >= 1 is on track, >= `RESPONSIBILITY_AT_RISK_THRESHOLD` is at
 * risk, anything lower is behind, and no attainment is not measured.
 */
export declare const RESPONSIBILITY_METRIC_KINDS: readonly ["volume", "percentage", "yes_no", "range"];
export type ResponsibilityMetricKind = (typeof RESPONSIBILITY_METRIC_KINDS)[number];
/** The metric inputs a template may use besides the metric name. */
export declare const RESPONSIBILITY_BAR_FIELDS: readonly ["metricUnit", "metricDirection", "metricTarget", "metricLow", "metricHigh"];
export type ResponsibilityBarField = (typeof RESPONSIBILITY_BAR_FIELDS)[number];
/** A bar's metric as status derivation reads it. `name` is trimmed and non-empty. */
export interface ResponsibilityBarMetric {
    kind: ResponsibilityMetricKind;
    name: string;
    unit: string | null;
    /** Volume and percentage only; null for the other templates. */
    direction: ResponsibilityMetricDirection | null;
    /** Volume and percentage only. */
    target: number | null;
    /** Range only: the lowest value that is still inside. */
    low: number | null;
    /** Range only: the highest value that is still inside. */
    high: number | null;
}
export interface ResponsibilityBarTemplate {
    kind: ResponsibilityMetricKind;
    /** Person-facing name: "Volume", "Yes or no". */
    label: string;
    /** One person-facing line on what the template measures. */
    summary: string;
    /** When an agent should pick it. */
    whenItFits: string;
    /** Inputs this template uses besides the metric name; any other input must be empty. */
    fields: readonly ResponsibilityBarField[];
    /** Inputs a complete bar of this template needs (with `standard` and `metricName`). */
    required: readonly ResponsibilityBarField[];
    /** How a reading is reported through `metricCurrent`. */
    readingHelp: string;
    /** A complete example bar, valid against the create and proposal schemas. */
    example: {
        standard: string;
        metricName: string;
        metricUnit?: string;
        metricDirection?: ResponsibilityMetricDirection;
        metricTarget?: number;
        metricLow?: number;
        metricHigh?: number;
        metricCurrent?: number | boolean;
    };
}
export declare const RESPONSIBILITY_BAR_TEMPLATES: Record<ResponsibilityMetricKind, ResponsibilityBarTemplate>;
export declare function isResponsibilityMetricKind(value: unknown): value is ResponsibilityMetricKind;
/**
 * The template a stored row follows. Rows saved before templates existed
 * have no kind: a "%" unit reads as a percentage, anything else as a volume.
 */
export declare function resolveResponsibilityMetricKind(kind: string | null | undefined, unit: string | null | undefined): ResponsibilityMetricKind;
/** Whether a template reads a target with a direction (volume and percentage). */
export declare function responsibilityKindHasTarget(kind: ResponsibilityMetricKind): boolean;
/**
 * Volume and percentage attainment, 1 meaning met. `at_least`: current /
 * target when target > 0 (floored at 0). `at_most`: target / current when
 * both are > 0. Every other case is pass/fail because a ratio would be
 * meaningless (target <= 0, or an `at_most` reading <= 0): 1 when met, else 0.
 */
export declare function directionalAttainment(direction: ResponsibilityMetricDirection, target: number | null, current: number | null): number | null;
/**
 * How far a reading is toward the bar, 1 meaning met, rounded to 4 places; null
 * when there is no reading or the bar is incomplete.
 * - volume and percentage: `directionalAttainment`.
 * - yes_no: 1 for yes, 0 for no (so status is on track or behind, never at risk).
 * - range: 1 inside the bounds; outside, 1 - distance / width, floored at 0. A
 *   reading a quarter of the width outside is exactly the at-risk threshold.
 */
export declare function responsibilityAttainment(metric: ResponsibilityBarMetric, current: number | null): number | null;
/** on_track at >= 1, at_risk at >= `RESPONSIBILITY_AT_RISK_THRESHOLD`, behind below; not_measured without attainment. */
export declare function responsibilityHealthFromAttainment(attainment: number | null): ResponsibilityHealth;
/**
 * A value with its unit: "%" is a suffix ("60%"), any other unit without
 * letters is a prefix ("$1,200"), and a word unit follows with a space ("3
 * days") unless `withWordUnit` is false.
 */
export declare function formatResponsibilityMetricValue(value: number, unit: string | null, withWordUnit?: boolean): string;
/** A reading in plain words: "60%", "$1,200", "3 days", "Yes". */
export declare function formatResponsibilityReading(metric: ResponsibilityBarMetric, value: number): string;
/** What the bar asks for: "At least 90%", "At most 2 days", "Yes", "Between 12 and 24 months". Null when incomplete. */
export declare function responsibilityTargetLabel(metric: ResponsibilityBarMetric): string | null;
/**
 * The deterministic status sentence (no trailing period):
 * - volume at_least: "{current} of {target} {metric}, {pct}% of target"
 *   ("12 of 20 investors contacted, 60% of target"); when the target is <= 0:
 *   "…, target met" / "…, below target".
 * - percentage at_least: "{Metric}: {current}% against a target of at least
 *   {target}%" ("Updates sent on time: 90% against a target of at least 100%").
 * - at_most (volume and percentage): "{Metric}: {current} against a target of
 *   at most {target}" ("Reply time: 3 days against a target of at most 2 days").
 * - yes_no: "{Metric}: yes" / "{Metric}: no, the bar is yes".
 * - range: "{Metric}: {current}, inside the range of {low} to {high}" or
 *   "…, {distance} below/above the range of {low} to {high}".
 * - not measured: "Not measured: no metric is set", "Not measured: {metric}
 *   has no target" (or "has no range"), "Not measured yet: no reading of
 *   {metric} against a target of {target}" (or "against a range of …"), "Not
 *   measured yet: no yes-or-no reading of {metric}".
 * A word unit is left out when the metric name already contains it.
 */
export declare function responsibilityStatusSentence(metric: ResponsibilityBarMetric | null, current: number | null, attainment?: number | null): string;
/**
 * One line on how status is read for this bar, null when it is incomplete:
 * "On track at 90% or more; at risk from 68%", "On track at 2 days or less; at
 * risk up to 2.67 days", "On track when the answer is yes; behind when it is
 * no", "On track between 12 and 24 months; at risk up to 3 months outside it".
 * Percentage thresholds are whole numbers, rounded toward the bar.
 */
export declare function responsibilityStatusRule(metric: ResponsibilityBarMetric): string | null;
/** Metric values are plain finite numbers; the database stores them as numeric. */
export declare const responsibilityMetricValueSchema: z.ZodNumber;
/** A reading: a number, or true/false for a yes-or-no bar. */
export declare const responsibilityMetricReadingSchema: z.ZodUnion<readonly [z.ZodNumber, z.ZodBoolean]>;
export declare const responsibilityMetricUnitSchema: z.ZodString;
export declare const responsibilityMetricNameSchema: z.ZodString;
/** The bar inputs a request may carry. `undefined` means "not sent"; `null` means "empty". */
export interface ResponsibilityBarInput {
    metricKind: ResponsibilityMetricKind;
    metricUnit?: string | null;
    metricDirection?: ResponsibilityMetricDirection | null;
    metricTarget?: number | null;
    metricLow?: number | null;
    metricHigh?: number | null;
    metricCurrent?: number | boolean | null;
}
export interface ResponsibilityBarIssue {
    field: ResponsibilityBarField | "metricCurrent";
    message: string;
}
/** Problems with a reading for a template; null when it is acceptable. Null readings are always acceptable. */
export declare function responsibilityReadingIssue(kind: ResponsibilityMetricKind, value: number | boolean | null | undefined): string | null;
/** A reading as stored: yes is 1 and no is 0. */
export declare function normalizeResponsibilityReading(value: number | boolean): number;
export declare function normalizeResponsibilityReading(value: number | boolean | null): number | null;
/**
 * Field problems for a bar of `metricKind`: inputs the template does not use,
 * values outside its rules, and (with `complete`) inputs it requires.
 */
export declare function responsibilityBarIssues(input: ResponsibilityBarInput, options: {
    complete: boolean;
}): ResponsibilityBarIssue[];
/** A stored row's bar inputs, as completeness checks read them. */
export interface ResponsibilityBarRow {
    standard: string | null;
    metricName: string | null;
    metricKind?: string | null;
    metricUnit?: string | null;
    metricTarget?: number | string | null;
    metricLow?: number | string | null;
    metricHigh?: number | string | null;
    metricCurrent?: number | string | null;
}
/**
 * Whether a row carries any part of a metric: what is measured, a target, a
 * bound or a reading. The template, unit and direction alone do not count:
 * they can linger on a row whose metric was never set.
 */
export declare function responsibilityHasMetric(row: Omit<ResponsibilityBarRow, "standard">): boolean;
/**
 * The bar fields, by API name, a responsibility needs before it can be active.
 *
 * With `barOptional` (a person confirming or keeping their own
 * responsibility), a row with no metric at all needs nothing: it is active
 * and reads as not measured until its bar is set. A row with any part of a
 * metric still needs the whole bar, so a half-filled metric is never active.
 */
export declare function responsibilityBarMissingForActive(row: ResponsibilityBarRow, options?: {
    barOptional?: boolean;
}): string[];
/** The bar as a proposal carries it, normalized for its template (unused inputs are null). */
export interface ResponsibilityBarProposalBar {
    standard: string;
    metricKind: ResponsibilityMetricKind;
    metricName: string;
    metricUnit: string | null;
    metricDirection: ResponsibilityMetricDirection | null;
    metricTarget: number | null;
    metricLow: number | null;
    metricHigh: number | null;
}
export interface ProposeResponsibilityBarPayload {
    version: 1;
    responsibilityId: string;
    /** The responsibility's title when the proposal was made. */
    responsibilityTitle: string;
    bar: ResponsibilityBarProposalBar;
    /** A reading the agent counted from real evidence; null when it has none. Yes is 1 and no is 0. */
    metricCurrent: number | null;
    /** How the agent got the reading; set whenever `metricCurrent` is. */
    currentEvidence: string | null;
    /** The agent's one plain sentence to the person. */
    message: string | null;
    /** Server-derived plain words, so the card always matches what accepting applies. */
    templateLabel: string;
    targetLabel: string;
    readingLabel: string | null;
    statusRule: string;
    /** The status this bar would show with the proposed reading; null without one. */
    preview: {
        health: ResponsibilityHealth;
        statusSentence: string;
    } | null;
    /**
     * How the primary metric is drawn; null (or absent, on proposals made
     * before metric sets) leaves it to the default rule.
     */
    primaryDisplay?: ResponsibilityMetricDisplay | null;
    /**
     * The supporting metrics (at most `RESPONSIBILITY_SUPPORTING_METRIC_LIMIT`),
     * normalized. Accepting replaces the responsibility's supporting metrics
     * with these. Null (or absent) leaves its metric set as it is.
     */
    metrics?: ResponsibilityMetricDefinition[] | null;
}
/**
 * `replaced`: a newer proposal took its place. `issue_closed`: the conversation
 * was cancelled. `withdrawn` and `addressee_deleted` are the administrative
 * outcomes every conversation card can reach.
 */
export declare const PROPOSE_RESPONSIBILITY_BAR_OUTCOMES: readonly ["accepted", "declined", "replaced", "issue_closed", "withdrawn", "addressee_deleted"];
export type ProposeResponsibilityBarOutcome = (typeof PROPOSE_RESPONSIBILITY_BAR_OUTCOMES)[number];
export interface ProposeResponsibilityBarResult {
    version: 1;
    outcome: ProposeResponsibilityBarOutcome;
    reason?: string | null;
    /** For `replaced`: the proposal that took its place. */
    replacedByInteractionId?: string | null;
    /** For `accepted`: the responsibility the bar was applied to. */
    responsibilityId?: string | null;
    /** For `accepted`: titles of the supporting metrics the person dropped before accepting. */
    droppedMetrics?: string[] | null;
}
/** Body an agent sends to propose a bar from its bar conversation. It picks the template. */
export declare const createResponsibilityBarProposalSchema: z.ZodObject<{
    standard: z.ZodString;
    metricKind: z.ZodEnum<{
        percentage: "percentage";
        range: "range";
        volume: "volume";
        yes_no: "yes_no";
    }>;
    metricName: z.ZodString;
    metricUnit: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    metricDirection: z.ZodNullable<z.ZodOptional<z.ZodEnum<{
        at_least: "at_least";
        at_most: "at_most";
    }>>>;
    metricTarget: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricLow: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricHigh: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricCurrent: z.ZodNullable<z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodBoolean]>>>;
    currentEvidence: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    message: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    primaryDisplay: z.ZodNullable<z.ZodOptional<z.ZodEnum<{
        bar: "bar";
        line: "line";
        number: "number";
        percent: "percent";
    }>>>;
    metrics: z.ZodOptional<z.ZodArray<z.ZodObject<{
        title: z.ZodString;
        description: z.ZodString;
        display: z.ZodEnum<{
            bar: "bar";
            line: "line";
            number: "number";
            percent: "percent";
        }>;
        unit: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        target: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
        direction: z.ZodNullable<z.ZodOptional<z.ZodEnum<{
            at_least: "at_least";
            at_most: "at_most";
        }>>>;
        readings: z.ZodOptional<z.ZodArray<z.ZodObject<{
            value: z.ZodNumber;
            recordedAt: z.ZodString;
        }, z.core.$strict>>>;
        readingsEvidence: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    }, z.core.$strict>>>;
}, z.core.$strict>;
export type CreateResponsibilityBarProposal = z.infer<typeof createResponsibilityBarProposalSchema>;
/**
 * Accepting a proposed bar. `keepMetrics` lists the supporting metrics to
 * apply, by their index in the proposal's `metrics`; the rest are dropped.
 * Leave it out to apply every one. The bar's own metric is always applied.
 */
export declare const acceptResponsibilityBarProposalSchema: z.ZodObject<{
    keepMetrics: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
}, z.core.$strict>;
export type AcceptResponsibilityBarProposal = z.infer<typeof acceptResponsibilityBarProposalSchema>;
export declare const declineResponsibilityBarProposalSchema: z.ZodObject<{}, z.core.$strict>;
export type DeclineResponsibilityBarProposal = z.infer<typeof declineResponsibilityBarProposalSchema>;
/** Start (or reopen) the conversation about a responsibility's bar. Omit agentId for the default agent. */
export declare const startResponsibilityBarConversationSchema: z.ZodObject<{
    agentId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type StartResponsibilityBarConversation = z.infer<typeof startResponsibilityBarConversationSchema>;
export declare const proposeResponsibilityBarPayloadSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    responsibilityId: z.ZodString;
    responsibilityTitle: z.ZodString;
    bar: z.ZodObject<{
        standard: z.ZodString;
        metricKind: z.ZodEnum<{
            percentage: "percentage";
            range: "range";
            volume: "volume";
            yes_no: "yes_no";
        }>;
        metricName: z.ZodString;
        metricUnit: z.ZodNullable<z.ZodString>;
        metricDirection: z.ZodNullable<z.ZodEnum<{
            at_least: "at_least";
            at_most: "at_most";
        }>>;
        metricTarget: z.ZodNullable<z.ZodNumber>;
        metricLow: z.ZodNullable<z.ZodNumber>;
        metricHigh: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strip>;
    metricCurrent: z.ZodNullable<z.ZodNumber>;
    currentEvidence: z.ZodNullable<z.ZodString>;
    message: z.ZodNullable<z.ZodString>;
    templateLabel: z.ZodString;
    targetLabel: z.ZodString;
    readingLabel: z.ZodNullable<z.ZodString>;
    statusRule: z.ZodString;
    preview: z.ZodNullable<z.ZodObject<{
        health: z.ZodEnum<{
            at_risk: "at_risk";
            behind: "behind";
            not_measured: "not_measured";
            on_track: "on_track";
        }>;
        statusSentence: z.ZodString;
    }, z.core.$strip>>;
    primaryDisplay: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        bar: "bar";
        line: "line";
        number: "number";
        percent: "percent";
    }>>>;
    metrics: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodObject<{
        title: z.ZodString;
        description: z.ZodString;
        display: z.ZodEnum<{
            bar: "bar";
            line: "line";
            number: "number";
            percent: "percent";
        }>;
        unit: z.ZodNullable<z.ZodString>;
        target: z.ZodNullable<z.ZodNumber>;
        direction: z.ZodNullable<z.ZodEnum<{
            at_least: "at_least";
            at_most: "at_most";
        }>>;
        readings: z.ZodArray<z.ZodObject<{
            value: z.ZodNumber;
            recordedAt: z.ZodString;
        }, z.core.$strip>>;
        readingsEvidence: z.ZodNullable<z.ZodString>;
    }, z.core.$strip>>>>;
}, z.core.$strip>;
export declare const proposeResponsibilityBarResultSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    outcome: z.ZodEnum<{
        accepted: "accepted";
        addressee_deleted: "addressee_deleted";
        declined: "declined";
        issue_closed: "issue_closed";
        replaced: "replaced";
        withdrawn: "withdrawn";
    }>;
    reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    replacedByInteractionId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    responsibilityId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    droppedMetrics: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodString>>>;
}, z.core.$strip>;
/** The metric of a normalized proposal bar, as status derivation reads it. */
export declare function responsibilityBarMetricFromProposal(bar: ResponsibilityBarProposalBar): ResponsibilityBarMetric;
/**
 * Normalize a bar for its template: unused inputs become null, a percentage's
 * unit is "%", and volume and percentage default to `at_least`. The input must
 * already pass `responsibilityBarIssues`.
 */
export declare function normalizeResponsibilityBar(input: {
    standard: string;
    metricKind: ResponsibilityMetricKind;
    metricName: string;
    metricUnit?: string | null;
    metricDirection?: ResponsibilityMetricDirection | null;
    metricTarget?: number | null;
    metricLow?: number | null;
    metricHigh?: number | null;
}): ResponsibilityBarProposalBar;
/** Where a responsibility's bar conversation stands. */
export declare const RESPONSIBILITY_BAR_CONVERSATION_STATES: readonly ["none", "discussing", "proposal_waiting", "settled"];
export type ResponsibilityBarConversationState = (typeof RESPONSIBILITY_BAR_CONVERSATION_STATES)[number];
/** `GET /api/responsibilities/:id/bar-conversation`. */
export interface ResponsibilityBarConversation {
    responsibilityId: string;
    /**
     * `proposal_waiting`: a proposed bar waits for the person. `discussing`: the
     * conversation is open with no proposal waiting. `settled`: the latest
     * conversation is finished, or its latest proposal was accepted. `none`:
     * there has been no conversation.
     */
    state: ResponsibilityBarConversationState;
    /** The agent a new conversation would be held with; null when no agent in the company can hold one. */
    defaultAgentId: string | null;
    /** The latest conversation that was not cancelled. */
    conversation: {
        issueId: string;
        identifier: string | null;
        title: string;
        status: string;
        agentId: string | null;
        createdAt: Date;
    } | null;
    /** The pending proposal, if any (at most one is pending at a time). */
    proposal: ProposeResponsibilityBarInteraction | null;
}
//# sourceMappingURL=responsibility-bars.d.ts.map