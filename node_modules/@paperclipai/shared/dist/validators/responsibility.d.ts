import { z } from "zod";
/**
 * Create a responsibility. A person may send only a title: it is saved with
 * no bar and reads as not measured until its bar is set. Any metric input
 * makes the whole bar required (the sentence, what is measured and the
 * template's inputs), so a half-filled metric is refused. Agents send
 * `proposeResponsibilitySchema` instead, which always requires the bar.
 */
export declare const createResponsibilitySchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    standard: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    metricKind: z.ZodOptional<z.ZodEnum<{
        percentage: "percentage";
        range: "range";
        volume: "volume";
        yes_no: "yes_no";
    }>>;
    metricName: z.ZodOptional<z.ZodString>;
    metricTarget: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricLow: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricHigh: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricCurrent: z.ZodNullable<z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodBoolean]>>>;
    metricUnit: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    metricDirection: z.ZodOptional<z.ZodEnum<{
        at_least: "at_least";
        at_most: "at_most";
    }>>;
    areaId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    areaTitle: z.ZodOptional<z.ZodString>;
    runByAgentId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    evidence: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    ownerUserId: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<{
        active: "active";
        dismissed: "dismissed";
        let_go: "let_go";
        proposed: "proposed";
    }>>;
    source: z.ZodOptional<z.ZodEnum<{
        manual: "manual";
        onboarding: "onboarding";
    }>>;
    sortOrder: z.ZodOptional<z.ZodNumber>;
}, z.core.$strict>;
export type CreateResponsibility = z.infer<typeof createResponsibilitySchema>;
/** What an agent sends to propose a responsibility: the create body, with the whole bar required. */
export declare const proposeResponsibilitySchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    metricKind: z.ZodOptional<z.ZodEnum<{
        percentage: "percentage";
        range: "range";
        volume: "volume";
        yes_no: "yes_no";
    }>>;
    metricTarget: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricLow: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricHigh: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricCurrent: z.ZodNullable<z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodBoolean]>>>;
    metricUnit: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    metricDirection: z.ZodOptional<z.ZodEnum<{
        at_least: "at_least";
        at_most: "at_most";
    }>>;
    areaId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    areaTitle: z.ZodOptional<z.ZodString>;
    runByAgentId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    evidence: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    ownerUserId: z.ZodOptional<z.ZodString>;
    status: z.ZodOptional<z.ZodEnum<{
        active: "active";
        dismissed: "dismissed";
        let_go: "let_go";
        proposed: "proposed";
    }>>;
    source: z.ZodOptional<z.ZodEnum<{
        manual: "manual";
        onboarding: "onboarding";
    }>>;
    sortOrder: z.ZodOptional<z.ZodNumber>;
    standard: z.ZodString;
    metricName: z.ZodString;
}, z.core.$strict>;
export type ProposeResponsibility = z.infer<typeof proposeResponsibilitySchema>;
export declare const updateResponsibilitySchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    standard: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    metricName: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    metricKind: z.ZodOptional<z.ZodEnum<{
        percentage: "percentage";
        range: "range";
        volume: "volume";
        yes_no: "yes_no";
    }>>;
    metricTarget: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricLow: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricHigh: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
    metricCurrent: z.ZodNullable<z.ZodOptional<z.ZodUnion<readonly [z.ZodNumber, z.ZodBoolean]>>>;
    metricUnit: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    metricDirection: z.ZodNullable<z.ZodOptional<z.ZodEnum<{
        at_least: "at_least";
        at_most: "at_most";
    }>>>;
    areaId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    areaTitle: z.ZodOptional<z.ZodString>;
    runByAgentId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    evidence: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    sortOrder: z.ZodOptional<z.ZodNumber>;
    healthOverride: z.ZodOptional<z.ZodNullable<z.ZodEnum<{
        at_risk: "at_risk";
        behind: "behind";
        on_track: "on_track";
    }>>>;
    healthNote: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    status: z.ZodOptional<z.ZodEnum<{
        active: "active";
        dismissed: "dismissed";
        let_go: "let_go";
        proposed: "proposed";
    }>>;
}, z.core.$strict>;
export type UpdateResponsibility = z.infer<typeof updateResponsibilitySchema>;
export declare const linkResponsibilitySchema: z.ZodObject<{
    projectId: z.ZodOptional<z.ZodString>;
    issueId: z.ZodOptional<z.ZodString>;
    routineId: z.ZodOptional<z.ZodString>;
    skillId: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export type LinkResponsibility = z.infer<typeof linkResponsibilitySchema>;
export declare const delegateResponsibilitySchema: z.ZodObject<{
    title: z.ZodString;
    instructions: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    assigneeAgentId: z.ZodString;
    mode: z.ZodEnum<{
        handle_and_tell_me: "handle_and_tell_me";
        own_from_now_on: "own_from_now_on";
        plan_with_me: "plan_with_me";
        prepare_i_decide: "prepare_i_decide";
    }>;
    projectId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>;
export type DelegateResponsibility = z.infer<typeof delegateResponsibilitySchema>;
export declare const listResponsibilitiesQuerySchema: z.ZodObject<{
    ownerUserId: z.ZodOptional<z.ZodString>;
    includeLetGo: z.ZodDefault<z.ZodOptional<z.ZodPipe<z.ZodUnion<readonly [z.ZodBoolean, z.ZodEnum<{
        0: "0";
        1: "1";
        false: "false";
        true: "true";
    }>]>, z.ZodTransform<boolean, "0" | "1" | "false" | "true" | boolean>>>>;
}, z.core.$strip>;
export type ListResponsibilitiesQuery = z.infer<typeof listResponsibilitiesQuerySchema>;
export declare const createResponsibilityAreaSchema: z.ZodObject<{
    title: z.ZodString;
    description: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    sortOrder: z.ZodOptional<z.ZodNumber>;
    status: z.ZodOptional<z.ZodEnum<{
        active: "active";
        proposed: "proposed";
    }>>;
    source: z.ZodOptional<z.ZodEnum<{
        manual: "manual";
        onboarding: "onboarding";
    }>>;
}, z.core.$strict>;
export type CreateResponsibilityArea = z.infer<typeof createResponsibilityAreaSchema>;
export declare const updateResponsibilityAreaSchema: z.ZodObject<{
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    sortOrder: z.ZodOptional<z.ZodNumber>;
    status: z.ZodOptional<z.ZodEnum<{
        active: "active";
        archived: "archived";
        proposed: "proposed";
    }>>;
}, z.core.$strict>;
export type UpdateResponsibilityArea = z.infer<typeof updateResponsibilityAreaSchema>;
export declare const listResponsibilityAreasQuerySchema: z.ZodObject<{
    includeArchived: z.ZodDefault<z.ZodOptional<z.ZodPipe<z.ZodUnion<readonly [z.ZodBoolean, z.ZodEnum<{
        0: "0";
        1: "1";
        false: "false";
        true: "true";
    }>]>, z.ZodTransform<boolean, "0" | "1" | "false" | "true" | boolean>>>>;
}, z.core.$strip>;
export type ListResponsibilityAreasQuery = z.infer<typeof listResponsibilityAreasQuerySchema>;
export declare const responsibilityLinkLookupQuerySchema: z.ZodObject<{
    issueId: z.ZodOptional<z.ZodString>;
    projectId: z.ZodOptional<z.ZodString>;
    routineId: z.ZodOptional<z.ZodString>;
    skillId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export type ResponsibilityLinkLookupQuery = z.infer<typeof responsibilityLinkLookupQuerySchema>;
/** What can be filed under a responsibility by kind and id. */
export declare const RESPONSIBILITY_FILE_ITEM_KINDS: readonly ["project", "task", "routine", "skill"];
export type ResponsibilityFileItemKind = (typeof RESPONSIBILITY_FILE_ITEM_KINDS)[number];
/**
 * File items under a responsibility in one step. `moveFrom` makes it a move:
 * the items are also unfiled from that responsibility, or with `all` from
 * every other proposed or active responsibility of the same owner.
 */
export declare const fileResponsibilityItemsSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            project: "project";
            routine: "routine";
            skill: "skill";
            task: "task";
        }>;
        id: z.ZodString;
    }, z.core.$strict>>;
    moveFrom: z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodLiteral<"all">]>>;
}, z.core.$strict>;
export type FileResponsibilityItems = z.infer<typeof fileResponsibilityItemsSchema>;
/** Unfile items from a responsibility by kind and id; no link ids needed. */
export declare const unfileResponsibilityItemsSchema: z.ZodObject<{
    items: z.ZodArray<z.ZodObject<{
        kind: z.ZodEnum<{
            project: "project";
            routine: "routine";
            skill: "skill";
            task: "task";
        }>;
        id: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type UnfileResponsibilityItems = z.infer<typeof unfileResponsibilityItemsSchema>;
/** An agent deletes only with the id of the confirmation card the person accepted. */
export declare const deleteResponsibilityQuerySchema: z.ZodObject<{
    confirmationId: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const deleteResponsibilityAreaQuerySchema: z.ZodObject<{
    confirmationId: z.ZodOptional<z.ZodString>;
    moveResponsibilitiesTo: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
//# sourceMappingURL=responsibility.d.ts.map