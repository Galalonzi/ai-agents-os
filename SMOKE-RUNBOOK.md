# SMOKE-RUNBOOK

## 1. SQLite / dev.db
- Integrita: `sqlite3 dev.db "PRAGMA integrity_check;"`
- Tabelle: `sqlite3 dev.db ".tables"`

## 2. Outbox locale
- Elenco: `dir /b .outbox`

## 3. Approvazioni, webhook e churn
- Verifica log locali e revoca permessi su churn seguendo SMOKE-CHECKLIST.md

## 4. Piano di sblocco (Richiede approvazione utente)
### A. toolFlags per membro
- File: `lib/schema.ts`, `app/actions/tools-actions.ts`, nuova migrazione Drizzle.
- Rollback: Revert migrazione + codice precedente.
- Verifica: `tsc --noEmit` + smoke test toggle per membro A/B.

### B. Test Suite (ESLint, Vitest, Playwright, attack-suite.md)
- File: `package.json` (devDeps), `tests/attack-suite.md`.
- Rollback: Rimuovere pacchetti da `package.json`.
- Verifica: `npm run lint`, `npm test`, `npx playwright test`.

### C. Infrastruttura Esterna (Postgres, Resend, Redis, Sentry)
- File: `lib/db.ts`, `lib/outbox.ts`, `lib/rate-limit.ts`, wrappers error tracking.
- Rollback: Revert a SQLite locale + send lock outbox.
- Verifica: Smoke test end-to-end su staging.

## 5. Sintesi P1
- toolFlags globale (manca isolamento per membro)
- CSP permissiva (unsafe-inline / eval)
- Default di segreti deboli (mitigato: dev-only, 503 in prod)
- Rate limiter in-memory

## 6. Sintesi P2
- ESLint, Vitest, Playwright non installati
- Middleware senza verifica sessione
