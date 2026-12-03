import { z } from "zod";
export declare const AGENT_INTERACTION_PERMISSION_KEYS: readonly ["canAssignTasksToAgents", "canReceiveAssignmentsFromAgents", "canAssignTasksToHumans", "canMentionAgents", "canReceiveMentionsFromAgents", "canCommentOnOtherTasks", "canReceiveCommentsFromAgents", "canEditOtherTasks", "canReceiveTaskEditsFromAgents", "canConfigureOtherAgents", "canReceiveConfigurationChangesFromAgents"];
export type AgentInteractionPermissionKey = (typeof AGENT_INTERACTION_PERMISSION_KEYS)[number];
export type AgentInteractionPermissions = Partial<Record<AgentInteractionPermissionKey, boolean>>;
export type AgentInteractionPermissionsPatch = Partial<Record<AgentInteractionPermissionKey, boolean | null>>;
export declare const agentInteractionPermissionsSchema: z.ZodObject<{
    canAssignTasksToAgents: z.ZodOptional<z.ZodBoolean>;
    canAssignTasksToHumans: z.ZodOptional<z.ZodBoolean>;
    canCommentOnOtherTasks: z.ZodOptional<z.ZodBoolean>;
    canConfigureOtherAgents: z.ZodOptional<z.ZodBoolean>;
    canEditOtherTasks: z.ZodOptional<z.ZodBoolean>;
    canMentionAgents: z.ZodOptional<z.ZodBoolean>;
    canReceiveAssignmentsFromAgents: z.ZodOptional<z.ZodBoolean>;
    canReceiveCommentsFromAgents: z.ZodOptional<z.ZodBoolean>;
    canReceiveConfigurationChangesFromAgents: z.ZodOptional<z.ZodBoolean>;
    canReceiveMentionsFromAgents: z.ZodOptional<z.ZodBoolean>;
    canReceiveTaskEditsFromAgents: z.ZodOptional<z.ZodBoolean>;
}, z.core.$strict>;
export declare const updateAgentInteractionPermissionsSchema: z.ZodObject<{
    canAssignTasksToAgents: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    canAssignTasksToHumans: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    canCommentOnOtherTasks: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    canConfigureOtherAgents: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    canEditOtherTasks: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    canMentionAgents: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    canReceiveAssignmentsFromAgents: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    canReceiveCommentsFromAgents: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    canReceiveConfigurationChangesFromAgents: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    canReceiveMentionsFromAgents: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
    canReceiveTaskEditsFromAgents: z.ZodOptional<z.ZodNullable<z.ZodBoolean>>;
}, z.core.$strict>;
export declare function resolveAgentInteractionPermissions(value: unknown): Record<AgentInteractionPermissionKey, boolean>;
export interface AgentInteractionPermissionsState {
    agentId: string;
    companyId: string;
    overrides: AgentInteractionPermissions;
    effective: Record<AgentInteractionPermissionKey, boolean>;
}
//# sourceMappingURL=agent-interaction-permissions.d.ts.map