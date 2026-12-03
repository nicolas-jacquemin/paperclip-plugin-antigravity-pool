import { z } from "zod";
import type { ProposeDashboardChangesInteraction } from "./types/issue.js";
/**
 * A person's Dashboard, edited by talking to an agent (experimental
 * `enableResponsibilities`). The Dashboard is the areas a person has something
 * in and, under each, the responsibilities they own, each one sentence of what
 * must be true. An agent in the person's dashboard conversation proposes a
 * change set; nothing is applied until a person accepts it, and every applied
 * change is saved as a version the person can go back to.
 */
/** `create`: get to know the person, then draft a first dashboard. `edit`: change the one they have. */
export declare const RESPONSIBILITY_DASHBOARD_MODES: readonly ["create", "edit"];
export type ResponsibilityDashboardMode = (typeof RESPONSIBILITY_DASHBOARD_MODES)[number];
/** Versions kept per person; older ones are pruned when a new one is saved. */
export declare const RESPONSIBILITY_DASHBOARD_VERSION_LIMIT = 30;
/** The most changes one proposal may carry. */
export declare const RESPONSIBILITY_DASHBOARD_CHANGE_LIMIT = 60;
/** A responsibility's sentence is stored as its title, so it shares the title's limit. */
export declare const RESPONSIBILITY_DASHBOARD_SENTENCE_MAX = 200;
/** How long the Dashboard offers Undo for the latest applied change. */
export declare const RESPONSIBILITY_DASHBOARD_UNDO_HOURS = 24;
/**
 * Who caused a version. `change_set`: an agent's change, either a proposal a
 * person applied (`interactionId` set) or a change an agent made for the
 * person with its responsibility tools (no `interactionId`). `person`: changes
 * made by hand since the last version (picked up before the next agent change
 * and whenever the version list is opened). `restore`: a person went back to
 * an earlier version.
 */
export declare const RESPONSIBILITY_DASHBOARD_VERSION_CAUSES: readonly ["change_set", "person", "restore"];
export type ResponsibilityDashboardVersionCause = (typeof RESPONSIBILITY_DASHBOARD_VERSION_CAUSES)[number];
export declare const RESPONSIBILITY_DASHBOARD_CHANGE_OPS: readonly ["add_area", "rename_area", "remove_area", "add_responsibility", "reword_responsibility", "move_responsibility", "remove_responsibility"];
export type ResponsibilityDashboardChangeOp = (typeof RESPONSIBILITY_DASHBOARD_CHANGE_OPS)[number];
/** Changes that take something away: each must say why. */
export declare const RESPONSIBILITY_DASHBOARD_REMOVAL_OPS: readonly ResponsibilityDashboardChangeOp[];
export declare const responsibilityDashboardChangeInputSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    op: z.ZodLiteral<"add_area">;
    ref: z.ZodString;
    name: z.ZodString;
    reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"rename_area">;
    areaId: z.ZodString;
    name: z.ZodString;
    reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"remove_area">;
    areaId: z.ZodString;
    reason: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"add_responsibility">;
    areaId: z.ZodOptional<z.ZodString>;
    areaRef: z.ZodOptional<z.ZodString>;
    sentence: z.ZodString;
    reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"reword_responsibility">;
    responsibilityId: z.ZodString;
    sentence: z.ZodString;
    reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"move_responsibility">;
    responsibilityId: z.ZodString;
    areaId: z.ZodOptional<z.ZodString>;
    areaRef: z.ZodOptional<z.ZodString>;
    reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>, z.ZodObject<{
    op: z.ZodLiteral<"remove_responsibility">;
    responsibilityId: z.ZodString;
    reason: z.ZodString;
}, z.core.$strict>], "op">;
export type ResponsibilityDashboardChangeInput = z.infer<typeof responsibilityDashboardChangeInputSchema>;
/**
 * The checks a change set passes on its own, without reading any data: each
 * new area's ref is unique and used only after it is added; add and move name
 * exactly one area; nothing is changed twice in contradictory ways.
 */
export declare function responsibilityDashboardChangeSetIssues(changes: readonly ResponsibilityDashboardChangeInput[]): Array<{
    index: number;
    message: string;
}>;
/** Body an agent sends from the dashboard conversation: an ordered list of plain changes. */
export declare const createDashboardChangeSetSchema: z.ZodObject<{
    message: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    changes: z.ZodArray<z.ZodDiscriminatedUnion<[z.ZodObject<{
        op: z.ZodLiteral<"add_area">;
        ref: z.ZodString;
        name: z.ZodString;
        reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"rename_area">;
        areaId: z.ZodString;
        name: z.ZodString;
        reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"remove_area">;
        areaId: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"add_responsibility">;
        areaId: z.ZodOptional<z.ZodString>;
        areaRef: z.ZodOptional<z.ZodString>;
        sentence: z.ZodString;
        reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"reword_responsibility">;
        responsibilityId: z.ZodString;
        sentence: z.ZodString;
        reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"move_responsibility">;
        responsibilityId: z.ZodString;
        areaId: z.ZodOptional<z.ZodString>;
        areaRef: z.ZodOptional<z.ZodString>;
        reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    }, z.core.$strict>, z.ZodObject<{
        op: z.ZodLiteral<"remove_responsibility">;
        responsibilityId: z.ZodString;
        reason: z.ZodString;
    }, z.core.$strict>], "op">>;
}, z.core.$strict>;
export type CreateDashboardChangeSet = z.infer<typeof createDashboardChangeSetSchema>;
/**
 * Applying a proposal. `keep` lists the changes to apply, by index; the rest
 * are dropped. Leave it out to apply all of them. A kept change may not
 * depend on a dropped one (`dependsOn` on each change says which it needs).
 */
export declare const acceptDashboardChangeSetSchema: z.ZodObject<{
    keep: z.ZodOptional<z.ZodArray<z.ZodNumber>>;
}, z.core.$strict>;
export type AcceptDashboardChangeSet = z.infer<typeof acceptDashboardChangeSetSchema>;
export declare const declineDashboardChangeSetSchema: z.ZodObject<{}, z.core.$strict>;
export type DeclineDashboardChangeSet = z.infer<typeof declineDashboardChangeSetSchema>;
/** Start (or reopen) a person's dashboard conversation. Board: `ownerUserId` defaults to the acting user. */
export declare const startDashboardConversationSchema: z.ZodObject<{
    mode: z.ZodEnum<{
        create: "create";
        edit: "edit";
    }>;
    ownerUserId: z.ZodOptional<z.ZodString>;
    agentId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type StartDashboardConversation = z.infer<typeof startDashboardConversationSchema>;
/** Go back to a saved version. */
export declare const restoreDashboardVersionSchema: z.ZodObject<{}, z.core.$strict>;
export type RestoreDashboardVersion = z.infer<typeof restoreDashboardVersionSchema>;
export declare const responsibilityDashboardQuerySchema: z.ZodObject<{
    ownerUserId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ResponsibilityDashboardQuery = z.infer<typeof responsibilityDashboardQuerySchema>;
/** One responsibility as the card names it. */
export interface ResponsibilityDashboardItemRef {
    id: string;
    sentence: string;
}
/**
 * One change as the card shows it, with its words resolved when it was
 * proposed so it reads the same later. Fields a change does not use are null.
 */
export interface ResponsibilityDashboardChange {
    index: number;
    op: ResponsibilityDashboardChangeOp;
    reason: string | null;
    /** Indexes of the changes this one needs: a responsibility filed under a new area needs that area. */
    dependsOn: number[];
    /** The area the card groups it under: an existing area's id, or null for a new one (then `groupRef`). */
    groupAreaId: string | null;
    /** For a new area, its ref; changes filed under it carry the same one. */
    groupRef: string | null;
    /** The group's name as it reads today (a new area's own name). */
    groupName: string;
    /** add_area and rename_area: the name it will have. */
    name: string | null;
    /** rename_area: the name it has today. */
    fromName: string | null;
    responsibilityId: string | null;
    /** add_responsibility and reword_responsibility: the sentence it will read. */
    sentence: string | null;
    /** reword, move and remove: the sentence it reads today. */
    fromSentence: string | null;
    /** move_responsibility: the area it is in today. */
    fromAreaId: string | null;
    fromAreaName: string | null;
    /** remove_area: the person's responsibilities in it that are let go with it, unless another kept change moves or removes them. */
    lettingGo: ResponsibilityDashboardItemRef[];
    /** rename_area: how many other people have responsibilities in this area (it is renamed for them too). */
    sharedWith: number;
}
export interface ProposeDashboardChangesPayload {
    version: 1;
    ownerUserId: string;
    mode: ResponsibilityDashboardMode;
    message: string | null;
    changes: ResponsibilityDashboardChange[];
}
/**
 * `replaced`: a newer proposal took its place. `issue_closed`: the
 * conversation was cancelled. `withdrawn` and `addressee_deleted` are the
 * administrative outcomes every conversation card can reach.
 */
export declare const PROPOSE_DASHBOARD_CHANGES_OUTCOMES: readonly ["accepted", "declined", "replaced", "issue_closed", "withdrawn", "addressee_deleted"];
export type ProposeDashboardChangesOutcome = (typeof PROPOSE_DASHBOARD_CHANGES_OUTCOMES)[number];
export interface ProposeDashboardChangesResult {
    version: 1;
    outcome: ProposeDashboardChangesOutcome;
    reason?: string | null;
    replacedByInteractionId?: string | null;
    /** For `accepted`: the indexes of the changes the person dropped. */
    dropped?: number[] | null;
    /** For `accepted`: the version saved after applying (and the one before it, which Undo restores). */
    versionId?: string | null;
    previousVersionId?: string | null;
    /** For `accepted`: what changed, in one line. */
    summary?: string | null;
}
export declare const proposeDashboardChangesPayloadSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    ownerUserId: z.ZodString;
    mode: z.ZodEnum<{
        create: "create";
        edit: "edit";
    }>;
    message: z.ZodNullable<z.ZodString>;
    changes: z.ZodArray<z.ZodObject<{
        index: z.ZodNumber;
        op: z.ZodEnum<{
            add_area: "add_area";
            add_responsibility: "add_responsibility";
            move_responsibility: "move_responsibility";
            remove_area: "remove_area";
            remove_responsibility: "remove_responsibility";
            rename_area: "rename_area";
            reword_responsibility: "reword_responsibility";
        }>;
        reason: z.ZodNullable<z.ZodString>;
        dependsOn: z.ZodArray<z.ZodNumber>;
        groupAreaId: z.ZodNullable<z.ZodString>;
        groupRef: z.ZodNullable<z.ZodString>;
        groupName: z.ZodString;
        name: z.ZodNullable<z.ZodString>;
        fromName: z.ZodNullable<z.ZodString>;
        responsibilityId: z.ZodNullable<z.ZodString>;
        sentence: z.ZodNullable<z.ZodString>;
        fromSentence: z.ZodNullable<z.ZodString>;
        fromAreaId: z.ZodNullable<z.ZodString>;
        fromAreaName: z.ZodNullable<z.ZodString>;
        lettingGo: z.ZodArray<z.ZodObject<{
            id: z.ZodString;
            sentence: z.ZodString;
        }, z.core.$strip>>;
        sharedWith: z.ZodNumber;
    }, z.core.$strip>>;
}, z.core.$strip>;
export declare const proposeDashboardChangesResultSchema: z.ZodObject<{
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
    dropped: z.ZodOptional<z.ZodNullable<z.ZodArray<z.ZodNumber>>>;
    versionId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    previousVersionId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    summary: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
/**
 * The changes that go when `index` is dropped (it and everything that needs
 * it, transitively), and the ones that come back with it when kept (it and
 * everything it needs). The card uses both so a person never keeps a change
 * whose area was dropped.
 */
export declare function dashboardChangesDroppedWith(changes: readonly Pick<ResponsibilityDashboardChange, "index" | "dependsOn">[], index: number): number[];
export declare function dashboardChangesKeptWith(changes: readonly Pick<ResponsibilityDashboardChange, "index" | "dependsOn">[], index: number): number[];
/** Kept changes that need a dropped one; empty when the kept set stands on its own. */
export declare function dashboardChangesMissingDependencies(changes: readonly Pick<ResponsibilityDashboardChange, "index" | "dependsOn">[], keep: ReadonlySet<number>): Array<{
    index: number;
    needs: number;
}>;
/** One area as a version holds it. Versions saved since agents could change areas also hold its description. */
export interface ResponsibilityDashboardSnapshotArea {
    id: string;
    title: string;
    status: string;
    sortOrder: number;
    description?: string | null;
}
/** The projects, tasks, routines and skills filed directly under a responsibility, each sorted. */
export interface ResponsibilityDashboardSnapshotLinks {
    projectIds: string[];
    issueIds: string[];
    routineIds: string[];
    /** Absent in versions saved before skills could be filed; restoring one leaves filed skills as they are. */
    skillIds?: string[];
}
/**
 * One responsibility as a version holds it: its sentence fields, area, status
 * and order. Versions saved since agents could change responsibilities for a
 * person also hold what is filed under it, its description and the agent that
 * runs it; restoring an older version leaves those as they are.
 */
export interface ResponsibilityDashboardSnapshotResponsibility {
    id: string;
    title: string;
    standard: string | null;
    areaId: string | null;
    status: string;
    sortOrder: number;
    links?: ResponsibilityDashboardSnapshotLinks;
    description?: string | null;
    runByAgentId?: string | null;
    evidence?: string | null;
    healthOverride?: string | null;
    healthNote?: string | null;
}
/**
 * A person's dashboard at one moment: every area they have an active
 * responsibility in (plus empty areas their dashboard changes created that are
 * still there), and every responsibility they own that is active. Sorted by id
 * so identical dashboards compare equal.
 */
export interface ResponsibilityDashboardSnapshot {
    version: 1;
    areas: ResponsibilityDashboardSnapshotArea[];
    responsibilities: ResponsibilityDashboardSnapshotResponsibility[];
    /**
     * Areas the change that produced this version created or changed; while
     * they are not archived they stay on the dashboard (an empty one too), so
     * the change can be undone.
     */
    createdAreaIds: string[];
}
export declare const responsibilityDashboardSnapshotSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    areas: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        status: z.ZodString;
        sortOrder: z.ZodNumber;
        description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    responsibilities: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        title: z.ZodString;
        standard: z.ZodNullable<z.ZodString>;
        areaId: z.ZodNullable<z.ZodString>;
        status: z.ZodString;
        sortOrder: z.ZodNumber;
        links: z.ZodOptional<z.ZodObject<{
            projectIds: z.ZodArray<z.ZodString>;
            issueIds: z.ZodArray<z.ZodString>;
            routineIds: z.ZodArray<z.ZodString>;
            skillIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strip>>;
        description: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        runByAgentId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        evidence: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        healthOverride: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        healthNote: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    }, z.core.$strip>>;
    createdAreaIds: z.ZodDefault<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
/** One saved version in the list: when, who, what changed. */
export interface ResponsibilityDashboardVersionSummary {
    id: string;
    cause: ResponsibilityDashboardVersionCause;
    /** One plain line of what changed since the version before it. */
    summary: string;
    actorUserId: string | null;
    /** For `change_set`: the agent that proposed it, or that made it for the person. */
    actorAgentId: string | null;
    /** For `change_set`: the proposal a person applied; null when the agent made the change for them. */
    interactionId: string | null;
    /** The version this one followed: Undo restores it. */
    previousVersionId: string | null;
    /** For `restore`: the version that was restored. */
    restoredFromVersionId: string | null;
    createdAt: Date;
}
/** `GET /api/companies/:companyId/responsibility-dashboard/versions`. Newest first; the first is the dashboard as it is now. */
export interface ResponsibilityDashboardVersionList {
    ownerUserId: string;
    versions: ResponsibilityDashboardVersionSummary[];
}
/** Where a person's dashboard conversation stands. */
export declare const RESPONSIBILITY_DASHBOARD_CONVERSATION_STATES: readonly ["none", "discussing", "proposal_waiting", "settled"];
export type ResponsibilityDashboardConversationState = (typeof RESPONSIBILITY_DASHBOARD_CONVERSATION_STATES)[number];
/** `GET /api/companies/:companyId/responsibility-dashboard`: what the Dashboard's edit module shows. */
export interface ResponsibilityDashboardState {
    ownerUserId: string;
    /** True when the person owns no active responsibility and none is proposed. */
    empty: boolean;
    /**
     * `proposal_waiting`: proposed changes wait for the person. `discussing`:
     * the conversation is open with no proposal waiting. `settled`: the latest
     * conversation is finished, or its latest proposal was applied. `none`:
     * there has been no conversation.
     */
    state: ResponsibilityDashboardConversationState;
    /** The agent a new conversation would be held with; null when no agent in the company can hold one. */
    defaultAgentId: string | null;
    /** The latest conversation that was not cancelled. */
    conversation: {
        issueId: string;
        identifier: string | null;
        title: string;
        status: string;
        agentId: string | null;
        mode: ResponsibilityDashboardMode;
        createdAt: Date;
    } | null;
    /** The pending proposal, if any (at most one is pending at a time). */
    proposal: ProposeDashboardChangesInteraction | null;
    /**
     * The latest version when it is an applied change set or a restore saved in
     * the last `RESPONSIBILITY_DASHBOARD_UNDO_HOURS`: the Dashboard shows what
     * changed and offers Undo (restore `previousVersionId`). Null otherwise.
     */
    latestChange: ResponsibilityDashboardVersionSummary | null;
}
/** `POST /api/issues/:id/dashboard-changes/:interactionId/accept`. */
export interface AcceptedDashboardChangeSet {
    interaction: ProposeDashboardChangesInteraction;
    version: ResponsibilityDashboardVersionSummary;
}
/** `POST /api/responsibility-dashboard-versions/:id/restore`. */
export interface RestoredDashboardVersion {
    version: ResponsibilityDashboardVersionSummary;
}
/** The one sentence a responsibility reads as on the Dashboard: its bar sentence, or its title when there is none. */
export declare function responsibilityDashboardSentence(row: {
    standard: string | null;
    title: string;
}): string;
/** One key per filed item, such as `routine:<id>`, for comparing two versions. */
export declare function snapshotLinkKeys(links: ResponsibilityDashboardSnapshotLinks): string[];
/**
 * One plain line of what changed from one snapshot to the next, e.g. "Added 2
 * areas and 5 responsibilities, let go of 1 responsibility". With no earlier
 * snapshot it says what the dashboard holds.
 */
export declare function responsibilityDashboardChangeSummary(before: ResponsibilityDashboardSnapshot | null, after: ResponsibilityDashboardSnapshot): string;
//# sourceMappingURL=responsibility-dashboard.d.ts.map