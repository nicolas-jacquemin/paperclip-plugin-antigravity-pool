import React, { useEffect, useState } from "react";
import {
  usePluginData,
  usePluginAction,
  useHostNavigation,
  useHostContext,
  useHostLocation,
  usePluginToast,
  MetricCard,
  StatusBadge,
  Spinner,
  type StatusBadgeVariant,
} from "@paperclipai/plugin-sdk/ui";
import type { PoolAccount, PoolState } from "../worker.js";

const STATUS_MAP: Record<string, { status: StatusBadgeVariant; label: string }> = {
  active: { status: "ok", label: "Active" },
  standby: { status: "info", label: "Standby" },
  below_threshold: { status: "warning", label: "Below Threshold" },
  cooldown: { status: "error", label: "Cooldown" },
  auth_required: { status: "pending", label: "Auth Required" },
};

function formatResetAt(resetAt: string | null): string {
  if (!resetAt) return "";
  const d = new Date(resetAt);
  if (Number.isNaN(d.getTime())) return resetAt;
  return d.toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  if (error && typeof error === "object") {
    const details = error as Record<string, unknown>;
    for (const key of ["message", "error_description", "error"]) {
      if (typeof details[key] === "string") return details[key];
    }
  }
  return fallback;
}

function StyledSlider({
  value,
  min = 0,
  max = 95,
  onChange,
  onCommit,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
  onCommit: (v: number) => void;
}) {
  const pct = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));
  return (
    <div
      style={{
        position: "relative",
        width: 200,
        height: 20,
        display: "flex",
        alignItems: "center",
        userSelect: "none",
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: 6,
          borderRadius: 999,
          background: "var(--muted, #e4e4e7)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            borderRadius: 999,
            background: "var(--primary, #18181b)",
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: `calc(${pct}% - 8px)`,
          width: 16,
          height: 16,
          borderRadius: "50%",
          background: "var(--background, #ffffff)",
          border: "2px solid var(--primary, #18181b)",
          boxShadow: "0 1px 3px rgba(0,0,0,0.18)",
          pointerEvents: "none",
        }}
      />
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={() => onCommit(value)}
        onKeyUp={() => onCommit(value)}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          opacity: 0,
          margin: 0,
          cursor: "pointer",
        }}
      />
    </div>
  );
}

interface QuotaWindowItem {
  label: string;
  remainingPercent: number;
  resetAt: string | null;
}

interface GroupedQuota {
  name: string;
  windows: QuotaWindowItem[];
}

function windowSortRank(label: string): number {
  const l = label.toLowerCase();
  if (l.includes("5h") || l.includes("hour")) return 1;
  if (l.includes("day") || l.includes("daily")) return 2;
  if (l.includes("week")) return 3;
  if (l.includes("month")) return 4;
  return 5;
}

function groupAccountQuotas(quotas: PoolAccount["quotas"]): GroupedQuota[] {
  const map = new Map<string, GroupedQuota>();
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

function DualQuotaRing({
  group,
  threshold,
}: {
  group: GroupedQuota;
  threshold: number;
}) {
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
  const colorPrimary =
    pctPrimary <= threshold ? "#ef4444" : pctPrimary <= threshold + 15 ? "#f59e0b" : "#22c55e";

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

  return (
    <div
      style={{
        border: "1px solid var(--border, #e4e4e7)",
        borderRadius: 8,
        padding: 16,
        background: "var(--background, #ffffff)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 12,
      }}
    >
      <div style={{ fontWeight: 600, fontSize: 13 }}>{group.name}</div>

      <div style={{ position: "relative", width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Outer ring (primary / shortest window) */}
          <circle
            cx={cx}
            cy={cy}
            r={rOuter}
            fill="none"
            stroke="var(--muted, #e4e4e7)"
            strokeWidth={9}
          />
          <circle
            cx={cx}
            cy={cy}
            r={rOuter}
            fill="none"
            stroke={colorPrimary}
            strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={cOuter}
            strokeDashoffset={dashOuter}
            transform={`rotate(-90 ${cx} ${cy})`}
            style={{ transition: "stroke-dashoffset 250ms ease" }}
          />
          {/* Inner ring (only rendered when a 2nd window exists) */}
          {secondary && (
            <>
              <circle
                cx={cx}
                cy={cy}
                r={rInner}
                fill="none"
                stroke="var(--muted, #e4e4e7)"
                strokeWidth={8}
              />
              <circle
                cx={cx}
                cy={cy}
                r={rInner}
                fill="none"
                stroke={colorSecondary}
                strokeWidth={8}
                strokeLinecap="round"
                strokeDasharray={cInner}
                strokeDashoffset={dashInner}
                transform={`rotate(-90 ${cx} ${cy})`}
                style={{ transition: "stroke-dashoffset 250ms ease" }}
              />
            </>
          )}
          {/* Threshold marker tick */}
          <line
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="var(--foreground, #09090b)"
            strokeWidth={2}
            strokeLinecap="round"
          />
        </svg>

        {/* Center text */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 2,
            lineHeight: 1.1,
            pointerEvents: "none",
          }}
        >
          <span style={{ fontSize: 20, fontWeight: 700, color: colorPrimary }}>
            {pctPrimary}%
          </span>
          {secondary ? (
            <span style={{ fontSize: 10, fontWeight: 500, color: colorSecondary }}>
              {pctSecondary}% {secondary.label.toLowerCase()}
            </span>
          ) : (
            <span style={{ fontSize: 10, fontWeight: 500, color: "var(--muted-foreground, #71717a)" }}>
              {primary?.label || "Quota"}
            </span>
          )}
        </div>
      </div>

      {/* Dynamic windows legend & threshold below */}
      <div
        style={{
          width: "100%",
          display: "grid",
          gap: 6,
          fontSize: 12,
          borderTop: "1px solid var(--border, #e4e4e7)",
          paddingTop: 10,
        }}
      >
        {[primary, secondary, ...extras]
          .filter((w): w is QuotaWindowItem => Boolean(w))
          .map((w, idx) => {
            const dotColor =
              idx === 0
                ? colorPrimary
                : idx === 1
                  ? colorSecondary
                  : w.remainingPercent <= threshold
                    ? "#ef4444"
                    : "#8b5cf6";
            const resetStr = formatResetAt(w.resetAt);
            return (
              <div
                key={w.label}
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <span
                    style={{ width: 8, height: 8, borderRadius: "50%", background: dotColor }}
                  />
                  <span>{w.label}</span>
                </span>
                <span style={{ color: "var(--muted-foreground, #71717a)" }}>
                  <strong style={{ color: "var(--foreground, #09090b)" }}>
                    {w.remainingPercent}%
                  </strong>
                  {resetStr ? ` · ${resetStr}` : ""}
                </span>
              </div>
            );
          })}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            color: "var(--muted-foreground, #71717a)",
            marginTop: 2,
          }}
        >
          <span>Failover threshold</span>
          <strong style={{ color: "var(--foreground, #09090b)" }}>{threshold}%</strong>
        </div>
      </div>
    </div>
  );
}

const btnStyle: React.CSSProperties = {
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

const btnPrimaryStyle: React.CSSProperties = {
  ...btnStyle,
  background: "var(--primary, #18181b)",
  color: "var(--primary-foreground, #fafafa)",
  borderColor: "var(--primary, #18181b)",
};

const cardStyle: React.CSSProperties = {
  background: "var(--card, #ffffff)",
  color: "var(--card-foreground, #09090b)",
  border: "1px solid var(--border, #e4e4e7)",
  borderRadius: 8,
  padding: 16,
};

const inputStyle: React.CSSProperties = {
  height: 32,
  padding: "0 10px",
  borderRadius: 6,
  border: "1px solid var(--border, #e4e4e7)",
  background: "var(--background, #ffffff)",
  color: "var(--foreground, #09090b)",
  fontSize: 13,
};

function useCompanyHref(subpath: string): string {
  const ctx = useHostContext();
  const loc = useHostLocation();
  const prefix =
    ctx?.companyPrefix ||
    (loc?.pathname ? loc.pathname.split("/").filter(Boolean)[0] : "") ||
    "";
  return prefix ? `/${prefix}/${subpath}` : `/${subpath}`;
}

export function AntigravitySidebarEntry() {
  const nav = useHostNavigation();
  const href = useCompanyHref("antigravity-quotas");

  return (
    <button
      type="button"
      onClick={() => nav.navigate(href)}
      style={{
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
      }}
    >
      <span>⚡</span>
      <span>Antigravity Quotas</span>
    </button>
  );
}

export function AntigravityQuotasPage() {
  const { companyId } = useHostContext();
  if (!companyId) {
    return <div style={{ padding: 24 }}>Select an organization to view Antigravity quotas.</div>;
  }
  return <CompanyQuotasPage key={companyId} companyId={companyId} />;
}

function CompanyQuotasPage({ companyId }: { companyId: string }) {
  const { data: remoteState, refresh } = usePluginData<PoolState>("getPoolState", { companyId });
  const { data: models } = usePluginData<Array<{ id: string; label: string }>>("listModels", { companyId });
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

  const [state, setState] = useState<PoolState | null>(null);
  const [draftThresholds, setDraftThresholds] = useState<Record<string, number>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newId, setNewId] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newPriority, setNewPriority] = useState(1);
  const [newMinQuota, setNewMinQuota] = useState(15);
  const [expandedThresholds, setExpandedThresholds] = useState<Record<string, boolean>>({});
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [oauthModal, setOauthModal] = useState<{
    accountId: string;
    label: string;
    authUrl: string;
    callbackInput: string;
    submitting: boolean;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (remoteState) {
      setState(remoteState);
      setDraftThresholds((prev) => {
        const next = { ...prev };
        for (const acc of remoteState.accounts) {
          if (next[acc.id] === undefined) next[acc.id] = acc.minQuotaPercent;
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
      const updated = (await refreshQuotasAction({ companyId })) as PoolState | undefined;
      if (updated?.accounts) {
        setState(updated);
        if (updated.quotaRefreshErrors?.length) {
          toast?.({ title: updated.quotaRefreshErrors.join("; "), tone: "error" });
        }
      }
      else refresh();
    } catch (error) {
      toast?.({
        title: getErrorMessage(error, "Quota refresh failed"),
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePause = async () => {
    if (!state) return;
    const nextPaused = !state.paused;
    setState({ ...state, paused: nextPaused });
    try {
      const updated = (await setPausedAction({ companyId, paused: nextPaused })) as PoolState | undefined;
      if (updated?.accounts) setState(updated);
      toast?.({
        title: nextPaused ? "Adapter paused" : "Adapter active",
        tone: nextPaused ? "warn" : "success",
      });
    } catch (error) {
      setState((current) => current ? { ...current, paused: !nextPaused } : current);
      toast?.({ title: error instanceof Error ? error.message : "Pause update failed", tone: "error" });
    }
  };

  const handleActivate = async (accountId: string) => {
    if (!state) return;
    try {
      const updated = (await setActiveAction({ companyId, accountId })) as PoolState | undefined;
      if (updated?.accounts) setState(updated);
      else refresh();
      toast?.({ title: `Active account: ${accountId}`, tone: "success" });
    } catch (error) {
      toast?.({ title: error instanceof Error ? error.message : "Account activation failed", tone: "error" });
    }
  };

  const handleClearCooldown = async (accountId: string) => {
    if (!state) return;
    try {
      const updated = (await clearCooldownAction({ companyId, accountId })) as PoolState | undefined;
      if (updated?.accounts) setState(updated);
      else refresh();
      toast?.({ title: `Cooldown cleared for ${accountId}`, tone: "success" });
    } catch (error) {
      toast?.({ title: getErrorMessage(error, "Failed to clear cooldown"), tone: "error" });
    }
  };

  const commitThreshold = async (account: PoolAccount, value: number) => {
    const clamped = Math.max(0, Math.min(95, Math.round(value)));
    if (clamped === account.minQuotaPercent) return;
    setSavingId(account.id);
    // Optimistic update without unmounting the UI
    setState((prev) =>
      prev
        ? {
            ...prev,
            accounts: prev.accounts.map((a) =>
              a.id === account.id ? { ...a, minQuotaPercent: clamped } : a,
            ),
          }
        : prev,
    );
    try {
      const updated = (await updateConfigAction({
        companyId,
        accountId: account.id,
        minQuotaPercent: clamped,
        minQuotaByGroup: account.minQuotaByGroup,
      })) as PoolState | undefined;
      if (updated?.accounts) setState(updated);
      toast?.({
        title: `Saved threshold for ${account.label} (${clamped}%)`,
        tone: "success",
      });
    } catch (error) {
      refresh();
      toast?.({
        title: error instanceof Error ? error.message : "Threshold update failed",
        tone: "error",
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleDisconnect = async (account: PoolAccount) => {
    try {
      const updated = (await disconnectAccountAction({ companyId, accountId: account.id })) as
        | PoolState
        | undefined;
      if (updated?.accounts) setState(updated);
      else refresh();
      toast?.({ title: `${account.label} disconnected`, tone: "warn" });
    } catch (error) {
      toast?.({ title: error instanceof Error ? error.message : "Disconnect failed", tone: "error" });
    }
  };

  const handleRemove = async (account: PoolAccount) => {
    try {
      const updated = (await removeAccountAction({ companyId, accountId: account.id })) as PoolState | undefined;
      if (updated?.accounts) setState(updated);
      else refresh();
      setConfirmDeleteId(null);
      toast?.({ title: `${account.label} deleted`, tone: "info" });
    } catch (error) {
      toast?.({ title: error instanceof Error ? error.message : "Account removal failed", tone: "error" });
    }
  };

  const openOAuthModal = (accountId: string, label: string, authUrl: string) => {
    setOauthModal({
      accountId,
      label,
      authUrl,
      callbackInput: "",
      submitting: false,
      error: null,
    });
  };

  const handleStartOAuth = async (accountId: string, label: string, existingAuthUrl?: string) => {
    try {
      const result = existingAuthUrl
        ? { authUrl: existingAuthUrl }
        : (await startOAuthAction({ companyId, accountId })) as { authUrl?: string } | undefined;
      if (!result?.authUrl) throw new Error("OAuth authorization URL was not returned by the worker.");
      openOAuthModal(accountId, label, result.authUrl);
    } catch (error) {
      toast?.({
        title: error instanceof Error ? error.message : "Unable to start Google OAuth",
        tone: "error",
      });
    }
  };

  const handleSubmitOAuth = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!oauthModal || !oauthModal.callbackInput.trim()) return;
    setOauthModal((current) => current ? { ...current, submitting: true, error: null } : current);
    try {
      const updated = (await completeOAuthAction({
        companyId,
        accountId: oauthModal.accountId,
        callbackInput: oauthModal.callbackInput.trim(),
      })) as PoolState | undefined;
      if (updated?.accounts) setState(updated);
      else refresh();
      toast?.({ title: `${oauthModal.label} connected`, tone: "success" });
      setOauthModal(null);
    } catch (error) {
      const message = getErrorMessage(error, "OAuth action failed without a diagnostic message; check the worker logs.");
      if (message.startsWith("OAuth credentials were saved")) {
        setOauthModal(null);
        refresh();
        toast?.({ title: message, tone: "error" });
        return;
      }
      setOauthModal((current) =>
        current
          ? {
              ...current,
              submitting: false,
              error: message,
            }
          : current,
      );
    }
  };

  const copyOAuthUrl = async () => {
    if (!oauthModal) return;
    try {
      await navigator.clipboard.writeText(oauthModal.authUrl);
      toast?.({ title: "Google OAuth URL copied", tone: "success" });
    } catch (error) {
      toast?.({
        title: error instanceof Error ? error.message : "Unable to copy the OAuth URL",
        tone: "error",
      });
    }
  };

  const handleAddAccount = async (e: React.FormEvent) => {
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
      })) as { state?: PoolState; authUrl?: string } | undefined;
      if (res?.state?.accounts) setState(res.state);
      else refresh();
      if (!res?.authUrl) throw new Error("OAuth authorization URL was not returned by the worker.");
      setNewId("");
      setNewLabel("");
      setNewPriority(
        Math.max(0, ...(res.state?.accounts.map((account) => account.priority) ?? [])) + 1,
      );
      setShowAdd(false);
      openOAuthModal(idToCreate, labelToCreate, res.authUrl);
    } catch (error) {
      toast?.({ title: error instanceof Error ? error.message : "Account creation failed", tone: "error" });
    }
  };

  const commitGroupThreshold = async (account: PoolAccount, group: string, value: number) => {
    const threshold = Math.max(0, Math.min(95, Math.round(value)));
    const minQuotaByGroup = { ...account.minQuotaByGroup, [group]: threshold };
    try {
      const updated = (await updateConfigAction({
        companyId,
        accountId: account.id,
        minQuotaByGroup,
      })) as PoolState | undefined;
      if (updated?.accounts) setState(updated);
    } catch (error) {
      refresh();
      toast?.({
        title: error instanceof Error ? error.message : "Group threshold update failed",
        tone: "error",
      });
    }
  };

  if (!state) {
    return (
      <div style={{ padding: 32, display: "flex", alignItems: "center", gap: 10 }}>
        <Spinner />
        <span style={{ fontSize: 13, color: "var(--muted-foreground, #71717a)" }}>
          Loading Antigravity pool…
        </span>
      </div>
    );
  }

  return (
    <div style={{ padding: "20px 24px", maxWidth: 1040, margin: "0 auto", display: "grid", gap: 20 }}>
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 12,
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: 20, fontWeight: 600, letterSpacing: "-0.01em" }}>
            Antigravity Quotas &amp; Pool
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--muted-foreground, #71717a)" }}>
            Multi-account management, preventive threshold failover, and quota window monitoring.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <StatusBadge
            status={state.paused ? "error" : "ok"}
            label={state.paused ? "PAUSED" : "Running"}
          />
          <button type="button" onClick={handleTogglePause} style={btnStyle}>
            {state.paused ? "▶ Resume Adapter" : "⏸ Pause Adapter"}
          </button>
          <button type="button" onClick={handleRefresh} disabled={busy} style={btnStyle}>
            {busy ? "Refreshing…" : "↻ Refresh Quotas"}
          </button>
          <button
            type="button"
            onClick={() => {
              const nextPriority =
                Math.max(0, ...state.accounts.map((account) => account.priority)) + 1;
              setNewPriority(nextPriority);
              setShowAdd((visible) => !visible);
            }}
            style={btnPrimaryStyle}
          >
            + Ajouter un compte OAuth
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 12,
        }}
      >
        <MetricCard label="Active Account" value={state.activeAccountId ?? "—"} />
        <MetricCard label="Pool Status" value={state.paused ? "PAUSED" : "Running"} />
        <MetricCard label="Configured Accounts" value={state.accounts.length} />
        <MetricCard
          label="Discovered Models"
          value={models && models.length > 0 ? models.length : "—"}
        />
      </div>

      {/* Expired / missing credentials alert */}
      {state.accounts.some((a) => a.status === "auth_required") && (
        <div
          style={{
            ...cardStyle,
            borderColor: "#f59e0b",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            fontSize: 13,
          }}
        >
          <span>
            <strong>Authentication required:</strong> one or more accounts have missing or expired
            credentials.
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            {state.accounts
              .filter((a) => a.status === "auth_required")
              .map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => void handleStartOAuth(a.id, a.label)}
                  style={btnPrimaryStyle}
                >
                  Reconnecter OAuth · {a.label}
                </button>
              ))}
          </div>
        </div>
      )}

      {oauthModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="antigravity-oauth-title"
          style={{
            ...cardStyle,
            borderColor: "var(--primary, #18181b)",
            display: "grid",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong id="antigravity-oauth-title" style={{ fontSize: 15 }}>
              Connexion Google OAuth — {oauthModal.label}
            </strong>
            <button type="button" onClick={() => setOauthModal(null)} style={btnStyle}>
              Fermer
            </button>
          </div>
          <div style={{ fontSize: 13, color: "var(--muted-foreground, #71717a)" }}>
            Ouvrez la page Google, autorisez le compte, puis collez l’URL de retour ou le code reçu.
            La session OAuth est isolée pour cette organisation et expire après 10 minutes.
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <a
              href={oauthModal.authUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ ...btnPrimaryStyle, textDecoration: "none" }}
            >
              Ouvrir Google OAuth ↗
            </a>
            <button type="button" onClick={() => void copyOAuthUrl()} style={btnStyle}>
              Copier l’URL
            </button>
          </div>
          <form onSubmit={handleSubmitOAuth} style={{ display: "grid", gap: 8 }}>
            <label htmlFor="antigravity-oauth-callback" style={{ fontSize: 13 }}>
              Coller l’URL de callback (localhost) ou le code OAuth
            </label>
            <input
              id="antigravity-oauth-callback"
              style={inputStyle}
              value={oauthModal.callbackInput}
              onChange={(event) =>
                setOauthModal((current) =>
                  current ? { ...current, callbackInput: event.target.value } : current,
                )
              }
              placeholder="http://localhost:…/?code=… ou code OAuth"
              autoComplete="off"
              required
            />
            <div>
              <button
                type="submit"
                disabled={oauthModal.submitting}
                style={btnPrimaryStyle}
              >
                {oauthModal.submitting ? "Vérification des quotas…" : "Valider la connexion"}
              </button>
            </div>
            {oauthModal.error && (
              <div role="alert" style={{ fontSize: 12, color: "#ef4444" }}>
                {oauthModal.error}
              </div>
            )}
          </form>
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAddAccount}
          style={{
            ...cardStyle,
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            alignItems: "flex-end",
          }}
        >
          <div style={{ display: "grid", gap: 4 }}>
            <label style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>ID</label>
            <input
              style={inputStyle}
              value={newId}
              onChange={(e) => setNewId(e.target.value)}
              placeholder="backup-pro"
              required
            />
          </div>
          <div style={{ display: "grid", gap: 4 }}>
            <label style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>Name</label>
            <input
              style={inputStyle}
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Secondary Account"
            />
          </div>
          <div style={{ display: "grid", gap: 4 }}>
            <label style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>Priority</label>
            <input
              style={{ ...inputStyle, width: 84 }}
              type="number"
              min={1}
              step={1}
              value={newPriority}
              onChange={(e) => setNewPriority(Number(e.target.value))}
              required
            />
          </div>
          <div style={{ display: "grid", gap: 4 }}>
            <label style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
              Min threshold (%)
            </label>
            <input
              style={{ ...inputStyle, width: 84 }}
              type="number"
              min={0}
              max={95}
              value={newMinQuota}
              onChange={(e) => setNewMinQuota(Number(e.target.value))}
            />
          </div>
          <button type="submit" style={btnPrimaryStyle}>
            Ajouter et connecter
          </button>
        </form>
      )}

      {/* Liste des comptes */}
      <div style={{ display: "grid", gap: 12 }}>
        {state.accounts
          .slice()
          .sort((a, b) => a.priority - b.priority)
          .map((acc) => {
            const badge = STATUS_MAP[acc.status] || STATUS_MAP.standby;
            const currentThresh = draftThresholds[acc.id] ?? acc.minQuotaPercent;

            return (
              <div key={acc.id} style={cardStyle}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 12,
                    paddingBottom: 12,
                    marginBottom: 14,
                    borderBottom: "1px solid var(--border, #e4e4e7)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 600, fontSize: 15 }}>{acc.label}</span>
                    {acc.email && (
                      <span style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
                        {acc.email}
                      </span>
                    )}
                    <span style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
                      ({acc.id} &middot; #{acc.priority})
                    </span>
                    <StatusBadge status={badge.status} label={badge.label} />
                    {acc.status === "cooldown" && acc.cooldownUntil && (
                      <span style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
                        until {formatResetAt(acc.cooldownUntil)}
                      </span>
                    )}
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    {acc.status === "cooldown" && (
                      <button
                        type="button"
                        onClick={() => void handleClearCooldown(acc.id)}
                        style={btnPrimaryStyle}
                      >
                        Clear Cooldown
                      </button>
                    )}
                    {acc.id !== state.activeAccountId && acc.status !== "auth_required" && (
                      <button
                        type="button"
                        onClick={() => handleActivate(acc.id)}
                        style={btnStyle}
                      >
                        Activate this account
                      </button>
                    )}
                    {acc.status === "auth_required" && (
                      <button
                        type="button"
                        onClick={() => void handleStartOAuth(acc.id, acc.label)}
                        style={btnPrimaryStyle}
                      >
                        Reconnecter OAuth
                      </button>
                    )}
                    {acc.status !== "auth_required" && (
                      <button
                        type="button"
                        onClick={() => void handleDisconnect(acc)}
                        style={btnStyle}
                      >
                        Disconnect
                      </button>
                    )}
                    {confirmDeleteId === acc.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleRemove(acc)}
                          style={{ ...btnStyle, borderColor: "#ef4444", color: "#ef4444" }}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          style={btnStyle}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(acc.id)}
                        style={{ ...btnStyle, color: "#ef4444" }}
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>

                {/* Threshold slider */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    marginBottom: 16,
                    fontSize: 13,
                    flexWrap: "wrap",
                  }}
                >
                  <span style={{ color: "var(--muted-foreground, #71717a)", whiteSpace: "nowrap" }}>
                    Min failover threshold:
                  </span>
                  <StyledSlider
                    value={currentThresh}
                    min={0}
                    max={95}
                    onChange={(v) =>
                      setDraftThresholds((prev) => ({
                        ...prev,
                        [acc.id]: v,
                      }))
                    }
                    onCommit={(v) => void commitThreshold(acc, v)}
                  />
                  <input
                    type="number"
                    min={0}
                    max={95}
                    value={currentThresh}
                    onChange={(e) =>
                      setDraftThresholds((prev) => ({
                        ...prev,
                        [acc.id]: Number(e.target.value),
                      }))
                    }
                    onBlur={() => void commitThreshold(acc, currentThresh)}
                    style={{ ...inputStyle, width: 64, textAlign: "right" }}
                  />
                  <span style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
                    %{savingId === acc.id ? " (saving…)" : ""}
                  </span>
                </div>

                <div style={{ marginBottom: 14 }}>
                  <button
                    type="button"
                    aria-expanded={Boolean(expandedThresholds[acc.id])}
                    onClick={() =>
                      setExpandedThresholds((previous) => ({
                        ...previous,
                        [acc.id]: !previous[acc.id],
                      }))
                    }
                    style={{ ...btnStyle, height: 28, fontSize: 12 }}
                  >
                    {expandedThresholds[acc.id] ? "Hide" : "Set"} model-group thresholds
                  </button>
                  {expandedThresholds[acc.id] && (
                    <div
                      style={{
                        display: "grid",
                        gap: 8,
                        marginTop: 10,
                        maxWidth: 420,
                      }}
                    >
                      {groupAccountQuotas(acc.quotas).map((group) => (
                        <label
                          key={group.name}
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            gap: 10,
                            fontSize: 12,
                          }}
                        >
                          <span>{group.name}</span>
                          <span>
                            <input
                              type="number"
                              min={0}
                              max={95}
                              value={acc.minQuotaByGroup?.[group.name] ?? currentThresh}
                              onBlur={(event) =>
                                void commitGroupThreshold(acc, group.name, Number(event.target.value))
                              }
                              onChange={(event) => {
                                const value = Number(event.target.value);
                                setState((previous) =>
                                  previous
                                    ? {
                                        ...previous,
                                        accounts: previous.accounts.map((account) =>
                                          account.id === acc.id
                                            ? {
                                                ...account,
                                                minQuotaByGroup: {
                                                  ...account.minQuotaByGroup,
                                                  [group.name]: value,
                                                },
                                              }
                                            : account,
                                        ),
                                      }
                                    : previous,
                                );
                              }}
                              style={{ ...inputStyle, width: 68, textAlign: "right" }}
                            />{" "}
                            %
                          </span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>

                {/* Concentric circular quota rings */}
                {acc.quotas.length === 0 ? (
                  <div style={{ fontSize: 13, color: "var(--muted-foreground, #71717a)" }}>
                    No quotas loaded — click <strong>Refresh Quotas</strong>.
                  </div>
                ) : (
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
                      gap: 12,
                    }}
                  >
                    {groupAccountQuotas(acc.quotas).map((grp) => {
                      const thresh = acc.minQuotaByGroup?.[grp.name] ?? currentThresh;
                      return (
                        <DualQuotaRing key={grp.name} group={grp} threshold={thresh} />
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
      </div>
    </div>
  );
}

export function AntigravityPoolWidget() {
  const { companyId } = useHostContext();
  if (!companyId) return null;
  return <CompanyPoolWidget key={companyId} companyId={companyId} />;
}

function CompanyPoolWidget({ companyId }: { companyId: string }) {
  const { data: remoteState, refresh } = usePluginData<PoolState>("getPoolState", { companyId });
  const setPausedAction = usePluginAction("setPaused");
  const toast = usePluginToast();
  const nav = useHostNavigation();
  const href = useCompanyHref("antigravity-quotas");
  const [state, setState] = useState<PoolState | null>(null);

  useEffect(() => {
    if (remoteState) setState(remoteState);
  }, [remoteState]);

  useEffect(() => {
    const id = setInterval(() => {
      if (typeof document === "undefined" || document.visibilityState === "visible") {
        refresh();
      }
    }, 30_000);
    return () => clearInterval(id);
  }, [refresh]);

  if (!state) return null;
  const active = state.accounts.find((account) => account.id === state.activeAccountId);
  const primaryGroups = active ? groupAccountQuotas(active.quotas).slice(0, 3) : [];

  const togglePaused = async () => {
    const paused = !state.paused;
    setState({ ...state, paused });
    try {
      const updated = (await setPausedAction({ companyId, paused })) as PoolState | undefined;
      if (updated?.accounts) setState(updated);
    } catch (error) {
      setState({ ...state, paused: !paused });
      refresh();
      toast?.({
        title: error instanceof Error ? error.message : "Pause update failed",
        tone: "error",
      });
    }
  };

  return (
    <div style={{ ...cardStyle, display: "grid", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontWeight: 600, fontSize: 14 }}>Antigravity Quotas</span>
          <StatusBadge
            status={state.paused ? "error" : "ok"}
            label={state.paused ? "Paused" : "Running"}
          />
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button
            type="button"
            onClick={() => void togglePaused()}
            style={{ ...btnStyle, height: 26, fontSize: 12, padding: "0 8px" }}
          >
            {state.paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            onClick={() => nav.navigate(href)}
            style={{ ...btnStyle, height: 26, fontSize: 12, padding: "0 8px" }}
          >
            Manage →
          </button>
        </div>
      </div>

      <div style={{ fontSize: 13 }}>
        Active account: <strong>{active?.label ?? "None configured"}</strong>
      </div>
      {primaryGroups.map((group) => {
        const primary = group.windows[0];
        const threshold = active?.minQuotaByGroup?.[group.name] ?? active?.minQuotaPercent ?? 0;
        const remaining = primary?.remainingPercent ?? 0;
        return (
          <div key={group.name} style={{ display: "grid", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
              <span>{group.name}</span>
              <span>
                <strong>{remaining}%</strong> remaining · threshold {threshold}%
              </span>
            </div>
            <div style={{ height: 6, position: "relative", borderRadius: 999, background: "var(--muted, #e4e4e7)" }}>
              <div
                style={{
                  width: `${remaining}%`,
                  height: "100%",
                  borderRadius: 999,
                  background: remaining <= threshold ? "#ef4444" : "#22c55e",
                }}
              />
              <div style={{ position: "absolute", left: `${threshold}%`, top: 0, bottom: 0, width: 2, background: "var(--foreground, #09090b)" }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function AntigravityRunPanel() {
  const { companyId } = useHostContext();
  if (!companyId) return null;
  return <CompanyRunPanel key={companyId} companyId={companyId} />;
}

function CompanyRunPanel({ companyId }: { companyId: string }) {
  const { data: remoteState, refresh } = usePluginData<PoolState>("getPoolState", { companyId });
  const refreshQuotasAction = usePluginAction("refreshQuotas");
  const toast = usePluginToast();
  const [state, setState] = useState<PoolState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (remoteState) setState(remoteState);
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
      const updated = (await refreshQuotasAction({ companyId })) as PoolState | undefined;
      if (updated?.accounts) {
        setState(updated);
        if (updated.quotaRefreshErrors?.length) {
          toast?.({ title: updated.quotaRefreshErrors.join("; "), tone: "error" });
        }
      }
      else refresh();
    } catch (error) {
      toast?.({
        title: getErrorMessage(error, "Quota refresh failed"),
        tone: "error",
      });
    } finally {
      setBusy(false);
    }
  };

  if (!state) {
    return (
      <div style={{ padding: 16, display: "flex", alignItems: "center", gap: 8 }}>
        <Spinner />
        <span style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
          Loading quotas…
        </span>
      </div>
    );
  }

  const activeAcc =
    state.accounts.find((a) => a.id === (state.lastRun?.accountId || state.activeAccountId)) ??
    state.accounts[0];
  const badge = activeAcc ? STATUS_MAP[activeAcc.status] || STATUS_MAP.standby : STATUS_MAP.standby;
  const groups = activeAcc ? groupAccountQuotas(activeAcc.quotas) : [];

  return (
    <div style={{ padding: 14, display: "grid", gap: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div>
          <div style={{ fontWeight: 600, fontSize: 14 }}>Antigravity — Current Run</div>
          <div style={{ fontSize: 11, color: "var(--muted-foreground, #71717a)", marginTop: 2 }}>
            {state.paused ? "Adapter paused" : "Pool active"}
          </div>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={busy}
          style={{ ...btnStyle, height: 28, fontSize: 12, padding: "0 10px" }}
        >
          {busy ? "…" : "↻ Refresh"}
        </button>
      </div>

      {activeAcc && (
        <div style={{ ...cardStyle, padding: 12, display: "grid", gap: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 600, fontSize: 13 }}>{activeAcc.label}</div>
              <div style={{ fontSize: 11, color: "var(--muted-foreground, #71717a)" }}>
                {activeAcc.email || activeAcc.id}
              </div>
            </div>
            <StatusBadge status={badge.status} label={badge.label} />
          </div>

          {state.lastRun && (
            <div
              style={{
                fontSize: 11,
                color: "var(--muted-foreground, #71717a)",
                borderTop: "1px solid var(--border, #e4e4e7)",
                paddingTop: 8,
                display: "grid",
                gap: 2,
              }}
            >
              <div>
                Engaged quota:{" "}
                <strong style={{ color: "var(--foreground, #09090b)" }}>
                  {state.lastRun.group}
                </strong>
              </div>
              {state.lastRun.model && (
                <div>
                  Model:{" "}
                  <code style={{ fontSize: 11 }}>{state.lastRun.model}</code>
                </div>
              )}
              <div>Last run: {formatResetAt(state.lastRun.startedAt)}</div>
            </div>
          )}
        </div>
      )}

      {activeAcc && groups.length > 0 && (
        <div style={{ display: "grid", gap: 10 }}>
          {groups.map((grp) => {
            const thresh = activeAcc.minQuotaByGroup?.[grp.name] ?? activeAcc.minQuotaPercent;
            const isEngaged = state.lastRun?.group === grp.name;
            return (
              <div
                key={grp.name}
                style={
                  isEngaged
                    ? { outline: "2px solid var(--primary, #18181b)", borderRadius: 8 }
                    : undefined
                }
              >
                <DualQuotaRing group={grp} threshold={thresh} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default {
  AntigravitySidebarEntry,
  AntigravityQuotasPage,
  AntigravityPoolWidget,
  AntigravityRunPanel,
};
