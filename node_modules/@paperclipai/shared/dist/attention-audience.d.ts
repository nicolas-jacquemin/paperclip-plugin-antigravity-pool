import type { AttentionAudienceReason, AttentionReceiptOutcome, AttentionStaleReason } from "./types/attention.js";
/**
 * The "Why me?" line for each audience reason (PAP-749 plan §1, Rule 4). The UI
 * renders this from `AttentionItem.audience.reason`; `none` has no line because
 * the card is not addressed to anyone. Exhaustive on purpose, so a new reason
 * cannot ship without its copy.
 */
export declare const ATTENTION_AUDIENCE_REASON_TEXT: Record<AttentionAudienceReason, string | null>;
export declare function attentionAudienceReasonText(reason: AttentionAudienceReason): string | null;
/**
 * The Stale chip text for each stale reason (PAP-749 plan §2, Rule 10, and the
 * 7-day Unassigned rule). Exhaustive on purpose, like the "Why me?" copy.
 */
export declare const ATTENTION_STALE_REASON_TEXT: Record<AttentionStaleReason, string>;
export declare function attentionStaleReasonText(reason: AttentionStaleReason): string;
/**
 * The verb of each action (PAP-749 plan §6, Rule 12). Receipts and Decision
 * history rows both read it, so one action has one verb everywhere (PAP-767).
 * The verbs follow the card's buttons: Approve, Request changes (Reject or
 * Revise… on a confirmation), Keep paused, Raise limit. Exhaustive, like the
 * copy above.
 */
export declare const ATTENTION_RECEIPT_OUTCOME_TEXT: Record<AttentionReceiptOutcome, string>;
/**
 * "Answered by @scott", "Withdrawn by @scott", "Transferred to @riley by
 * @scott". Labels are display names without the `@`.
 */
export declare function attentionReceiptText(input: {
    outcome: AttentionReceiptOutcome;
    actorLabel: string;
    transferredToLabel?: string | null;
}): string;
//# sourceMappingURL=attention-audience.d.ts.map