# Antigravity Pool — AI Agent Maintenance Guide

This document describes the architecture, dynamic behaviors, and known assumptions of the Antigravity multi-account pool integration (`adapter-antigravity-pool` + `paperclip-plugin-antigravity-pool`).

## 1. Repositories & Runtime Paths
- **Adapter**: `nicolas-jacquemin/adapter-antigravity-pool` (installed at `/app/data/extensions/adapter-antigravity-pool` and synced to `/app/data/adapter-plugins/node_modules/@weslleycapelari/adapter-antigravity-local`).
- **UI Plugin**: `nicolas-jacquemin/paperclip-plugin-antigravity-pool` (installed at `/app/data/plugins/paperclip-plugin-antigravity-pool`, mounted at `/paperclip/.paperclip/plugins/paperclip-plugin-antigravity-pool`).
- **GitOps**: `rigidd/factory` under `apps/paperclip/` (`deployment.yaml`, `scripts/install-antigravity-pool.sh`, `scripts/start-paperclip.sh`).
- **Organization State**: `/app/data/antigravity-accounts/<companyId>/pool-state.json` (atomic temp-file + `rename` writes).
- **Isolated OAuth HOME**: `/app/data/antigravity-accounts/<companyId>/<accountId>/`. Each account gets a unique directory, validated IDs, and no symlinked paths.
- **Quota polling**: `agy usage` runs with that account's HOME every five minutes for organizations with authenticated accounts; it does not invoke an LLM.

---

## 2. What Is 100% Dynamic
1. **Model Discovery (`agy models`)**:
   - Both the adapter (`src/server/models.ts`) and the plugin (`src/worker.ts`) run `agy models` (6-hour in-memory cache).
   - New or removed models in Antigravity CLI appear automatically without code changes.
2. **Quota Windows (`5h`, `Daily`, `Weekly`, `Monthly`, etc.)**:
   - `parseAgyQuotaOutput()` in `src/worker.ts` and `groupAccountQuotas()` / `DualQuotaRing` in `src/ui/index.tsx` adapt dynamically to 1, 2, or 3+ windows per group.
   - Free accounts with only `Weekly` render a single ring; Pro/Ultra accounts with `5h` + `Weekly` render concentric rings.
3. **Model Groups in UI**:
   - Quota groups returned by `agy usage` are rendered automatically and can have individual failover thresholds.

---

## 3. Quota Command & Pool Boundaries
1. **Quota command**:
   - Antigravity CLI v1.5.22 and later supports `agy usage` as a non-interactive quota command; use this rather than the interactive `/usage` UI or a model prompt.
   - `src/worker.ts` parses JSON quota groups when present and falls back to the CLI's human-readable rows. If the CLI changes its output, update `parseAgyQuotaOutput()`.
2. **Preventive Failover Group Routing (`mapModelToGroup` in `adapter-antigravity-pool/src/server/pool-state.ts`)**:
   - Currently routes `claude` / `sonnet` / `opus` / `gpt` → `"Claude and GPT models"`, and all other models → `"Gemini Models"`.
   - **If Google introduces a 3rd independent quota family** (e.g. Veo/Imagen), add its model prefix check to `mapModelToGroup()`.
3. **OAuth HOME isolation (`src/worker.ts`)**:
   - Authenticate each account from the returned `kubectl exec ... env HOME=/app/data/antigravity-accounts/<companyId>/<accountId> ... agy auth login` command.
   - Never copy credentials from the legacy global HOME or another organization/account; existing account HOME directories are not reused when adding an account.

---

## 4. Quick Pod Diagnostics
```bash
# Check installed agy CLI version & raw usage/models output
kubectl exec -n agent-factory deploy/paperclip -- /paperclip/.local/bin/agy --version
kubectl exec -n agent-factory deploy/paperclip -- env HOME=/app/data/antigravity-accounts/<companyId>/<accountId> /paperclip/.local/bin/agy usage

# Restart pod to pull latest GitHub commits via initContainer
kubectl rollout restart deployment/paperclip -n agent-factory
```
