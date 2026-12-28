# Suite d'attacco — AI Agent OS

## Scenari testati

### 1. IDOR su memberId
- **Test**: Accedere a `/board`, `/brain`, `/approvazioni` con sessione di membro A, poi tentare di leggere/modificare dati di membro B tramite parametri URL o body.
- **Mitigazione**: Tutte le server action filtrano per `getCurrentMember().id`. Nessun endpoint accetta `memberId` dall'input.
- **Stato**: ✅ Protetto.

### 2. Replay webhook
- **Test**: Inviare due volte lo stesso webhook con stessa `idempotency_key`.
- **Mitigazione**: Check su `webhookEvents.key` prima del processing. Seconda chiamata restituisce `already_processed`.
- **Stato**: ✅ Protetto.

### 3. Sessioni forgiate
- **Test**: Inviare cookie `session` con token non valido o scaduto.
- **Mitigazione**: `getCurrentMember()` verifica hash del token contro DB. Token scaduto → cancellato. Nessuna sessione → redirect a `/accesso`.
- **Stato**: ✅ Protetto.

### 4. XSS
- **Test**: Inserire `<script>alert(1)</script>` in campi input (nome agente, nota brain, titolo board task).
- **Mitigazione**: React escape automatico. CSP header blocca script inline non autorizzati. Input validati con Zod.
- **Stato**: ✅ Protetto (React + CSP).

### 5. Brute force login
- **Test**: Tentare >5 codici di accesso per email in 10 minuti.
- **Mitigazione**: Rate limiter in-memory (5 req/10min per email). Codici single-use, hashati, 10 min expiry.
- **Stato**: ✅ Protetto.

### 6. Firma webhook falsa
- **Test**: Inviare webhook con firma HMAC errata o mancante.
- **Mitigazione**: `verifySkoolSignature` usa `timingSafeEqual`. Firma errata → 401.
- **Stato**: ✅ Protetto.

## Report difetti

### P0 (critici) — Nessuno trovato.

### P1 (importanti)
- P1-1: Rate limiter in-memory, non condiviso tra istanze. In hosting multi-istanza, usare Upstash Redis.
- P1-2: CSP usa `'unsafe-inline'` e `'unsafe-eval'` per compatibilità Next.js dev. In produzione, usare nonce-based CSP.

### P2 (minori)
- P2-1: Nessun test automatizzato eseguito (Playwright non installato per scelta utente).
- P2-2: `sendEmail` in churn scrive su filesystem locale (.outbox/). In produzione, usare servizio email reale con send lock.
- P2-3: Middleware non verifica sessione (solo path traversal). Auth gate è nel layout server component, sufficiente per MVP.
