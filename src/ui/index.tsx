import React, { useEffect, useState } from "react";
import type { PoolAccount, PoolState } from "../worker.js";

interface RpcClient {
  call<T = unknown>(method: string, ...args: unknown[]): Promise<T>;
}

const STATUS_BADGE_STYLES: Record<string, { bg: string; fg: string; label: string }> = {
  active: { bg: "#dcfce7", fg: "#166534", label: "Active" },
  standby: { bg: "#e0f2fe", fg: "#075985", label: "Standby" },
  below_threshold: { bg: "#fef3c7", fg: "#92400e", label: "Below Threshold" },
  cooldown: { bg: "#fee2e2", fg: "#991b1b", label: "Cooldown" },
  auth_required: { bg: "#f3e8ff", fg: "#6b21a8", label: "Auth Required" },
};

const MODEL_GROUPS = ["Pro/Hydrogen", "Flash", "Claude"];

export function AntigravityQuotasPage({ rpc }: { rpc: RpcClient }) {
  const [state, setState] = useState<PoolState | null>(null);
  const [models, setModels] = useState<Array<{ id: string; label: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [newId, setNewId] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newMinQuota, setNewMinQuota] = useState(15);
  const [loginCmd, setLoginCmd] = useState<string | null>(null);

  const loadState = async () => {
    const [res, discovered] = await Promise.all([
      rpc.call<PoolState>("getState"),
      rpc.call<Array<{ id: string; label: string }>>("listModels").catch(() => []),
    ]);
    setState(res);
    setModels(discovered);
  };

  useEffect(() => {
    void loadState();
  }, []);

  const handleRefresh = async () => {
    setLoading(true);
    try {
      const res = await rpc.call<PoolState>("refreshQuotas");
      setState(res);
    } finally {
      setLoading(false);
    }
  };

  const handleTogglePause = async () => {
    if (!state) return;
    const res = await rpc.call<PoolState>("setPaused", !state.paused);
    setState(res);
  };

  const handleActivate = async (accountId: string) => {
    const res = await rpc.call<PoolState>("setActiveAccount", accountId);
    setState(res);
  };

  const handleUpdateThreshold = async (
    account: PoolAccount,
    minQuotaPercent: number,
    minQuotaByGroup?: Record<string, number>,
  ) => {
    const res = await rpc.call<PoolState>("updateAccountConfig", account.id, {
      minQuotaPercent,
      minQuotaByGroup,
    });
    setState(res);
  };

  const handleAddAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await rpc.call<{ state: PoolState; loginCommand: string }>(
      "addAccount",
      newId,
      newLabel,
      newMinQuota,
    );
    setState(res.state);
    setLoginCmd(res.loginCommand);
    setNewId("");
    setNewLabel("");
    setShowAdd(false);
  };

  if (!state) {
    return <div style={{ padding: 24 }}>Chargement du pool Antigravity...</div>;
  }

  return (
    <div style={{ padding: 24, maxWidth: 1080, margin: "0 auto", fontFamily: "sans-serif" }}>
      {/* Bandeau global */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: 16,
          borderRadius: 12,
          border: "1px solid #e5e7eb",
          marginBottom: 20,
          background: state.paused ? "#fef2f2" : "#f8fafc",
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 18 }}>Antigravity Quotas &amp; Pool</h2>
          <div style={{ fontSize: 13, color: "#475569", marginTop: 4 }}>
            Compte actif : <strong>{state.activeAccountId}</strong> &bull; État :{" "}
            <strong style={{ color: state.paused ? "#dc2626" : "#16a34a" }}>
              {state.paused ? "EN PAUSE" : "ACTIF"}
            </strong>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={handleTogglePause} style={{ padding: "8px 14px", borderRadius: 8 }}>
            {state.paused ? "Resume Adapter" : "Pause Adapter"}
          </button>
          <button
            onClick={handleRefresh}
            disabled={loading}
            style={{ padding: "8px 14px", borderRadius: 8 }}
          >
            {loading ? "Actualisation..." : "Refresh Quotas"}
          </button>
          <button
            onClick={() => setShowAdd(!showAdd)}
            style={{ padding: "8px 14px", borderRadius: 8 }}
          >
            + Ajouter un compte
          </button>
        </div>
      </div>

      {loginCmd && (
        <div
          style={{
            padding: 12,
            marginBottom: 16,
            borderRadius: 8,
            background: "#eff6ff",
            border: "1px solid #bfdbfe",
            fontSize: 13,
          }}
        >
          <strong>Connexion OAuth requise :</strong> exécutez dans le pod :{" "}
          <code>{loginCmd}</code>
        </div>
      )}

      {showAdd && (
        <form
          onSubmit={handleAddAccount}
          style={{
            padding: 16,
            marginBottom: 20,
            borderRadius: 12,
            border: "1px solid #e5e7eb",
            display: "flex",
            gap: 12,
            alignItems: "flex-end",
          }}
        >
          <div>
            <label style={{ display: "block", fontSize: 12 }}>ID</label>
            <input
              value={newId}
              onChange={(e) => setNewId(e.target.value)}
              placeholder="student-pro"
              required
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12 }}>Label</label>
            <input
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Compte Étudiant"
            />
          </div>
          <div>
            <label style={{ display: "block", fontSize: 12 }}>Seuil min (%)</label>
            <input
              type="number"
              min={0}
              max={95}
              value={newMinQuota}
              onChange={(e) => setNewMinQuota(Number(e.target.value))}
            />
          </div>
          <button type="submit">Créer</button>
        </form>
      )}

      {/* Cartes par compte */}
      <div style={{ display: "grid", gap: 16 }}>
        {state.accounts
          .slice()
          .sort((a, b) => a.priority - b.priority)
          .map((acc) => {
            const badge = STATUS_BADGE_STYLES[acc.status] || STATUS_BADGE_STYLES.standby;
            return (
              <div
                key={acc.id}
                style={{
                  border: "1px solid #e5e7eb",
                  borderRadius: 12,
                  padding: 16,
                  background: "#ffffff",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 12,
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <strong>{acc.label}</strong>
                    <span style={{ fontSize: 12, color: "#64748b" }}>
                      ({acc.id} &bull; priorité {acc.priority})
                    </span>
                    <span
                      style={{
                        fontSize: 12,
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: badge.bg,
                        color: badge.fg,
                        fontWeight: 600,
                      }}
                    >
                      {badge.label}
                    </span>
                  </div>
                  {acc.id !== state.activeAccountId && (
                    <button onClick={() => handleActivate(acc.id)}>Activer</button>
                  )}
                </div>

                {/* Seuil min. de bascule (%) */}
                <div style={{ marginBottom: 14, fontSize: 13 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span>Seuil min. de bascule (%) :</span>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={acc.minQuotaPercent}
                      onChange={(e) =>
                        void handleUpdateThreshold(
                          acc,
                          Number(e.target.value),
                          acc.minQuotaByGroup,
                        )
                      }
                    />
                    <strong>{acc.minQuotaPercent}%</strong>
                  </label>
                </div>

                {/* Barres de progression par groupe de modèles */}
                <div style={{ display: "grid", gap: 10 }}>
                  {MODEL_GROUPS.map((group) => {
                    const q = acc.quotas.find((item) => item.group === group);
                    const pct = q ? q.remainingPercent : 100;
                    const thresh = acc.minQuotaByGroup?.[group] ?? acc.minQuotaPercent;
                    return (
                      <div key={group} style={{ fontSize: 12 }}>
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            marginBottom: 4,
                          }}
                        >
                          <span>
                            {group} (seuil {thresh}%)
                          </span>
                          <span>
                            {q ? `${pct}% restant` : "Inconnu"}{" "}
                            {q?.resetAt ? `• reset ${q.resetAt}` : ""}
                          </span>
                        </div>
                        <div
                          style={{
                            position: "relative",
                            height: 10,
                            borderRadius: 999,
                            background: "#e2e8f0",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              height: "100%",
                              background: pct <= thresh ? "#ef4444" : "#22c55e",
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
                              background: "#0f172a",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

export function AntigravityPoolWidget({ rpc }: { rpc: RpcClient }) {
  const [state, setState] = useState<PoolState | null>(null);
  useEffect(() => {
    void rpc.call<PoolState>("getState").then(setState);
  }, []);

  if (!state) return null;
  return (
    <div style={{ padding: 12, borderRadius: 8, border: "1px solid #e5e7eb" }}>
      <div style={{ fontWeight: 600, fontSize: 14 }}>Antigravity Pool</div>
      <div style={{ fontSize: 12, color: "#475569", marginTop: 4 }}>
        Actif : <strong>{state.activeAccountId}</strong> &bull;{" "}
        {state.paused ? "En pause" : `${state.accounts.length} compte(s)`}
      </div>
    </div>
  );
}

export default { AntigravityQuotasPage, AntigravityPoolWidget };
