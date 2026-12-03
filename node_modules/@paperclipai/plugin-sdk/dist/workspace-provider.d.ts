import { z } from "zod";
export declare const freshWorkspaceSchema: z.ZodObject<{
    attemptId: z.ZodString;
    sourceRunId: z.ZodString;
    previousWorkspaceId: z.ZodNullable<z.ZodString>;
    recoverySnapshots: z.ZodArray<z.ZodObject<{
        operationId: z.ZodString;
        sourceRunId: z.ZodString;
        archive: z.ZodObject<{
            path: z.ZodString;
            sha256: z.ZodString;
            byteSize: z.ZodNumber;
        }, z.core.$strict>;
        manifest: z.ZodObject<{
            path: z.ZodString;
            sha256: z.ZodString;
            byteSize: z.ZodNumber;
        }, z.core.$strict>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type PluginFreshWorkspace = z.infer<typeof freshWorkspaceSchema>;
export declare const workspaceRecoveryPullRequestSchema: z.ZodObject<{
    number: z.ZodNumber;
    headSha: z.ZodString;
}, z.core.$strict>;
export type PluginWorkspaceRecoveryPullRequest = z.infer<typeof workspaceRecoveryPullRequestSchema>;
export declare const workspaceProviderOperationSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"prepare">;
    source: z.ZodObject<{
        id: z.ZodString;
        revision: z.ZodString;
        repoUrl: z.ZodNullable<z.ZodString>;
        repoRef: z.ZodNullable<z.ZodString>;
        defaultRef: z.ZodNullable<z.ZodString>;
    }, z.core.$strict>;
    mode: z.ZodEnum<{
        isolated_workspace: "isolated_workspace";
        operator_branch: "operator_branch";
        shared_workspace: "shared_workspace";
    }>;
    strategy: z.ZodEnum<{
        git_worktree: "git_worktree";
        project_primary: "project_primary";
    }>;
    branchName: z.ZodNullable<z.ZodString>;
    branchMode: z.ZodOptional<z.ZodEnum<{
        create: "create";
        existing: "existing";
    }>>;
    baseRef: z.ZodNullable<z.ZodString>;
    existing: z.ZodNullable<z.ZodObject<{
        pluginId: z.ZodString;
        projectId: z.ZodString;
        executionWorkspaceId: z.ZodString;
        projectWorkspaceId: z.ZodString;
        sourceRevision: z.ZodString;
        workspaceRef: z.ZodString;
    }, z.core.$strict>>;
    fresh: z.ZodOptional<z.ZodObject<{
        attemptId: z.ZodString;
        sourceRunId: z.ZodString;
        previousWorkspaceId: z.ZodNullable<z.ZodString>;
        recoverySnapshots: z.ZodArray<z.ZodObject<{
            operationId: z.ZodString;
            sourceRunId: z.ZodString;
            archive: z.ZodObject<{
                path: z.ZodString;
                sha256: z.ZodString;
                byteSize: z.ZodNumber;
            }, z.core.$strict>;
            manifest: z.ZodObject<{
                path: z.ZodString;
                sha256: z.ZodString;
                byteSize: z.ZodNumber;
            }, z.core.$strict>;
        }, z.core.$strict>>;
    }, z.core.$strict>>;
    verifyExisting: z.ZodOptional<z.ZodLiteral<true>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"finalize">;
    binding: z.ZodObject<{
        pluginId: z.ZodString;
        projectId: z.ZodString;
        executionWorkspaceId: z.ZodString;
        projectWorkspaceId: z.ZodString;
        sourceRevision: z.ZodString;
        workspaceRef: z.ZodString;
    }, z.core.$strict>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"inspect">;
    binding: z.ZodObject<{
        pluginId: z.ZodString;
        projectId: z.ZodString;
        executionWorkspaceId: z.ZodString;
        projectWorkspaceId: z.ZodString;
        sourceRevision: z.ZodString;
        workspaceRef: z.ZodString;
    }, z.core.$strict>;
    recoveryPullRequest: z.ZodOptional<z.ZodObject<{
        number: z.ZodNumber;
        headSha: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"remove">;
    binding: z.ZodNullable<z.ZodObject<{
        pluginId: z.ZodString;
        projectId: z.ZodString;
        executionWorkspaceId: z.ZodString;
        projectWorkspaceId: z.ZodString;
        sourceRevision: z.ZodString;
        workspaceRef: z.ZodString;
    }, z.core.$strict>>;
    expectedHeadSha: z.ZodNullable<z.ZodString>;
    recoveryPullRequest: z.ZodOptional<z.ZodObject<{
        number: z.ZodNumber;
        headSha: z.ZodString;
    }, z.core.$strict>>;
}, z.core.$strict>], "kind">;
export declare const workspaceProviderResultSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    kind: z.ZodLiteral<"prepared">;
    binding: z.ZodObject<{
        pluginId: z.ZodString;
        projectId: z.ZodString;
        executionWorkspaceId: z.ZodString;
        projectWorkspaceId: z.ZodString;
        sourceRevision: z.ZodString;
        workspaceRef: z.ZodString;
    }, z.core.$strict>;
    branchName: z.ZodNullable<z.ZodString>;
    baseSha: z.ZodNullable<z.ZodString>;
    destinationRef: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    created: z.ZodBoolean;
    branchCreatedByRuntime: z.ZodBoolean;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"inspection">;
    headSha: z.ZodNullable<z.ZodString>;
    branchName: z.ZodNullable<z.ZodString>;
    hasDirtyTrackedFiles: z.ZodBoolean;
    hasUntrackedFiles: z.ZodBoolean;
    hasLocalOnlyData: z.ZodBoolean;
    isMergedIntoBase: z.ZodNullable<z.ZodBoolean>;
    remotelyRecoverable: z.ZodNullable<z.ZodBoolean>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"finalized">;
    headSha: z.ZodNullable<z.ZodString>;
    branchName: z.ZodNullable<z.ZodString>;
}, z.core.$strict>, z.ZodObject<{
    kind: z.ZodLiteral<"removed">;
}, z.core.$strict>], "kind">;
export type PluginWorkspaceOperation = z.infer<typeof workspaceProviderOperationSchema>;
export type PluginWorkspaceResult = z.infer<typeof workspaceProviderResultSchema>;
export declare const pluginWorkspaceParamsSchema: z.ZodObject<{
    pluginId: z.ZodString;
    companyId: z.ZodString;
    projectId: z.ZodString;
    executionWorkspaceId: z.ZodString;
    operationId: z.ZodString;
    generation: z.ZodNumber;
    deadline: z.ZodString;
    runId: z.ZodNullable<z.ZodString>;
    agentId: z.ZodNullable<z.ZodString>;
    taskLease: z.ZodOptional<z.ZodObject<{
        environmentId: z.ZodString;
        driverKey: z.ZodString;
        providerLeaseId: z.ZodString;
    }, z.core.$strict>>;
    environment: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        driverKey: z.ZodString;
        config: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    }, z.core.$strict>>;
    operation: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"prepare">;
        source: z.ZodObject<{
            id: z.ZodString;
            revision: z.ZodString;
            repoUrl: z.ZodNullable<z.ZodString>;
            repoRef: z.ZodNullable<z.ZodString>;
            defaultRef: z.ZodNullable<z.ZodString>;
        }, z.core.$strict>;
        mode: z.ZodEnum<{
            isolated_workspace: "isolated_workspace";
            operator_branch: "operator_branch";
            shared_workspace: "shared_workspace";
        }>;
        strategy: z.ZodEnum<{
            git_worktree: "git_worktree";
            project_primary: "project_primary";
        }>;
        branchName: z.ZodNullable<z.ZodString>;
        branchMode: z.ZodOptional<z.ZodEnum<{
            create: "create";
            existing: "existing";
        }>>;
        baseRef: z.ZodNullable<z.ZodString>;
        existing: z.ZodNullable<z.ZodObject<{
            pluginId: z.ZodString;
            projectId: z.ZodString;
            executionWorkspaceId: z.ZodString;
            projectWorkspaceId: z.ZodString;
            sourceRevision: z.ZodString;
            workspaceRef: z.ZodString;
        }, z.core.$strict>>;
        fresh: z.ZodOptional<z.ZodObject<{
            attemptId: z.ZodString;
            sourceRunId: z.ZodString;
            previousWorkspaceId: z.ZodNullable<z.ZodString>;
            recoverySnapshots: z.ZodArray<z.ZodObject<{
                operationId: z.ZodString;
                sourceRunId: z.ZodString;
                archive: z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                    byteSize: z.ZodNumber;
                }, z.core.$strict>;
                manifest: z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                    byteSize: z.ZodNumber;
                }, z.core.$strict>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        verifyExisting: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"finalize">;
        binding: z.ZodObject<{
            pluginId: z.ZodString;
            projectId: z.ZodString;
            executionWorkspaceId: z.ZodString;
            projectWorkspaceId: z.ZodString;
            sourceRevision: z.ZodString;
            workspaceRef: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"inspect">;
        binding: z.ZodObject<{
            pluginId: z.ZodString;
            projectId: z.ZodString;
            executionWorkspaceId: z.ZodString;
            projectWorkspaceId: z.ZodString;
            sourceRevision: z.ZodString;
            workspaceRef: z.ZodString;
        }, z.core.$strict>;
        recoveryPullRequest: z.ZodOptional<z.ZodObject<{
            number: z.ZodNumber;
            headSha: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"remove">;
        binding: z.ZodNullable<z.ZodObject<{
            pluginId: z.ZodString;
            projectId: z.ZodString;
            executionWorkspaceId: z.ZodString;
            projectWorkspaceId: z.ZodString;
            sourceRevision: z.ZodString;
            workspaceRef: z.ZodString;
        }, z.core.$strict>>;
        expectedHeadSha: z.ZodNullable<z.ZodString>;
        recoveryPullRequest: z.ZodOptional<z.ZodObject<{
            number: z.ZodNumber;
            headSha: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>], "kind">;
}, z.core.$strict>;
/** Finalization receives the originating run/agent context; maintenance remains agent-independent. */
export type PluginWorkspaceParams = z.infer<typeof pluginWorkspaceParamsSchema>;
export declare const pluginWorkspacePrepareParamsSchema: z.ZodObject<{
    pluginId: z.ZodString;
    companyId: z.ZodString;
    projectId: z.ZodString;
    executionWorkspaceId: z.ZodString;
    operationId: z.ZodString;
    generation: z.ZodNumber;
    deadline: z.ZodString;
    runId: z.ZodNullable<z.ZodString>;
    agentId: z.ZodNullable<z.ZodString>;
    taskLease: z.ZodOptional<z.ZodObject<{
        environmentId: z.ZodString;
        driverKey: z.ZodString;
        providerLeaseId: z.ZodString;
    }, z.core.$strict>>;
    environment: z.ZodOptional<z.ZodObject<{
        id: z.ZodString;
        driverKey: z.ZodString;
        config: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    }, z.core.$strict>>;
    operation: z.ZodDiscriminatedUnion<[z.ZodObject<{
        kind: z.ZodLiteral<"prepare">;
        source: z.ZodObject<{
            id: z.ZodString;
            revision: z.ZodString;
            repoUrl: z.ZodNullable<z.ZodString>;
            repoRef: z.ZodNullable<z.ZodString>;
            defaultRef: z.ZodNullable<z.ZodString>;
        }, z.core.$strict>;
        mode: z.ZodEnum<{
            isolated_workspace: "isolated_workspace";
            operator_branch: "operator_branch";
            shared_workspace: "shared_workspace";
        }>;
        strategy: z.ZodEnum<{
            git_worktree: "git_worktree";
            project_primary: "project_primary";
        }>;
        branchName: z.ZodNullable<z.ZodString>;
        branchMode: z.ZodOptional<z.ZodEnum<{
            create: "create";
            existing: "existing";
        }>>;
        baseRef: z.ZodNullable<z.ZodString>;
        existing: z.ZodNullable<z.ZodObject<{
            pluginId: z.ZodString;
            projectId: z.ZodString;
            executionWorkspaceId: z.ZodString;
            projectWorkspaceId: z.ZodString;
            sourceRevision: z.ZodString;
            workspaceRef: z.ZodString;
        }, z.core.$strict>>;
        fresh: z.ZodOptional<z.ZodObject<{
            attemptId: z.ZodString;
            sourceRunId: z.ZodString;
            previousWorkspaceId: z.ZodNullable<z.ZodString>;
            recoverySnapshots: z.ZodArray<z.ZodObject<{
                operationId: z.ZodString;
                sourceRunId: z.ZodString;
                archive: z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                    byteSize: z.ZodNumber;
                }, z.core.$strict>;
                manifest: z.ZodObject<{
                    path: z.ZodString;
                    sha256: z.ZodString;
                    byteSize: z.ZodNumber;
                }, z.core.$strict>;
            }, z.core.$strict>>;
        }, z.core.$strict>>;
        verifyExisting: z.ZodOptional<z.ZodLiteral<true>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"finalize">;
        binding: z.ZodObject<{
            pluginId: z.ZodString;
            projectId: z.ZodString;
            executionWorkspaceId: z.ZodString;
            projectWorkspaceId: z.ZodString;
            sourceRevision: z.ZodString;
            workspaceRef: z.ZodString;
        }, z.core.$strict>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"inspect">;
        binding: z.ZodObject<{
            pluginId: z.ZodString;
            projectId: z.ZodString;
            executionWorkspaceId: z.ZodString;
            projectWorkspaceId: z.ZodString;
            sourceRevision: z.ZodString;
            workspaceRef: z.ZodString;
        }, z.core.$strict>;
        recoveryPullRequest: z.ZodOptional<z.ZodObject<{
            number: z.ZodNumber;
            headSha: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>, z.ZodObject<{
        kind: z.ZodLiteral<"remove">;
        binding: z.ZodNullable<z.ZodObject<{
            pluginId: z.ZodString;
            projectId: z.ZodString;
            executionWorkspaceId: z.ZodString;
            projectWorkspaceId: z.ZodString;
            sourceRevision: z.ZodString;
            workspaceRef: z.ZodString;
        }, z.core.$strict>>;
        expectedHeadSha: z.ZodNullable<z.ZodString>;
        recoveryPullRequest: z.ZodOptional<z.ZodObject<{
            number: z.ZodNumber;
            headSha: z.ZodString;
        }, z.core.$strict>>;
    }, z.core.$strict>], "kind">;
    phase: z.ZodEnum<{
        poll: "poll";
        submit: "submit";
    }>;
}, z.core.$strict>;
export type PluginWorkspacePrepareParams = z.infer<typeof pluginWorkspacePrepareParamsSchema>;
export type PluginWorkspacePrepareResult = {
    kind: "unsupported";
} | {
    kind: "pending";
    deadline: string;
} | Extract<PluginWorkspaceResult, {
    kind: "prepared";
}>;
export declare function parseWorkspacePrepareResult(params: PluginWorkspacePrepareParams, value: unknown): PluginWorkspacePrepareResult;
export declare function parseWorkspaceProviderResult(params: PluginWorkspaceParams, value: unknown): PluginWorkspaceResult;
//# sourceMappingURL=workspace-provider.d.ts.map