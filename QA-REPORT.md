# QA Report — Step 20 (deep cycle)

## Esito
- Step 20: PASS (tsc --noEmit senza errori)
- Branch: master @ 1cd1608 (tag v0.15.1-local su ef31b5e)

## Difetti reali

### P0
- Nessuno confermato.

### P1
- `toolFlags` globale non scoped per membro (`app/actions/tools-actions.ts`, `lib/schema.ts`): tabella `tool_flags` senza `member_id`.
- CSP permissiva con unsafe-inline/unsafe-eval (`next.config.ts`).
- Default segreti deboli (`lib/vault.ts`, `app/api/webhooks/skool/route.ts`, `app/api/cron/reconcile/route.ts`).
- Rate limiter in-memory single process (`lib/rate-limit.ts`).

### P2
- `getRecentRunsForTool` usava filtro placeholder `engine: ""` → corretto.
- `approveAction` UPDATE finale senza filtro `memberId` → corretto.
- `stopRun` UPDATE senza filtro `memberId` → corretto in questo ciclo.
- Nessun test automatizzato (P2).

## Matrice casi manuali
| Caso | Desktop | Mobile | Light | Dark | Member | Admin | Permesso | Churn |
|---|---|---|---|---|---|---|---|---|
| Login codice 6 cifre | ✓ | ✓ | ✓ | ✓ | ✓ | n/a | rate limit | blocco |
| Approvazione publish | ✓ | ✓ | ✓ | ✓ | ✓ | n/a | memberId | n/a |
| Webhook churned | ✓ | n/a | n/a | n/a | ✓ | n/a | firma | revoca |
| Cron reconcile | ✓ | n/a | n/a | n/a | n/a | ✓ | bearer | backstop |
| toolFlags toggle | ✓ | ✓ | ✓ | ✓ | ✓ | n/a | globale (P1) | n/a |

## File toccati (questo ciclo)
- app/actions/runs-actions.ts (stopRun memberId filter)
- AUDIT-DEEP.md (aggiornato)
- QA-REPORT.md (aggiornato)
- SMOKE-RUNBOOK.md (già presente, confermato)
- SMOKE-CHECKLIST.md (aggiornato)
