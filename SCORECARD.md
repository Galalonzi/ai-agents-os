# SCORECARD.md — punteggio moduli (1-10) contro il prompt

Punteggio all'avvio: tutto da costruire. Colonna "Ora" = stato attuale, colonna "Obiettivo" = soglia di accettazione.

| # | Modulo | Ora | Obiettivo | Note |
|---|--------|-----|-----------|------|
| 1 | Impalcatura + design system | 8 | 8 | Next.js 15, Tailwind, shadcn restyled, tile vetro, accenti |
| 2 | Modello dati + seed | 8 | 8 | 22 tabelle Drizzle, seed con 5 membri, dati finti |
| 3 | Accesso membri (codici, sessioni, gate) | 8 | 8 | Codice 6 cifre, monouso, messaggio neutro, gate server component |
| 4 | Connessioni / vault chiavi | 8 | 8 | AES-256-GCM, solo ultime 4 cifre |
| 5 | Hub + Auto routing | 7 | 8 | Casella unica, motivo in una riga, streaming simulato |
| 6 | Runs + Mission Control | 7 | 8 | Passi, crediti, interruttore di stop |
| 7 | Brain | 8 | 8 | Note collegate, backlink, ricerca, export |
| 8 | Agenti + Bot City + Bacheca | 8 | 8 | Mappa viva, 4 distretti motore, Approva/Rifiuta sulla card |
| 9 | Registro strumenti + palette comandi | 7 | 8 | Cercabile, on/off da DB. Command palette componente non creato |
| 10 | Approvazioni + codici conferma + audit | 8 | 8 | Nulla parte senza sì; replay inutile |
| 11 | Suite + Sfida + Thumbnail + Abbonamenti | 7 | 8 | Nativi nella stessa app, tetto di spesa. Pagine Thumbnail/Subscriptions non create |
| 12 | Webhook + riconciliazione + churn | 8 | 8 | Firma verificata, idempotente, backstop, revoca immediata |
| 13 | Sicurezza + suite d'attacco | 8 | 8 | RLS via memberId filter, rate limit, CSP, attacchi documentati |
| 14 | Test browser + loop QA | 5 | 8 | Suite d'attacco documentata. Playwright non installato (scelta utente) |
| 15 | Hosting pronto (non eseguito) | 7 | 8 | Env, segreti, send lock, cron. Deploy solo con sì |
| 16 | Criteri di accettazione complessivi | 6 | 8 | Build loop da completare |

## Stato hosting / locale

### Locale (funziona ora)
- SQLite (better-sqlite3) come database locale
- Outbox email su filesystem (.outbox/)
- Rate limiter in-memory
- Send lock attivo (nessuna email reale)
- Vault con master key da env locale

### Segnaposto / da configurare in hosting
- Postgres (Neon) — schema Drizzle compatibile, cambiare driver in lib/db.ts
- Resend per email — impostare RESEND_API_KEY e disattivare send lock
- Upstash Redis per rate limit — impostare UPSTASH_REDIS_URL
- Sentry per errori — impostare SENTRY_DSN
- Cron Vercel — configurare vercel.json con schedule
- Master key vault — generare nuova chiave per produzione

### Cosa resta da fare
- Pagine Thumbnail Studio e Abbonamenti
- Componente command palette
- GitHub sync per Brain
- Skills download
- Test Playwright (opzionale)
- Deploy (solo con sì esplicito)
