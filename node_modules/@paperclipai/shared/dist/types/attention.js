export const ATTENTION_SOURCE_KINDS = [
    "approval",
    "decision",
    "issue_thread_interaction",
    "join_request",
    "recovery_action",
    // Legacy persisted decision sources remain readable; no feed items are generated.
    "productivity_review",
    "blocker_attention",
    "review",
    "failed_run",
    "budget_alert",
    "agent_error_alert",
];
/**
 * The views the Decisions pages switch between (PAP-749 plan §1, Rule 3; §3):
 * For you, Unassigned, Company, the person's own Archived view, and Everyone
 * (`all`, every person's cards), which only board members see (PAP-768).
 */
export const ATTENTION_PERSONAL_VIEWS = ["mine", "unassigned", "company", "archived", "all"];
/**
 * Source kinds whose card names a person through an addressee field, so Claim
 * and Transfer can store the new owner there (PAP-749 plan §1, Rule 3; §2,
 * Rule 6). Other kinds have no addressee to set yet.
 */
export const ATTENTION_CLAIMABLE_SOURCE_KINDS = ["issue_thread_interaction"];
/**
 * The verbs of the Close… menu (PAP-749 plan §2, Rule 6). Each has one effect:
 * - `withdraw`: closes the request for everyone because it is out of date. It
 *   is never an approval or consent, and it tells the agent.
 * - `archive`: hides the card for you only, until it changes. The source stays
 *   open and teammates still see it.
 * - `snooze`: hides the card for you only, until a time you pick. It does not
 *   change a shared deadline.
 * Transfer is not a close mode; it has its own endpoint.
 */
export const ATTENTION_CLOSE_MODES = ["withdraw", "archive", "snooze"];
/**
 * What a different person did with a card that was for you (PAP-749 plan §6,
 * Rule 12). Archive and snooze are personal, so they never make a receipt;
 * Claim takes only ownerless cards, so it has no audience person to tell.
 * Decision history names the same action with the same value, so a receipt
 * and its history row read the same verb (PAP-767).
 */
export const ATTENTION_RECEIPT_OUTCOMES = [
    "answered",
    "approved",
    "rejected",
    "changes_requested",
    "revision_requested",
    "decided",
    "withdrawn",
    "skipped",
    "transferred",
    "kept_paused",
    "limit_raised",
];
/** A receipt stays at the top of For you this long, or until its person dismisses it. */
export const ATTENTION_RECEIPT_DAYS = 7;
const ATTENTION_PROBLEM_SOURCE_KINDS = new Set([
    "failed_run",
    "agent_error_alert",
    "budget_alert",
    "blocker_attention",
    "recovery_action",
]);
export function attentionCardKind(item) {
    if (ATTENTION_PROBLEM_SOURCE_KINDS.has(item.sourceKind))
        return "problem";
    // A review with no reviewer and no way forward is a stuck task.
    if (item.sourceKind === "review" && item.subject.metadata?.reviewAttentionState === "stalled")
        return "problem";
    return "decision";
}
export function attentionCardType(item) {
    const metadata = item.subject.metadata ?? {};
    switch (item.sourceKind) {
        case "issue_thread_interaction": {
            const requestKind = metadata.requestKind;
            if (requestKind === "tool_action" || requestKind === "secret" || requestKind === "access")
                return "tool_access";
            if (requestKind === "connection")
                return "connect_service";
            if (metadata.kind === "connection_intent")
                return "connect_service";
            if (metadata.kind === "ask_user_questions")
                return "answer_questions";
            if (metadata.kind === "suggest_tasks")
                return "suggested_tasks";
            if (metadata.kind === "request_item_verdicts")
                return "review_items";
            if (metadata.isPlanTarget === true)
                return "review_plan";
            if (requestKind === "deliverable")
                return "review_deliverable";
            return "confirm";
        }
        case "decision": return "make_choice";
        case "approval": return "board_approval";
        case "join_request": return "join_request";
        case "review": return metadata.reviewAttentionState === "stalled" ? "blocked_task" : "review_task";
        case "blocker_attention": return "blocked_task";
        case "failed_run":
        case "agent_error_alert": return "failed_run";
        case "budget_alert": return "budget_stop";
        case "recovery_action": return "recovery";
        default: return "confirm";
    }
}
/**
 * Outcome filters of the Decision history panel (PAP-749 plan §3). Each value
 * matches every source that can have it: `withdrawn` covers withdrawn
 * interactions and the decisions and approvals a person withdrew; `expired`
 * is a time-out or supersede, never a card that closed with its task;
 * `issue_closed` is "Closed with task".
 */
export const DECISION_HISTORY_OUTCOME_FILTERS = [
    "accepted",
    "answered",
    "rejected",
    "decided",
    "withdrawn",
    "expired",
    "issue_closed",
    "cancelled",
];
export const DECISION_HISTORY_SCOPES = ["mine", "all"];
//# sourceMappingURL=attention.js.map