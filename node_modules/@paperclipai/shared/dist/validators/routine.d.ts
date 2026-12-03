import { z } from "zod";
export declare const routineVariableSchema: z.ZodObject<{
    name: z.ZodString;
    label: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    type: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        boolean: "boolean";
        date: "date";
        number: "number";
        select: "select";
        text: "text";
        textarea: "textarea";
    }>>>;
    defaultValue: z.ZodNullable<z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>;
    required: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    options: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString>>>;
}, z.core.$strip>;
export declare const createRoutineSchema: z.ZodObject<{
    projectId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    folderId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    goalId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    parentIssueId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    title: z.ZodString;
    description: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    assigneeAgentId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    priority: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        critical: "critical";
        high: "high";
        low: "low";
        medium: "medium";
    }>>>;
    status: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        active: "active";
        archived: "archived";
        paused: "paused";
    }>>>;
    concurrencyPolicy: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        always_enqueue: "always_enqueue";
        coalesce_if_active: "coalesce_if_active";
        skip_if_active: "skip_if_active";
    }>>>;
    catchUpPolicy: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        enqueue_missed_with_cap: "enqueue_missed_with_cap";
        skip_missed: "skip_missed";
    }>>>;
    activityGatePolicy: z.ZodOptional<z.ZodEnum<{
        always: "always";
        require_external_activity: "require_external_activity";
    }>>;
    activityGateScope: z.ZodOptional<z.ZodEnum<{
        company: "company";
        project: "project";
    }>>;
    variables: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        label: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        type: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
            boolean: "boolean";
            date: "date";
            number: "number";
            select: "select";
            text: "text";
            textarea: "textarea";
        }>>>;
        defaultValue: z.ZodNullable<z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>;
        required: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
        options: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    }, z.core.$strip>>>>;
    env: z.ZodNullable<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodObject<{
        type: z.ZodLiteral<"plain">;
        value: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"secret_ref">;
        secretId: z.ZodString;
        version: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"latest">, z.ZodNumber]>>;
        projectionClass: z.ZodOptional<z.ZodEnum<{
            class_3_static_lease: "class_3_static_lease";
            unclassified: "unclassified";
        }>>;
        projectionAllowlistKey: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"user_secret_ref">;
        key: z.ZodString;
        version: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"latest">, z.ZodNumber]>>;
        required: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
        allowMissingOverride: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    }, z.core.$strip>]>>>>;
}, z.core.$strip>;
export type CreateRoutine = z.infer<typeof createRoutineSchema>;
export declare const updateRoutineSchema: z.ZodObject<{
    projectId: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    folderId: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    goalId: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    parentIssueId: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    title: z.ZodOptional<z.ZodString>;
    description: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    assigneeAgentId: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodString>>>;
    priority: z.ZodOptional<z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        critical: "critical";
        high: "high";
        low: "low";
        medium: "medium";
    }>>>>;
    status: z.ZodOptional<z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        active: "active";
        archived: "archived";
        paused: "paused";
    }>>>>;
    concurrencyPolicy: z.ZodOptional<z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        always_enqueue: "always_enqueue";
        coalesce_if_active: "coalesce_if_active";
        skip_if_active: "skip_if_active";
    }>>>>;
    catchUpPolicy: z.ZodOptional<z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        enqueue_missed_with_cap: "enqueue_missed_with_cap";
        skip_missed: "skip_missed";
    }>>>>;
    activityGatePolicy: z.ZodOptional<z.ZodOptional<z.ZodEnum<{
        always: "always";
        require_external_activity: "require_external_activity";
    }>>>;
    activityGateScope: z.ZodOptional<z.ZodOptional<z.ZodEnum<{
        company: "company";
        project: "project";
    }>>>;
    variables: z.ZodOptional<z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        label: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        type: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
            boolean: "boolean";
            date: "date";
            number: "number";
            select: "select";
            text: "text";
            textarea: "textarea";
        }>>>;
        defaultValue: z.ZodNullable<z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>;
        required: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
        options: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    }, z.core.$strip>>>>>;
    env: z.ZodOptional<z.ZodNullable<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodObject<{
        type: z.ZodLiteral<"plain">;
        value: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"secret_ref">;
        secretId: z.ZodString;
        version: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"latest">, z.ZodNumber]>>;
        projectionClass: z.ZodOptional<z.ZodEnum<{
            class_3_static_lease: "class_3_static_lease";
            unclassified: "unclassified";
        }>>;
        projectionAllowlistKey: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"user_secret_ref">;
        key: z.ZodString;
        version: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"latest">, z.ZodNumber]>>;
        required: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
        allowMissingOverride: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    }, z.core.$strip>]>>>>>;
    baseRevisionId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    responsibleUserId: z.ZodOptional<z.ZodString>;
    schedule: z.ZodOptional<z.ZodNullable<z.ZodObject<{
        cronExpression: z.ZodString;
        timezone: z.ZodOptional<z.ZodString>;
    }, z.core.$strict>>>;
}, z.core.$strip>;
export type UpdateRoutine = z.infer<typeof updateRoutineSchema>;
export declare const routineRevisionSnapshotRoutineV1Schema: z.ZodObject<{
    id: z.ZodString;
    companyId: z.ZodString;
    projectId: z.ZodNullable<z.ZodString>;
    folderId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    goalId: z.ZodNullable<z.ZodString>;
    parentIssueId: z.ZodNullable<z.ZodString>;
    title: z.ZodString;
    description: z.ZodNullable<z.ZodString>;
    assigneeAgentId: z.ZodNullable<z.ZodString>;
    priority: z.ZodEnum<{
        critical: "critical";
        high: "high";
        low: "low";
        medium: "medium";
    }>;
    status: z.ZodEnum<{
        active: "active";
        archived: "archived";
        paused: "paused";
    }>;
    concurrencyPolicy: z.ZodEnum<{
        always_enqueue: "always_enqueue";
        coalesce_if_active: "coalesce_if_active";
        skip_if_active: "skip_if_active";
    }>;
    catchUpPolicy: z.ZodEnum<{
        enqueue_missed_with_cap: "enqueue_missed_with_cap";
        skip_missed: "skip_missed";
    }>;
    activityGatePolicy: z.ZodDefault<z.ZodEnum<{
        always: "always";
        require_external_activity: "require_external_activity";
    }>>;
    activityGateScope: z.ZodDefault<z.ZodEnum<{
        company: "company";
        project: "project";
    }>>;
    variables: z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        label: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        type: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
            boolean: "boolean";
            date: "date";
            number: "number";
            select: "select";
            text: "text";
            textarea: "textarea";
        }>>>;
        defaultValue: z.ZodNullable<z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>;
        required: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
        options: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString>>>;
    }, z.core.$strip>>;
    env: z.ZodDefault<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodObject<{
        type: z.ZodLiteral<"plain">;
        value: z.ZodString;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"secret_ref">;
        secretId: z.ZodString;
        version: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"latest">, z.ZodNumber]>>;
        projectionClass: z.ZodOptional<z.ZodEnum<{
            class_3_static_lease: "class_3_static_lease";
            unclassified: "unclassified";
        }>>;
        projectionAllowlistKey: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    }, z.core.$strip>, z.ZodObject<{
        type: z.ZodLiteral<"user_secret_ref">;
        key: z.ZodString;
        version: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"latest">, z.ZodNumber]>>;
        required: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
        allowMissingOverride: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    }, z.core.$strip>]>>>>;
    responsibleUserId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export declare const routineRevisionSnapshotTriggerV1Schema: z.ZodObject<{
    id: z.ZodString;
    setupPending: z.ZodOptional<z.ZodBoolean>;
    kind: z.ZodEnum<{
        api: "api";
        heartbeat: "heartbeat";
        schedule: "schedule";
        webhook: "webhook";
    }>;
    label: z.ZodNullable<z.ZodString>;
    enabled: z.ZodBoolean;
    cronExpression: z.ZodNullable<z.ZodString>;
    timezone: z.ZodNullable<z.ZodString>;
    publicId: z.ZodNullable<z.ZodString>;
    signingMode: z.ZodNullable<z.ZodEnum<{
        app_webhook: "app_webhook";
        bearer: "bearer";
        fireflies_hmac: "fireflies_hmac";
        github_hmac: "github_hmac";
        hmac_sha256: "hmac_sha256";
        none: "none";
    }>>;
    replayWindowSec: z.ZodNullable<z.ZodNumber>;
}, z.core.$strict>;
export declare const routineRevisionSnapshotV1Schema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    routine: z.ZodObject<{
        id: z.ZodString;
        companyId: z.ZodString;
        projectId: z.ZodNullable<z.ZodString>;
        folderId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        goalId: z.ZodNullable<z.ZodString>;
        parentIssueId: z.ZodNullable<z.ZodString>;
        title: z.ZodString;
        description: z.ZodNullable<z.ZodString>;
        assigneeAgentId: z.ZodNullable<z.ZodString>;
        priority: z.ZodEnum<{
            critical: "critical";
            high: "high";
            low: "low";
            medium: "medium";
        }>;
        status: z.ZodEnum<{
            active: "active";
            archived: "archived";
            paused: "paused";
        }>;
        concurrencyPolicy: z.ZodEnum<{
            always_enqueue: "always_enqueue";
            coalesce_if_active: "coalesce_if_active";
            skip_if_active: "skip_if_active";
        }>;
        catchUpPolicy: z.ZodEnum<{
            enqueue_missed_with_cap: "enqueue_missed_with_cap";
            skip_missed: "skip_missed";
        }>;
        activityGatePolicy: z.ZodDefault<z.ZodEnum<{
            always: "always";
            require_external_activity: "require_external_activity";
        }>>;
        activityGateScope: z.ZodDefault<z.ZodEnum<{
            company: "company";
            project: "project";
        }>>;
        variables: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            label: z.ZodNullable<z.ZodOptional<z.ZodString>>;
            type: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
                boolean: "boolean";
                date: "date";
                number: "number";
                select: "select";
                text: "text";
                textarea: "textarea";
            }>>>;
            defaultValue: z.ZodNullable<z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>;
            required: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
            options: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString>>>;
        }, z.core.$strip>>;
        env: z.ZodDefault<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodObject<{
            type: z.ZodLiteral<"plain">;
            value: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            type: z.ZodLiteral<"secret_ref">;
            secretId: z.ZodString;
            version: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"latest">, z.ZodNumber]>>;
            projectionClass: z.ZodOptional<z.ZodEnum<{
                class_3_static_lease: "class_3_static_lease";
                unclassified: "unclassified";
            }>>;
            projectionAllowlistKey: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        }, z.core.$strip>, z.ZodObject<{
            type: z.ZodLiteral<"user_secret_ref">;
            key: z.ZodString;
            version: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"latest">, z.ZodNumber]>>;
            required: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
            allowMissingOverride: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
        }, z.core.$strip>]>>>>;
        responsibleUserId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>;
    triggers: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        setupPending: z.ZodOptional<z.ZodBoolean>;
        kind: z.ZodEnum<{
            api: "api";
            heartbeat: "heartbeat";
            schedule: "schedule";
            webhook: "webhook";
        }>;
        label: z.ZodNullable<z.ZodString>;
        enabled: z.ZodBoolean;
        cronExpression: z.ZodNullable<z.ZodString>;
        timezone: z.ZodNullable<z.ZodString>;
        publicId: z.ZodNullable<z.ZodString>;
        signingMode: z.ZodNullable<z.ZodEnum<{
            app_webhook: "app_webhook";
            bearer: "bearer";
            fireflies_hmac: "fireflies_hmac";
            github_hmac: "github_hmac";
            hmac_sha256: "hmac_sha256";
            none: "none";
        }>>;
        replayWindowSec: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export declare const routineRevisionSnapshotSchema: z.ZodObject<{
    version: z.ZodLiteral<1>;
    routine: z.ZodObject<{
        id: z.ZodString;
        companyId: z.ZodString;
        projectId: z.ZodNullable<z.ZodString>;
        folderId: z.ZodOptional<z.ZodNullable<z.ZodString>>;
        goalId: z.ZodNullable<z.ZodString>;
        parentIssueId: z.ZodNullable<z.ZodString>;
        title: z.ZodString;
        description: z.ZodNullable<z.ZodString>;
        assigneeAgentId: z.ZodNullable<z.ZodString>;
        priority: z.ZodEnum<{
            critical: "critical";
            high: "high";
            low: "low";
            medium: "medium";
        }>;
        status: z.ZodEnum<{
            active: "active";
            archived: "archived";
            paused: "paused";
        }>;
        concurrencyPolicy: z.ZodEnum<{
            always_enqueue: "always_enqueue";
            coalesce_if_active: "coalesce_if_active";
            skip_if_active: "skip_if_active";
        }>;
        catchUpPolicy: z.ZodEnum<{
            enqueue_missed_with_cap: "enqueue_missed_with_cap";
            skip_missed: "skip_missed";
        }>;
        activityGatePolicy: z.ZodDefault<z.ZodEnum<{
            always: "always";
            require_external_activity: "require_external_activity";
        }>>;
        activityGateScope: z.ZodDefault<z.ZodEnum<{
            company: "company";
            project: "project";
        }>>;
        variables: z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            label: z.ZodNullable<z.ZodOptional<z.ZodString>>;
            type: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
                boolean: "boolean";
                date: "date";
                number: "number";
                select: "select";
                text: "text";
                textarea: "textarea";
            }>>>;
            defaultValue: z.ZodNullable<z.ZodOptional<z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>;
            required: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
            options: z.ZodDefault<z.ZodOptional<z.ZodArray<z.ZodString>>>;
        }, z.core.$strip>>;
        env: z.ZodDefault<z.ZodNullable<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodObject<{
            type: z.ZodLiteral<"plain">;
            value: z.ZodString;
        }, z.core.$strip>, z.ZodObject<{
            type: z.ZodLiteral<"secret_ref">;
            secretId: z.ZodString;
            version: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"latest">, z.ZodNumber]>>;
            projectionClass: z.ZodOptional<z.ZodEnum<{
                class_3_static_lease: "class_3_static_lease";
                unclassified: "unclassified";
            }>>;
            projectionAllowlistKey: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        }, z.core.$strip>, z.ZodObject<{
            type: z.ZodLiteral<"user_secret_ref">;
            key: z.ZodString;
            version: z.ZodOptional<z.ZodUnion<readonly [z.ZodLiteral<"latest">, z.ZodNumber]>>;
            required: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
            allowMissingOverride: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
        }, z.core.$strip>]>>>>;
        responsibleUserId: z.ZodDefault<z.ZodNullable<z.ZodString>>;
    }, z.core.$strict>;
    triggers: z.ZodArray<z.ZodObject<{
        id: z.ZodString;
        setupPending: z.ZodOptional<z.ZodBoolean>;
        kind: z.ZodEnum<{
            api: "api";
            heartbeat: "heartbeat";
            schedule: "schedule";
            webhook: "webhook";
        }>;
        label: z.ZodNullable<z.ZodString>;
        enabled: z.ZodBoolean;
        cronExpression: z.ZodNullable<z.ZodString>;
        timezone: z.ZodNullable<z.ZodString>;
        publicId: z.ZodNullable<z.ZodString>;
        signingMode: z.ZodNullable<z.ZodEnum<{
            app_webhook: "app_webhook";
            bearer: "bearer";
            fireflies_hmac: "fireflies_hmac";
            github_hmac: "github_hmac";
            hmac_sha256: "hmac_sha256";
            none: "none";
        }>>;
        replayWindowSec: z.ZodNullable<z.ZodNumber>;
    }, z.core.$strict>>;
}, z.core.$strict>;
export type RoutineRevisionSnapshotV1 = z.infer<typeof routineRevisionSnapshotV1Schema>;
export type RoutineRevisionSnapshot = z.infer<typeof routineRevisionSnapshotSchema>;
export declare const createRoutineTriggerSchema: z.ZodDiscriminatedUnion<[z.ZodObject<{
    label: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    enabled: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    kind: z.ZodLiteral<"schedule">;
    cronExpression: z.ZodString;
    timezone: z.ZodDefault<z.ZodString>;
}, z.core.$strip>, z.ZodObject<{
    label: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    enabled: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    kind: z.ZodLiteral<"webhook">;
    setupPending: z.ZodOptional<z.ZodBoolean>;
    signingMode: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        app_webhook: "app_webhook";
        bearer: "bearer";
        fireflies_hmac: "fireflies_hmac";
        github_hmac: "github_hmac";
        hmac_sha256: "hmac_sha256";
        none: "none";
    }>>>;
    replayWindowSec: z.ZodDefault<z.ZodOptional<z.ZodNumber>>;
}, z.core.$strip>, z.ZodObject<{
    label: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    enabled: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    kind: z.ZodLiteral<"api">;
}, z.core.$strip>, z.ZodObject<{
    label: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    enabled: z.ZodDefault<z.ZodOptional<z.ZodBoolean>>;
    kind: z.ZodLiteral<"heartbeat">;
}, z.core.$strip>], "kind">;
export type CreateRoutineTrigger = z.infer<typeof createRoutineTriggerSchema>;
export declare const updateRoutineTriggerSchema: z.ZodObject<{
    setupPending: z.ZodOptional<z.ZodBoolean>;
    archived: z.ZodOptional<z.ZodBoolean>;
    label: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    enabled: z.ZodOptional<z.ZodBoolean>;
    cronExpression: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    timezone: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    signingMode: z.ZodNullable<z.ZodOptional<z.ZodEnum<{
        app_webhook: "app_webhook";
        bearer: "bearer";
        fireflies_hmac: "fireflies_hmac";
        github_hmac: "github_hmac";
        hmac_sha256: "hmac_sha256";
        none: "none";
    }>>>;
    replayWindowSec: z.ZodNullable<z.ZodOptional<z.ZodNumber>>;
}, z.core.$strip>;
export type UpdateRoutineTrigger = z.infer<typeof updateRoutineTriggerSchema>;
export declare const runRoutineSchema: z.ZodObject<{
    triggerId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    payload: z.ZodNullable<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
    variables: z.ZodNullable<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnion<readonly [z.ZodString, z.ZodNumber, z.ZodBoolean]>>>>;
    projectId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    projectWorkspaceId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    assigneeAgentId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    idempotencyKey: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    source: z.ZodDefault<z.ZodOptional<z.ZodEnum<{
        api: "api";
        manual: "manual";
    }>>>;
    executionWorkspaceId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    executionWorkspacePreference: z.ZodNullable<z.ZodOptional<z.ZodEnum<{
        agent_default: "agent_default";
        inherit: "inherit";
        isolated_workspace: "isolated_workspace";
        operator_branch: "operator_branch";
        reuse_existing: "reuse_existing";
        shared_workspace: "shared_workspace";
    }>>>;
    executionWorkspaceSettings: z.ZodNullable<z.ZodOptional<z.ZodObject<{
        mode: z.ZodOptional<z.ZodEnum<{
            agent_default: "agent_default";
            inherit: "inherit";
            isolated_workspace: "isolated_workspace";
            operator_branch: "operator_branch";
            reuse_existing: "reuse_existing";
            shared_workspace: "shared_workspace";
        }>>;
        sharedWorkspaceConcurrency: z.ZodOptional<z.ZodEnum<{
            allow: "allow";
            auto: "auto";
            serialize: "serialize";
        }>>;
        environmentId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        workspaceStrategy: z.ZodNullable<z.ZodOptional<z.ZodObject<{
            type: z.ZodOptional<z.ZodEnum<{
                adapter_managed: "adapter_managed";
                cloud_sandbox: "cloud_sandbox";
                git_worktree: "git_worktree";
                project_primary: "project_primary";
            }>>;
            baseRef: z.ZodNullable<z.ZodOptional<z.ZodString>>;
            branchTemplate: z.ZodNullable<z.ZodOptional<z.ZodString>>;
            existingBranch: z.ZodNullable<z.ZodOptional<z.ZodString>>;
            worktreeParentDir: z.ZodNullable<z.ZodOptional<z.ZodString>>;
            provisionCommand: z.ZodNullable<z.ZodOptional<z.ZodString>>;
            runtimeProvisionCommand: z.ZodNullable<z.ZodOptional<z.ZodString>>;
            teardownCommand: z.ZodNullable<z.ZodOptional<z.ZodString>>;
        }, z.core.$strict>>>;
        workspaceRuntime: z.ZodNullable<z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>>;
        networkEgress: z.ZodNullable<z.ZodOptional<z.ZodObject<{
            allowFqdns: z.ZodOptional<z.ZodArray<z.ZodString>>;
            allowCidrs: z.ZodOptional<z.ZodArray<z.ZodString>>;
        }, z.core.$strict>>>;
    }, z.core.$strict>>>;
}, z.core.$strip>;
export type RunRoutine = z.infer<typeof runRoutineSchema>;
export declare const rotateRoutineTriggerSecretSchema: z.ZodObject<{}, z.core.$strip>;
export type RotateRoutineTriggerSecret = z.infer<typeof rotateRoutineTriggerSecretSchema>;
//# sourceMappingURL=routine.d.ts.map