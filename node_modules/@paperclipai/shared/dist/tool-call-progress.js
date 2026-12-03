/**
 * Live progress of one connected-app tool call, from the provider's MCP
 * `notifications/progress`. Everything here is untrusted provider content:
 * numbers are checked and the message is plain text, bounded in length.
 */
export const TOOL_CALL_PROGRESS_MESSAGE_MAX_LENGTH = 200;
function finite(value) {
    return typeof value === "number" && Number.isFinite(value) ? value : null;
}
/** Plain, single-line text: control characters removed, whitespace collapsed, bounded. */
export function boundToolCallProgressMessage(value) {
    if (typeof value !== "string")
        return null;
    // eslint-disable-next-line no-control-regex
    const plain = value.replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁦-⁩]+/g, " ").replace(/\s+/g, " ").trim();
    if (!plain)
        return null;
    return plain.length > TOOL_CALL_PROGRESS_MESSAGE_MAX_LENGTH
        ? `${plain.slice(0, TOOL_CALL_PROGRESS_MESSAGE_MAX_LENGTH - 1)}…`
        : plain;
}
/**
 * The progress a provider reported, or null when it is not usable. `total` is
 * kept only when it is positive and at least the progress so far.
 */
export function normalizeToolCallProgress(input, now = new Date()) {
    const progress = finite(input.progress);
    if (progress === null || progress < 0)
        return null;
    const total = finite(input.total);
    return {
        progress,
        total: total !== null && total > 0 && total >= progress ? total : null,
        message: boundToolCallProgressMessage(input.message),
        updatedAt: now.toISOString(),
    };
}
/** A fraction in [0, 1] when the total is known, otherwise null (indeterminate). */
export function toolCallProgressFraction(progress) {
    if (progress.total === null || progress.total <= 0)
        return null;
    return Math.min(1, Math.max(0, progress.progress / progress.total));
}
//# sourceMappingURL=tool-call-progress.js.map