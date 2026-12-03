import { z } from "zod";
export const AGENT_INTERACTION_PERMISSION_KEYS = [
    "canAssignTasksToAgents",
    "canReceiveAssignmentsFromAgents",
    "canAssignTasksToHumans",
    "canMentionAgents",
    "canReceiveMentionsFromAgents",
    "canCommentOnOtherTasks",
    "canReceiveCommentsFromAgents",
    "canEditOtherTasks",
    "canReceiveTaskEditsFromAgents",
    "canConfigureOtherAgents",
    "canReceiveConfigurationChangesFromAgents",
];
const shape = Object.fromEntries(AGENT_INTERACTION_PERMISSION_KEYS.map(key => [key, z.boolean().optional()]));
const patchShape = Object.fromEntries(AGENT_INTERACTION_PERMISSION_KEYS.map(key => [key, z.boolean().nullable().optional()]));
export const agentInteractionPermissionsSchema = z.object(shape).strict();
export const updateAgentInteractionPermissionsSchema = z.object(patchShape).strict()
    .refine(value => Object.keys(value).length > 0, "Provide at least one interaction permission");
export function resolveAgentInteractionPermissions(value) {
    const record = value && typeof value === "object" && !Array.isArray(value) ? value : {};
    return Object.fromEntries(AGENT_INTERACTION_PERMISSION_KEYS.map(key => [key, record[key] !== false]));
}
//# sourceMappingURL=agent-interaction-permissions.js.map