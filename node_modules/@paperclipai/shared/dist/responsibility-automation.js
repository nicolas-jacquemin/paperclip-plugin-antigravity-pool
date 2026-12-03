import { z } from "zod";
import { AUTOMATION_CONVERSATION_ORIGIN_KIND, ONBOARDING_FIRST_TASK_ORIGIN_KIND, RESPONSIBILITY_BAR_ORIGIN_KIND, RESPONSIBILITY_DASHBOARD_ORIGIN_KIND, RESPONSIBILITY_STATUS_UPDATE_ORIGIN_KIND, } from "./constants.js";
import { ROUTINE_SUGGESTION_WEEKDAYS, routineSuggestionCadenceLabel, routineSuggestionCadenceSchema, } from "./routine-suggestions.js";
/**
 * How automated a responsibility is (experimental, `enableResponsibilities`):
 * how much of the work filed under it runs without the person, and which of
 * its manual tasks could be automated and how. The rule lives here, pure, so
 * the server's read and the views agree on every word.
 *
 * - Automations: routines under the responsibility (directly or through a
 *   linked project) that are actually running: active, assigned to an agent,
 *   and, for a standing check, with an agent that wakes up on its own. Every
 *   way a routine starts counts: a schedule, a webhook, a standing check on
 *   each wake-up, or a request.
 * - Manual tasks: tasks under it that no routine created, open or completed
 *   in the last `RESPONSIBILITY_AUTOMATION_RECENT_DAYS` days. Tasks a routine
 *   created, the onboarding task, bar and automation conversations, status
 *   update requests (and their subtasks), and tasks already turned into an
 *   automation are not manual work.
 * - Share: automations ÷ (automations + manual tasks); none without either.
 */
// ---------------------------------------------------------------------------
// The rule
// ---------------------------------------------------------------------------
/** In the order the view counts them: where the opportunity is first. */
export const RESPONSIBILITY_AUTOMATION_LEVELS = ["manual", "some_automated", "mostly_automated", "automated"];
export const RESPONSIBILITY_AUTOMATION_LEVEL_LABEL = {
    manual: "Manual",
    some_automated: "Some automated",
    mostly_automated: "Mostly automated",
    automated: "Automated",
};
/** A share at or above this is "Mostly automated" (below it, "Some automated"). */
export const RESPONSIBILITY_AUTOMATION_MOSTLY_SHARE = 0.5;
/** Finished manual tasks count as hand work for this many days after completion. */
export const RESPONSIBILITY_AUTOMATION_RECENT_DAYS = 30;
/** Ranked manual tasks the read returns per responsibility (the total is always given). */
export const RESPONSIBILITY_AUTOMATION_CANDIDATE_LIMIT = 6;
/** Running automations the read lists per responsibility (the total is always given). */
export const RESPONSIBILITY_AUTOMATION_ROUTINE_LIMIT = 6;
/**
 * An automation a person made from a task records the task as its origin
 * (`routines.origin_kind` / `origin_id` = the task id), so the task is no
 * longer offered as a manual task while that routine is not archived.
 */
export const ROUTINE_FROM_TASK_ORIGIN_KIND = "repeated_task";
/** Task origins (on the task or any ancestor) that are never manual work. */
export const RESPONSIBILITY_AUTOMATION_EXCLUDED_ORIGIN_KINDS = [
    "routine_execution",
    ONBOARDING_FIRST_TASK_ORIGIN_KIND,
    RESPONSIBILITY_BAR_ORIGIN_KIND,
    AUTOMATION_CONVERSATION_ORIGIN_KIND,
    RESPONSIBILITY_STATUS_UPDATE_ORIGIN_KIND,
    RESPONSIBILITY_DASHBOARD_ORIGIN_KIND,
];
/** Automations ÷ (automations + manual tasks), 0–1; null with neither. */
export function responsibilityAutomationShare(automations, manualTasks) {
    const running = Math.max(0, automations);
    const total = running + Math.max(0, manualTasks);
    return total > 0 ? running / total : null;
}
/**
 * Manual: no running automation (this includes nothing filed at all).
 * Automated: running automations and no manual work.
 * Otherwise Mostly automated at a share of half or more, else Some automated.
 */
export function responsibilityAutomationLevel(automations, manualTasks) {
    if (automations <= 0)
        return "manual";
    if (manualTasks <= 0)
        return "automated";
    const share = responsibilityAutomationShare(automations, manualTasks) ?? 0;
    return share >= RESPONSIBILITY_AUTOMATION_MOSTLY_SHARE ? "mostly_automated" : "some_automated";
}
/** "62": the share as a whole percent, or null. */
export function responsibilityAutomationPercent(share) {
    return share === null ? null : Math.round(share * 100);
}
// ---------------------------------------------------------------------------
// How an automation starts
// ---------------------------------------------------------------------------
/** The three ways a manual task can be automated, in the order the hint weighs them. */
export const AUTOMATION_TRIGGERS = ["schedule", "webhook", "standing_check"];
export const AUTOMATION_TRIGGER_LABEL = {
    schedule: "On a schedule",
    webhook: "From a webhook",
    standing_check: "Standing check",
};
// ---------------------------------------------------------------------------
// The trigger hint: which way a manual task could be automated
// ---------------------------------------------------------------------------
const SUFFIXES = ["ing", "ed", "es", "s"];
function normalizeWord(word) {
    let stem = word.toLowerCase();
    for (const suffix of SUFFIXES) {
        if (stem.endsWith(suffix) && stem.length - suffix.length >= 3) {
            stem = stem.slice(0, -suffix.length);
            break;
        }
    }
    return stem.endsWith("e") && stem.length > 3 ? stem.slice(0, -1) : stem;
}
function titleTokens(title) {
    return title.split(/[^A-Za-z0-9]+/).filter(Boolean).map((raw) => ({ raw, stem: normalizeWord(raw) }));
}
/** Words that name when the work happens. Matched as whole words after a light normalization. */
export const AUTOMATION_HINT_TIME_WORDS = [
    "daily", "nightly", "hourly", "weekly", "biweekly", "fortnightly", "monthly", "quarterly", "yearly", "annual", "annually",
    "weekday", "weekdays",
    ...ROUTINE_SUGGESTION_WEEKDAYS,
];
/** "every"/"each" name a time only when a unit of time follows: "every Monday", "each week". */
const EVERY_UNITS = ["day", "morning", "evening", "night", "week", "weekday", "month", "quarter", "year", "hour", ...ROUTINE_SUGGESTION_WEEKDAYS];
/** Regular production: work that usually comes round again, without saying when. */
export const AUTOMATION_HINT_PRODUCTION_WORDS = [
    "report", "review", "audit", "reconcile", "reconciliation", "digest", "recap", "roundup", "newsletter", "standup",
];
/** Things arriving: work that starts when something comes in. */
export const AUTOMATION_HINT_ARRIVAL_WORDS = [
    "when", "new", "incoming", "inbound", "reply", "replies", "request", "ticket", "alert", "submitted", "submission",
    "signup", "triage",
];
const ARRIVAL_PHRASES = [["pull", "request"], ["sign", "up"]];
/** Watching for a condition: work that is a standing check. */
export const AUTOMATION_HINT_WATCH_WORDS = [
    "monitor", "ensure", "chase", "waiting", "waited", "overdue", "stale", "followup",
];
const WATCH_PHRASES = [["keep", "an", "eye"], ["make", "sure"], ["check", "whether"], ["check", "that"], ["check", "if"], ["follow", "up"], ["watch", "for"]];
/** "Send the board update", "send a digest": regular production said with a verb. */
const SEND_OBJECTS = ["update", "digest", "recap", "report", "newsletter", "summary", "roundup"];
const stems = (words) => new Set(words.map(normalizeWord));
const TIME_STEMS = stems(AUTOMATION_HINT_TIME_WORDS);
const EVERY_UNIT_STEMS = stems(EVERY_UNITS);
const PRODUCTION_STEMS = stems(AUTOMATION_HINT_PRODUCTION_WORDS);
const ARRIVAL_STEMS = stems(AUTOMATION_HINT_ARRIVAL_WORDS);
const WATCH_STEMS = stems(AUTOMATION_HINT_WATCH_WORDS);
const SEND_OBJECT_STEMS = stems(SEND_OBJECTS);
const SEND_STEM = normalizeWord("send");
/** The words of the first phrase found in `tokens`, as written, or null. */
function findPhrase(tokens, phrases) {
    for (const phrase of phrases) {
        const want = phrase.map(normalizeWord);
        for (let index = 0; index + want.length <= tokens.length; index += 1) {
            if (want.every((stem, offset) => tokens[index + offset].stem === stem)) {
                return tokens.slice(index, index + want.length).map((token) => token.raw).join(" ");
            }
        }
    }
    return null;
}
function findWord(tokens, set) {
    return tokens.find((token) => set.has(token.stem))?.raw ?? null;
}
/** "every Monday", "each week": the phrase as written, or null. */
function findEvery(tokens) {
    for (let index = 0; index + 1 < tokens.length; index += 1) {
        const stem = tokens[index].stem;
        if ((stem === "every" || stem === "each") && EVERY_UNIT_STEMS.has(tokens[index + 1].stem)) {
            return `${tokens[index].raw} ${tokens[index + 1].raw}`;
        }
    }
    return null;
}
/** "Send the board update": the words from "send" to the thing sent, or null. */
function findSendUpdate(tokens) {
    for (let index = 0; index < tokens.length; index += 1) {
        if (tokens[index].stem !== SEND_STEM)
            continue;
        for (let end = index + 1; end < Math.min(tokens.length, index + 5); end += 1) {
            if (SEND_OBJECT_STEMS.has(tokens[end].stem))
                return tokens.slice(index, end + 1).map((token) => token.raw).join(" ");
        }
    }
    return null;
}
/** The cadence a new automation starts on when nothing else suggests one. */
export const DEFAULT_ROUTINE_CADENCE = { frequency: "weekly", dayOfWeek: "monday", dayOfMonth: null, time: "09:00" };
const DEFAULT_TIME = DEFAULT_ROUTINE_CADENCE.time;
const WEEKDAY_STEMS = new Map(ROUTINE_SUGGESTION_WEEKDAYS.map((day) => [normalizeWord(day), day]));
/**
 * The cadence a title names, or null: a day name ("Monday metrics") is that
 * day every week; "weekday" every weekday; "daily", "nightly", "every day" or
 * "every morning" every day; "weekly" or "week" every Monday; "monthly" or
 * "month" the 1st of every month. Always at 9 AM. Quarterly, hourly and the
 * like have no cadence here: how often is left to settle.
 */
export function suggestCadenceFromTitle(title) {
    const tokenStems = titleTokens(title).map((token) => token.stem);
    const has = (...words) => words.some((word) => tokenStems.includes(normalizeWord(word)));
    const named = tokenStems.map((stem) => WEEKDAY_STEMS.get(stem)).find(Boolean);
    if (named)
        return { frequency: "weekly", dayOfWeek: named, dayOfMonth: null, time: DEFAULT_TIME };
    if (has("weekday"))
        return { frequency: "weekdays", dayOfWeek: null, dayOfMonth: null, time: DEFAULT_TIME };
    const everyDay = tokenStems.some((stem, index) => (stem === "every" || stem === "each")
        && ["day", "morning"].map(normalizeWord).includes(tokenStems[index + 1] ?? ""));
    if (has("daily", "nightly") || everyDay)
        return { frequency: "daily", dayOfWeek: null, dayOfMonth: null, time: DEFAULT_TIME };
    if (has("weekly", "week"))
        return { frequency: "weekly", dayOfWeek: "monday", dayOfMonth: null, time: DEFAULT_TIME };
    if (has("monthly", "month"))
        return { frequency: "monthly", dayOfWeek: null, dayOfMonth: 1, time: DEFAULT_TIME };
    return null;
}
/** Which part of the rule found the hint, strongest first. */
export const AUTOMATION_HINT_SIGNALS = ["time", "watch", "arrival", "production"];
/**
 * The trigger hint for a task, from its title alone, or null when the title
 * gives no signal (the person can still work it out with the agent).
 * Strongest first:
 * 1. a time ("weekly", "Monday", "every morning") → a schedule on that cadence;
 * 2. watching for a condition ("make sure", "overdue", "follow up", "chase",
 *    "waiting", "monitor") → a standing check on each wake-up;
 * 3. something arriving ("new", "incoming", "reply", "request", "ticket",
 *    "pull request", "alert", "when", "triage") → a webhook;
 * 4. regular production ("report", "review", "audit", "reconcile", "send the
 *    board update") → a schedule, how often still to settle.
 * Status and assignee do not change the hint; they rank the tasks (see
 * `rankAutomationCandidates`).
 */
export function automationHintForTask(task) {
    const tokens = titleTokens(task.title);
    const quote = (words) => `“${words}”`;
    const time = findEvery(tokens) ?? findWord(tokens, TIME_STEMS);
    if (time) {
        const cadence = suggestCadenceFromTitle(task.title);
        const cadenceLabel = cadence ? routineSuggestionCadenceLabel(cadence) : null;
        return {
            trigger: "schedule",
            signal: "time",
            words: time,
            cadence,
            cadenceLabel,
            why: cadenceLabel
                ? `The title says ${quote(time)}, so a schedule could fit: ${cadenceLabel.charAt(0).toLowerCase()}${cadenceLabel.slice(1)}.`
                : `The title says ${quote(time)}, so a schedule could fit; how often is still to settle.`,
        };
    }
    const watch = findPhrase(tokens, WATCH_PHRASES) ?? findWord(tokens, WATCH_STEMS);
    if (watch) {
        return {
            trigger: "standing_check",
            signal: "watch",
            words: watch,
            cadence: null,
            cadenceLabel: null,
            why: `It sounds like watching for something (${quote(watch)}), so a standing check on each wake-up could fit.`,
        };
    }
    const arrival = findPhrase(tokens, ARRIVAL_PHRASES) ?? findWord(tokens, ARRIVAL_STEMS);
    if (arrival) {
        return {
            trigger: "webhook",
            signal: "arrival",
            words: arrival,
            cadence: null,
            cadenceLabel: null,
            why: `It sounds like reacting to something coming in (${quote(arrival)}), so a webhook could start it.`,
        };
    }
    const production = findSendUpdate(tokens) ?? findWord(tokens, PRODUCTION_STEMS);
    if (production) {
        return {
            trigger: "schedule",
            signal: "production",
            words: production,
            cadence: null,
            cadenceLabel: null,
            why: `${quote(production)} usually comes round regularly, so a schedule could fit; how often is still to settle.`,
        };
    }
    return null;
}
// ---------------------------------------------------------------------------
// Which manual tasks to suggest first
// ---------------------------------------------------------------------------
/**
 * Why a manual task is listed, in order of strength: an agent already offered
 * to repeat it; the hint found a way to automate it; an agent finished it; it
 * was finished (by a person); an agent has it open; or just that it is open.
 */
export const AUTOMATION_CANDIDATE_REASONS = ["pending_offer", "hint", "done_by_agent", "done", "with_agent", "open"];
function isDone(task) {
    return task.status === "done";
}
export function automationCandidateReason(task) {
    if (task.hasPendingOffer)
        return "pending_offer";
    if (automationHintForTask(task))
        return "hint";
    if (isDone(task))
        return task.assigneeAgentId ? "done_by_agent" : "done";
    return task.assigneeAgentId ? "with_agent" : "open";
}
function timeOf(value) {
    if (value === null)
        return 0;
    const time = new Date(value).getTime();
    return Number.isFinite(time) ? time : 0;
}
/**
 * The manual tasks most worth automating first: an agent's pending offer,
 * then a task the hint has a suggestion for, then completed before open, then
 * with an agent before not; ties go to the most recent (finished, else
 * updated), then the id.
 */
export function rankAutomationCandidates(tasks) {
    const keyed = tasks.map((task) => ({
        task,
        keys: [
            Number(task.hasPendingOffer),
            Number(automationHintForTask(task) !== null),
            Number(isDone(task)),
            Number(task.assigneeAgentId !== null),
        ],
        recent: timeOf(task.completedAt) || timeOf(task.updatedAt),
    }));
    keyed.sort((a, b) => {
        for (let index = 0; index < a.keys.length; index += 1) {
            const difference = b.keys[index] - a.keys[index];
            if (difference !== 0)
                return difference;
        }
        return b.recent - a.recent || a.task.id.localeCompare(b.task.id);
    });
    return keyed.map(({ task }) => task);
}
/**
 * The agent responsible for automating a task: the agent the task is
 * assigned to; otherwise an agent already working under the responsibility;
 * otherwise the organization's first-created agent that can be assigned.
 * Each list holds only agents that can take work, in preference order.
 */
export function responsibleAutomationAgentId(input) {
    if (input.taskAgentId && input.canTakeWork(input.taskAgentId))
        return input.taskAgentId;
    const working = input.agentsUnderResponsibility.find((id) => input.canTakeWork(id));
    return working ?? input.firstAssignableAgentId;
}
// ---------------------------------------------------------------------------
// Setting an automation up by hand (a person's choice, not an agent's offer)
// ---------------------------------------------------------------------------
const NO_PLACEHOLDERS = (value) => !value.includes("{{");
const NO_PLACEHOLDERS_MESSAGE = "Write the text out in full; automations cannot use {{placeholders}}";
/** Body of POST /issues/:id/repeat-as-routine. */
export const createRoutineFromTaskSchema = z
    .object({
    /** What repeats; becomes the routine title. */
    title: z.string().trim().min(1).max(200).refine(NO_PLACEHOLDERS, "Write the title out in full; scheduled routines cannot use {{placeholders}}"),
    cadence: routineSuggestionCadenceSchema,
    assigneeAgentId: z.string().uuid(),
    /** The person's IANA time zone; defaults to their saved one, else UTC. */
    timezone: z.string().trim().min(1).max(100).optional(),
})
    .strict();
// ---------------------------------------------------------------------------
// The automation conversation: a person and an agent turn one manual task
// into an automation, ending in a proposal the person accepts with one tap
// ---------------------------------------------------------------------------
/** How the agent proposes the automation starts. */
export const automationProposalTriggerSchema = z.discriminatedUnion("kind", [
    z.object({
        kind: z.literal("schedule"),
        cadence: routineSuggestionCadenceSchema,
    }).strict(),
    z.object({
        kind: z.literal("webhook"),
        /** In words: what should call it, and when ("Our support desk, each time a ticket is opened"). */
        caller: z.string().trim().min(1).max(500),
    }).strict(),
    z.object({
        kind: z.literal("standing_check"),
        /** What the agent looks for on each wake-up. */
        lookFor: z.string().trim().min(1).max(1000),
        /** What it does when it finds it. */
        whenFound: z.string().trim().min(1).max(1000),
    }).strict(),
]);
/** Body an agent sends from an automation conversation to propose one automation. */
export const createAutomationProposalSchema = z
    .object({
    /** What will be done each time; becomes the routine title. */
    title: z.string().trim().min(1).max(200).refine(NO_PLACEHOLDERS, NO_PLACEHOLDERS_MESSAGE),
    /** In full, what each time should do; becomes the routine's instructions. */
    instructions: z.string().trim().min(1).max(10_000).refine(NO_PLACEHOLDERS, NO_PLACEHOLDERS_MESSAGE),
    trigger: automationProposalTriggerSchema,
    /** One plain sentence to the person. */
    message: z.string().trim().min(1).max(500).optional().nullable(),
})
    .strict();
export const acceptAutomationProposalSchema = z
    .object({
    /** The person's IANA time zone, for a schedule; defaults to their saved one, else UTC. */
    timezone: z.string().trim().min(1).max(100).optional(),
})
    .strict();
export const declineAutomationProposalSchema = z.object({}).strict();
/** Start (or reopen) the conversation about automating a task. Omit agentId for the responsible agent. */
export const startAutomationConversationSchema = z
    .object({
    agentId: z.string().uuid().optional(),
    /** The responsibility the person started from, for choosing the agent and the link back. */
    responsibilityId: z.string().uuid().optional(),
})
    .strict();
/**
 * `replaced`: a newer proposal took its place. `issue_closed`: the conversation
 * was cancelled. `withdrawn` and `addressee_deleted` are the administrative
 * outcomes every conversation card can reach.
 */
export const PROPOSE_AUTOMATION_OUTCOMES = ["accepted", "declined", "replaced", "issue_closed", "withdrawn", "addressee_deleted"];
const proposedCadencePayloadSchema = z.object({
    frequency: z.enum(["daily", "weekdays", "weekly", "monthly"]),
    dayOfWeek: z.enum(ROUTINE_SUGGESTION_WEEKDAYS).nullable().optional(),
    dayOfMonth: z.number().int().nullable().optional(),
    time: z.string(),
});
export const proposeAutomationPayloadSchema = z.object({
    version: z.literal(1),
    sourceIssueId: z.string(),
    sourceIdentifier: z.string().nullable(),
    sourceTitle: z.string(),
    title: z.string(),
    instructions: z.string(),
    message: z.string().nullable(),
    trigger: z.discriminatedUnion("kind", [
        z.object({ kind: z.literal("schedule"), cadence: proposedCadencePayloadSchema, cadenceLabel: z.string(), cronExpression: z.string() }),
        z.object({ kind: z.literal("webhook"), caller: z.string() }),
        z.object({ kind: z.literal("standing_check"), lookFor: z.string(), whenFound: z.string() }),
    ]),
    startLabel: z.string(),
    assigneeAgentId: z.string(),
    agentName: z.string(),
    projectId: z.string().nullable(),
    filedUnder: z.array(z.object({ id: z.string(), title: z.string() })),
});
export const proposeAutomationResultSchema = z.object({
    version: z.literal(1),
    outcome: z.enum(PROPOSE_AUTOMATION_OUTCOMES),
    reason: z.string().nullable().optional(),
    replacedByInteractionId: z.string().nullable().optional(),
    routineId: z.string().nullable().optional(),
    routineTitle: z.string().nullable().optional(),
    triggerId: z.string().nullable().optional(),
    cadenceLabel: z.string().nullable().optional(),
    timezone: z.string().nullable().optional(),
    webhookUrl: z.string().nullable().optional(),
    signingMode: z.string().nullable().optional(),
    responsibilityIds: z.array(z.string()).optional(),
});
/** The plain words for how a proposed automation starts. */
export function automationStartLabel(trigger, agentName) {
    switch (trigger.kind) {
        case "schedule":
            return routineSuggestionCadenceLabel(trigger.cadence);
        case "webhook":
            return "When another system calls it";
        case "standing_check":
            return `Each time ${agentName} wakes up`;
    }
}
/** Where a task's automation conversation stands. */
export const AUTOMATION_CONVERSATION_STATES = ["none", "discussing", "proposal_waiting", "settled"];
//# sourceMappingURL=responsibility-automation.js.map