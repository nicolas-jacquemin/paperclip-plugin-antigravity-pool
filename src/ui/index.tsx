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
  return d.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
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

interface GroupedQuota {
  name: string;
  fiveHour?: { remainingPercent: number; resetAt: string | null };
  weekly?: { remainingPercent: number; resetAt: string | null };
}

function groupAccountQuotas(quotas: PoolAccount["quotas"]): GroupedQuota[] {
  const map = new Map<string, GroupedQuota>();
  for (const q of quotas) {
    const baseName = q.models?.[0] || q.group.replace(/\s*\((5h|Weekly)\)\s*$/i, "");
    const existing = map.get(baseName) || { name: baseName };
    if (/\(5h\)|five\s*hour/i.test(q.group)) {
      existing.fiveHour = { remainingPercent: q.remainingPercent, resetAt: q.resetAt };
    } else if (/\(weekly\)|weekly/i.test(q.group)) {
      existing.weekly = { remainingPercent: q.remainingPercent, resetAt: q.resetAt };
    } else if (!existing.fiveHour) {
      existing.fiveHour = { remainingPercent: q.remainingPercent, resetAt: q.resetAt };
    }
    map.set(baseName, existing);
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

  const rOuter = 64;
  const cOuter = 2 * Math.PI * rOuter;
  const pct5h = group.fiveHour?.remainingPercent ?? 100;
  const dashOuter = cOuter * (1 - pct5h / 100);
  const color5h = pct5h <= threshold ? "#ef4444" : pct5h <= threshold + 15 ? "#f59e0b" : "#22c55e";

  const rInner = 50;
  const cInner = 2 * Math.PI * rInner;
  const pctWeekly = group.weekly?.remainingPercent ?? 100;
  const dashInner = cInner * (1 - pctWeekly / 100);
  const colorWeekly = pctWeekly <= threshold ? "#ef4444" : "#3b82f6";

  // Threshold tick angle on outer ring (starts at -90deg / top)
  const tickAngleRad = ((threshold / 100) * 360 - 90) * (Math.PI / 180);
  const x1 = cx + (rOuter - 6) * Math.cos(tickAngleRad);
  const y1 = cy + (rOuter - 6) * Math.sin(tickAngleRad);
  const x2 = cx + (rOuter + 6) * Math.cos(tickAngleRad);
  const y2 = cy + (rOuter + 6) * Math.sin(tickAngleRad);

  const reset5h = formatResetAt(group.fiveHour?.resetAt ?? null);
  const resetWeekly = formatResetAt(group.weekly?.resetAt ?? null);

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
          {/* Outer track (5h) */}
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
            stroke={color5h}
            strokeWidth={9}
            strokeLinecap="round"
            strokeDasharray={cOuter}
            strokeDashoffset={dashOuter}
            transform={`rotate(-90 ${cx} ${cy})`}
            style={{ transition: "stroke-dashoffset 250ms ease" }}
          />
          {/* Inner track (Weekly) */}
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
            stroke={colorWeekly}
            strokeWidth={8}
            strokeLinecap="round"
            strokeDasharray={cInner}
            strokeDashoffset={dashInner}
            transform={`rotate(-90 ${cx} ${cy})`}
            style={{ transition: "stroke-dashoffset 250ms ease" }}
          />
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

        {/* Center text: 5h + Weekly stacked cleanly inside inner ring */}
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
          <span style={{ fontSize: 20, fontWeight: 700, color: color5h }}>{pct5h}%</span>
          <span style={{ fontSize: 10, fontWeight: 500, color: colorWeekly }}>
            {pctWeekly}% hebdo
          </span>
        </div>
      </div>

      {/* Resets & Seuil en dessous */}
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
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span
              style={{ width: 8, height: 8, borderRadius: "50%", background: color5h }}
            />
            <span>Fenêtre 5h</span>
          </span>
          <span style={{ color: "var(--muted-foreground, #71717a)" }}>
            <strong style={{ color: "var(--foreground, #09090b)" }}>{pct5h}%</strong>
            {reset5h ? ` · ${reset5h}` : ""}
          </span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span
              style={{ width: 8, height: 8, borderRadius: "50%", background: colorWeekly }}
            />
            <span>Hebdo</span>
          </span>
          <span style={{ color: "var(--muted-foreground, #71717a)" }}>
            <strong style={{ color: "var(--foreground, #09090b)" }}>{pctWeekly}%</strong>
            {resetWeekly ? ` · ${resetWeekly}` : ""}
          </span>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            color: "var(--muted-foreground, #71717a)",
            marginTop: 2,
          }}
        >
          <span>Seuil de bascule</span>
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
  const { data: remoteState, refresh } = usePluginData<PoolState>("getState");
  const { data: models } = usePluginData<Array<{ id: string; label: string }>>("listModels");
  const toast = usePluginToast();

  const refreshQuotasAction = usePluginAction("refreshQuotas");
  const setPausedAction = usePluginAction("setPaused");
  const setActiveAction = usePluginAction("setActiveAccount");
  const updateConfigAction = usePluginAction("updateAccountConfig");
  const addAccountAction = usePluginAction("addAccount");
  const removeAccountAction = usePluginAction("removeAccount");
  const disconnectAccountAction = usePluginAction("disconnectAccount");
  const startOAuthAction = usePluginAction("startOAuth");
  const submitOAuthCodeAction = usePluginAction("submitOAuthCode");

  // Keep local state copy so background refreshes never blank/unmount the page
  const [state, setState] = useState<PoolState | null>(null);
  const [draftThresholds, setDraftThresholds] = useState<Record<string, number>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newId, setNewId] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newMinQuota, setNewMinQuota] = useState(15);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [oauthModal, setOauthModal] = useState<{
    accountId: string;
    label: string;
    authUrl: string;
    code: string;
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

  const handleStartOAuth = async (accountId: string, label: string) => {
    try {
      const res = (await startOAuthAction({ accountId })) as { authUrl?: string } | undefined;
      if (res?.authUrl) {
        setOauthModal({
          accountId,
          label,
          authUrl: res.authUrl,
          code: "",
          submitting: false,
          error: null,
        });
      }
    } catch (err) {
      toast?.({
        title: err instanceof Error ? err.message : "Erreur OAuth",
        tone: "error",
      });
    }
  };

  const handleSubmitOAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oauthModal || !oauthModal.code.trim()) return;
    setOauthModal((prev) => (prev ? { ...prev, submitting: true, error: null } : prev));
    try {
      const updated = (await submitOAuthCodeAction({
        accountId: oauthModal.accountId,
        code: oauthModal.code.trim(),
      })) as PoolState | undefined;
      if (updated?.accounts) setState(updated);
      else refresh();
      toast?.({ title: `Compte ${oauthModal.label} connecté`, tone: "success" });
      setOauthModal(null);
    } catch (err) {
      setOauthModal((prev) =>
        prev
          ? {
              ...prev,
              submitting: false,
              error: err instanceof Error ? err.message : "Échec de la validation du code",
            }
          : prev,
      );
    }
  };

  const handleDisconnect = async (account: PoolAccount) => {
    const updated = (await disconnectAccountAction({ accountId: account.id })) as
      | PoolState
      | undefined;
    if (updated?.accounts) setState(updated);
    else refresh();
    toast?.({ title: `${account.label} déconnecté`, tone: "warn" });
  };

  const handleRemove = async (account: PoolAccount) => {
    const updated = (await removeAccountAction({ id: account.id })) as PoolState | undefined;
    if (updated?.accounts) setState(updated);
    else refresh();
    setConfirmDeleteId(null);
    toast?.({ title: `${account.label} supprimé`, tone: "info" });
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const idToCreate = newId.trim();
    const labelToCreate = newLabel.trim() || idToCreate;
    const res = (await addAccountAction({
      id: idToCreate,
      label: labelToCreate,
      minQuotaPercent: newMinQuota,
    })) as { state?: PoolState } | undefined;
    if (res?.state?.accounts) setState(res.state);
    else refresh();
    setNewId("");
    setNewLabel("");
    setShowAdd(false);
    // Open integrated OAuth flow immediately for the newly added account
    const createdAcc = res?.state?.accounts.find((a) => a.label === labelToCreate) ?? {
      id: idToCreate.replace(/[^a-zA-Z0-9_-]/g, ""),
      label: labelToCreate,
    };
    await handleStartOAuth(createdAcc.id, createdAcc.label);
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

      {/* Alerte credentials expirés / manquants */}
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
            <strong>Authentification requise :</strong> certains comptes ont des credentials expirés
            ou absents.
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
                  Reconnecter {a.label}
                </button>
              ))}
          </div>
        </div>
      )}

      {/* Modale OAuth2 PKCE intégrée */}
      {oauthModal && (
        <div
          style={{
            ...cardStyle,
            borderColor: "var(--primary, #18181b)",
            display: "grid",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 15 }}>
              Connexion Google OAuth — {oauthModal.label}
            </strong>
            <button type="button" onClick={() => setOauthModal(null)} style={btnStyle}>
              Fermer
            </button>
          </div>
          <div style={{ fontSize: 13, color: "var(--muted-foreground, #71717a)" }}>
            1. Cliquez sur le bouton ci-dessous pour vous connecter à Google.
            <br />
            2. Copiez le code affiché sur <code>antigravity.google/oauth-callback</code> et collez-le
            ici.
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <a
              href={oauthModal.authUrl}
              target="_blank"
              rel="noreferrer"
              style={{ ...btnPrimaryStyle, textDecoration: "none" }}
            >
              Ouvrir Google Login ↗
            </a>
          </div>
          <form onSubmit={handleSubmitOAuth} style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <input
              style={{ ...inputStyle, flex: 1, minWidth: 260 }}
              value={oauthModal.code}
              onChange={(e) =>
                setOauthModal((prev) => (prev ? { ...prev, code: e.target.value } : prev))
              }
              placeholder="Collez le code d'autorisation Google (ou l'URL complète)"
              required
            />
            <button
              type="submit"
              disabled={oauthModal.submitting}
              style={btnPrimaryStyle}
            >
              {oauthModal.submitting ? "Validation…" : "Valider le code"}
            </button>
          </form>
          {oauthModal.error && (
            <div style={{ fontSize: 12, color: "#ef4444" }}>{oauthModal.error}</div>
          )}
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
                    {acc.email && (
                      <span style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
                        {acc.email}
                      </span>
                    )}
                    <span style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
                      ({acc.id} &middot; priorité {acc.priority})
                    </span>
                    <StatusBadge status={badge.status} label={badge.label} />
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    {acc.id !== state.activeAccountId && acc.status !== "auth_required" && (
                      <button
                        type="button"
                        onClick={() => handleActivate(acc.id)}
                        style={btnStyle}
                      >
                        Activer
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleStartOAuth(acc.id, acc.label)}
                      style={acc.status === "auth_required" ? btnPrimaryStyle : btnStyle}
                    >
                      {acc.status === "auth_required" ? "Connecter" : "Reconnecter"}
                    </button>
                    {acc.status !== "auth_required" && (
                      <button
                        type="button"
                        onClick={() => void handleDisconnect(acc)}
                        style={btnStyle}
                      >
                        Déconnecter
                      </button>
                    )}
                    {confirmDeleteId === acc.id ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleRemove(acc)}
                          style={{ ...btnStyle, borderColor: "#ef4444", color: "#ef4444" }}
                        >
                          Confirmer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          style={btnStyle}
                        >
                          Annuler
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(acc.id)}
                        style={{ ...btnStyle, color: "#ef4444" }}
                      >
                        Supprimer
                      </button>
                    )}
                  </div>
                </div>

                {/* Contrôle fluide du seuil minimum (slider stylisé Paperclip) */}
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
                    Seuil min. de bascule :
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
                    %{savingId === acc.id ? " (enregistrement…)" : ""}
                  </span>
                </div>

                {/* Jauges circulaires concentriques (5h autour, Weekly au centre) */}
                {acc.quotas.length === 0 ? (
                  <div style={{ fontSize: 13, color: "var(--muted-foreground, #71717a)" }}>
                    Aucun quota chargé — cliquez sur <strong>Refresh Quotas</strong>.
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
  const { data: state } = usePluginData<PoolState>("getState");
  const nav = useHostNavigation();
  const href = useCompanyHref("antigravity-quotas");
  if (!state) return null;
  const sorted = state.accounts.slice().sort((a, b) => a.priority - b.priority);

  return (
    <div style={{ ...cardStyle, display: "grid", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontWeight: 600, fontSize: 14 }}>Antigravity Quotas (5h)</span>
          <StatusBadge
            status={state.paused ? "warning" : "ok"}
            label={state.paused ? "En pause" : "Actif"}
          />
        </div>
        <button
          type="button"
          onClick={() => nav.navigate(href)}
          style={{ ...btnStyle, height: 26, fontSize: 12, padding: "0 8px" }}
        >
          Gérer →
        </button>
      </div>

      <div style={{ display: "grid", gap: 10 }}>
        {sorted.map((acc) => {
          const badge = STATUS_MAP[acc.status] || STATUS_MAP.standby;
          const groups = groupAccountQuotas(acc.quotas);
          return (
            <div
              key={acc.id}
              style={{
                border: "1px solid var(--border, #e4e4e7)",
                borderRadius: 6,
                padding: "10px 12px",
                background: "var(--background, #ffffff)",
                display: "grid",
                gap: 8,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{acc.label}</span>
                  {acc.email && (
                    <span
                      style={{
                        fontSize: 11,
                        color: "var(--muted-foreground, #71717a)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {acc.email}
                    </span>
                  )}
                </div>
                <StatusBadge status={badge.status} label={badge.label} />
              </div>

              {groups.length === 0 ? (
                <div style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
                  Quotas 5h non chargés
                </div>
              ) : (
                <div style={{ display: "grid", gap: 6 }}>
                  {groups.map((grp) => {
                    const pct5h = grp.fiveHour?.remainingPercent ?? 100;
                    const thresh = acc.minQuotaByGroup?.[grp.name] ?? acc.minQuotaPercent;
                    const reset5h = formatResetAt(grp.fiveHour?.resetAt ?? null);
                    const barColor =
                      pct5h <= thresh ? "#ef4444" : pct5h <= thresh + 15 ? "#f59e0b" : "#22c55e";
                    return (
                      <div key={grp.name} style={{ display: "grid", gap: 3 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11 }}>
                          <span style={{ fontWeight: 500 }}>{grp.name}</span>
                          <span style={{ color: "var(--muted-foreground, #71717a)" }}>
                            <strong style={{ color: "var(--foreground, #09090b)" }}>{pct5h}%</strong>
                            {reset5h ? ` · ${reset5h}` : ""}
                          </span>
                        </div>
                        <div
                          style={{
                            position: "relative",
                            height: 6,
                            borderRadius: 999,
                            background: "var(--muted, #e4e4e7)",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${pct5h}%`,
                              height: "100%",
                              borderRadius: 999,
                              background: barColor,
                            }}
                          />
                          <div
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

export function AntigravityRunPanel() {
  const { data: remoteState, refresh } = usePluginData<PoolState>("getState");
  const refreshQuotasAction = usePluginAction("refreshQuotas");
  const [state, setState] = useState<PoolState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (remoteState) setState(remoteState);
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

  if (!state) {
    return (
      <div style={{ padding: 16, display: "flex", alignItems: "center", gap: 8 }}>
        <Spinner />
        <span style={{ fontSize: 12, color: "var(--muted-foreground, #71717a)" }}>
          Chargement des quotas…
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
          <div style={{ fontWeight: 600, fontSize: 14 }}>Antigravity — Run en cours</div>
          <div style={{ fontSize: 11, color: "var(--muted-foreground, #71717a)", marginTop: 2 }}>
            {state.paused ? "Adaptateur en pause" : "Pool actif"}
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
                Quota engagé :{" "}
                <strong style={{ color: "var(--foreground, #09090b)" }}>
                  {state.lastRun.group}
                </strong>
              </div>
              {state.lastRun.model && (
                <div>
                  Modèle :{" "}
                  <code style={{ fontSize: 11 }}>{state.lastRun.model}</code>
                </div>
              )}
              <div>Dernier run : {formatResetAt(state.lastRun.startedAt)}</div>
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
