# Antigravity Pool — AI Agent Maintenance Guide

This document describes the architecture, dynamic behaviors, and known assumptions of the Antigravity multi-account pool integration (`adapter-antigravity-pool` + `paperclip-plugin-antigravity-pool`).

## 1. Repositories & Runtime Paths
- **Adapter**: `nicolas-jacquemin/adapter-antigravity-pool` (installed at `/app/data/extensions/adapter-antigravity-pool` and synced to `/app/data/adapter-plugins/node_modules/@weslleycapelari/adapter-antigravity-local`).
- **UI Plugin**: `nicolas-jacquemin/paperclip-plugin-antigravity-pool` (installed at `/app/data/plugins/paperclip-plugin-antigravity-pool`, mounted at `/paperclip/.paperclip/plugins/paperclip-plugin-antigravity-pool`).
- **GitOps**: `rigidd/factory` under `apps/paperclip/` (`deployment.yaml`, `scripts/install-antigravity-pool.sh`, `scripts/start-paperclip.sh`).
- **Shared State**: `/app/data/antigravity-accounts/pool-state.json` (atomic temp-file + `rename` writes).
- **Per-Account OAuth Credentials**: `/app/data/antigravity-accounts/<accountId>/.gemini/antigravity-cli/antigravity-oauth-token`.

---

## 2. What Is 100% Dynamic
1. **Model Discovery (`agy models`)**:
   - Both the adapter (`src/server/models.ts`) and the plugin (`src/worker.ts`) run `agy models` (6-hour in-memory cache).
   - New or removed models in Antigravity CLI appear automatically without code changes.
2. **Quota Windows (`5h`, `Daily`, `Weekly`, `Monthly`, etc.)**:
   - `normalizeWindowLabel()` in `src/worker.ts` and `groupAccountQuotas()` / `DualQuotaRing` in `src/ui/index.tsx` adapt dynamically to 1, 2, or 3+ windows per group.
   - Free accounts with only `Weekly` render a single ring; Pro/Ultra accounts with `5h` + `Weekly` render concentric rings.
3. **Model Groups in UI**:
   - Any group returned by `v1internal:retrieveUserQuotaSummary` (`groups[].displayName`) or `agy usage` is rendered automatically.

---

## 3. Known Assumptions & Google API Quirks (What to Update If Google Changes Things)
1. **Pro `Gemini Models` Omission in `retrieveUserQuotaSummary`**:
   - On Pro accounts, `v1internal:retrieveUserQuotaSummary` currently omits `Gemini Models` (returning only `Claude and GPT models`), whereas `v1internal:retrieveUserQuota` returns per-model `5h` buckets and `agy usage` returns both `5h` and `Weekly`.
   - **Workaround in `src/worker.ts` (`fetchQuotaDirectHttp` & `refreshSingleAccount`)**:
     - Backfills `Gemini Models (5h)` from `retrieveUserQuota` buckets matching `modelId.startsWith("gemini-")`.
     - Enriches/preserves `Gemini Models (Weekly)` via `agy usage` when absent from the cache.
     - **Important**: Never backfill `Claude and GPT models` from `retrieveUserQuota`, because Free accounts include `claude-*` entries in `retrieveUserQuota` despite not having access to them.
2. **Preventive Failover Group Routing (`mapModelToGroup` in `adapter-antigravity-pool/src/server/pool-state.ts`)**:
   - Currently routes `claude` / `sonnet` / `opus` / `gpt` → `"Claude and GPT models"`, and all other models → `"Gemini Models"`.
   - **If Google introduces a 3rd independent quota family** (e.g. Veo/Imagen), add its model prefix check to `mapModelToGroup()`.
3. **OAuth2 PKCE Client (`src/worker.ts`)**:
   - Uses Google Desktop PKCE (`redirect_uri=https://antigravity.google/oauth-callback`, `auth_method: "consumer"`).
   - Tokens are refreshed automatically via `https://oauth2.googleapis.com/token` when within 60s of expiry; `invalid_grant` transitions the account to `auth_required`.

---

## 4. Quick Pod Diagnostics
```bash
# Check installed agy CLI version & raw usage/models output
kubectl exec -n agent-factory deploy/paperclip -- /paperclip/.local/bin/agy --version
kubectl exec -n agent-factory deploy/paperclip -- sh -c 'HOME=/app/data/antigravity-accounts/default /paperclip/.local/bin/agy usage'

# Restart pod to pull latest GitHub commits via initContainer
kubectl rollout restart deployment/paperclip -n agent-factory
```
