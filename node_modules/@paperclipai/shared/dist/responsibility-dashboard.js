import { z } from "zod";
/**
 * A person's Dashboard, edited by talking to an agent (experimental
 * `enableResponsibilities`). The Dashboard is the areas a person has something
 * in and, under each, the responsibilities they own, each one sentence of what
 * must be true. An agent in the person's dashboard conversation proposes a
 * change set; nothing is applied until a person accepts it, and every applied
 * change is saved as a version the person can go back to.
 */
/** `create`: get to know the person, then draft a first dashboard. `edit`: change the one they have. */
export const RESPONSIBILITY_DASHBOARD_MODES = ["create", "edit"];
/** Versions kept per person; older ones are pruned when a new one is saved. */
export const RESPONSIBILITY_DASHBOARD_VERSION_LIMIT = 30;
/** The most changes one proposal may carry. */
export const RESPONSIBILITY_DASHBOARD_CHANGE_LIMIT = 60;
/** A responsibility's sentence is stored as its title, so it shares the title's limit. */
export const RESPONSIBILITY_DASHBOARD_SENTENCE_MAX = 200;
/** How long the Dashboard offers Undo for the latest applied change. */
export const RESPONSIBILITY_DASHBOARD_UNDO_HOURS = 24;
/**
 * Who caused a version. `change_set`: an agent's change, either a proposal a
 * person applied (`interactionId` set) or a change an agent made for the
 * person with its responsibility tools (no `interactionId`). `person`: changes
 * made by hand since the last version (picked up before the next agent change
 * and whenever the version list is opened). `restore`: a person went back to
 * an earlier version.
 */
export const RESPONSIBILITY_DASHBOARD_VERSION_CAUSES = ["change_set", "person", "restore"];
export const RESPONSIBILITY_DASHBOARD_CHANGE_OPS = [
    "add_area",
    "rename_area",
    "remove_area",
    "add_responsibility",
    "reword_responsibility",
    "move_responsibility",
    "remove_responsibility",
];
/** Changes that take something away: each must say why. */
export const RESPONSIBILITY_DASHBOARD_REMOVAL_OPS = ["remove_area", "remove_responsibility"];
// ---------------------------------------------------------------------------
// What the agent sends
// ---------------------------------------------------------------------------
const areaName = z.string().trim().min(1).max(200);
const sentence = z.string().trim().min(1).max(RESPONSIBILITY_DASHBOARD_SENTENCE_MAX);
const optionalReason = z.string().trim().min(1).max(300).optional().nullable();
const requiredReason = z.string().trim().min(1, "Say why in one line (reason)").max(300);
/** A key the agent picks for a new area so later changes in the same proposal can file under it. */
const areaRef = z.string().trim().min(1).max(40);
const id = z.string().uuid();
const addArea = z.object({ op: z.literal("add_area"), ref: areaRef, name: areaName, reason: optionalReason }).strict();
const renameArea = z.object({ op: z.literal("rename_area"), areaId: id, name: areaName, reason: optionalReason }).strict();
const removeArea = z.object({ op: z.literal("remove_area"), areaId: id, reason: requiredReason }).strict();
const addResponsibility = z.object({
    op: z.literal("add_responsibility"),
    /** An existing area, or `areaRef` of an `add_area` earlier in the list. Exactly one. */
    areaId: id.optional(),
    areaRef: areaRef.optional(),
    sentence,
    reason: optionalReason,
}).strict();
const rewordResponsibility = z.object({
    op: z.literal("reword_responsibility"),
    responsibilityId: id,
    sentence,
    reason: optionalReason,
}).strict();
const moveResponsibility = z.object({
    op: z.literal("move_responsibility"),
    responsibilityId: id,
    areaId: id.optional(),
    areaRef: areaRef.optional(),
    reason: optionalReason,
}).strict();
const removeResponsibility = z.object({
    op: z.literal("remove_responsibility"),
    responsibilityId: id,
    reason: requiredReason,
}).strict();
export const responsibilityDashboardChangeInputSchema = z.discriminatedUnion("op", [
    addArea,
    renameArea,
    removeArea,
    addResponsibility,
    rewordResponsibility,
    moveResponsibility,
    removeResponsibility,
]);
/**
 * The checks a change set passes on its own, without reading any data: each
 * new area's ref is unique and used only after it is added; add and move name
 * exactly one area; nothing is changed twice in contradictory ways.
 */
export function responsibilityDashboardChangeSetIssues(changes) {
    const issues = [];
    const refs = new Map();
    const newNames = new Set();
    const touched = new Map();
    const areaOps = new Map();
    const areaChanges = new Map();
    const note = (map, key, op) => {
        const set = map.get(key) ?? new Set();
        set.add(op);
        map.set(key, set);
        return set;
    };
    changes.forEach((change, index) => {
        if (change.op === "add_area") {
            if (refs.has(change.ref))
                issues.push({ index, message: `Two new areas use the ref "${change.ref}"; give each its own` });
            refs.set(change.ref, index);
            const key = change.name.trim().toLowerCase();
            if (newNames.has(key))
                issues.push({ index, message: `"${change.name}" is added twice` });
            newNames.add(key);
            return;
        }
        if (change.op === "add_responsibility" || change.op === "move_responsibility") {
            const both = change.areaId !== undefined && change.areaRef !== undefined;
            const neither = change.areaId === undefined && change.areaRef === undefined;
            if (both || neither)
                issues.push({ index, message: "Name the area with exactly one of areaId (an existing area) or areaRef (a new one added earlier in this list)" });
            if (change.areaRef !== undefined && !refs.has(change.areaRef)) {
                issues.push({ index, message: `No add_area earlier in this list has the ref "${change.areaRef}"` });
            }
            if (change.areaId)
                note(areaOps, change.areaId, change.op);
        }
        if (change.op === "rename_area" || change.op === "remove_area") {
            const seen = areaChanges.get(change.areaId) ?? [];
            if (seen.includes(change.op)) {
                issues.push({ index, message: change.op === "rename_area" ? "This area is renamed twice" : "This area is removed twice" });
            }
            if (seen.includes(change.op === "rename_area" ? "remove_area" : "rename_area")) {
                issues.push({ index, message: "An area cannot be renamed and removed in the same proposal" });
            }
            seen.push(change.op);
            areaChanges.set(change.areaId, seen);
            note(areaOps, change.areaId, change.op);
        }
        if ("responsibilityId" in change) {
            const ops = touched.get(change.responsibilityId) ?? new Set();
            if (ops.has(change.op))
                issues.push({ index, message: "This responsibility already has that change in this proposal" });
            if (change.op === "remove_responsibility" ? ops.size > 0 : ops.has("remove_responsibility")) {
                issues.push({ index, message: "A responsibility that is removed cannot also be reworded or moved" });
            }
            ops.add(change.op);
            touched.set(change.responsibilityId, ops);
        }
    });
    for (const [areaId, ops] of areaOps) {
        if (!ops.has("remove_area"))
            continue;
        if (ops.has("add_responsibility") || ops.has("move_responsibility")) {
            const index = changes.findIndex((change) => change.op === "remove_area" && change.areaId === areaId);
            issues.push({ index, message: "An area that is removed cannot also receive a responsibility" });
        }
    }
    return issues;
}
/** Body an agent sends from the dashboard conversation: an ordered list of plain changes. */
export const createDashboardChangeSetSchema = z
    .object({
    /** One plain sentence to the person. */
    message: z.string().trim().min(1).max(500).optional().nullable(),
    changes: z.array(responsibilityDashboardChangeInputSchema).min(1).max(RESPONSIBILITY_DASHBOARD_CHANGE_LIMIT),
})
    .strict()
    .superRefine((value, ctx) => {
    for (const issue of responsibilityDashboardChangeSetIssues(value.changes)) {
        ctx.addIssue({ code: "custom", path: ["changes", issue.index], message: issue.message });
    }
});
/**
 * Applying a proposal. `keep` lists the changes to apply, by index; the rest
 * are dropped. Leave it out to apply all of them. A kept change may not
 * depend on a dropped one (`dependsOn` on each change says which it needs).
 */
export const acceptDashboardChangeSetSchema = z
    .object({
    keep: z
        .array(z.number().int().min(0).max(RESPONSIBILITY_DASHBOARD_CHANGE_LIMIT - 1))
        .min(1, "Keep at least one change, or say the proposal is not right")
        .max(RESPONSIBILITY_DASHBOARD_CHANGE_LIMIT)
        .refine((indexes) => new Set(indexes).size === indexes.length, "Each kept change is listed once")
        .optional(),
})
    .strict();
export const declineDashboardChangeSetSchema = z.object({}).strict();
/** Start (or reopen) a person's dashboard conversation. Board: `ownerUserId` defaults to the acting user. */
export const startDashboardConversationSchema = z
    .object({
    mode: z.enum(RESPONSIBILITY_DASHBOARD_MODES),
    ownerUserId: z.string().trim().min(1).optional(),
    agentId: z.string().uuid().optional(),
})
    .strict();
/** Go back to a saved version. */
export const restoreDashboardVersionSchema = z.object({}).strict();
export const responsibilityDashboardQuerySchema = z.object({
    /** Board: defaults to the acting user. Agent: required. */
    ownerUserId: z.string().trim().min(1).optional(),
});
/**
 * `replaced`: a newer proposal took its place. `issue_closed`: the
 * conversation was cancelled. `withdrawn` and `addressee_deleted` are the
 * administrative outcomes every conversation card can reach.
 */
export const PROPOSE_DASHBOARD_CHANGES_OUTCOMES = [
    "accepted",
    "declined",
    "replaced",
    "issue_closed",
    "withdrawn",
    "addressee_deleted",
];
const changePayloadSchema = z.object({
    index: z.number().int().min(0),
    op: z.enum(RESPONSIBILITY_DASHBOARD_CHANGE_OPS),
    reason: z.string().nullable(),
    dependsOn: z.array(z.number().int().min(0)),
    groupAreaId: z.string().nullable(),
    groupRef: z.string().nullable(),
    groupName: z.string(),
    name: z.string().nullable(),
    fromName: z.string().nullable(),
    responsibilityId: z.string().nullable(),
    sentence: z.string().nullable(),
    fromSentence: z.string().nullable(),
    fromAreaId: z.string().nullable(),
    fromAreaName: z.string().nullable(),
    lettingGo: z.array(z.object({ id: z.string(), sentence: z.string() })),
    sharedWith: z.number().int().min(0),
});
export const proposeDashboardChangesPayloadSchema = z.object({
    version: z.literal(1),
    ownerUserId: z.string(),
    mode: z.enum(RESPONSIBILITY_DASHBOARD_MODES),
    message: z.string().nullable(),
    changes: z.array(changePayloadSchema).min(1),
});
export const proposeDashboardChangesResultSchema = z.object({
    version: z.literal(1),
    outcome: z.enum(PROPOSE_DASHBOARD_CHANGES_OUTCOMES),
    reason: z.string().nullable().optional(),
    replacedByInteractionId: z.string().nullable().optional(),
    dropped: z.array(z.number().int()).nullable().optional(),
    versionId: z.string().nullable().optional(),
    previousVersionId: z.string().nullable().optional(),
    summary: z.string().nullable().optional(),
});
/**
 * The changes that go when `index` is dropped (it and everything that needs
 * it, transitively), and the ones that come back with it when kept (it and
 * everything it needs). The card uses both so a person never keeps a change
 * whose area was dropped.
 */
export function dashboardChangesDroppedWith(changes, index) {
    const out = new Set([index]);
    let grew = true;
    while (grew) {
        grew = false;
        for (const change of changes) {
            if (!out.has(change.index) && change.dependsOn.some((needed) => out.has(needed))) {
                out.add(change.index);
                grew = true;
            }
        }
    }
    return [...out].sort((a, b) => a - b);
}
export function dashboardChangesKeptWith(changes, index) {
    const byIndex = new Map(changes.map((change) => [change.index, change]));
    const out = new Set();
    const visit = (current) => {
        if (out.has(current))
            return;
        out.add(current);
        for (const needed of byIndex.get(current)?.dependsOn ?? [])
            visit(needed);
    };
    visit(index);
    return [...out].sort((a, b) => a - b);
}
/** Kept changes that need a dropped one; empty when the kept set stands on its own. */
export function dashboardChangesMissingDependencies(changes, keep) {
    const missing = [];
    for (const change of changes) {
        if (!keep.has(change.index))
            continue;
        for (const needed of change.dependsOn)
            if (!keep.has(needed))
                missing.push({ index: change.index, needs: needed });
    }
    return missing;
}
export const responsibilityDashboardSnapshotSchema = z.object({
    version: z.literal(1),
    areas: z.array(z.object({
        id: z.string(), title: z.string(), status: z.string(), sortOrder: z.number(), description: z.string().nullable().optional(),
    })),
    responsibilities: z.array(z.object({
        id: z.string(),
        title: z.string(),
        standard: z.string().nullable(),
        areaId: z.string().nullable(),
        status: z.string(),
        sortOrder: z.number(),
        links: z.object({
            projectIds: z.array(z.string()),
            issueIds: z.array(z.string()),
            routineIds: z.array(z.string()),
            skillIds: z.array(z.string()).optional(),
        }).optional(),
        description: z.string().nullable().optional(),
        runByAgentId: z.string().nullable().optional(),
        evidence: z.string().nullable().optional(),
        healthOverride: z.string().nullable().optional(),
        healthNote: z.string().nullable().optional(),
    })),
    createdAreaIds: z.array(z.string()).default([]),
});
/** Where a person's dashboard conversation stands. */
export const RESPONSIBILITY_DASHBOARD_CONVERSATION_STATES = ["none", "discussing", "proposal_waiting", "settled"];
// ---------------------------------------------------------------------------
// Words
// ---------------------------------------------------------------------------
/** The one sentence a responsibility reads as on the Dashboard: its bar sentence, or its title when there is none. */
export function responsibilityDashboardSentence(row) {
    return row.standard?.trim() || row.title;
}
/** One key per filed item, such as `routine:<id>`, for comparing two versions. */
export function snapshotLinkKeys(links) {
    return [
        ...links.projectIds.map((id) => `project:${id}`),
        ...links.issueIds.map((id) => `issue:${id}`),
        ...links.routineIds.map((id) => `routine:${id}`),
        ...(links.skillIds ?? []).map((id) => `skill:${id}`),
    ];
}
function count(n, one, many) {
    return `${n} ${n === 1 ? one : many}`;
}
function joinWords(parts) {
    if (parts.length <= 1)
        return parts.join("");
    return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}
/**
 * One plain line of what changed from one snapshot to the next, e.g. "Added 2
 * areas and 5 responsibilities, let go of 1 responsibility". With no earlier
 * snapshot it says what the dashboard holds.
 */
export function responsibilityDashboardChangeSummary(before, after) {
    const liveAreas = (snapshot) => new Map(snapshot.areas.filter((area) => area.status !== "archived").map((area) => [area.id, area]));
    const afterAreas = liveAreas(after);
    if (!before) {
        if (after.responsibilities.length === 0 && afterAreas.size === 0)
            return "Empty";
        return `${count(afterAreas.size, "area", "areas")}, ${count(after.responsibilities.length, "responsibility", "responsibilities")}`;
    }
    const beforeAreas = liveAreas(before);
    const beforeItems = new Map(before.responsibilities.map((item) => [item.id, item]));
    const afterItems = new Map(after.responsibilities.map((item) => [item.id, item]));
    let addedAreas = 0;
    let renamedAreas = 0;
    let removedAreas = 0;
    let describedAreas = 0;
    for (const [areaId, area] of afterAreas) {
        const was = beforeAreas.get(areaId);
        if (!was)
            addedAreas += 1;
        else if (was.title !== area.title)
            renamedAreas += 1;
        if (was && was.description !== undefined && area.description !== undefined && was.description !== area.description)
            describedAreas += 1;
    }
    for (const areaId of beforeAreas.keys())
        if (!afterAreas.has(areaId))
            removedAreas += 1;
    let added = 0;
    let reworded = 0;
    let moved = 0;
    let letGo = 0;
    let filed = 0;
    let unfiled = 0;
    let detailed = 0;
    for (const [itemId, item] of afterItems) {
        const was = beforeItems.get(itemId);
        if (!was) {
            added += 1;
            continue;
        }
        if (responsibilityDashboardSentence(was) !== responsibilityDashboardSentence(item))
            reworded += 1;
        if (was.areaId !== item.areaId)
            moved += 1;
        // Only versions that both hold these can be compared; an older version holds none.
        if (was.links && item.links) {
            // Skills compare only when both versions hold them.
            const skills = was.links.skillIds !== undefined && item.links.skillIds !== undefined;
            const before = new Set(snapshotLinkKeys(skills ? was.links : { ...was.links, skillIds: undefined }));
            const after = new Set(snapshotLinkKeys(skills ? item.links : { ...item.links, skillIds: undefined }));
            for (const key of after)
                if (!before.has(key))
                    filed += 1;
            for (const key of before)
                if (!after.has(key))
                    unfiled += 1;
        }
        // Details compare only when both versions hold them.
        const detailChanged = ["description", "runByAgentId", "evidence", "healthOverride", "healthNote"]
            .some((key) => was[key] !== undefined && item[key] !== undefined && was[key] !== item[key]);
        if (detailChanged)
            detailed += 1;
    }
    for (const itemId of beforeItems.keys())
        if (!afterItems.has(itemId))
            letGo += 1;
    const verbs = [];
    const addedParts = [
        addedAreas > 0 ? count(addedAreas, "area", "areas") : null,
        added > 0 ? count(added, "responsibility", "responsibilities") : null,
    ].filter((part) => part !== null);
    if (addedParts.length > 0)
        verbs.push(`added ${joinWords(addedParts)}`);
    if (renamedAreas > 0)
        verbs.push(`renamed ${count(renamedAreas, "area", "areas")}`);
    if (describedAreas > 0)
        verbs.push(`changed the description of ${count(describedAreas, "area", "areas")}`);
    if (reworded > 0)
        verbs.push(`reworded ${count(reworded, "responsibility", "responsibilities")}`);
    if (moved > 0)
        verbs.push(`moved ${count(moved, "responsibility", "responsibilities")}`);
    if (removedAreas > 0)
        verbs.push(`removed ${count(removedAreas, "area", "areas")}`);
    if (letGo > 0)
        verbs.push(`let go of ${count(letGo, "responsibility", "responsibilities")}`);
    if (filed > 0)
        verbs.push(`filed ${count(filed, "item", "items")}`);
    if (unfiled > 0)
        verbs.push(`unfiled ${count(unfiled, "item", "items")}`);
    if (detailed > 0)
        verbs.push(`changed the details of ${count(detailed, "responsibility", "responsibilities")}`);
    if (verbs.length === 0)
        return "No changes";
    const line = joinWords(verbs);
    return line.charAt(0).toUpperCase() + line.slice(1);
}
//# sourceMappingURL=responsibility-dashboard.js.map