# Audit Profondo — AI Agent OS

Data: 2025-12-28. Scope: intero repository (master, working tree pulito). Nessuna modifica effettuata durante l'audit.

## Matrice modulo-per-modulo

| Modulo | File | getCurrentMember | Filtro memberId | Cross-member | Chiamate esterne | Error handling | Note |
|--------|------|-----------------|-----------------|--------------|------------------|----------------|------|
| Auth | lib/auth.ts | N/A (utility) | N/A | OK | Nessuna | OK | Sessioni hashate, sliding expiry, cap 5 |
| Connessioni | app/actions/connections-actions.ts | ✅ | ✅ | OK | Nessuna | OK | Vault AES-256-GCM |
| Vault | lib/vault.ts | N/A | N/A | OK | Nessuna | OK | Default key debole in locale |
| Adapter | lib/adapters.ts | N/A | N/A | OK | Nessuna | OK | Sandbox fittizi |
| Hub | app/(app)/hub/page.tsx | Via layout | Via actions | OK | Nessuna | OK | Streaming simulato |
| Runs | app/actions/runs-actions.ts | ✅ | ✅ | OK | Nessuna | OK | stopRun filtra memberId |
| Mission Control | app/actions/runs-actions.ts | ✅ | ✅ | OK | Nessuna | OK | getMissionControl filtra |
| Brain | app/actions/brain-actions.ts | ✅ | ✅ | OK | Nessuna | OK | exportBrainMarkdown aggiunto |
| Bot City | app/(app)/bot-city/page.tsx | Via layout | Via actions | OK | Nessuna | OK | |
| Board | app/actions/agents-actions.ts | ✅ | ✅ | OK | Nessuna | OK | |
| Strumenti | app/actions/tools-actions.ts | ✅ | ⚠️ toolFlags globale | OK | Nessuna | OK | getRecentRunsForTool placeholder |
| Approvazioni | app/actions/approvals-actions.ts | ✅ | ✅ (check) / ⚠️ UPDATE finale | OK | Nessuna | OK | approveAction UPDATE non filtra memberId |
| Suite | app/actions/suite-actions.ts | ✅ | ✅ | OK | Nessuna | OK | |
| Challenge | app/actions/challenge-actions.ts | ✅ | ✅ | OK | Nessuna | OK | |
| Webhooks | app/api/webhooks/skool/route.ts | N/A (HMAC) | Per email | OK | Nessuna | OK | Default secret debole |
| Cron | app/api/cron/reconcile/route.ts | N/A (CRON_SECRET) | Tutti membri | OK | Nessuna | OK | Default secret debole |
| Churn | lib/churn.ts | N/A (helper) | Per memberId | OK | Nessuna | OK | Outbox locale |

## Rischi reali (con file e funzione)

### P1 — Importanti

1. **CSP permissiva** — `next.config.ts:8-12` — `'unsafe-inline'` e `'unsafe-eval'` in script-src. Mitigazione: usare nonce in produzione.

2. **Default segreti deboli** — `lib/vault.ts:5` (`VAULT_MASTER_KEY || "dev-master-key-change-in-production"`), `app/api/cron/reconcile/route.ts:7` (`CRON_SECRET || "dev-cron-secret"`), `app/api/webhooks/skool/route.ts:9` (`SKOOL_WEBHOOK_SECRET || "dev-secret"`). Mitigazione: obbligare env in produzione, mai default.

3. **Rate limiter in-memory** — `lib/rate-limit.ts` — single process, non distribuito. Mitigazione: Upstash Redis in hosting.

4. **toolFlags globale** — `app/actions/tools-actions.ts` — stato condiviso tra membri. Mitigazione: aggiungere memberId a toolFlags o tabella separata.

5. **approveAction UPDATE non filtrato** — `app/actions/approvals-actions.ts` — l'UPDATE finale su approvals non include `memberId` nel WHERE (mitigato da check precedente, ma per coerenza dovrebbe essere incluso).

6. **getRecentRunsForTool placeholder** — `app/actions/tools-actions.ts` — filtro `engine: ""` restituisce zero risultati. Funzione non utile.

### P2 — Minori

7. **thumbnail outputUrl placeholder** — `app/actions/thumbnail-actions.ts` — URL fittizio `https://example.com/...`.

8. **adapters sandbox** — `lib/adapters.ts` — risposte finte (comportamento atteso per build locale).

9. **Nessun test automatizzato** — Vitest e Playwright non installati.

10. **middleware non verifica sessione** — `middleware.ts` — auth gate nel layout server component (sufficiente per MVP).

## Piano di rimedio ordinato per impatto

1. (P1) Rimuovere default segreti in produzione — obbligare env vars.
2. (P1) CSP nonce-based per produzione.
3. (P1) Upstash Redis per rate limit.
4. (P1) Scoped toolFlags per membro.
5. (P1) Filtrare approveAction UPDATE per memberId.
6. (P2) Thumbnail Studio reale con chiave immagine.
7. (P2) Test Playwright (opzionale).
8. (P2) Middleware sessione (opzionale, auth gate sufficiente).

## Moduli senza getCurrentMember (attesi)

`lib/adapters.ts`, `lib/churn.ts`, `lib/db.ts`, `lib/engines.ts`, `lib/outbox.ts`, `lib/rate-limit.ts`, `lib/schema.ts`, `lib/seed.ts`, `lib/skool-webhook.ts`, `lib/tools-registry.ts`, `lib/vault.ts`, `app/actions/auth-actions.ts`, `app/api/cron/reconcile/route.ts`, `app/api/webhooks/skool/route.ts`: librerie/utility o flussi speciali.
