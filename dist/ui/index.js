import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from "react";
import { usePluginData, usePluginAction, useHostNavigation, useHostContext, useHostLocation, usePluginToast, MetricCard, StatusBadge, Spinner, } from "@paperclipai/plugin-sdk/ui";
const STATUS_MAP = {
    active: { status: "ok", label: "Active" },
    standby: { status: "info", label: "Standby" },
    below_threshold: { status: "warning", label: "Below Threshold" },
    cooldown: { status: "error", label: "Cooldown" },
    auth_required: { status: "pending", label: "Auth Required" },
};
function formatResetAt(resetAt) {
    if (!resetAt)
        return "";
    const d = new Date(resetAt);
    if (Number.isNaN(d.getTime()))
        return resetAt;
    return d.toLocaleString("en-US", {
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });
}
function getErrorMessage(error, fallback) {
    if (error instanceof Error)
        return error.message;
    if (typeof error === "string")
        return error;
    if (error && typeof error === "object") {
        const details = error;
        for (const key of ["message", "error_description", "error"]) {
            if (typeof details[key] === "string")
                return details[key];
        }
    }
    return fallback;
}
function StyledSlider({ value, min = 0, max = 95, onChange, onCommit, }) {
    const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
    return (_jsxs("div", { style: {
            position: "relative",
            width: 200,
            height: 20,
            display: "flex",
            alignItems: "center",
            userSelect: "none",
        }, children: [_jsx("div", { style: {
                    position: "relative",
                    width: "100%",
                    height: 6,
                    borderRadius: 999,
                    background: "var(--muted, #e4e4e7)",
                    overflow: "hidden",
                }, children: _jsx("div", { style: {
                        width: `${pct}%`,
                        height: "100%",
                        borderRadius: 999,
                        background: "var(--primary, #18181b)",
                    } }) }), _jsx("div", { style: {
                    position: "absolute",
                    left: `calc(${pct}% - 8px)`,
                    width: 16,
                    height: 16,
                    borderRadius: "50%",
                    background: "var(--background, #ffffff)",
                    border: "2px solid var(--primary, #18181b)",
                    boxShadow: "0 1px 3px rgba(0,0,0,0.18)",
                    pointerEvents: "none",
                } }), _jsx("input", { type: "range", min: min, max: max, value: value, onChange: (e) => onChange(Number(e.target.value)), onPointerUp: () => onCommit(value), onKeyUp: () => onCommit(value), style: {
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    opacity: 0,
                    margin: 0,
                    cursor: "pointer",
                } })] }));
}
function windowSortRank(label) {
    const l = label.toLowerCase();
    if (l.includes("5h") || l.includes("hour"))
        return 1;
    if (l.includes("day") || l.includes("daily"))
        return 2;
    if (l.includes("week"))
        return 3;
    if (l.includes("month"))
        return 4;
    return 5;
}
function groupAccountQuotas(quotas) {
    const map = new Map();
    for (const q of quotas) {
        const baseName = q.models?.[0] || q.group.replace(/\s*\([^)]+\)\s*$/, "");
        const parenMatch = q.group.match(/\(([^)]+)\)\s*$/);
        const windowLabel = parenMatch
            ? parenMatch[1].replace(/\s*Limit\s*Remaining\s*/i, "").trim()
            : "Quota";
        const existing = map.get(baseName) || { name: baseName, windows: [] };
        existing.windows.push({
            label: windowLabel,
            remainingPercent: q.remainingPercent,
            resetAt: q.resetAt,
        });
        map.set(baseName, existing);
    }
    for (const grp of map.values()) {
        grp.windows.sort((a, b) => windowSortRank(a.label) - windowSortRank(b.label));
    }
    return Array.from(map.values());
}
function DualQuotaRing({ group, threshold, }) {
    const size = 152;
    const cx = size / 2;
    const cy = size / 2;
    const primary = group.windows[0];
    const secondary = group.windows[1];
    const extras = group.windows.slice(2);
    const rOuter = 64;
    const cOuter = 2 * Math.PI * rOuter;
    const pctPrimary = primary?.remainingPercent ?? 100;
    const dashOuter = cOuter * (1 - pctPrimary / 100);
    const colorPrimary = pctPrimary <= threshold ? "#ef4444" : pctPrimary <= threshold + 15 ? "#f59e0b" : "#22c55e";
    const rInner = 50;
    const cInner = 2 * Math.PI * rInner;
    const pctSecondary = secondary?.remainingPercent ?? 100;
    const dashInner = cInner * (1 - pctSecondary / 100);
    const colorSecondary = pctSecondary <= threshold ? "#ef4444" : "#3b82f6";
    // Threshold tick angle on outer ring (starts at -90deg / top)
    const tickAngleRad = ((threshold / 100) * 360 - 90) * (Math.PI / 180);
    const x1 = cx + (rOuter - 6) * Math.cos(tickAngleRad);
    const y1 = cy + (rOuter - 6) * Math.sin(tickAngleRad);
    const x2 = cx + (rOuter + 6) * Math.cos(tickAngleRad);
    const y2 = cy + (rOuter + 6) * Math.sin(tickAngleRad);
    return (_jsxs("div", { style: {
            border: "1px solid var(--border, #e4e4e7)",
            borderRadius: 8,
            padding: 16,
            background: "var(--background, #ffffff)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
        }, children: [_jsx("div", { style: { fontWeight: 600, fontSize: 13 }, children: group.name }), _jsxs("div", { style: { position: "relative", width: size, height: size }, children: [_jsxs("svg", { width: size, height: size, viewBox: `0 0 ${size} ${size}`, children: [_jsx("circle", { cx: cx, cy: cy, r: rOuter, fill: "none", stroke: "var(--muted, #e4e4e7)", strokeWidth: 9 }), _jsx("circle", { cx: cx, cy: cy, r: rOuter, fill: "none", stroke: colorPrimary, strokeWidth: 9, strokeLinecap: "round", strokeDasharray: cOuter, strokeDashoffset: dashOuter, transform: `rotate(-90 ${cx} ${cy})`, style: { transition: "stroke-dashoffset 250ms ease" } }), secondary && (_jsxs(_Fragment, { children: [_jsx("circle", { cx: cx, cy: cy, r: rInner, fill: "none", stroke: "var(--muted, #e4e4e7)", strokeWidth: 8 }), _jsx("circle", { cx: cx, cy: cy, r: rInner, fill: "none", stroke: colorSecondary, strokeWidth: 8, strokeLinecap: "round", strokeDasharray: cInner, strokeDashoffset: dashInner, transform: `rotate(-90 ${cx} ${cy})`, style: { transition: "stroke-dashoffset 250ms ease" } })] })), _jsx("line", { x1: x1, y1: y1, x2: x2, y2: y2, stroke: "var(--foreground, #09090b)", strokeWidth: 2, strokeLinecap: "round" })] }), _jsxs("div", { style: {
                            position: "absolute",
                            inset: 0,
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 2,
                            lineHeight: 1.1,
                            pointerEvents: "none",
                        }, children: [_jsxs("span", { style: { fontSize: 20, fontWeight: 700, color: colorPrimary }, children: [pctPrimary, "%"] }), secondary ? (_jsxs("span", { style: { fontSize: 10, fontWeight: 500, color: colorSecondary }, children: [pctSecondary, "% ", secondary.label.toLowerCase()] })) : (_jsx("span", { style: { fontSize: 10, fontWeight: 500, color: "var(--muted-foreground, #71717a)" }, children: primary?.label || "Quota" }))] })] }), _jsxs("div", { style: {
                    width: "100%",
                    display: "grid",
                    gap: 6,
                    fontSize: 12,
                    borderTop: "1px solid var(--border, #e4e4e7)",
                    paddingTop: 10,
                }, children: [[primary, secondary, ...extras]
                        .filter((w) => Boolean(w))
                        .map((w, idx) => {
                        const dotColor = idx === 0
                            ? colorPrimary
                            : idx === 1
                                ? colorSecondary
                                : w.remainingPercent <= threshold
                                    ? "#ef4444"
                                    : "#8b5cf6";
                        const resetStr = formatResetAt(w.resetAt);
                        return (_jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" }, children: [_jsxs("span", { style: { display: "inline-flex", alignItems: "center", gap: 6 }, children: [_jsx("span", { style: { width: 8, height: 8, borderRadius: "50%", background: dotColor } }), _jsx("span", { children: w.label })] }), _jsxs("span", { style: { color: "var(--muted-foreground, #71717a)" }, children: [_jsxs("strong", { style: { color: "var(--foreground, #09090b)" }, children: [w.remainingPercent, "%"] }), resetStr ? ` · ${resetStr}` : ""] })] }, w.label));
                    }), _jsxs("div", { style: {
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            color: "var(--muted-foreground, #71717a)",
                            marginTop: 2,
                        }, children: [_jsx("span", { children: "Failover threshold" }), _jsxs("strong", { style: { color: "var(--foreground, #09090b)" }, children: [threshold, "%"] })] })] })] }));
}
const btnStyle = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    height: 32,
    padding: "0 12px",
    borderRadius: 6,
    fontSize: 13,
    fontWeight: 500,
    border: "1px solid var(--border, #e4e4e7)",
    background: "var(--background, #ffffff)",
    color: "var(--foreground, #09090b)",
    cursor: "pointer",
};
const btnPrimaryStyle = {
    ...btnStyle,
    background: "var(--primary, #18181b)",
    color: "var(--primary-foreground, #fafafa)",
    borderColor: "var(--primary, #18181b)",
};
const cardStyle = {
    background: "var(--card, #ffffff)",
    color: "var(--card-foreground, #09090b)",
    border: "1px solid var(--border, #e4e4e7)",
    borderRadius: 8,
    padding: 16,
};
const inputStyle = {
    height: 32,
    padding: "0 10px",
    borderRadius: 6,
    border: "1px solid var(--border, #e4e4e7)",
    background: "var(--background, #ffffff)",
    color: "var(--foreground, #09090b)",
    fontSize: 13,
};
function useCompanyHref(subpath) {
    const ctx = useHostContext();
    const loc = useHostLocation();
    const prefix = ctx?.companyPrefix ||
        (loc?.pathname ? loc.pathname.split("/").filter(Boolean)[0] : "") ||
        "";
    return prefix ? `/${prefix}/${subpath}` : `/${subpath}`;
}
export function AntigravitySidebarEntry() {
    const nav = useHostNavigation();
    const href = useCompanyHref("antigravity-quotas");
    return (_jsxs("button", { type: "button", onClick: () => nav.navigate(href), style: {
            display: "flex",
            alignItems: "center",
            gap: 8,
            width: "100%",
            padding: "6px 10px",
            borderRadius: 6,
            border: "none",
            background: "transparent",
            cursor: "pointer",
            fontSize: 13,
            fontWeight: 500,
            textAlign: "left",
            color: "inherit",
        }, children: [_jsx("span", { children: "\u26A1" }), _jsx("span", { children: "Antigravity Quotas" })] }));
}
export function AntigravityQuotasPage() {
    const { companyId } = useHostContext();
    if (!companyId) {
        return _jsx("div", { style: { padding: 24 }, children: "Select an organization to view Antigravity quotas." });
    }
    return _jsx(CompanyQuotasPage, { companyId: companyId }, companyId);
}
function CompanyQuotasPage({ companyId }) {
    const { data: remoteState, refresh } = usePluginData("getPoolState", { companyId });
    const { data: models } = usePluginData("listModels", { companyId });
    const toast = usePluginToast();
    const refreshQuotasAction = usePluginAction("refreshQuotas");
    const setPausedAction = usePluginAction("setPaused");
    const setActiveAction = usePluginAction("setActiveAccount");
    const updateConfigAction = usePluginAction("updateAccountConfig");
    const addAccountAction = usePluginAction("addAccount");
    const startOAuthAction = usePluginAction("startOAuthFlow");
    const completeOAuthAction = usePluginAction("completeOAuthFlow");
    const removeAccountAction = usePluginAction("removeAccount");
    const disconnectAccountAction = usePluginAction("disconnectAccount");
    const clearCooldownAction = usePluginAction("clearAccountCooldown");
    const [state, setState] = useState(null);
    const [draftThresholds, setDraftThresholds] = useState({});
    const [savingId, setSavingId] = useState(null);
    const [busy, setBusy] = useState(false);
    const [showAdd, setShowAdd] = useState(false);
    const [newId, setNewId] = useState("");
    const [newLabel, setNewLabel] = useState("");
    const [newPriority, setNewPriority] = useState(1);
    const [newMinQuota, setNewMinQuota] = useState(15);
    const [expandedThresholds, setExpandedThresholds] = useState({});
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [oauthModal, setOauthModal] = useState(null);
    useEffect(() => {
        if (remoteState) {
            setState(remoteState);
            setDraftThresholds((prev) => {
                const next = { ...prev };
                for (const acc of remoteState.accounts) {
                    if (next[acc.id] === undefined)
                        next[acc.id] = acc.minQuotaPercent;
                }
                return next;
            });
        }
    }, [remoteState]);
    // Poll this organization's state while the page is visible.
    useEffect(() => {
        const id = setInterval(() => {
            if (typeof document === "undefined" || document.visibilityState === "visible") {
                refresh();
            }
        }, 30_000);
        return () => clearInterval(id);
    }, [refresh]);
    const handleRefresh = async () => {
        setBusy(true);
        try {
            const updated = (await refreshQuotasAction({ companyId }));
            if (updated?.accounts) {
                setState(updated);
                if (updated.quotaRefreshErrors?.length) {
                    toast?.({ title: updated.quotaRefreshErrors.join("; "), tone: "error" });
                }
            }
            else
                refresh();
        }
        catch (error) {
            toast?.({
                title: getErrorMessage(error, "Quota refresh failed"),
                tone: "error",
            });
        }
        finally {
            setBusy(false);
        }
    };
    const handleTogglePause = async () => {
        if (!state)
            return;
        const nextPaused = !state.paused;
        setState({ ...state, paused: nextPaused });
        try {
            const updated = (await setPausedAction({ companyId, paused: nextPaused }));
            if (updated?.accounts)
                setState(updated);
            toast?.({
                title: nextPaused ? "Adapter paused" : "Adapter active",
                tone: nextPaused ? "warn" : "success",
            });
        }
        catch (error) {
            setState((current) => current ? { ...current, paused: !nextPaused } : current);
            toast?.({ title: error instanceof Error ? error.message : "Pause update failed", tone: "error" });
        }
    };
    const handleActivate = async (accountId) => {
        if (!state)
            return;
        try {
            const updated = (await setActiveAction({ companyId, accountId }));
            if (updated?.accounts)
                setState(updated);
            else
                refresh();
            toast?.({ title: `Active account: ${accountId}`, tone: "success" });
        }
        catch (error) {
            toast?.({ title: error instanceof Error ? error.message : "Account activation failed", tone: "error" });
        }
    };
    const handleClearCooldown = async (accountId) => {
        if (!state)
            return;
        try {
            const updated = (await clearCooldownAction({ companyId, accountId }));
            if (updated?.accounts)
                setState(updated);
            else
                refresh();
            toast?.({ title: `Cooldown cleared for ${accountId}`, tone: "success" });
        }
        catch (error) {
            toast?.({ title: getErrorMessage(error, "Failed to clear cooldown"), tone: "error" });
        }
    };
    const commitThreshold = async (account, value) => {
        const clamped = Math.max(0, Math.min(95, Math.round(value)));
        if (clamped === account.minQuotaPercent)
            return;
        setSavingId(account.id);
        // Optimistic update without unmounting the UI
        setState((prev) => prev
            ? {
                ...prev,
                accounts: prev.accounts.map((a) => a.id === account.id ? { ...a, minQuotaPercent: clamped } : a),
            }
            : prev);
        try {
            const updated = (await updateConfigAction({
                companyId,
                accountId: account.id,
                minQuotaPercent: clamped,
                minQuotaByGroup: account.minQuotaByGroup,
            }));
            if (updated?.accounts)
                setState(updated);
            toast?.({
                title: `Saved threshold for ${account.label} (${clamped}%)`,
                tone: "success",
            });
        }
        catch (error) {
            refresh();
            toast?.({
                title: error instanceof Error ? error.message : "Threshold update failed",
                tone: "error",
            });
        }
        finally {
            setSavingId(null);
        }
    };
    const handleDisconnect = async (account) => {
        try {
            const updated = (await disconnectAccountAction({ companyId, accountId: account.id }));
            if (updated?.accounts)
                setState(updated);
            else
                refresh();
            toast?.({ title: `${account.label} disconnected`, tone: "warn" });
        }
        catch (error) {
            toast?.({ title: error instanceof Error ? error.message : "Disconnect failed", tone: "error" });
        }
    };
    const handleRemove = async (account) => {
        try {
            const updated = (await removeAccountAction({ companyId, accountId: account.id }));
            if (updated?.accounts)
                setState(updated);
            else
                refresh();
            setConfirmDeleteId(null);
            toast?.({ title: `${account.label} deleted`, tone: "info" });
        }
        catch (error) {
            toast?.({ title: error instanceof Error ? error.message : "Account removal failed", tone: "error" });
        }
    };
    const openOAuthModal = (accountId, label, authUrl) => {
        setOauthModal({
            accountId,
            label,
            authUrl,
            callbackInput: "",
            submitting: false,
            error: null,
        });
    };
    const handleStartOAuth = async (accountId, label, existingAuthUrl) => {
        try {
            const result = existingAuthUrl
                ? { authUrl: existingAuthUrl }
                : (await startOAuthAction({ companyId, accountId }));
            if (!result?.authUrl)
                throw new Error("OAuth authorization URL was not returned by the worker.");
            openOAuthModal(accountId, label, result.authUrl);
        }
        catch (error) {
            toast?.({
                title: error instanceof Error ? error.message : "Unable to start Google OAuth",
                tone: "error",
            });
        }
    };
    const handleSubmitOAuth = async (event) => {
        event.preventDefault();
        if (!oauthModal || !oauthModal.callbackInput.trim())
            return;
        setOauthModal((current) => current ? { ...current, submitting: true, error: null } : current);
        try {
            const updated = (await completeOAuthAction({
                companyId,
                accountId: oauthModal.accountId,
                callbackInput: oauthModal.callbackInput.trim(),
            }));
            if (updated?.accounts)
                setState(updated);
            else
                refresh();
            toast?.({ title: `${oauthModal.label} connected`, tone: "success" });
            setOauthModal(null);
        }
        catch (error) {
            const message = getErrorMessage(error, "OAuth action failed without a diagnostic message; check the worker logs.");
            if (message.startsWith("OAuth credentials were saved")) {
                setOauthModal(null);
                refresh();
                toast?.({ title: message, tone: "error" });
                return;
            }
            setOauthModal((current) => current
                ? {
                    ...current,
                    submitting: false,
                    error: message,
                }
                : current);
        }
    };
    const copyOAuthUrl = async () => {
        if (!oauthModal)
            return;
        try {
            await navigator.clipboard.writeText(oauthModal.authUrl);
            toast?.({ title: "Google OAuth URL copied", tone: "success" });
        }
        catch (error) {
            toast?.({
                title: error instanceof Error ? error.message : "Unable to copy the OAuth URL",
                tone: "error",
            });
        }
    };
    const handleAddAccount = async (e) => {
        e.preventDefault();
        const idToCreate = newId.trim();
        const labelToCreate = newLabel.trim() || idToCreate;
        try {
            const res = (await addAccountAction({
                id: idToCreate,
                label: labelToCreate,
                priority: newPriority,
                minQuotaPercent: newMinQuota,
                companyId,
            }));
            if (res?.state?.accounts)
                setState(res.state);
            else
                refresh();
            if (!res?.authUrl)
                throw new Error("OAuth authorization URL was not returned by the worker.");
            setNewId("");
            setNewLabel("");
            setNewPriority(Math.max(0, ...(res.state?.accounts.map((account) => account.priority) ?? [])) + 1);
            setShowAdd(false);
            openOAuthModal(idToCreate, labelToCreate, res.authUrl);
        }
        catch (error) {
            toast?.({ title: error instanceof Error ? error.message : "Account creation failed", tone: "error" });
        }
    };
    const commitGroupThreshold = async (account, group, value) => {
        const threshold = Math.max(0, Math.min(95, Math.round(value)));
        const minQuotaByGroup = { ...account.minQuotaByGroup, [group]: threshold };
        try {
            const updated = (await updateConfigAction({
                companyId,
                accountId: account.id,
                minQuotaByGroup,
            }));
            if (updated?.accounts)
                setState(updated);
        }
        catch (error) {
            refresh();
            toast?.({
                title: error instanceof Error ? error.message : "Group threshold update failed",
                tone: "error",
            });
        }
    };
    if (!state) {
        return (_jsxs("div", { style: { padding: 32, display: "flex", alignItems: "center", gap: 10 }, children: [_jsx(Spinner, {}), _jsx("span", { style: { fontSize: 13, color: "var(--muted-foreground, #71717a)" }, children: "Loading Antigravity pool\u2026" })] }));
    }
    return (_jsxs("div", { style: { padding: "20px 24px", maxWidth: 1040, margin: "0 auto", display: "grid", gap: 20 }, children: [_jsxs("div", { style: {
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: 12,
                }, children: [_jsxs("div", { children: [_jsx("h1", { style: { margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: "-0.01em" }, children: "Antigravity Quotas & Pool" }), _jsx("p", { style: { margin: "4px 0 0", fontSize: 13, color: "var(--muted-foreground, #71717a)" }, children: "Multi-account management, preventive threshold failover, and quota window monitoring." })] }), _jsxs("div", { style: { display: "flex", gap: 8, alignItems: "center" }, children: [_jsx(StatusBadge, { status: state.paused ? "error" : "ok", label: state.paused ? "PAUSED" : "Running" }), _jsx("button", { type: "button", onClick: handleTogglePause, style: btnStyle, children: state.paused ? "▶ Resume Adapter" : "⏸ Pause Adapter" }), _jsx("button", { type: "button", onClick: handleRefresh, disabled: busy, style: btnStyle, children: busy ? "Refreshing…" : "↻ Refresh Quotas" }), _jsx("button", { type: "button", onClick: () => {
                                    const nextPriority = Math.max(0, ...state.accounts.map((account) => account.priority)) + 1;
                                    setNewPriority(nextPriority);
                                    setShowAdd((visible) => !visible);
                                }, style: btnPrimaryStyle, children: "+ Ajouter un compte OAuth" })] })] }), _jsxs("div", { style: {
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: 12,
                }, children: [_jsx(MetricCard, { label: "Active Account", value: state.activeAccountId ?? "—" }), _jsx(MetricCard, { label: "Pool Status", value: state.paused ? "PAUSED" : "Running" }), _jsx(MetricCard, { label: "Configured Accounts", value: state.accounts.length }), _jsx(MetricCard, { label: "Discovered Models", value: models && models.length > 0 ? models.length : "—" })] }), state.accounts.some((a) => a.status === "auth_required") && (_jsxs("div", { style: {
                    ...cardStyle,
                    borderColor: "#f59e0b",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    flexWrap: "wrap",
                    fontSize: 13,
                }, children: [_jsxs("span", { children: [_jsx("strong", { children: "Authentication required:" }), " one or more accounts have missing or expired credentials."] }), _jsx("div", { style: { display: "flex", gap: 8 }, children: state.accounts
                            .filter((a) => a.status === "auth_required")
                            .map((a) => (_jsxs("button", { type: "button", onClick: () => void handleStartOAuth(a.id, a.label), style: btnPrimaryStyle, children: ["Reconnecter OAuth \u00B7 ", a.label] }, a.id))) })] })), oauthModal && (_jsxs("div", { role: "dialog", "aria-modal": "true", "aria-labelledby": "antigravity-oauth-title", style: {
                    ...cardStyle,
                    borderColor: "var(--primary, #18181b)",
                    display: "grid",
                    gap: 12,
                }, children: [_jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center" }, children: [_jsxs("strong", { id: "antigravity-oauth-title", style: { fontSize: 15 }, children: ["Connexion Google OAuth \u2014 ", oauthModal.label] }), _jsx("button", { type: "button", onClick: () => setOauthModal(null), style: btnStyle, children: "Fermer" })] }), _jsx("div", { style: { fontSize: 13, color: "var(--muted-foreground, #71717a)" }, children: "Ouvrez la page Google, autorisez le compte, puis collez l\u2019URL de retour ou le code re\u00E7u. La session OAuth est isol\u00E9e pour cette organisation et expire apr\u00E8s 10 minutes." }), _jsxs("div", { style: { display: "flex", gap: 8, flexWrap: "wrap" }, children: [_jsx("a", { href: oauthModal.authUrl, target: "_blank", rel: "noopener noreferrer", style: { ...btnPrimaryStyle, textDecoration: "none" }, children: "Ouvrir Google OAuth \u2197" }), _jsx("button", { type: "button", onClick: () => void copyOAuthUrl(), style: btnStyle, children: "Copier l\u2019URL" })] }), _jsxs("form", { onSubmit: handleSubmitOAuth, style: { display: "grid", gap: 8 }, children: [_jsx("label", { htmlFor: "antigravity-oauth-callback", style: { fontSize: 13 }, children: "Coller l\u2019URL de callback (localhost) ou le code OAuth" }), _jsx("input", { id: "antigravity-oauth-callback", style: inputStyle, value: oauthModal.callbackInput, onChange: (event) => setOauthModal((current) => current ? { ...current, callbackInput: event.target.value } : current), placeholder: "http://localhost:\u2026/?code=\u2026 ou code OAuth", autoComplete: "off", required: true }), _jsx("div", { children: _jsx("button", { type: "submit", disabled: oauthModal.submitting, style: btnPrimaryStyle, children: oauthModal.submitting ? "Vérification des quotas…" : "Valider la connexion" }) }), oauthModal.error && (_jsx("div", { role: "alert", style: { fontSize: 12, color: "#ef4444" }, children: oauthModal.error }))] })] })), showAdd && (_jsxs("form", { onSubmit: handleAddAccount, style: {
                    ...cardStyle,
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 12,
                    alignItems: "flex-end",
                }, children: [_jsxs("div", { style: { display: "grid", gap: 4 }, children: [_jsx("label", { style: { fontSize: 12, color: "var(--muted-foreground, #71717a)" }, children: "ID" }), _jsx("input", { style: inputStyle, value: newId, onChange: (e) => setNewId(e.target.value), placeholder: "backup-pro", required: true })] }), _jsxs("div", { style: { display: "grid", gap: 4 }, children: [_jsx("label", { style: { fontSize: 12, color: "var(--muted-foreground, #71717a)" }, children: "Name" }), _jsx("input", { style: inputStyle, value: newLabel, onChange: (e) => setNewLabel(e.target.value), placeholder: "Secondary Account" })] }), _jsxs("div", { style: { display: "grid", gap: 4 }, children: [_jsx("label", { style: { fontSize: 12, color: "var(--muted-foreground, #71717a)" }, children: "Priority" }), _jsx("input", { style: { ...inputStyle, width: 84 }, type: "number", min: 1, step: 1, value: newPriority, onChange: (e) => setNewPriority(Number(e.target.value)), required: true })] }), _jsxs("div", { style: { display: "grid", gap: 4 }, children: [_jsx("label", { style: { fontSize: 12, color: "var(--muted-foreground, #71717a)" }, children: "Min threshold (%)" }), _jsx("input", { style: { ...inputStyle, width: 84 }, type: "number", min: 0, max: 95, value: newMinQuota, onChange: (e) => setNewMinQuota(Number(e.target.value)) })] }), _jsx("button", { type: "submit", style: btnPrimaryStyle, children: "Ajouter et connecter" })] })), _jsx("div", { style: { display: "grid", gap: 12 }, children: state.accounts
                    .slice()
                    .sort((a, b) => a.priority - b.priority)
                    .map((acc) => {
                    const badge = STATUS_MAP[acc.status] || STATUS_MAP.standby;
                    const currentThresh = draftThresholds[acc.id] ?? acc.minQuotaPercent;
                    return (_jsxs("div", { style: cardStyle, children: [_jsxs("div", { style: {
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    gap: 12,
                                    paddingBottom: 12,
                                    marginBottom: 14,
                                    borderBottom: "1px solid var(--border, #e4e4e7)",
                                }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }, children: [_jsx("span", { style: { fontWeight: 600, fontSize: 15 }, children: acc.label }), acc.email && (_jsx("span", { style: { fontSize: 12, color: "var(--muted-foreground, #71717a)" }, children: acc.email })), _jsxs("span", { style: { fontSize: 12, color: "var(--muted-foreground, #71717a)" }, children: ["(", acc.id, " \u00B7 #", acc.priority, ")"] }), _jsx(StatusBadge, { status: badge.status, label: badge.label }), acc.status === "cooldown" && acc.cooldownUntil && (_jsxs("span", { style: { fontSize: 12, color: "var(--muted-foreground, #71717a)" }, children: ["until ", formatResetAt(acc.cooldownUntil)] }))] }), _jsxs("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }, children: [acc.status === "cooldown" && (_jsx("button", { type: "button", onClick: () => void handleClearCooldown(acc.id), style: btnPrimaryStyle, children: "Clear Cooldown" })), acc.id !== state.activeAccountId && acc.status !== "auth_required" && (_jsx("button", { type: "button", onClick: () => handleActivate(acc.id), style: btnStyle, children: "Activate this account" })), acc.status === "auth_required" && (_jsx("button", { type: "button", onClick: () => void handleStartOAuth(acc.id, acc.label), style: btnPrimaryStyle, children: "Reconnecter OAuth" })), acc.status !== "auth_required" && (_jsx("button", { type: "button", onClick: () => void handleDisconnect(acc), style: btnStyle, children: "Disconnect" })), confirmDeleteId === acc.id ? (_jsxs(_Fragment, { children: [_jsx("button", { type: "button", onClick: () => void handleRemove(acc), style: { ...btnStyle, borderColor: "#ef4444", color: "#ef4444" }, children: "Confirm" }), _jsx("button", { type: "button", onClick: () => setConfirmDeleteId(null), style: btnStyle, children: "Cancel" })] })) : (_jsx("button", { type: "button", onClick: () => setConfirmDeleteId(acc.id), style: { ...btnStyle, color: "#ef4444" }, children: "Delete" }))] })] }), _jsxs("div", { style: {
                                    display: "flex",
                                    alignItems: "center",
                                    gap: 12,
                                    marginBottom: 16,
                                    fontSize: 13,
                                    flexWrap: "wrap",
                                }, children: [_jsx("span", { style: { color: "var(--muted-foreground, #71717a)", whiteSpace: "nowrap" }, children: "Min failover threshold:" }), _jsx(StyledSlider, { value: currentThresh, min: 0, max: 95, onChange: (v) => setDraftThresholds((prev) => ({
                                            ...prev,
                                            [acc.id]: v,
                                        })), onCommit: (v) => void commitThreshold(acc, v) }), _jsx("input", { type: "number", min: 0, max: 95, value: currentThresh, onChange: (e) => setDraftThresholds((prev) => ({
                                            ...prev,
                                            [acc.id]: Number(e.target.value),
                                        })), onBlur: () => void commitThreshold(acc, currentThresh), style: { ...inputStyle, width: 64, textAlign: "right" } }), _jsxs("span", { style: { fontSize: 12, color: "var(--muted-foreground, #71717a)" }, children: ["%", savingId === acc.id ? " (saving…)" : ""] })] }), _jsxs("div", { style: { marginBottom: 14 }, children: [_jsxs("button", { type: "button", "aria-expanded": Boolean(expandedThresholds[acc.id]), onClick: () => setExpandedThresholds((previous) => ({
                                            ...previous,
                                            [acc.id]: !previous[acc.id],
                                        })), style: { ...btnStyle, height: 28, fontSize: 12 }, children: [expandedThresholds[acc.id] ? "Hide" : "Set", " model-group thresholds"] }), expandedThresholds[acc.id] && (_jsx("div", { style: {
                                            display: "grid",
                                            gap: 8,
                                            marginTop: 10,
                                            maxWidth: 420,
                                        }, children: groupAccountQuotas(acc.quotas).map((group) => (_jsxs("label", { style: {
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                gap: 10,
                                                fontSize: 12,
                                            }, children: [_jsx("span", { children: group.name }), _jsxs("span", { children: [_jsx("input", { type: "number", min: 0, max: 95, value: acc.minQuotaByGroup?.[group.name] ?? currentThresh, onBlur: (event) => void commitGroupThreshold(acc, group.name, Number(event.target.value)), onChange: (event) => {
                                                                const value = Number(event.target.value);
                                                                setState((previous) => previous
                                                                    ? {
                                                                        ...previous,
                                                                        accounts: previous.accounts.map((account) => account.id === acc.id
                                                                            ? {
                                                                                ...account,
                                                                                minQuotaByGroup: {
                                                                                    ...account.minQuotaByGroup,
                                                                                    [group.name]: value,
                                                                                },
                                                                            }
                                                                            : account),
                                                                    }
                                                                    : previous);
                                                            }, style: { ...inputStyle, width: 68, textAlign: "right" } }), " ", "%"] })] }, group.name))) }))] }), acc.quotas.length === 0 ? (_jsxs("div", { style: { fontSize: 13, color: "var(--muted-foreground, #71717a)" }, children: ["No quotas loaded \u2014 click ", _jsx("strong", { children: "Refresh Quotas" }), "."] })) : (_jsx("div", { style: {
                                    display: "grid",
                                    gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                                    gap: 12,
                                }, children: groupAccountQuotas(acc.quotas).map((grp) => {
                                    const thresh = acc.minQuotaByGroup?.[grp.name] ?? currentThresh;
                                    return (_jsx(DualQuotaRing, { group: grp, threshold: thresh }, grp.name));
                                }) }))] }, acc.id));
                }) })] }));
}
export function AntigravityPoolWidget() {
    const { companyId } = useHostContext();
    if (!companyId)
        return null;
    return _jsx(CompanyPoolWidget, { companyId: companyId }, companyId);
}
function CompanyPoolWidget({ companyId }) {
    const { data: remoteState, refresh } = usePluginData("getPoolState", { companyId });
    const setPausedAction = usePluginAction("setPaused");
    const toast = usePluginToast();
    const nav = useHostNavigation();
    const href = useCompanyHref("antigravity-quotas");
    const [state, setState] = useState(null);
    useEffect(() => {
        if (remoteState)
            setState(remoteState);
    }, [remoteState]);
    useEffect(() => {
        const id = setInterval(() => {
            if (typeof document === "undefined" || document.visibilityState === "visible") {
                refresh();
            }
        }, 30_000);
        return () => clearInterval(id);
    }, [refresh]);
    if (!state)
        return null;
    const active = state.accounts.find((account) => account.id === state.activeAccountId);
    const primaryGroups = active ? groupAccountQuotas(active.quotas).slice(0, 3) : [];
    const togglePaused = async () => {
        const paused = !state.paused;
        setState({ ...state, paused });
        try {
            const updated = (await setPausedAction({ companyId, paused }));
            if (updated?.accounts)
                setState(updated);
        }
        catch (error) {
            setState({ ...state, paused: !paused });
            refresh();
            toast?.({
                title: error instanceof Error ? error.message : "Pause update failed",
                tone: "error",
            });
        }
    };
    return (_jsxs("div", { style: { ...cardStyle, display: "grid", gap: 12 }, children: [_jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [_jsx("span", { style: { fontWeight: 600, fontSize: 14 }, children: "Antigravity Quotas" }), _jsx(StatusBadge, { status: state.paused ? "error" : "ok", label: state.paused ? "Paused" : "Running" })] }), _jsxs("div", { style: { display: "flex", gap: 6 }, children: [_jsx("button", { type: "button", onClick: () => void togglePaused(), style: { ...btnStyle, height: 26, fontSize: 12, padding: "0 8px" }, children: state.paused ? "Resume" : "Pause" }), _jsx("button", { type: "button", onClick: () => nav.navigate(href), style: { ...btnStyle, height: 26, fontSize: 12, padding: "0 8px" }, children: "Manage \u2192" })] })] }), _jsxs("div", { style: { fontSize: 13 }, children: ["Active account: ", _jsx("strong", { children: active?.label ?? "None configured" })] }), primaryGroups.map((group) => {
                const primary = group.windows[0];
                const threshold = active?.minQuotaByGroup?.[group.name] ?? active?.minQuotaPercent ?? 0;
                const remaining = primary?.remainingPercent ?? 0;
                return (_jsxs("div", { style: { display: "grid", gap: 4 }, children: [_jsxs("div", { style: { display: "flex", justifyContent: "space-between", fontSize: 12 }, children: [_jsx("span", { children: group.name }), _jsxs("span", { children: [_jsxs("strong", { children: [remaining, "%"] }), " remaining \u00B7 threshold ", threshold, "%"] })] }), _jsxs("div", { style: { height: 6, position: "relative", borderRadius: 999, background: "var(--muted, #e4e4e7)" }, children: [_jsx("div", { style: {
                                        width: `${remaining}%`,
                                        height: "100%",
                                        borderRadius: 999,
                                        background: remaining <= threshold ? "#ef4444" : "#22c55e",
                                    } }), _jsx("div", { style: { position: "absolute", left: `${threshold}%`, top: 0, bottom: 0, width: 2, background: "var(--foreground, #09090b)" } })] })] }, group.name));
            })] }));
}
export function AntigravityRunPanel() {
    const { companyId } = useHostContext();
    if (!companyId)
        return null;
    return _jsx(CompanyRunPanel, { companyId: companyId }, companyId);
}
function CompanyRunPanel({ companyId }) {
    const { data: remoteState, refresh } = usePluginData("getPoolState", { companyId });
    const refreshQuotasAction = usePluginAction("refreshQuotas");
    const toast = usePluginToast();
    const [state, setState] = useState(null);
    const [busy, setBusy] = useState(false);
    useEffect(() => {
        if (remoteState)
            setState(remoteState);
    }, [remoteState]);
    useEffect(() => {
        const id = setInterval(() => {
            if (typeof document === "undefined" || document.visibilityState === "visible") {
                refresh();
            }
        }, 30_000);
        return () => clearInterval(id);
    }, [refresh]);
    const handleRefresh = async () => {
        setBusy(true);
        try {
            const updated = (await refreshQuotasAction({ companyId }));
            if (updated?.accounts) {
                setState(updated);
                if (updated.quotaRefreshErrors?.length) {
                    toast?.({ title: updated.quotaRefreshErrors.join("; "), tone: "error" });
                }
            }
            else
                refresh();
        }
        catch (error) {
            toast?.({
                title: getErrorMessage(error, "Quota refresh failed"),
                tone: "error",
            });
        }
        finally {
            setBusy(false);
        }
    };
    if (!state) {
        return (_jsxs("div", { style: { padding: 16, display: "flex", alignItems: "center", gap: 8 }, children: [_jsx(Spinner, {}), _jsx("span", { style: { fontSize: 12, color: "var(--muted-foreground, #71717a)" }, children: "Loading quotas\u2026" })] }));
    }
    const activeAcc = state.accounts.find((a) => a.id === (state.lastRun?.accountId || state.activeAccountId)) ??
        state.accounts[0];
    const badge = activeAcc ? STATUS_MAP[activeAcc.status] || STATUS_MAP.standby : STATUS_MAP.standby;
    const groups = activeAcc ? groupAccountQuotas(activeAcc.quotas) : [];
    return (_jsxs("div", { style: { padding: 14, display: "grid", gap: 14 }, children: [_jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }, children: [_jsxs("div", { children: [_jsx("div", { style: { fontWeight: 600, fontSize: 14 }, children: "Antigravity \u2014 Current Run" }), _jsx("div", { style: { fontSize: 11, color: "var(--muted-foreground, #71717a)", marginTop: 2 }, children: state.paused ? "Adapter paused" : "Pool active" })] }), _jsx("button", { type: "button", onClick: handleRefresh, disabled: busy, style: { ...btnStyle, height: 28, fontSize: 12, padding: "0 10px" }, children: busy ? "…" : "↻ Refresh" })] }), activeAcc && (_jsxs("div", { style: { ...cardStyle, padding: 12, display: "grid", gap: 8 }, children: [_jsxs("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }, children: [_jsxs("div", { style: { minWidth: 0 }, children: [_jsx("div", { style: { fontWeight: 600, fontSize: 13 }, children: activeAcc.label }), _jsx("div", { style: { fontSize: 11, color: "var(--muted-foreground, #71717a)" }, children: activeAcc.email || activeAcc.id })] }), _jsx(StatusBadge, { status: badge.status, label: badge.label })] }), state.lastRun && (_jsxs("div", { style: {
                            fontSize: 11,
                            color: "var(--muted-foreground, #71717a)",
                            borderTop: "1px solid var(--border, #e4e4e7)",
                            paddingTop: 8,
                            display: "grid",
                            gap: 2,
                        }, children: [_jsxs("div", { children: ["Engaged quota:", " ", _jsx("strong", { style: { color: "var(--foreground, #09090b)" }, children: state.lastRun.group })] }), state.lastRun.model && (_jsxs("div", { children: ["Model:", " ", _jsx("code", { style: { fontSize: 11 }, children: state.lastRun.model })] })), _jsxs("div", { children: ["Last run: ", formatResetAt(state.lastRun.startedAt)] })] }))] })), activeAcc && groups.length > 0 && (_jsx("div", { style: { display: "grid", gap: 10 }, children: groups.map((grp) => {
                    const thresh = activeAcc.minQuotaByGroup?.[grp.name] ?? activeAcc.minQuotaPercent;
                    const isEngaged = state.lastRun?.group === grp.name;
                    return (_jsx("div", { style: isEngaged
                            ? { outline: "2px solid var(--primary, #18181b)", borderRadius: 8 }
                            : undefined, children: _jsx(DualQuotaRing, { group: grp, threshold: thresh }) }, grp.name));
                }) }))] }));
}
export default {
    AntigravitySidebarEntry,
    AntigravityQuotasPage,
    AntigravityPoolWidget,
    AntigravityRunPanel,
};
