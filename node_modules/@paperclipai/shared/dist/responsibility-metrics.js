import { z } from "zod";
import { RESPONSIBILITY_METRIC_DIRECTIONS, } from "./constants.js";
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
// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
/**
 * How a metric is drawn: `number` a large number (with its target), `percent`
 * a large percentage with a ring toward its target, `line` its readings over
 * time, `bar` one bar per period (a week).
 */
export const RESPONSIBILITY_METRIC_DISPLAYS = ["number", "percent", "line", "bar"];
/** Person-facing names of the forms, as the proposal card says them. */
export const RESPONSIBILITY_METRIC_DISPLAY_LABEL = {
    number: "Large number",
    percent: "Percentage",
    line: "Line over time",
    bar: "Bars per week",
};
/** At most this many metrics on a responsibility: the primary plus supporting ones. */
export const RESPONSIBILITY_METRIC_SET_LIMIT = 3;
/** Supporting metrics besides the primary. */
export const RESPONSIBILITY_SUPPORTING_METRIC_LIMIT = RESPONSIBILITY_METRIC_SET_LIMIT - 1;
/** The newest readings the set read returns per metric. */
export const RESPONSIBILITY_METRIC_HISTORY_LIMIT = 12;
/** Starting readings a proposal (or the owner) may give a new metric. */
export const RESPONSIBILITY_METRIC_STARTING_READINGS_LIMIT = 12;
/** Weeks the "tasks finished per week" starter covers. */
export const RESPONSIBILITY_STARTER_WEEKS = 6;
/** The mirror row that carries the primary metric's history sits at this position. */
export const RESPONSIBILITY_PRIMARY_METRIC_POSITION = 0;
/** The path segment that names the primary metric in the readings endpoint. */
export const RESPONSIBILITY_PRIMARY_METRIC_REF = "primary";
/** Starter metrics, computed on read from what the server knows about the work. */
export const RESPONSIBILITY_STARTER_METRIC_KEYS = ["bar_metric", "tasks_finished", "open_tasks", "automation_share"];
/**
 * How the primary metric is drawn when nobody chose: a percentage as a
 * percent, a yes or no as its answer, anything else as a line once it has two
 * readings, otherwise as a number.
 */
export function defaultPrimaryDisplay(kind, readings) {
    if (kind === "percentage")
        return "percent";
    if (kind === "yes_no")
        return "number";
    return readings >= 2 ? "line" : "number";
}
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
export function chooseStarterMetrics(facts) {
    const chosen = [];
    const add = (choice) => {
        if (chosen.length >= RESPONSIBILITY_METRIC_SET_LIMIT || chosen.some((entry) => entry.key === choice.key))
            return;
        chosen.push(choice);
    };
    if (facts.primary)
        add({ key: "bar_metric", display: defaultPrimaryDisplay(facts.primary.kind, facts.primary.readings) });
    if (facts.blockedTasks > 0)
        add({ key: "open_tasks", display: "number" });
    if (facts.finishedByWeek.some((count) => count > 0))
        add({ key: "tasks_finished", display: "bar" });
    if (facts.automationShare !== null)
        add({ key: "automation_share", display: "percent" });
    if (facts.openTasks > 0)
        add({ key: "open_tasks", display: "number" });
    if (chosen.length === 0)
        add({ key: "open_tasks", display: "number" });
    return chosen;
}
/**
 * Counts per week ending at `now`, oldest first: bucket `weeks - 1` is the
 * last seven days. Instants outside the window are left out.
 */
export function weeklyCounts(instants, now, weeks = RESPONSIBILITY_STARTER_WEEKS) {
    const WEEK_MS = 7 * 86_400_000;
    const end = now.getTime();
    const buckets = Array.from({ length: weeks }, (_, index) => ({
        start: new Date(end - (weeks - index) * WEEK_MS),
        count: 0,
    }));
    for (const instant of instants) {
        const at = new Date(instant).getTime();
        if (!Number.isFinite(at) || at > end)
            continue;
        const back = Math.floor((end - at) / WEEK_MS);
        if (back >= weeks)
            continue;
        buckets[weeks - 1 - back].count += 1;
    }
    return buckets;
}
// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------
const metricValue = z.number().finite().min(-1e15).max(1e15);
/** A minute's grace for clocks that disagree. */
const FUTURE_GRACE_MS = 60_000;
export const responsibilityMetricStartingReadingSchema = z.object({
    value: metricValue,
    /** ISO time the value was true. */
    recordedAt: z.string().datetime({ offset: true }),
}).strict();
function percentIssue(value) {
    return value !== undefined && value !== null && (value < 0 || value > 100);
}
/**
 * A supporting metric as an agent proposes it (or the owner sets it): what is
 * measured, how, how it is drawn, an optional unit and target, and optional
 * starting readings from real evidence.
 */
export const responsibilityMetricDefinitionSchema = z
    .object({
    title: z.string().trim().min(1).max(120),
    /** One line on how it is measured. */
    description: z.string().trim().min(1).max(300),
    display: z.enum(RESPONSIBILITY_METRIC_DISPLAYS),
    unit: z.string().trim().min(1).max(40).optional().nullable(),
    target: metricValue.optional().nullable(),
    direction: z.enum(RESPONSIBILITY_METRIC_DIRECTIONS).optional().nullable(),
    readings: z.array(responsibilityMetricStartingReadingSchema).max(RESPONSIBILITY_METRIC_STARTING_READINGS_LIMIT).optional(),
    /** How the starting readings were counted; required with readings in a proposal. */
    readingsEvidence: z.string().trim().min(1).max(500).optional().nullable(),
})
    .strict()
    .superRefine((value, ctx) => {
    if (value.display === "percent") {
        if (value.unit && value.unit !== "%")
            ctx.addIssue({ code: "custom", path: ["unit"], message: "A percent metric's unit is always %" });
        if (percentIssue(value.target))
            ctx.addIssue({ code: "custom", path: ["target"], message: "A percent target is a share from 0 to 100" });
        value.readings?.forEach((reading, index) => {
            if (percentIssue(reading.value)) {
                ctx.addIssue({ code: "custom", path: ["readings", index, "value"], message: "A percent reading is a share from 0 to 100" });
            }
        });
    }
    if ((value.direction ?? null) !== null && (value.target ?? null) === null) {
        ctx.addIssue({ code: "custom", path: ["direction"], message: "A direction needs a target; leave both out when there is none" });
    }
    const limit = Date.now() + FUTURE_GRACE_MS;
    value.readings?.forEach((reading, index) => {
        if (new Date(reading.recordedAt).getTime() > limit) {
            ctx.addIssue({ code: "custom", path: ["readings", index, "recordedAt"], message: "A reading cannot be in the future" });
        }
    });
});
/** Normalize a supporting metric: a percent's unit is "%", a target defaults to `at_least`, readings oldest first. */
export function normalizeResponsibilityMetricDefinition(input) {
    const target = input.target ?? null;
    return {
        title: input.title.trim(),
        description: input.description.trim(),
        display: input.display,
        unit: input.display === "percent" ? "%" : input.unit?.trim() || null,
        target,
        direction: target === null ? null : input.direction ?? "at_least",
        readings: [...(input.readings ?? [])]
            .map((reading) => ({ value: reading.value, recordedAt: new Date(reading.recordedAt).toISOString() }))
            .sort((a, b) => a.recordedAt.localeCompare(b.recordedAt)),
        readingsEvidence: input.readingsEvidence?.trim() || null,
    };
}
export const responsibilityMetricDefinitionPayloadSchema = z.object({
    title: z.string(),
    description: z.string(),
    display: z.enum(RESPONSIBILITY_METRIC_DISPLAYS),
    unit: z.string().nullable(),
    target: z.number().nullable(),
    direction: z.enum(RESPONSIBILITY_METRIC_DIRECTIONS).nullable(),
    readings: z.array(z.object({ value: z.number(), recordedAt: z.string() })),
    readingsEvidence: z.string().nullable(),
});
/**
 * `PUT /api/responsibilities/:id/metrics`: the owner sets the supporting
 * metrics (replacing any) and, optionally, how the primary is drawn. The path
 * a person uses without a bar conversation; an agent proposes a set there.
 */
export const setResponsibilityMetricsSchema = z
    .object({
    primaryDisplay: z.enum(RESPONSIBILITY_METRIC_DISPLAYS).optional().nullable(),
    metrics: z.array(responsibilityMetricDefinitionSchema).max(RESPONSIBILITY_SUPPORTING_METRIC_LIMIT),
})
    .strict();
/**
 * `POST /api/responsibilities/:id/metrics/:metricId/readings` (`metricId` is a
 * supporting metric's id, or `primary`). `recordedAt` (a past time) is for the
 * owner only; an agent records what is true now. `readingId` corrects one of
 * this metric's readings (owner only).
 */
export const recordResponsibilityMetricReadingSchema = z
    .object({
    /** A number; true or false for a yes-or-no primary. */
    value: z.union([metricValue, z.boolean()]),
    recordedAt: z.string().datetime({ offset: true }).optional(),
    readingId: z.string().uuid().optional(),
    note: z.string().trim().min(1).max(500).optional().nullable(),
})
    .strict();
/** The display forms a bar template's primary metric can take. */
export function primaryDisplaysFor(kind) {
    switch (kind) {
        case "percentage":
            return ["percent", "line", "bar", "number"];
        case "yes_no":
            return ["number"];
        case "volume":
        case "range":
            return ["number", "line", "bar"];
    }
}
// ---------------------------------------------------------------------------
// The five visualizations a person sees
// ---------------------------------------------------------------------------
/**
 * Every metric is drawn as one of five visualizations, each named in a word a
 * person would use; nothing else can be shown, and the person never fills in
 * a chart configuration. They map onto the stored display forms and the bar's
 * template: `number` a large value against its target, `percent` a ring
 * toward a target share, `yes_no` a single state (a yes-or-no bar), `trend` a
 * line over time with the target line, `per_week` one bar per week with the
 * target line.
 */
export const RESPONSIBILITY_VISUALIZATIONS = ["number", "percent", "yes_no", "trend", "per_week"];
export const RESPONSIBILITY_VISUALIZATION_LABEL = {
    number: "Number",
    percent: "Percent",
    yes_no: "Yes / No",
    trend: "Trend",
    per_week: "Per week",
};
/** What a metric is drawn as, in the person's words. A yes-or-no bar is always Yes / No. */
export function responsibilityVisualizationOf(metric) {
    if (metric.kind === "yes_no")
        return "yes_no";
    switch (metric.display) {
        case "number":
            return "number";
        case "percent":
            return "percent";
        case "line":
            return "trend";
        case "bar":
            return "per_week";
    }
}
/** The stored display form a visualization uses (Yes / No is a yes-or-no bar drawn as its answer). */
export function responsibilityVisualizationDisplay(visualization) {
    switch (visualization) {
        case "number":
        case "yes_no":
            return "number";
        case "percent":
            return "percent";
        case "trend":
            return "line";
        case "per_week":
            return "bar";
    }
}
/**
 * The display forms a metric's data allows, in the order of the five
 * visualizations. The bar's own metric follows its template (a range shows as
 * a number or a trend with its band; a yes or no only as its answer). A
 * supporting metric that is a share (percent, or a % unit) can be a percent,
 * a trend, bars per week or a number; any other can be a number, a trend or
 * bars per week.
 */
export function responsibilityMetricDisplaysFor(metric) {
    let allowed;
    if (metric.role === "primary" && metric.kind) {
        allowed = metric.kind === "range" ? ["number", "line"] : primaryDisplaysFor(metric.kind);
    }
    else {
        const share = metric.display === "percent" || metric.unit?.trim() === "%";
        allowed = share ? ["percent", "line", "bar", "number"] : ["number", "line", "bar"];
    }
    const order = (display) => RESPONSIBILITY_VISUALIZATIONS.indexOf(responsibilityVisualizationOf({ display, kind: metric.role === "primary" ? metric.kind : null }));
    return [...allowed].sort((a, b) => order(a) - order(b));
}
/** The visualizations a person may switch a metric between ("Show as"), its current one always among them. */
export function responsibilityVisualizationsFor(metric) {
    const kind = metric.role === "primary" ? metric.kind ?? null : null;
    const forms = new Set(responsibilityMetricDisplaysFor(metric).map((display) => responsibilityVisualizationOf({ display, kind })));
    forms.add(responsibilityVisualizationOf({ display: metric.display, kind }));
    return RESPONSIBILITY_VISUALIZATIONS.filter((visualization) => forms.has(visualization));
}
/**
 * `PATCH /api/responsibilities/:id/metrics/:metricId` (`metricId` is a
 * supporting metric's id, or `primary`): the owner switches how one metric is
 * drawn, among the forms its data allows. Its readings stay as they are.
 */
export const setResponsibilityMetricDisplaySchema = z
    .object({ display: z.enum(RESPONSIBILITY_METRIC_DISPLAYS) })
    .strict();
/** Problems with a reading for a supporting metric; null when it is acceptable. */
export function responsibilityMetricReadingIssue(display, value) {
    if (typeof value === "boolean")
        return "A supporting metric's reading is a number";
    if (display === "percent" && percentIssue(value))
        return "A percent reading is a share from 0 to 100";
    return null;
}
//# sourceMappingURL=responsibility-metrics.js.map