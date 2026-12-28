# AUDIT DEEP — AI Agent OS (locale)

## Riferimenti reali trovati (file:funzione)

### Autenticazione / sessione
- `lib/auth.ts:getCurrentMember`, `createSession`, `verifySigninCode`, `destroyCurrentSession`
- `app/actions/auth-actions.ts:requestCode`, `confirmCode`, `signOut` — rate limit per IP+email

### Azioni server (memberId scoping)
- `app/actions/agents-actions.ts:getAgents` (eq agents.memberId) — OK
- `app/actions/agents-actions.ts:updateAgentStatus` (and id, memberId) — OK
- `app/actions/approvals-actions.ts:approveAction` (and id, memberId) — OK (fix applicato in step precedente)
- `app/actions/runs-actions.ts:stopRun` (and id, memberId) — fix applicato in questo ciclo
- `app/actions/tools-actions.ts:getTools` — legge `toolFlags` globale (P1, no memberId)
- `app/actions/tools-actions.ts:toggleTool` — scrive `toolFlags` senza memberId (P1)

### Endpoint API
- `app/api/webhooks/skool/route.ts:POST` — verifica firma HMAC, idempotency key
- `app/api/cron/reconcile/route.ts:GET` — Bearer CRON_SECRET, backstop 5%

### Configurazione
- `next.config.ts` — CSP con unsafe-inline/unsafe-eval (P1)
- `lib/vault.ts:getMasterKey` — default `dev-master-key-change-in-production` (P1)
- `app/api/webhooks/skool/route.ts` — default `dev-secret` (P1)
- `app/api/cron/reconcile/route.ts` — default `dev-cron-secret` (P1)
- `lib/rate-limit.ts` — in-memory single process (P1)

### toolFlags
- `lib/schema.ts:toolFlags` — nessuna colonna memberId
- `app/actions/tools-actions.ts` — lettura/scrittura globale

## Cosa NON toccato e perché
- `toolFlags` globale: richiede migrazione schema DB (vincolo: no schema DB). Documentato in SMOKE-RUNBOOK opzioni A/B/C.
- CSP: hardening richiede verifica manuale UI, non applicato per non rompere stili inline.
- Default segreti: cambiare default non risolve il problema di produzione; richiede env vars.
- Rate limiter: migrare a Redis richiede infrastruttura non presente.
- Middleware: non verifica sessione; auth gate nel layout sufficiente per MVP.
