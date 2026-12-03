import { z } from "zod";
/**
 * Routine suggestions: after an agent finishes a task that plausibly recurs,
 * it may offer, once, to repeat that task on a schedule. The offer is a
 * `suggest_routine` conversation card on the finished task; accepting it
 * creates a routine with the task's agent and project. Experimental, behind
 * `enableResponsibilities`.
 *
 * The agent describes the cadence in a small structured form; the server
 * derives the schedule expression and the plain-words label from it, so the
 * words a person reads always match what will run.
 */
export declare const ROUTINE_SUGGESTION_FREQUENCIES: readonly ["daily", "weekdays", "weekly", "monthly"];
export type RoutineSuggestionFrequency = (typeof ROUTINE_SUGGESTION_FREQUENCIES)[number];
/** Index order matches cron day-of-week numbering (0 = Sunday). */
export declare const ROUTINE_SUGGESTION_WEEKDAYS: readonly ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
export type RoutineSuggestionWeekday = (typeof ROUTINE_SUGGESTION_WEEKDAYS)[number];
/** Monthly suggestions stay on days every month has. */
export declare const ROUTINE_SUGGESTION_MAX_DAY_OF_MONTH = 28;
export interface RoutineSuggestionCadence {
    frequency: RoutineSuggestionFrequency;
    /** Required for `weekly`; ignored otherwise. */
    dayOfWeek?: RoutineSuggestionWeekday | null;
    /** Required for `monthly` (1-28); ignored otherwise. */
    dayOfMonth?: number | null;
    /** Wall-clock time in the accepting person's time zone, 24-hour `HH:MM`. */
    time: string;
}
export interface SuggestRoutinePayload {
    version: 1;
    /** What would repeat; becomes the routine title. */
    title: string;
    /** What each run should do; becomes the routine description. */
    instructions: string;
    /** The agent's short, plain-words offer shown on the card. */
    message: string | null;
    cadence: RoutineSuggestionCadence;
    /** Server-derived from `cadence`, for example "Every Monday at 9 AM". */
    cadenceLabel: string;
    /** Server-derived five-field schedule expression. */
    cronExpression: string;
    /** Copied from the task when the offer is made. */
    assigneeAgentId: string;
    projectId: string | null;
}
export declare const SUGGEST_ROUTINE_OUTCOMES: readonly ["accepted", "declined", "withdrawn", "issue_closed", "addressee_deleted", "skipped"];
export type SuggestRoutineOutcome = (typeof SUGGEST_ROUTINE_OUTCOMES)[number];
export interface SuggestRoutineResult {
    version: 1;
    outcome: SuggestRoutineOutcome;
    reason?: string | null;
    /** Set once an accepted offer's routine exists. */
    routineId?: string | null;
    routineTitle?: string | null;
    cadenceLabel?: string | null;
    timezone?: string | null;
    /** Responsibilities the new routine was filed under (empty when the task was loose). */
    responsibilityIds?: string[];
}
export declare const routineSuggestionCadenceSchema: z.ZodObject<{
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
/** Body an agent sends to offer a routine for the task it just finished. */
export declare const createRoutineSuggestionSchema: z.ZodObject<{
    title: z.ZodString;
    instructions: z.ZodString;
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
    message: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>;
export type CreateRoutineSuggestion = z.infer<typeof createRoutineSuggestionSchema>;
/** Accepting may name the person's IANA time zone; the schedule runs in it. */
export declare const acceptRoutineSuggestionSchema: z.ZodObject<{
    timezone: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type AcceptRoutineSuggestion = z.infer<typeof acceptRoutineSuggestionSchema>;
export declare const declineRoutineSuggestionSchema: z.ZodObject<{}, z.core.$strict>;
export type DeclineRoutineSuggestion = z.infer<typeof declineRoutineSuggestionSchema>;
export declare const suggestRoutinePayloadSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    title: z.ZodString;
    instructions: z.ZodString;
    message: z.ZodNullable<z.ZodString>;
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
    cadenceLabel: z.ZodString;
    cronExpression: z.ZodString;
    assigneeAgentId: z.ZodString;
    projectId: z.ZodNullable<z.ZodString>;
}, z.core.$strip>;
export declare const suggestRoutineResultSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    outcome: z.ZodEnum<{
        accepted: "accepted";
        addressee_deleted: "addressee_deleted";
        declined: "declined";
        issue_closed: "issue_closed";
        skipped: "skipped";
        withdrawn: "withdrawn";
    }>;
    reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    routineId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    routineTitle: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    cadenceLabel: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    timezone: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    responsibilityIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
/** Five-field cron for a cadence, evaluated in the routine trigger's time zone. */
export declare function routineSuggestionCronExpression(cadence: RoutineSuggestionCadence): string;
/** Plain words for a cadence, for example "Every Monday at 9 AM". */
export declare function routineSuggestionCadenceLabel(cadence: RoutineSuggestionCadence): string;
/**
 * Standing instruction added to a task's prompt while routine suggestions are
 * enabled (legacy adapters and native runners alike). Keep it short: it rides
 * on every eligible task.
 */
export declare function routineSuggestionAgentGuidance(issueId: string): string;
//# sourceMappingURL=routine-suggestions.d.ts.map