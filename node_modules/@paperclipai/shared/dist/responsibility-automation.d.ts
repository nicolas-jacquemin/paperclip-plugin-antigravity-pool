import { z } from "zod";
import { type IssueStatus, type RoutineStatus } from "./constants.js";
import { type RoutineSuggestionCadence } from "./routine-suggestions.js";
import type { StandingCheckOutcome } from "./standing-checks.js";
import type { ProposeAutomationInteraction } from "./types/issue.js";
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
/** In the order the view counts them: where the opportunity is first. */
export declare const RESPONSIBILITY_AUTOMATION_LEVELS: readonly ["manual", "some_automated", "mostly_automated", "automated"];
export type ResponsibilityAutomationLevel = (typeof RESPONSIBILITY_AUTOMATION_LEVELS)[number];
export declare const RESPONSIBILITY_AUTOMATION_LEVEL_LABEL: Record<ResponsibilityAutomationLevel, string>;
/** A share at or above this is "Mostly automated" (below it, "Some automated"). */
export declare const RESPONSIBILITY_AUTOMATION_MOSTLY_SHARE = 0.5;
/** Finished manual tasks count as hand work for this many days after completion. */
export declare const RESPONSIBILITY_AUTOMATION_RECENT_DAYS = 30;
/** Ranked manual tasks the read returns per responsibility (the total is always given). */
export declare const RESPONSIBILITY_AUTOMATION_CANDIDATE_LIMIT = 6;
/** Running automations the read lists per responsibility (the total is always given). */
export declare const RESPONSIBILITY_AUTOMATION_ROUTINE_LIMIT = 6;
/**
 * An automation a person made from a task records the task as its origin
 * (`routines.origin_kind` / `origin_id` = the task id), so the task is no
 * longer offered as a manual task while that routine is not archived.
 */
export declare const ROUTINE_FROM_TASK_ORIGIN_KIND = "repeated_task";
/** Task origins (on the task or any ancestor) that are never manual work. */
export declare const RESPONSIBILITY_AUTOMATION_EXCLUDED_ORIGIN_KINDS: readonly ["routine_execution", "onboarding_first_task", "responsibility_bar", "automation_conversation", "responsibility_status_update", "responsibility_dashboard"];
/** Automations ÷ (automations + manual tasks), 0–1; null with neither. */
export declare function responsibilityAutomationShare(automations: number, manualTasks: number): number | null;
/**
 * Manual: no running automation (this includes nothing filed at all).
 * Automated: running automations and no manual work.
 * Otherwise Mostly automated at a share of half or more, else Some automated.
 */
export declare function responsibilityAutomationLevel(automations: number, manualTasks: number): ResponsibilityAutomationLevel;
/** "62": the share as a whole percent, or null. */
export declare function responsibilityAutomationPercent(share: number | null): number | null;
/** The three ways a manual task can be automated, in the order the hint weighs them. */
export declare const AUTOMATION_TRIGGERS: readonly ["schedule", "webhook", "standing_check"];
export type AutomationTrigger = (typeof AUTOMATION_TRIGGERS)[number];
export declare const AUTOMATION_TRIGGER_LABEL: Record<AutomationTrigger, string>;
/** Words that name when the work happens. Matched as whole words after a light normalization. */
export declare const AUTOMATION_HINT_TIME_WORDS: readonly ["daily", "nightly", "hourly", "weekly", "biweekly", "fortnightly", "monthly", "quarterly", "yearly", "annual", "annually", "weekday", "weekdays", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
/** Regular production: work that usually comes round again, without saying when. */
export declare const AUTOMATION_HINT_PRODUCTION_WORDS: readonly ["report", "review", "audit", "reconcile", "reconciliation", "digest", "recap", "roundup", "newsletter", "standup"];
/** Things arriving: work that starts when something comes in. */
export declare const AUTOMATION_HINT_ARRIVAL_WORDS: readonly ["when", "new", "incoming", "inbound", "reply", "replies", "request", "ticket", "alert", "submitted", "submission", "signup", "triage"];
/** Watching for a condition: work that is a standing check. */
export declare const AUTOMATION_HINT_WATCH_WORDS: readonly ["monitor", "ensure", "chase", "waiting", "waited", "overdue", "stale", "followup"];
/** The cadence a new automation starts on when nothing else suggests one. */
export declare const DEFAULT_ROUTINE_CADENCE: RoutineSuggestionCadence;
/**
 * The cadence a title names, or null: a day name ("Monday metrics") is that
 * day every week; "weekday" every weekday; "daily", "nightly", "every day" or
 * "every morning" every day; "weekly" or "week" every Monday; "monthly" or
 * "month" the 1st of every month. Always at 9 AM. Quarterly, hourly and the
 * like have no cadence here: how often is left to settle.
 */
export declare function suggestCadenceFromTitle(title: string): RoutineSuggestionCadence | null;
/** Which part of the rule found the hint, strongest first. */
export declare const AUTOMATION_HINT_SIGNALS: readonly ["time", "watch", "arrival", "production"];
export type AutomationHintSignal = (typeof AUTOMATION_HINT_SIGNALS)[number];
/**
 * An instant, rule-based suggestion for how a manual task could be automated.
 * It is a hint the agent refines in the conversation, never a decision.
 */
export interface AutomationHint {
    trigger: AutomationTrigger;
    signal: AutomationHintSignal;
    /** The words in the title that suggest it, as written ("weekly", "keep an eye"). */
    words: string;
    /** For a schedule, the cadence the title names; null when it does not say how often. */
    cadence: RoutineSuggestionCadence | null;
    /** "Every Monday at 9 AM" for a named cadence, else null. */
    cadenceLabel: string | null;
    /** One plain, hedged line of why. */
    why: string;
}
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
export declare function automationHintForTask(task: {
    title: string;
}): AutomationHint | null;
/**
 * Why a manual task is listed, in order of strength: an agent already offered
 * to repeat it; the hint found a way to automate it; an agent finished it; it
 * was finished (by a person); an agent has it open; or just that it is open.
 */
export declare const AUTOMATION_CANDIDATE_REASONS: readonly ["pending_offer", "hint", "done_by_agent", "done", "with_agent", "open"];
export type AutomationCandidateReason = (typeof AUTOMATION_CANDIDATE_REASONS)[number];
export interface AutomationCandidateInput {
    id: string;
    title: string;
    status: string;
    assigneeAgentId: string | null;
    /** When it was finished; null while open. */
    completedAt: Date | string | null;
    updatedAt: Date | string;
    hasPendingOffer: boolean;
}
export declare function automationCandidateReason(task: AutomationCandidateInput): AutomationCandidateReason;
/**
 * The manual tasks most worth automating first: an agent's pending offer,
 * then a task the hint has a suggestion for, then completed before open, then
 * with an agent before not; ties go to the most recent (finished, else
 * updated), then the id.
 */
export declare function rankAutomationCandidates<T extends AutomationCandidateInput>(tasks: readonly T[]): T[];
/**
 * The agent responsible for automating a task: the agent the task is
 * assigned to; otherwise an agent already working under the responsibility;
 * otherwise the organization's first-created agent that can be assigned.
 * Each list holds only agents that can take work, in preference order.
 */
export declare function responsibleAutomationAgentId(input: {
    taskAgentId: string | null;
    agentsUnderResponsibility: readonly string[];
    firstAssignableAgentId: string | null;
    canTakeWork: (agentId: string) => boolean;
}): string | null;
/** What a standing check found the last time its agent carried it out. */
export interface StandingCheckLastResult {
    checkedAt: string;
    outcome: StandingCheckOutcome;
    note: string | null;
    /** A task the agent created when it acted, if it named one. */
    issue: {
        id: string;
        identifier: string | null;
        title: string;
    } | null;
}
/** How a running automation starts. A routine with several triggers shows its first (standing check, schedule, webhook). */
export type AutomationStart = {
    kind: "schedule";
    cadenceLabel: string | null;
    timezone: string | null;
    nextRunAt: string | null;
} | {
    kind: "webhook";
    webhookUrl: string | null;
    signingMode: string | null;
    lastDeliveryAt: string | null;
} | {
    kind: "standing_check";
    lastResult: StandingCheckLastResult | null;
}
/** No trigger of its own: it runs when someone (or another system) asks. */
 | {
    kind: "on_request";
};
export type AutomationStartKind = AutomationStart["kind"];
/** An automation that runs on its own: active, with an agent (that wakes up, for a standing check). */
export interface ResponsibilityAutomationItem {
    id: string;
    title: string;
    assigneeAgentId: string;
    start: AutomationStart;
    /** Further triggers beyond `start`. */
    otherStarts: number;
    lastRunAt: string | null;
}
/**
 * An automation filed here that does not run: paused, active with no agent,
 * or a standing check whose agent never wakes up on its own.
 */
export interface ResponsibilityAutomationStalled {
    id: string;
    title: string;
    status: RoutineStatus;
    assigneeAgentId: string | null;
    startKind: AutomationStartKind;
    reason: "paused" | "no_agent" | "no_wakeups";
}
/** An agent's pending offer (the `suggest_routine` card) on a finished task. */
export interface ResponsibilityRoutineOffer {
    interactionId: string;
    agentId: string | null;
    title: string;
    cadence: RoutineSuggestionCadence;
    cadenceLabel: string;
}
/** The conversation about automating a task, while it is open or has a proposal waiting. */
export interface AutomationConversationRef {
    issueId: string;
    identifier: string | null;
    agentId: string | null;
    state: "discussing" | "proposal_waiting";
}
/** A manual task that could be automated. */
export interface AutomationCandidate {
    issueId: string;
    identifier: string | null;
    title: string;
    status: IssueStatus;
    assigneeAgentId: string | null;
    assigneeUserId: string | null;
    completedAt: string | null;
    updatedAt: string;
    reason: AutomationCandidateReason;
    /** The instant suggestion, or null when the title gives no signal. */
    hint: AutomationHint | null;
    pendingOffer: ResponsibilityRoutineOffer | null;
    /** What the "set it up by hand" form starts on. */
    suggestedCadence: RoutineSuggestionCadence;
    cadenceSource: "offer" | "title" | "default";
    /** Who the conversation would be with; null when no agent in the organization can take it. */
    responsibleAgentId: string | null;
    conversation: AutomationConversationRef | null;
}
export interface ResponsibilityAutomation {
    responsibilityId: string;
    areaId: string | null;
    level: ResponsibilityAutomationLevel;
    /** 0–1, or null with neither automations nor manual tasks. */
    share: number | null;
    automationCount: number;
    manualTaskCount: number;
    openManualTaskCount: number;
    /** Nothing at all is filed under it (no project, task or routine). */
    nothingFiled: boolean;
    /** Up to `RESPONSIBILITY_AUTOMATION_ROUTINE_LIMIT`, by title. */
    automations: ResponsibilityAutomationItem[];
    stalledAutomations: ResponsibilityAutomationStalled[];
    /** Up to `RESPONSIBILITY_AUTOMATION_CANDIDATE_LIMIT`, most worth automating first. */
    candidates: AutomationCandidate[];
    /** Every manual task is a candidate; this is how many there are. */
    candidateTotal: number;
    /** Every manual task's id, most worth automating first, for marking rows elsewhere. */
    manualTaskIds: string[];
}
export interface ResponsibilityAutomationAreaTotals {
    areaId: string | null;
    /** Distinct across the area: an automation or task under two responsibilities counts once. */
    automations: number;
    manualTasks: number;
    share: number | null;
}
export interface ResponsibilityAutomationTotals {
    responsibilities: number;
    byLevel: Record<ResponsibilityAutomationLevel, number>;
    /** Distinct across everything the person owns. */
    automations: number;
    manualTasks: number;
    share: number | null;
}
export interface ResponsibilityAutomationOverview {
    ownerUserId: string;
    recentDays: number;
    responsibilities: ResponsibilityAutomation[];
    areas: ResponsibilityAutomationAreaTotals[];
    totals: ResponsibilityAutomationTotals;
}
/** Body of POST /issues/:id/repeat-as-routine. */
export declare const createRoutineFromTaskSchema: z.ZodObject<{
    title: z.ZodString;
    cadence: z.ZodObject<{
        frequency: z.ZodEnum<{
            daily: "daily";
            monthly: "monthly";
            weekdays: "weekdays";
            weekly: "weekly";
        }>;
        dayOfWeek: z.ZodNullable<z.ZodOptional<z.ZodEnum<{
            friday: "friday";
            monday: "monday";
            saturday: "saturday";
            sunday: "sunday";
            thursday: "thursday";
            tuesday: "tuesday";
            wednesday: "wednesday";
        }>>>;
        dayOfMonth: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
        time: z.ZodString;
    }, z.core.$strict>;
    assigneeAgentId: z.ZodString;
    timezone: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type CreateRoutineFromTask = z.infer<typeof createRoutineFromTaskSchema>;
export interface RoutineFromTaskResult {
    routine: {
        id: string;
        title: string;
        assigneeAgentId: string | null;
        projectId: string | null;
        status: string;
    };
    cadenceLabel: string;
    timezone: string;
    /** Responsibilities the routine was filed under. */
    responsibilityIds: string[];
    /** The agent's pending offer on the task that this settled, if there was one. */
    acceptedOfferId: string | null;
}
/** How the agent proposes the automation starts. */
export declare const automationProposalTriggerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"schedule">;
    cadence: z.ZodObject<{
        frequency: z.ZodEnum<{
            daily: "daily";
            monthly: "monthly";
            weekdays: "weekdays";
            weekly: "weekly";
        }>;
        dayOfWeek: z.ZodNullable<z.ZodOptional<z.ZodEnum<{
            friday: "friday";
            monday: "monday";
            saturday: "saturday";
            sunday: "sunday";
            thursday: "thursday";
            tuesday: "tuesday";
            wednesday: "wednesday";
        }>>>;
        dayOfMonth: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
        time: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"webhook">;
    caller: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"standing_check">;
    lookFor: z.ZodString;
    whenFound: z.ZodString;
}, z.core.$strict>], "kind">;
export type AutomationProposalTrigger = z.infer<typeof automationProposalTriggerSchema>;
/** Body an agent sends from an automation conversation to propose one automation. */
export declare const createAutomationProposalSchema: z.ZodObject<{
    title: z.ZodString;
    instructions: z.ZodString;
    trigger: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"schedule">;
        cadence: z.ZodObject<{
            frequency: z.ZodEnum<{
                daily: "daily";
                monthly: "monthly";
                weekdays: "weekdays";
                weekly: "weekly";
            }>;
            dayOfWeek: z.ZodNullable<z.ZodOptional<z.ZodEnum<{
                friday: "friday";
                monday: "monday";
                saturday: "saturday";
                sunday: "sunday";
                thursday: "thursday";
                tuesday: "tuesday";
                wednesday: "wednesday";
            }>>>;
            dayOfMonth: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
            time: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"webhook">;
        caller: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"standing_check">;
        lookFor: z.ZodString;
        whenFound: z.ZodString;
    }, z.core.$strict>], "kind">;
    message: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>;
export type CreateAutomationProposal = z.infer<typeof createAutomationProposalSchema>;
export declare const acceptAutomationProposalSchema: z.ZodObject<{
    timezone: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AcceptAutomationProposal = z.infer<typeof acceptAutomationProposalSchema>;
export declare const declineAutomationProposalSchema: z.ZodObject<{}, z.core.$strict>;
export type DeclineAutomationProposal = z.infer<typeof declineAutomationProposalSchema>;
/** Start (or reopen) the conversation about automating a task. Omit agentId for the responsible agent. */
export declare const startAutomationConversationSchema: z.ZodObject<{
    agentId: z.ZodOptional<z.ZodString>;
    responsibilityId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type StartAutomationConversation = z.infer<typeof startAutomationConversationSchema>;
/** The proposed trigger as the card carries it, with server-derived words. */
export type ProposedAutomationTrigger = {
    kind: "schedule";
    cadence: RoutineSuggestionCadence;
    cadenceLabel: string;
    cronExpression: string;
} | {
    kind: "webhook";
    caller: string;
} | {
    kind: "standing_check";
    lookFor: string;
    whenFound: string;
};
export interface ProposeAutomationPayload {
    version: 1;
    /** The manual task being automated. */
    sourceIssueId: string;
    sourceIdentifier: string | null;
    sourceTitle: string;
    title: string;
    instructions: string;
    message: string | null;
    trigger: ProposedAutomationTrigger;
    /** Server-derived plain words for how it starts: "Every Monday at 9 AM", "When another system calls it", "Each time Analyst wakes up". */
    startLabel: string;
    /** The conversation's agent, who runs it. */
    assigneeAgentId: string;
    agentName: string;
    /** Copied from the source task. */
    projectId: string | null;
    /** Where it will be filed: every responsibility the source task is under, when proposed. */
    filedUnder: Array<{
        id: string;
        title: string;
    }>;
}
/**
 * `replaced`: a newer proposal took its place. `issue_closed`: the conversation
 * was cancelled. `withdrawn` and `addressee_deleted` are the administrative
 * outcomes every conversation card can reach.
 */
export declare const PROPOSE_AUTOMATION_OUTCOMES: readonly ["accepted", "declined", "replaced", "issue_closed", "withdrawn", "addressee_deleted"];
export type ProposeAutomationOutcome = (typeof PROPOSE_AUTOMATION_OUTCOMES)[number];
export interface ProposeAutomationResult {
    version: 1;
    outcome: ProposeAutomationOutcome;
    reason?: string | null;
    replacedByInteractionId?: string | null;
    /** Set once an accepted proposal's automation exists. */
    routineId?: string | null;
    routineTitle?: string | null;
    triggerId?: string | null;
    cadenceLabel?: string | null;
    timezone?: string | null;
    /** For a webhook: the address to call and how calls are secured (the secret itself is shown once, never stored here). */
    webhookUrl?: string | null;
    signingMode?: string | null;
    responsibilityIds?: string[];
}
export declare const proposeAutomationPayloadSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    sourceIssueId: z.ZodString;
    sourceIdentifier: z.ZodNullable<z.ZodString>;
    sourceTitle: z.ZodString;
    title: z.ZodString;
    instructions: z.ZodString;
    message: z.ZodNullable<z.ZodString>;
    trigger: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"schedule">;
        cadence: z.ZodObject<{
            frequency: z.ZodEnum<{
                daily: "daily";
                monthly: "monthly";
                weekdays: "weekdays";
                weekly: "weekly";
            }>;
            dayOfWeek: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
                friday: "friday";
                monday: "monday";
                saturday: "saturday";
                sunday: "sunday";
                thursday: "thursday";
                tuesday: "tuesday";
                wednesday: "wednesday";
            }>>>;
            dayOfMonth: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
            time: z.ZodString;
        }, z.core.$strip>;
        cadenceLabel: z.ZodString;
        cronExpression: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"webhook">;
        caller: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        kind: z.ZodLiteral<"standing_check">;
        lookFor: z.ZodString;
        whenFound: z.ZodString;
    }, z.core.$strip>], "kind">;
    startLabel: z.ZodString;
    assigneeAgentId: z.ZodString;
    agentName: z.ZodString;
    projectId: z.ZodNullable<z.ZodString>;
    filedUnder: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const proposeAutomationResultSchema: z.ZodObject<{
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
    routineId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    routineTitle: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    triggerId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    cadenceLabel: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    timezone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    webhookUrl: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    signingMode: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    responsibilityIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
/** The plain words for how a proposed automation starts. */
export declare function automationStartLabel(trigger: AutomationProposalTrigger, agentName: string): string;
/** Where a task's automation conversation stands. */
export declare const AUTOMATION_CONVERSATION_STATES: readonly ["none", "discussing", "proposal_waiting", "settled"];
export type AutomationConversationState = (typeof AUTOMATION_CONVERSATION_STATES)[number];
/** `GET`/`POST /api/issues/:id/automation-conversation`. */
export interface AutomationConversation {
    sourceIssueId: string;
    /**
     * `proposal_waiting`: a proposal waits for the person. `discussing`: the
     * conversation is open with nothing waiting. `settled`: the latest
     * conversation is finished, or its latest proposal was accepted. `none`:
     * there has been no conversation.
     */
    state: AutomationConversationState;
    /** The agent a new conversation would be held with; null when no agent can hold one. */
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
    proposal: ProposeAutomationInteraction | null;
}
/** `POST /api/issues/:id/automation-proposals/:interactionId/accept`. */
export interface AcceptedAutomationProposal {
    interaction: ProposeAutomationInteraction;
    routine: {
        id: string;
        title: string;
        assigneeAgentId: string | null;
        projectId: string | null;
        status: string;
    };
    /**
     * For a webhook only, and only in this response: the address, the secret
     * and how to send it. The secret is not stored on the card; a new one can
     * be made from the automation's page.
     */
    webhook: {
        url: string;
        secret: string;
        signingMode: string;
    } | null;
}
//# sourceMappingURL=responsibility-automation.d.ts.map