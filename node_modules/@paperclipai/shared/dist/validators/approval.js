import { z } from "zod";
import { APPROVAL_TYPES } from "../constants.js";
import { multilineTextSchema } from "./text.js";
export const createApprovalSchema = z.object({
    type: z.enum(APPROVAL_TYPES),
    requestedByAgentId: z.string().guid().optional().nullable(),
    payload: z.record(z.string(), z.unknown()),
    issueIds: z.array(z.string().guid()).optional(),
});
export const resolveApprovalSchema = z.object({
    decisionNote: multilineTextSchema.optional().nullable(),
});
export const requestApprovalRevisionSchema = z.object({
    decisionNote: multilineTextSchema.optional().nullable(),
});
/** Withdraw an open approval because it is out of date. Never an approval. */
export const cancelApprovalSchema = z.object({
    reason: z.string().trim().max(4000).optional().nullable(),
}).strict();
export const resubmitApprovalSchema = z.object({
    payload: z.record(z.string(), z.unknown()).optional(),
});
export const addApprovalCommentSchema = z.object({
    body: multilineTextSchema.pipe(z.string().min(1)),
});
//# sourceMappingURL=approval.js.map