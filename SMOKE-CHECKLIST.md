# Smoke Checklist — AI Agent OS (locale)

## Prerequisiti
- `npm install` eseguito
- `npx tsx lib/seed.ts` eseguito (dev.db popolato)
- `npm run dev` attivo su http://localhost:3000

## Verifiche manuali

### 1. Database SQLite (dev.db)
- [ ] Apri `dev.db` con sqlite3 o DB Browser
- [ ] Verifica presenza tabelle: members, sessions, brain_notes, runs, approvals, etc.
- [ ] Verifica 5 membri seed (email @example.test)
- [ ] Verifica 3 agenti seed

### 2. Outbox (.outbox/)
- [ ] Esegui churn su un membro (webhook churned o manuale)
- [ ] Verifica che `.outbox/` contenga la bozza email
- [ ] Nessuna email reale inviata (send lock attivo)

### 3. Approvazioni
- [ ] Crea progetto Suite → pubblica → verifica che appaia in /approvazioni
- [ ] Approva con codice conferma → verifica stato changed
- [ ] Replay stesso codice → deve essere inutile (già usato)

### 4. Webhook / Riconciliazione
- [ ] Invia webhook firmato (POST /api/webhooks/skool) con idempotency_key
- [ ] Replay stesso key → restituisce `already_processed`
- [ ] Firma errata → 401
- [ ] Secret mancante in prod (simulato) → 503
- [ ] Cron GET /api/cron/reconcile con CRON_SECRET → riconciliazione OK

### 5. Revoca su churn
- [ ] Webhook `churned` per un membro
- [ ] Verifica: status=churned, sessioni cancellate, chiavi cancellate
- [ ] Accesso negato su login successivo (memberCanSignIn blocca)

### 6. Sessione e gate
- [ ] Accesso con codice 6 cifre → sessione creata
- [ ] Cookie sessione forgato → redirect a /accesso
- [ ] Logout → sessione rimossa

### 7. Filtro memberId
- [ ] Membro A crea nota Brain → Membro B non la vede
- [ ] Membro A crea agente → Membro B non lo vede
- [ ] Approvazione di A non visibile a B

### 8. Command Palette
- [ ] Ctrl/Cmd+K → palette aperta
- [ ] Cerca "hub" → naviga a /hub
- [ ] Esc → palette chiusa

### 9. Temi
- [ ] Toggle light/dark → contrasto OK su entrambi
- [ ] Tile vetro visibili su entrambi i temi
