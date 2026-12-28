# AUDIT DEEP — AI Agent OS (locale) — aggiornato 2e21898

## Riferimenti reali (file:funzione)

### Autenticazione / sessione
- `lib/auth.ts:getCurrentMember`, `createSession`, `verifySigninCode`, `destroyCurrentSession`, `memberCanSignIn`, `logAudit`, `cleanupExpired`
- `app/actions/auth-actions.ts:requestCode`, `confirmCode`, `signOut` — rate limit per IP+email (zod)

### Azioni server (memberId scoping)
- `app/actions/agents-actions.ts:getAgents/createAgent/updateAgentStatus/deleteAgent/getBoardTasks/...` — eq memberId OK
- `app/actions/approvals-actions.ts:getApprovals/createApproval/approveAction/rejectApproval/getConfirmCode` — and id,memberId OK (verificato 2e21898)
- `app/actions/runs-actions.ts:getRuns/stopRun/getMissionControl` — and id,memberId OK
- `app/actions/tools-actions.ts:getTools` — legge `toolFlags` globale (P1, no memberId); `toggleTool` scrive senza memberId (P1); `getRecentRunsForTool` filtrato per runs.memberId
- `app/actions/brain-actions.ts` — eq memberId su tutte le read/write
- `app/actions/connections-actions.ts` — seal + onConflict upsert scoped memberId
- `app/actions/challenge-actions.ts`, `subscription-actions.ts`, `suite-actions.ts`, `thumbnail-actions.ts` — scoped memberId

### Endpoint API
- `app/api/webhooks/skool/route.ts:POST` — HMAC timing-safe, idempotency key, 401/400/200/503 (prod secret mancante)
- `app/api/cron/reconcile/route.ts:GET` — Bearer CRON_SECRET, backstop 5%, 401/500/200/503
- `app/api/skills/download/route.ts:GET` — 401 se non autenticato

### Configurazione
- `next.config.ts` — CSP attuale enforce: `default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:; frame-ancestors 'none';`. Piano graduale: 1) Report-Only con stessa policy per raccogliere violazioni; 2) rimuovere 'unsafe-eval' (richiede verifica build Next.js); 3) sostituire 'unsafe-inline' con nonce/hash (richiede middleware + layout); 4) enforce. Blocca in enforce: script/style inline non hashati, eval, frame embedding.
- `middleware.ts` — solo path traversal guard; nessuna verifica sessione (P2)
- `lib/vault.ts:getMasterKey` — default rimosso in produzione (hardening applicato)
- `lib/rate-limit.ts` — in-memory single process (P1). Usi: `auth-actions.ts` (code 3/600s, verify 10/600s per IP), `connections-actions.ts` (10/300s per IP+memberId). Nessun uso in route API. Rischio spoof IP: `x-forwarded-for` trusted senza validazione proxy (primo elemento preso). Contratto store condiviso futuro: chiave `action:ip:userId`, TTL window, fallback fail-open, supporto multi-istanza (Redis/Upstash), nessuna installazione ora.
- `lib/db.ts:getDb` — singleton better-sqlite3, DATABASE_URL fallback ./dev.db
- `lib/outbox.ts:sendEmail` — scrive file in .outbox/, nessun invio reale

### toolFlags
- `lib/schema.ts:toolFlags` — nessuna colonna memberId
- `app/actions/tools-actions.ts` — lettura/scrittura globale

## Decisioni prese
- Segreti webhook/cron: default dev-only, 503 in produzione se mancanti (HEAD 37182fb+).
- `lib/vault.ts`: throw in prod se VAULT_MASTER_KEY mancante.

## Passata estesa (app/actions, app/api, componenti)
- `app/actions/*`: tutte le server action verificate per sessione + memberId su SELECT/UPDATE/DELETE. Unico residuo P1: `tools-actions.ts` (toolFlags globale, no memberId).
- `app/api/skills/download/route.ts`: 401 se non autenticato, nessun leak.
- `lib/seed.ts`: console.log solo in seed (dev, non runtime). Nessun leak di segreti.
- `lib/outbox.ts`: scrive file in `.outbox/` con filename sanitizzato (regex replace). Nessun traversal.
- `middleware.ts`: solo path traversal guard; nessuna verifica sessione (P2, auth gate nel layout).

## Cosa NON toccato e perché
- `toolFlags` globale: richiede migrazione schema DB (vincolo: no schema DB). Opzioni A/B/C documentate in SMOKE-RUNBOOK.
- CSP: hardening richiede verifica manuale UI.
- Rate limiter: migrare a Redis richiede infrastruttura.
- Middleware: non verifica sessione; auth gate nel layout sufficiente per MVP.
- `thumbnail-actions.ts:createThumbnail`: outputUrl placeholder fisso `https://example.com/thumb-placeholder.png` (STAND-IN, nessuna generazione reale).
- `lib/adapters.ts`: tutti e 4 gli adapter (grok/claude/gemini/codex) sono sandbox (`createSandboxAdapter`) che streammano risposta fittizia con delay 80ms; `testKey` ritorna sempre `true` (STAND-IN). Nessun adapter reale presente.
- `brain-actions.ts`: CRUD note reale (scoped memberId); sync GitHub NON presente nel codice (nessuna chiamata API GitHub); export markdown reale.
- Nessun test automatizzato (P2).
- Nessuna modifica a schema Drizzle/SQLite, migrazioni, pacchetti, env con segreti reali.
