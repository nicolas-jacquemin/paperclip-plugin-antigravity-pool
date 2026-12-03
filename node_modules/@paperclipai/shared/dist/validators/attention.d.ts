import { z } from "zod";
/**
 * Body of the attention close endpoint (PAP-749 plan §2, Rule 6). Snooze needs
 * a future `until`; the other modes must not send one. The fingerprint is
 * personal presentation state only, so a wrong value just lets the card return.
 */
export declare const attentionCloseSchema: z.ZodObject<{
    mode: z.ZodEnum<{
        archive: "archive";
        snooze: "snooze";
        withdraw: "withdraw";
    }>;
    reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    until: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    fingerprint: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export type AttentionClose = z.infer<typeof attentionCloseSchema>;
/** Body of the attention transfer endpoint ("Route to @x"). */
export declare const attentionTransferSchema: z.ZodObject<{
    userId: z.ZodString;
    reason: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strict>;
export type AttentionTransfer = z.infer<typeof attentionTransferSchema>;
//# sourceMappingURL=attention.d.ts.map