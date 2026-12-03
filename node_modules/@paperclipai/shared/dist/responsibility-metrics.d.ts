import { z } from "zod";
import { type ResponsibilityHealth, type ResponsibilityMetricDirection } from "./constants.js";
import type { ResponsibilityMetricKind } from "./responsibility-bars.js";
/**
 * A responsibility's metric set (experimental, `enableResponsibilities`): up
 * to three metrics that track its health, each drawn in the form that suits
 * it. The first is the primary one, the bar's own metric (template, target
 * and reading, which still drive the derived status); its readings are kept
 * as history so it can be charted. The other two are supporting metrics an
 * agent proposes in the bar conversation (or the owner sets), each with a
 * history of readings. A responsibility with no chosen set shows starter
 * metrics computed on read from the work under it (never stored), chosen by
 * `chooseStarterMetrics`.
 */
/**
 * How a metric is drawn: `number` a large number (with its target), `percent`
 * a large percentage with a ring toward its target, `line` its readings over
 * time, `bar` one bar per period (a week).
 */
export declare const RESPONSIBILITY_METRIC_DISPLAYS: readonly ["number", "percent", "line", "bar"];
export type ResponsibilityMetricDisplay = (typeof RESPONSIBILITY_METRIC_DISPLAYS)[number];
/** Person-facing names of the forms, as the proposal card says them. */
export declare const RESPONSIBILITY_METRIC_DISPLAY_LABEL: Record<ResponsibilityMetricDisplay, string>;
/** At most this many metrics on a responsibility: the primary plus supporting ones. */
export declare const RESPONSIBILITY_METRIC_SET_LIMIT = 3;
/** Supporting metrics besides the primary. */
export declare const RESPONSIBILITY_SUPPORTING_METRIC_LIMIT: number;
/** The newest readings the set read returns per metric. */
export declare const RESPONSIBILITY_METRIC_HISTORY_LIMIT = 12;
/** Starting readings a proposal (or the owner) may give a new metric. */
export declare const RESPONSIBILITY_METRIC_STARTING_READINGS_LIMIT = 12;
/** Weeks the "tasks finished per week" starter covers. */
export declare const RESPONSIBILITY_STARTER_WEEKS = 6;
/** The mirror row that carries the primary metric's history sits at this position. */
export declare const RESPONSIBILITY_PRIMARY_METRIC_POSITION = 0;
/** The path segment that names the primary metric in the readings endpoint. */
export declare const RESPONSIBILITY_PRIMARY_METRIC_REF = "primary";
/** Starter metrics, computed on read from what the server knows about the work. */
export declare const RESPONSIBILITY_STARTER_METRIC_KEYS: readonly ["bar_metric", "tasks_finished", "open_tasks", "automation_share"];
export type ResponsibilityStarterMetricKey = (typeof RESPONSIBILITY_STARTER_METRIC_KEYS)[number];
export interface ResponsibilityMetricPoint {
    /** The stored reading's id; null for a computed (starter) point. */
    id: string | null;
    value: number;
    /** ISO time the value was read (for a bar, the start of its period). */
    recordedAt: string;
    recordedByAgentId: string | null;
    recordedByUserId: string | null;
}
/** One metric, ready to draw. */
export interface ResponsibilityMetricView {
    /** Stable key: the stored metric id, `primary`, or `starter:<key>`. */
    key: string;
    /** The stored supporting metric's id (for readings and removal); null for the primary and for starters. */
    id: string | null;
    role: "primary" | "supporting";
    /** Which starter this is; null for a chosen metric. */
    starter: ResponsibilityStarterMetricKey | null;
    title: string;
    /** One line on how it is measured; null when nobody said. */
    description: string | null;
    display: ResponsibilityMetricDisplay;
    /** "%" for a percent; a symbol ("$") or a word ("days"). */
    unit: string | null;
    target: number | null;
    /** With a target: `at_least` when more is better. */
    direction: ResponsibilityMetricDirection | null;
    /** Primary only: the bar's template, so a yes or no reads Yes or No and a range draws its band. */
    kind: ResponsibilityMetricKind | null;
    /** Primary range only. */
    low: number | null;
    high: number | null;
    /** The newest reading, or null before the first. */
    latest: ResponsibilityMetricPoint | null;
    /** Oldest first; at most `RESPONSIBILITY_METRIC_HISTORY_LIMIT`. */
    readings: ResponsibilityMetricPoint[];
    /** For a bar: what each reading covers. */
    period: "week" | null;
    /** True when the newest reading is older than `RESPONSIBILITY_METRIC_STALE_DAYS`. */
    stale: boolean;
    /** A short secondary fact beside the value ("2 blocked"); null when none. */
    note: string | null;
    /** Primary only: the bar's derived status, for the status hue. */
    health: ResponsibilityHealth | null;
}
/** `GET /api/responsibilities/:id/metrics`. */
export interface ResponsibilityMetricSet {
    responsibilityId: string;
    /** `chosen`: an agent proposed it and the person accepted, or the owner set it. `starter`: computed from the work. */
    source: "chosen" | "starter";
    /** Who chose it; null for starters. */
    chosenBy: {
        agentId: string | null;
        userId: string | null;
    } | null;
    /** At most `RESPONSIBILITY_METRIC_SET_LIMIT`, the primary first. */
    metrics: ResponsibilityMetricView[];
    historyLimit: number;
}
export interface ResponsibilityStarterFacts {
    /** The bar's metric, when it has one. */
    primary: {
        kind: ResponsibilityMetricKind;
        readings: number;
    } | null;
    /** Tasks finished per week, oldest first, `RESPONSIBILITY_STARTER_WEEKS` long. */
    finishedByWeek: readonly number[];
    openTasks: number;
    blockedTasks: number;
    /** Automations ÷ (automations + manual tasks), 0–1; null with neither (or when unknown). */
    automationShare: number | null;
}
export interface ResponsibilityStarterChoice {
    key: ResponsibilityStarterMetricKey;
    display: ResponsibilityMetricDisplay;
}
/**
 * How the primary metric is drawn when nobody chose: a percentage as a
 * percent, a yes or no as its answer, anything else as a line once it has two
 * readings, otherwise as a number.
 */
export declare function defaultPrimaryDisplay(kind: ResponsibilityMetricKind, readings: number): ResponsibilityMetricDisplay;
/**
 * Which starter metrics to show, at most three, in order:
 * 1. The bar's metric, whenever there is one (it is the bar, even unread).
 * 2. Then only starters with something in them, in this order: open tasks
 *    (number) when any is blocked, tasks finished per week (bar) when any
 *    finished in the window, the automated share (percent) when there is
 *    work to measure it on, open tasks when any is open.
 * 3. With nothing at all, open tasks alone: a zero is an honest number, where
 *    an empty chart says nothing.
 * So a chart with nothing in it is never shown.
 */
export declare function chooseStarterMetrics(facts: ResponsibilityStarterFacts): ResponsibilityStarterChoice[];
/**
 * Counts per week ending at `now`, oldest first: bucket `weeks - 1` is the
 * last seven days. Instants outside the window are left out.
 */
export declare function weeklyCounts(instants: readonly (Date | string)[], now: Date, weeks?: number): {
    start: Date;
    count: number;
}[];
export declare const responsibilityMetricStartingReadingSchema: z.ZodObject<{
    value: z.ZodNumber;
    recordedAt: z.ZodString;
}, z.core.$strict>;
/**
 * A supporting metric as an agent proposes it (or the owner sets it): what is
 * measured, how, how it is drawn, an optional unit and target, and optional
 * starting readings from real evidence.
 */
export declare const responsibilityMetricDefinitionSchema: z.ZodObject<{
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
}, z.core.$strict>;
export type ResponsibilityMetricDefinitionInput = z.infer<typeof responsibilityMetricDefinitionSchema>;
/** A supporting metric normalized for storage and for the proposal card. */
export interface ResponsibilityMetricDefinition {
    title: string;
    description: string;
    display: ResponsibilityMetricDisplay;
    unit: string | null;
    target: number | null;
    direction: ResponsibilityMetricDirection | null;
    /** Oldest first. */
    readings: {
        value: number;
        recordedAt: string;
    }[];
    readingsEvidence: string | null;
}
/** Normalize a supporting metric: a percent's unit is "%", a target defaults to `at_least`, readings oldest first. */
export declare function normalizeResponsibilityMetricDefinition(input: ResponsibilityMetricDefinitionInput): ResponsibilityMetricDefinition;
export declare const responsibilityMetricDefinitionPayloadSchema: z.ZodObject<{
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
}, z.core.$strip>;
/**
 * `PUT /api/responsibilities/:id/metrics`: the owner sets the supporting
 * metrics (replacing any) and, optionally, how the primary is drawn. The path
 * a person uses without a bar conversation; an agent proposes a set there.
 */
export declare const setResponsibilityMetricsSchema: z.ZodObject<{
    primaryDisplay: z.ZodNullable<z.ZodOptional<z.ZodEnum<{
        bar: "bar";
        line: "line";
        number: "number";
        percent: "percent";
    }>>>;
    metrics: z.ZodArray<z.ZodObject<{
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
    }, z.core.$strict>>;
}, z.core.$strict>;
export type SetResponsibilityMetrics = z.infer<typeof setResponsibilityMetricsSchema>;
/**
 * `POST /api/responsibilities/:id/metrics/:metricId/readings` (`metricId` is a
 * supporting metric's id, or `primary`). `recordedAt` (a past time) is for the
 * owner only; an agent records what is true now. `readingId` corrects one of
 * this metric's readings (owner only).
 */
export declare const recordResponsibilityMetricReadingSchema: z.ZodObject<{
    value: z.ZodUnion<readonly [z.ZodNumber, z.ZodBoolean]>;
    recordedAt: z.ZodOptional<z.ZodString>;
    readingId: z.ZodOptional<z.ZodString>;
    note: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>;
export type RecordResponsibilityMetricReading = z.infer<typeof recordResponsibilityMetricReadingSchema>;
/** The display forms a bar template's primary metric can take. */
export declare function primaryDisplaysFor(kind: ResponsibilityMetricKind): readonly ResponsibilityMetricDisplay[];
/**
 * Every metric is drawn as one of five visualizations, each named in a word a
 * person would use; nothing else can be shown, and the person never fills in
 * a chart configuration. They map onto the stored display forms and the bar's
 * template: `number` a large value against its target, `percent` a ring
 * toward a target share, `yes_no` a single state (a yes-or-no bar), `trend` a
 * line over time with the target line, `per_week` one bar per week with the
 * target line.
 */
export declare const RESPONSIBILITY_VISUALIZATIONS: readonly ["number", "percent", "yes_no", "trend", "per_week"];
export type ResponsibilityVisualization = (typeof RESPONSIBILITY_VISUALIZATIONS)[number];
export declare const RESPONSIBILITY_VISUALIZATION_LABEL: Record<ResponsibilityVisualization, string>;
/** What a metric is drawn as, in the person's words. A yes-or-no bar is always Yes / No. */
export declare function responsibilityVisualizationOf(metric: {
    display: ResponsibilityMetricDisplay;
    kind?: ResponsibilityMetricKind | null;
}): ResponsibilityVisualization;
/** The stored display form a visualization uses (Yes / No is a yes-or-no bar drawn as its answer). */
export declare function responsibilityVisualizationDisplay(visualization: ResponsibilityVisualization): ResponsibilityMetricDisplay;
/**
 * The display forms a metric's data allows, in the order of the five
 * visualizations. The bar's own metric follows its template (a range shows as
 * a number or a trend with its band; a yes or no only as its answer). A
 * supporting metric that is a share (percent, or a % unit) can be a percent,
 * a trend, bars per week or a number; any other can be a number, a trend or
 * bars per week.
 */
export declare function responsibilityMetricDisplaysFor(metric: {
    role: "primary" | "supporting";
    kind?: ResponsibilityMetricKind | null;
    display: ResponsibilityMetricDisplay;
    unit?: string | null;
}): ResponsibilityMetricDisplay[];
/** The visualizations a person may switch a metric between ("Show as"), its current one always among them. */
export declare function responsibilityVisualizationsFor(metric: {
    role: "primary" | "supporting";
    kind?: ResponsibilityMetricKind | null;
    display: ResponsibilityMetricDisplay;
    unit?: string | null;
}): ResponsibilityVisualization[];
/**
 * `PATCH /api/responsibilities/:id/metrics/:metricId` (`metricId` is a
 * supporting metric's id, or `primary`): the owner switches how one metric is
 * drawn, among the forms its data allows. Its readings stay as they are.
 */
export declare const setResponsibilityMetricDisplaySchema: z.ZodObject<{
    display: z.ZodEnum<{
        bar: "bar";
        line: "line";
        number: "number";
        percent: "percent";
    }>;
}, z.core.$strict>;
export type SetResponsibilityMetricDisplay = z.infer<typeof setResponsibilityMetricDisplaySchema>;
/** Problems with a reading for a supporting metric; null when it is acceptable. */
export declare function responsibilityMetricReadingIssue(display: ResponsibilityMetricDisplay, value: number | boolean): string | null;
//# sourceMappingURL=responsibility-metrics.d.ts.map