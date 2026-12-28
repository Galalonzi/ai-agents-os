# AUDIT DEEP — AI Agent OS (locale) — aggiornato

## Riferimenti reali (file:funzione)

### Autenticazione / sessione
- `lib/auth.ts:getCurrentMember`, `createSession`, `verifySigninCode`, `destroyCurrentSession`, `memberCanSignIn`, `logAudit`
- `app/actions/auth-actions.ts:requestCode`, `confirmCode`, `signOut` — rate limit per IP+email

### Azioni server (memberId scoping)
- `app/actions/agents-actions.ts:getAgents` (eq agents.memberId) — OK
- `app/actions/agents-actions.ts:updateAgentStatus` (and id, memberId) — OK
- `app/actions/approvals-actions.ts:approveAction` (and id, memberId) — OK
- `app/actions/runs-actions.ts:stopRun` (and id, memberId) — OK
- `app/actions/tools-actions.ts:getTools` — legge `toolFlags` globale (P1, no memberId)
- `app/actions/tools-actions.ts:toggleTool` — scrive `toolFlags` senza memberId (P1)
- `app/actions/tools-actions.ts:getRecentRunsForTool` — filtrato per runs.memberId

### Endpoint API
- `app/api/webhooks/skool/route.ts:POST` — verifica firma HMAC, idempotency key
- `app/api/cron/reconcile/route.ts:GET` — Bearer CRON_SECRET, backstop 5%

### Configurazione
- `next.config.ts` — CSP con unsafe-inline/unsafe-eval (P1)
- `lib/vault.ts:getMasterKey` — default rimosso in produzione (hardening applicato)
- `app/api/webhooks/skool/route.ts` — default `dev-secret` (P1)
- `app/api/cron/reconcile/route.ts` — default `dev-cron-secret` (P1)
- `lib/rate-limit.ts` — in-memory single process (P1)

### toolFlags
- `lib/schema.ts:toolFlags` — nessuna colonna memberId
- `app/actions/tools-actions.ts` — lettura/scrittura globale

## Cosa NON toccato e perché
- `toolFlags` globale: richiede migrazione schema DB (vincolo: no schema DB). Documentato opzioni A/B/C.
- CSP: hardening richiede verifica manuale UI.
- Default segreti webhook/cron: richiede env vars.
- Rate limiter: migrare a Redis richiede infrastruttura.
- Middleware: non verifica sessione; auth gate nel layout sufficiente per MVP.
- `thumbnail-actions.ts:createThumbnail`: outputUrl placeholder fisso (P2).
- Nessun test automatizzato (P2).
