import { z } from "zod";
export declare const createApprovalSchema: z.ZodObject<{
    type: z.ZodEnum<{
        approve_ceo_strategy: "approve_ceo_strategy";
        budget_override_required: "budget_override_required";
        hire_agent: "hire_agent";
        request_board_approval: "request_board_approval";
    }>;
    requestedByAgentId: z.ZodNullable<z.ZodOptional<z.ZodString>>;
    payload: z.ZodRecord<z.ZodString, z.ZodUnknown>;
    issueIds: z.ZodOptional<z.ZodArray<z.ZodString>>;
}, z.core.$strip>;
export type CreateApproval = z.infer<typeof createApprovalSchema>;
export declare const resolveApprovalSchema: z.ZodObject<{
    decisionNote: z.ZodNullable<z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>>;
}, z.core.$strip>;
export type ResolveApproval = z.infer<typeof resolveApprovalSchema>;
export declare const requestApprovalRevisionSchema: z.ZodObject<{
    decisionNote: z.ZodNullable<z.ZodOptional<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>>>;
}, z.core.$strip>;
export type RequestApprovalRevision = z.infer<typeof requestApprovalRevisionSchema>;
/** Withdraw an open approval because it is out of date. Never an approval. */
export declare const cancelApprovalSchema: z.ZodObject<{
    reason: z.ZodNullable<z.ZodOptional<z.ZodString>>;
}, z.core.$strict>;
export type CancelApproval = z.infer<typeof cancelApprovalSchema>;
export declare const resubmitApprovalSchema: z.ZodObject<{
    payload: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, z.core.$strip>;
export type ResubmitApproval = z.infer<typeof resubmitApprovalSchema>;
export declare const addApprovalCommentSchema: z.ZodObject<{
    body: z.ZodPipe<z.ZodPipe<z.ZodString, z.ZodTransform<string, string>>, z.ZodString>;
}, z.core.$strip>;
export type AddApprovalComment = z.infer<typeof addApprovalCommentSchema>;
//# sourceMappingURL=approval.d.ts.map