import { z } from "zod";
/**
 * Standing checks (experimental, `enableResponsibilities`): an instruction an
 * agent carries out each time its heartbeat timer wakes it, without a task
 * being created per wake-up. A standing check is a routine whose only trigger
 * is of kind `heartbeat`; that trigger never fires a run. Instead the agent's
 * timer wake lists its active standing checks, and the agent reports what it
 * found for each through `POST /api/routines/:id/standing-check-results`.
 */
export declare const STANDING_CHECK_OUTCOMES: readonly ["nothing_needed", "acted"];
export type StandingCheckOutcome = (typeof STANDING_CHECK_OUTCOMES)[number];
export declare const STANDING_CHECK_OUTCOME_LABEL: Record<StandingCheckOutcome, string>;
/** Body an agent sends after carrying out one standing check on a wake-up. */
export declare const reportStandingCheckSchema: z.ZodObject<{
    outcome: z.ZodEnum<{
        acted: "acted";
        nothing_needed: "nothing_needed";
    }>;
    note: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    issueId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>;
export type ReportStandingCheck = z.infer<typeof reportStandingCheckSchema>;
/** What `POST /api/routines/:id/standing-check-results` returns. */
export interface StandingCheckReported {
    routineId: string;
    runId: string;
    checkedAt: string;
    outcome: StandingCheckOutcome;
    note: string | null;
    issueId: string | null;
}
//# sourceMappingURL=standing-checks.d.ts.map