import { z } from "zod";
/**
 * Agent-written status for a responsibility (experimental,
 * `enableResponsibilities`). Besides the status the server derives from the
 * number, a responsibility can carry a status that an agent wrote: behind, at
 * risk or on track (or that it cannot tell yet), one plain line saying why,
 * optionally a little detail, who wrote it and when. Each report is kept; the
 * newest is current. A person may correct it; the record then says a person
 * wrote it.
 *
 * The rules live here, pure, so the server, the agent's prompt and the views
 * agree on them: who the reporter is, what a report may say, and when it is
 * out of date.
 */
/** `unknown`: the agent looked and cannot tell yet. */
export declare const RESPONSIBILITY_STATUS_REPORT_STATUSES: readonly ["behind", "at_risk", "on_track", "unknown"];
export type ResponsibilityStatusReportStatus = (typeof RESPONSIBILITY_STATUS_REPORT_STATUSES)[number];
export declare const RESPONSIBILITY_STATUS_REPORT_LABEL: Record<ResponsibilityStatusReportStatus, string>;
/** A report older than this many days reads as out of date (it is still shown). */
export declare const RESPONSIBILITY_STATUS_REPORT_FRESH_DAYS = 7;
/** Past reports one read returns, newest first. */
export declare const RESPONSIBILITY_STATUS_REPORT_HISTORY_LIMIT = 10;
export declare const RESPONSIBILITY_STATUS_REPORT_MESSAGE_MAX = 200;
export declare const RESPONSIBILITY_STATUS_REPORT_DETAIL_MAX = 800;
/**
 * The body of a report, whoever writes it. The author is never in the body:
 * the server records the agent or person who sent it.
 */
export declare const writeResponsibilityStatusReportSchema: z.ZodObject<{
    status: z.ZodEnum<{
        at_risk: "at_risk";
        behind: "behind";
        on_track: "on_track";
        unknown: "unknown";
    }>;
    message: z.ZodString;
    detail: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>;
export type WriteResponsibilityStatusReport = z.infer<typeof writeResponsibilityStatusReportSchema>;
/** The owner asks the reporter for an update. Nothing to send: the server picks the reporter. */
export declare const requestResponsibilityStatusUpdateSchema: z.ZodObject<{}, z.core.$strict>;
export type RequestResponsibilityStatusUpdate = z.infer<typeof requestResponsibilityStatusUpdateSchema>;
/** One report. Exactly one of `agentId` and `userId` is set, or neither once the agent is deleted. */
export interface ResponsibilityStatusReportEntry {
    status: ResponsibilityStatusReportStatus;
    message: string;
    agentId: string | null;
    userId: string | null;
    /** ISO time it was written. */
    writtenAt: string;
}
export interface ResponsibilityStatusReportCurrent extends ResponsibilityStatusReportEntry {
    detail: string | null;
    /** Older than `RESPONSIBILITY_STATUS_REPORT_FRESH_DAYS`. */
    outOfDate: boolean;
}
/**
 * `GET /api/responsibilities/:id/status-report` and
 * `POST /api/responsibilities/:id/status-report/request`.
 */
export interface ResponsibilityStatusReportState {
    current: ResponsibilityStatusReportCurrent | null;
    /** The agent with the best total view of it (see `chooseResponsibilityReporter`); null when the company has no agent that can take work. */
    reporterAgentId: string | null;
    /** The owner asked the reporter for an update and no report has come since. */
    updateRequested: boolean;
    /** Newest first, at most `RESPONSIBILITY_STATUS_REPORT_HISTORY_LIMIT`, the current one included. */
    history: ResponsibilityStatusReportEntry[];
}
/** Why the reporter is who it is. */
export type ResponsibilityReporterBasis = "works_under" | "top_agent" | "first_agent";
export interface ResponsibilityStatusReportSummary {
    responsibilityId: string;
    current: ResponsibilityStatusReportCurrent | null;
    reporterAgentId: string | null;
    reporterBasis: ResponsibilityReporterBasis | null;
    updateRequested: boolean;
}
/** `GET /api/companies/:companyId/responsibilities/status-reports`: every active responsibility of the owner, in one read. */
export interface ResponsibilityStatusReportsOverview {
    ownerUserId: string;
    freshDays: number;
    reports: ResponsibilityStatusReportSummary[];
}
/** True when the report is older than `days` (default `RESPONSIBILITY_STATUS_REPORT_FRESH_DAYS`). */
export declare function responsibilityStatusReportOutOfDate(writtenAt: Date | string, now: Date, days?: number): boolean;
/** One agent's work under a responsibility: directly, or through a linked project. */
export interface ResponsibilityReporterCandidate {
    agentId: string;
    /** Open tasks under it assigned to the agent. */
    openTasks: number;
    /** Routines under it (not archived) assigned to the agent. */
    routines: number;
    /** Unfinished linked projects the agent leads. */
    ledProjects: number;
    /** The agent runs the responsibility (`runByAgentId`). */
    runsIt: boolean;
    /** The latest update of any of that work. */
    lastActivityAt: Date | string | null;
}
export interface ResponsibilityReporterAgent {
    id: string;
    role: string | null;
    reportsTo: string | null;
    createdAt: Date | string;
    /** Assignable and not paused, terminated or awaiting approval. */
    canTakeWork: boolean;
}
/** How much an agent does under a responsibility: each open task, routine and led project counts one; running it counts one more. */
export declare function responsibilityReporterScore(candidate: Omit<ResponsibilityReporterCandidate, "agentId" | "lastActivityAt">): number;
/**
 * The agent with the best total view of a responsibility, who writes its
 * status:
 * 1. Of the agents that can take work, the one doing the most under it
 *    (`responsibilityReporterScore`), ties broken by the most recent activity
 *    there, then by running it, then by who was created first.
 * 2. When no such agent works under it: the organization's top agent (a CEO
 *    reporting to nobody, else the first-created agent reporting to nobody).
 * 3. Else the first-created agent that can take work. Null when there is none.
 */
export declare function chooseResponsibilityReporter(candidates: readonly ResponsibilityReporterCandidate[], agents: readonly ResponsibilityReporterAgent[]): {
    agentId: string;
    basis: ResponsibilityReporterBasis;
} | null;
//# sourceMappingURL=responsibility-status-reports.d.ts.map