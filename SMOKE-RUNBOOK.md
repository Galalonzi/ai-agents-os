# SMOKE-RUNBOOK

## 1. SQLite / dev.db
- Integrita: `sqlite3 dev.db "PRAGMA integrity_check;"`
- Tabelle: `sqlite3 dev.db ".tables"`

## 2. Outbox locale
- Elenco: `dir /b .outbox 

## 3. Approvazioni, webhook e churn
- Verifica log locali e revoca permessi su churn seguendo SMOKE-CHECKLIST.md

## 4. Sintesi P1
- toolFlags globale (manca isolamento per membro)
- CSP permissiva (unsafe-inline / eval)
- Default di segreti deboli (mitigato: dev-only, 503 in prod)
- Rate limiter in-memory

## 5. Sintesi P2
- ESLint, Vitest, Playwright non installati
- Middleware senza verifica sessione
