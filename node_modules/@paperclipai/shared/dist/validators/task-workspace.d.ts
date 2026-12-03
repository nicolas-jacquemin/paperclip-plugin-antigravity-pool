import { z } from "zod";
export declare const listTaskWorkspacesSchema: z.ZodObject<{
    limit: z.ZodDefault<z.ZodNumber>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const executionWorkspaceSummaryPageQuerySchema: z.ZodObject<{
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    cursor: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const EXECUTION_WORKSPACE_SUMMARY_IDS_MAX = 100;
/** `ids` query for workspace summaries: comma-separated UUIDs, 1–100 distinct values. */
export declare const executionWorkspaceSummaryIdsQuerySchema: z.ZodPipe<z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string[], string>>, z.ZodArray<z.ZodString>>, z.ZodTransform<string[], string[]>>;
export declare const taskWorkspaceSelectionSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"task_directory">;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"existing">;
    workspaceId: z.ZodString;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"configured_source">;
    projectWorkspaceId: z.ZodString;
    mode: z.ZodEnum<{
        managed_isolated: "managed_isolated";
        shared: "shared";
    }>;
}, z.core.$strict>], "kind">;
export declare const taskWorkspaceIntentSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    request: z.ZodOptional<z.ZodObject<{
        key: z.ZodString;
        expectedBindingRevision: z.ZodNumber;
    }, z.core.$strict>>;
    selection: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"task_directory">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"existing">;
        workspaceId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"configured_source">;
        projectWorkspaceId: z.ZodString;
        mode: z.ZodEnum<{
            managed_isolated: "managed_isolated";
            shared: "shared";
        }>;
    }, z.core.$strict>], "kind">;
    source: z.ZodEnum<{
        channel: "channel";
        explicit: "explicit";
        legacy: "legacy";
        operator_cwd: "operator_cwd";
        parent: "parent";
        project: "project";
        recovery: "recovery";
        task_default: "task_default";
    }>;
}, z.core.$strict>;
export declare const selectTaskWorkspaceSchema: z.ZodObject<{
    selection: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"task_directory">;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"existing">;
        workspaceId: z.ZodString;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"configured_source">;
        projectWorkspaceId: z.ZodString;
        mode: z.ZodEnum<{
            managed_isolated: "managed_isolated";
            shared: "shared";
        }>;
    }, z.core.$strict>], "kind">;
    expectedBindingRevision: z.ZodNumber;
    requestKey: z.ZodString;
}, z.core.$strict>;
//# sourceMappingURL=task-workspace.d.ts.map