# QA Report — Step 20 (deep cycle) — HEAD 2e21898

## Esito
- Step 20: PASS (tsc --noEmit senza errori)
- Branch: master @ 2e21898 (tag v0.15.1-local su ef31b5e)
- Hardening segreti webhook/cron: default dev solo fuori produzione; 503 in prod se mancante

## Difetti reali

### P0
- Nessuno confermato.

### P1
- `toolFlags` globale non scoped per membro (`app/actions/tools-actions.ts`, `lib/schema.ts`): tabella `tool_flags` senza `member_id`.
- CSP permissiva con unsafe-inline/unsafe-eval (`next.config.ts`).
- Rate limiter in-memory single process (`lib/rate-limit.ts`).

### P2
- `getRecentRunsForTool` usava filtro placeholder `engine: ""` → corretto (filtrato per runs.memberId).
- `approveAction` UPDATE finale con filtro memberId → corretto.
- `stopRun` UPDATE con filtro memberId → corretto.
- `thumbnail-actions.ts:createThumbnail`: outputUrl placeholder fisso.
- Nessun test automatizzato.
- Middleware non verifica sessione (auth gate nel layout sufficiente per MVP).

## Matrice casi manuali
| Caso | Desktop | Mobile | Light | Dark | Member | Admin | Permesso | Churn |
|---|---|---|---|---|---|---|---|---|
| Login codice 6 cifre | ✓ | ✓ | ✓ | ✓ | ✓ | n/a | rate limit | blocco |
| Approvazione publish | ✓ | ✓ | ✓ | ✓ | ✓ | n/a | memberId | n/a |
| Webhook churned | ✓ | n/a | n/a | n/a | ✓ | n/a | firma | revoca |
| Cron reconcile | ✓ | n/a | n/a | n/a | n/a | ✓ | bearer | backstop |
| toolFlags toggle | ✓ | ✓ | ✓ | ✓ | ✓ | n/a | globale (P1) | n/a |
| Webhook firma errata → 401 | ✓ | n/a | n/a | n/a | n/a | n/a | firma | n/a |
| Webhook payload corrotto → 400 | ✓ | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| Webhook replay idempotency_key → already_processed | ✓ | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| Cron senza Bearer → 401 | ✓ | n/a | n/a | n/a | n/a | ✓ | bearer | n/a |
| Secret mancante in prod → 503 | ✓ | n/a | n/a | n/a | n/a | n/a | n/a | n/a |
| Sessione forgata → redirect /accesso | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | n/a | n/a |
| Logout rimuove sessione | ✓ | ✓ | ✓ | ✓ | ✓ | n/a | n/a | n/a |
| Membro A nota → B non vede | ✓ | ✓ | ✓ | ✓ | ✓ | n/a | memberId | n/a |

## File toccati (questo ciclo)
- app/api/webhooks/skool/route.ts (guardia 503)
- app/api/cron/reconcile/route.ts (guardia 503)
- AUDIT-DEEP.md (aggiornato)
- QA-REPORT.md (aggiornato)
- SMOKE-RUNBOOK.md (aggiornato)
- SMOKE-CHECKLIST.md (aggiornato)
