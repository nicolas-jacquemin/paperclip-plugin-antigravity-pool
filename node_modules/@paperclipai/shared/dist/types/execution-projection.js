/** These incidents require an explicit reconciliation, never a generic Retry. */
export const EXECUTION_RECONCILIATION_CAUSES = [
    "uncertain_provider_action",
    "uncertain_external_action",
    "uncertain_control_plane_action",
    "completed_action_context_missing",
    "continuation_evidence_incomplete",
    "execution_finalization_deadline_exceeded",
    "execution_recovery_budget_exhausted",
    "provider_effect_inventory_unavailable",
    "provider_failure_meaning_unverified",
    "provider_ownership_unverified",
    "native_provider_terminal_failed",
    "native_governed_wait_settlement_pending",
    "native_event_replay_conflict",
    "native_session_cleanup_quarantined",
    "native_session_retry_exhausted",
    "native_restart_recovery_blocked",
    "native_continuation_requires_reconciliation",
    "native_provider_side_effect_pending",
    "legacy_execution_requires_reconciliation",
];
export function requiresExecutionReconciliation(cause) {
    return EXECUTION_RECONCILIATION_CAUSES.some((value) => value === cause);
}
//# sourceMappingURL=execution-projection.js.map