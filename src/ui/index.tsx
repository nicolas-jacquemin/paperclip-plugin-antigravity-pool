import React, { useEffect, useState } from "react";
import {
  usePluginData,
  usePluginAction,
  useHostNavigation,
  useHostContext,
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
  return d.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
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

export function AntigravitySidebarEntry() {
  const nav = useHostNavigation();
  const ctx = useHostContext();
  const href = ctx?.companyPrefix ? `/${ctx.companyPrefix}/antigravity-quotas` : "/antigravity-quotas";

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
  const { data: remoteState, refresh } = usePluginData<PoolState>("getState");
  const { data: models } = usePluginData<Array<{ id: string; label: string }>>("listModels");
  const toast = usePluginToast();

  const refreshQuotasAction = usePluginAction("refreshQuotas");
  const setPausedAction = usePluginAction("setPaused");
  const setActiveAction = usePluginAction("setActiveAccount");
  const updateConfigAction = usePluginAction("updateAccountConfig");
  const addAccountAction = usePluginAction("addAccount");

  // Keep local state copy so background refreshes never blank/unmount the page
  const [state, setState] = useState<PoolState | null>(null);
  const [draftThresholds, setDraftThresholds] = useState<Record<string, number>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newId, setNewId] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newMinQuota, setNewMinQuota] = useState(15);
  const [loginCmd, setLoginCmd] = useState<string | null>(null);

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

  const handleRefresh = async () => {
    setBusy(true);
    try {
      const updated = (await refreshQuotasAction({})) as PoolState | undefined;
      if (updated?.accounts) setState(updated);
      else refresh();
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePause = async () => {
    if (!state) return;
    const nextPaused = !state.paused;
    setState({ ...state, paused: nextPaused });
    const updated = (await setPausedAction({ paused: nextPaused })) as PoolState | undefined;
    if (updated?.accounts) setState(updated);
    toast?.({
      title: nextPaused ? "Adaptateur en pause" : "Adaptateur actif",
      tone: nextPaused ? "warn" : "success",
    });
  };

  const handleActivate = async (accountId: string) => {
    if (!state) return;
    const updated = (await setActiveAction({ accountId })) as PoolState | undefined;
    if (updated?.accounts) setState(updated);
    else refresh();
    toast?.({ title: `Compte actif : ${accountId}`, tone: "success" });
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
        accountId: account.id,
        minQuotaPercent: clamped,
        minQuotaByGroup: account.minQuotaByGroup,
      })) as PoolState | undefined;
      if (updated?.accounts) setState(updated);
      toast?.({
        title: `Seuil ${account.label} enregistré (${clamped}%)`,
        tone: "success",
      });
    } finally {
      setSavingId(null);
    }
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = (await addAccountAction({
      id: newId,
      label: newLabel,
      minQuotaPercent: newMinQuota,
    })) as { state?: PoolState; loginCommand?: string } | undefined;
    if (res?.state?.accounts) setState(res.state);
    else refresh();
    if (res?.loginCommand) setLoginCmd(res.loginCommand);
    setNewId("");
    setNewLabel("");
    setShowAdd(false);
  };

  if (!state) {
    return (
      <div style={{ padding: 32, display: "flex", alignItems: "center", gap: 10 }}>
        <Spinner />
        <span style={{ fontSize: 13, color: "var(--muted-foreground, #71717a)" }}>
          Chargement du pool Antigravity…
        </span>
      </div>
    );
  }

  return (
    <div style={{ padding: "20px 24px", maxWidth: 1040, margin: "0 auto", display: "grid", gap: 20 }}>
      {/* En-tête style Paperclip */}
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
            Gestion multi-comptes, bascule préventive sur seuil et suivi des fenêtres de quota.
          </p>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <button type="button" onClick={handleTogglePause} style={btnStyle}>
            {state.paused ? "▶ Reprendre" : "⏸ Pause"}
          </button>
          <button type="button" onClick={handleRefresh} disabled={busy} style={btnStyle}>
            {busy ? "Actualisation…" : "↻ Refresh Quotas"}
          </button>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            style={btnPrimaryStyle}
          >
            + Ajouter un compte
          </button>
        </div>
      </div>

      {/* Cartes KPI natives Paperclip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: 12,
        }}
      >
        <MetricCard label="Compte actif" value={state.activeAccountId} />
        <MetricCard label="État du pool" value={state.paused ? "En pause" : "Actif"} />
        <MetricCard label="Comptes configurés" value={state.accounts.length} />
        <MetricCard
          label="Modèles détectés"
          value={models && models.length > 0 ? models.length : "—"}
        />
      </div>

      {loginCmd && (
        <div
          style={{
            ...cardStyle,
            borderColor: "var(--primary, #3b82f6)",
            fontSize: 13,
          }}
        >
          <strong>Connexion OAuth requise :</strong> exécutez dans le pod :{" "}
          <code
            style={{
              padding: "2px 6px",
              borderRadius: 4,
              background: "var(--muted, #f4f4f5)",
              fontSize: 12,
            }}
          >
            {loginCmd}
          </code>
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
              placeholder="student-pro"
              required
            />
          </div>
          <div style={{ display: "grid", gap: 4 }}>
            <label style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>Nom</label>
            <input
              style={inputStyle}
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Compte Secondaire"
            />
          </div>
          <div style={{ display: "grid", gap: 4 }}>
            <label style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
              Seuil min (%)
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
            Créer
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
                    <span style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
                      {acc.id} &middot; priorité {acc.priority}
                    </span>
                    <StatusBadge status={badge.status} label={badge.label} />
                  </div>
                  {acc.id !== state.activeAccountId && (
                    <button
                      type="button"
                      onClick={() => handleActivate(acc.id)}
                      style={btnStyle}
                    >
                      Activer
                    </button>
                  )}
                </div>

                {/* Contrôle fluide du seuil minimum (sans refresh pendant le drag) */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    marginBottom: 16,
                    fontSize: 13,
                  }}
                >
                  <span style={{ color: "var(--muted-foreground, #71717a)", whiteSpace: "nowrap" }}>
                    Seuil min. de bascule :
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={95}
                    value={currentThresh}
                    onChange={(e) =>
                      setDraftThresholds((prev) => ({
                        ...prev,
                        [acc.id]: Number(e.target.value),
                      }))
                    }
                    onPointerUp={() => void commitThreshold(acc, currentThresh)}
                    onKeyUp={() => void commitThreshold(acc, currentThresh)}
                    style={{ width: 180, cursor: "pointer" }}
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
                    %{savingId === acc.id ? " (enregistrement…)" : ""}
                  </span>
                </div>

                {/* Barres de progression dynamiques */}
                <div style={{ display: "grid", gap: 12 }}>
                  {acc.quotas.length === 0 ? (
                    <div style={{ fontSize: 13, color: "var(--muted-foreground, #71717a)" }}>
                      Aucun quota chargé — cliquez sur <strong>Refresh Quotas</strong>.
                    </div>
                  ) : (
                    acc.quotas.map((q) => {
                      const pct = q.remainingPercent;
                      const baseGroup = q.models?.[0] || q.group;
                      const thresh =
                        acc.minQuotaByGroup?.[q.group] ??
                        acc.minQuotaByGroup?.[baseGroup] ??
                        currentThresh;
                      const resetLabel = formatResetAt(q.resetAt);
                      const isLow = pct <= thresh;

                      return (
                        <div key={q.group} style={{ display: "grid", gap: 6 }}>
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              fontSize: 12,
                            }}
                          >
                            <span style={{ fontWeight: 500 }}>
                              {q.group}{" "}
                              <span style={{ color: "var(--muted-foreground, #71717a)", fontWeight: 400 }}>
                                (seuil {thresh}%)
                              </span>
                            </span>
                            <span style={{ color: "var(--muted-foreground, #71717a)" }}>
                              <strong style={{ color: "var(--foreground, #09090b)" }}>
                                {pct}% restant
                              </strong>
                              {resetLabel ? ` · reset ${resetLabel}` : ""}
                            </span>
                          </div>
                          <div
                            style={{
                              position: "relative",
                              height: 8,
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
                                transition: "width 150ms ease",
                                background: isLow ? "#ef4444" : "#22c55e",
                              }}
                            />
                            <div
                              title={`Seuil ${thresh}%`}
                              style={{
                                position: "absolute",
                                left: `${thresh}%`,
                                top: 0,
                                bottom: 0,
                                width: 2,
                                background: "var(--foreground, #09090b)",
                              }}
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

export function AntigravityPoolWidget() {
  const { data: state } = usePluginData<PoolState>("getState");
  if (!state) return null;
  return (
    <MetricCard
      label="Antigravity Pool"
      value={state.paused ? "En pause" : state.activeAccountId}
      unit={`${state.accounts.length} compte(s)`}
    />
  );
}

export default {
  AntigravitySidebarEntry,
  AntigravityQuotasPage,
  AntigravityPoolWidget,
};
