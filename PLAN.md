# PLAN.md — AI Agent OS (membri)

## Cosa ho controllato prima di costruire

Cartella vuota (`ls`), nessun progetto esistente da riusare. Tutto si costruisce da zero con il ruoli richiesti dal prompt.

## Stack e perché

- **Next.js (App Router) + React + TypeScript strict**: una sola app web, server rendering per il gate dei membri, streaming nativo per le risposte AI.
- **Tailwind CSS con variabili di design**: temi chiaro/scuro con un solo punto di verità per i colori.
- **shadcn + Radix UI restilizzati**: componenti accessibili, aspetto nostro.
- **Lucide** (icona a linee): solo glifi di interfaccia.
- **Zod**: ogni input del server controllato.
- **Drizzle ORM**: SQLite in locale, Postgres (Neon) in hosting. Lo schema è scritto una volta e si sposta cambiando driver, non riscrivendo.
- **Vitest** unit, **Playwright** browser, **ESLint** zero warning, **pnpm**.
- Un comando: installa, crea e popola il database con dati finti, avvia l'app. No Docker.

## Architettura

```
Browser (membro)
   │  sessione ricontrollata sul server a ogni richiesta (max 1 min)
   ▼
Next.js App Router
   ├── Server Actions / API routes  ──►  Zod (validazione input)
   ├── Gate membri (middleware + verifica riga membro a ogni pagina)
   ├── Webhook Skool (firma verificata, idempotente) ──► audit log
   └── Job schedulati (riconciliazione membri, pulizie)
         │
         ▼
Livello dati: Drizzle + SQLite/Postgres
   └── filtro riga per membro forzato nel livello query
         │
         ▼
Servizi interni
   ├── Vault chiavi (AES-256-GCM, master key come segreto cifrato)
   ├── Adattatori motori (Grok Bot, Claude, Gemini, Codex) — un'interfaccia, stesso streaming
   ├── Registro strumenti/skills (catalogo tipizzato in codice)
   ├── Coda approvazioni (nulla parte senza sì + codice di conferma)
   └── Brain (note collegate, lettura pre-run, scrittura post-run)
```

## Modello dati (tabelle minime)

- `members` — email, ruolo, stato, accesso_scade_il, mancate_verifiche
- `signin_codes` — codici 6 cifre e link monouso, hashati, vita breve
- `sessions` — hashate, vita scorrevole, limite per membro
- `sync_runs` — esiti riconciliazione
- `webhook_events` — chiave di idempotenza
- `audit_log` — chi ha fatto cosa e quando
- `engine_connections` — chiave sigillata, solo ultime 4 cifre
- `engine_preferences` / routing
- `tool_flags` — on/off nel database, senza toccare il codice
- `runs` + `run_steps` — passi, motore, crediti, risultato
- `approvals` — bozze in attesa
- `usage_events` — crediti per motore
- `agents`, `board_tasks`, `brain_notes`
- `challenge_enrolments`, `daily_outreach_logs`
- `suite_projects`, `thumbnail_renders`, `subscriptions`

Cataloghi statici (motori, servizi, strumenti, categorie): registri tipizzati in codice, non tabelle. Chiavi esterne attive, tempi come numeri.

## Design system

- Un'idea chiave per schermata. Titoli brevi su una riga. Nessuno spazio sprecato.
- Temi chiaro e scuro con interruttore in alto a destra, contrasto verificato su entrambi.
- Tile in vetro su fondo calmo e profondo, ombre morbide.
- Accenti con uno scopo: **viola** azioni primarie, **rosa** solo una volta per schermata (novità), **arancio** cose in attesa del membro, **rosso** solo errori, **verde** solo puntino "Connesso".
- Loghi reali di motori e servizi, stessa dimensione, mai ridisegnati o ricolorati.
- Font self-hosted, numeri tabulari sulle statistiche.
- Un momento di movimento firma; `prefers-reduced-motion` lo spegne.
- Ogni schermata vuota dice cosa fare dopo. Ogni pulsante dice cosa fa.

## Schermate (una idea chiave ciascuna)

| Schermata | Idea chiave |
|---|---|
| Accesso | Solo email Skool + codice 6 cifre; messaggio neutro per sconosciuti |
| Hub | Una casella "chiedi": Auto sceglie il motore e dice perché in una riga |
| Connessioni | Una chiave incollata una volta; vedi solo le ultime 4 cifre |
| Bot City | Mappa viva: ogni agente cammina per stato reale, con Approva/Rifiuta sulla card |
| Bacheca | Stessi task delle card di Bot City, in colonne, aggiornati live |
| Brain | Tutto il contesto del membro in note collegate; letto prima, scritto dopo |
| Strumenti | Registro cercabile; ogni strumento ha la sua pagina: scegli motore, esegui, salva |
| Suite | Costruisci, trova acquirenti, lancia — nativo nella stessa app, con tetto di spesa |
| Sfida 100 giorni | Contagiorni + registro contatti giornaliero (100 al giorno minimo), serie e griglia |
| Thumbnail Studio | Immagini vere con la chiave dell'utente; costo in crediti visibile prima del render |
| Abbonamenti | Somma tutto ciò che paghi ogni mese e segnala le sovrapposizioni |
| Runs | Ogni lavoro con passi, motore, crediti e risultato |
| Mission Control | Uno sguardo: motori collegati, agenti al lavoro, approvazioni in attesa, avvisi |
| Approvazioni | Nulla invia/pubblica/spende senza bozza esatta + sì; codice di conferma per le grandi azioni |
| Impostazioni | Profilo, chiavi, motori e routing, Brain, fatturazione, team, sicurezza, disconnessione totale |
| Admin | Riconciliazione membri, eventi webhook, audit log |

## Modello di sicurezza

1. Filtro riga per membro forzato nel livello query (RLS reale su Postgres in hosting; wrapper equivalente su SQLite in locale). Un membro legge solo le sue righe, anche se una query dimentica il filtro.
2. Chiavi sigillate AES-256-GCM; master key solo come segreto cifrato del server; mai nel browser, mai nei log; cancellate quando un membro esce.
3. Limiti di frequenza su accesso, codici e ogni rotta costosa.
4. CSP severa, intestazioni anti-framing, solo script noti.
5. Sessioni ricontrollate a ogni richiesta; admin solo con ruolo admin.
6. Codici di conferma lato server con scadenza per la spesa: una richiesta ripetuta non fa nulla.
7. Segnali di errore puliti da chiavi ed email prima di lasciare il server.
8. Scansione segreti prima di ogni commit.
9. Suite d'attacco nei test: righe altrui, webhook ripetuti, sessioni falsificate, injection di script, forzatura codici.

## Piano di hosting (solo quando dirai sì)

Vercel + Postgres su Neon, email via Resend, rate limit su Upstash Redis, errori su Sentry. Job schedulati per riconciliazione e pulizia. Master key come segreto cifrato. Anteprima prima, produzione solo con il tuo sì. **Send lock attivo**: nessuna email reale finché non lo levi tu.

## Cosa funziona davvero ora e cosa è un sostituto (verità)

- **In locale, senza chiavi reali**: i 4 motori hanno una modalità sandbox che streaming di risposte finte attraverso lo stesso adattatore. Con la tua chiave incollata, l'adattatore chiama il motore vero.
- **Email**: in locale le email finiscono in una casella "outbox" visibile (bozze). Invio reale solo con Resend e send lock tolto.
- **Webhook Skool**: in locale simulati con payload firmati di prova; il ricevitore verifica le firme davvero.
- **Sync GitHub del Brain**: testato contro un finto GitHub API locale, mai quello reale.
- **Thumbnail**: gli strumenti pronti usano la tua chiave immagine; gli altri marcati "in arrivo".

## Milestone numerate

1. Impalcatura: Next.js + Tailwind + design system + guscio con tema chiaro/scuro
2. Modello dati + migrazioni + seed dati finti
3. Accesso: codici, sessioni, gate membri, messaggio neutro
4. Connessioni: vault chiavi + catalogo motori con loghi reali
5. Hub: casella unica, Auto con motivo, streaming, crediti
6. Runs + interruttore di stop + Mission Control base
7. Brain: note, cartelle, backlink, ricerca, esportazione
8. Agenti + Bacheca + Bot City (aggiornamenti live, niente polling)
9. Registro strumenti + pagine strumento + palette comandi
10. Approvazioni + codici di conferma + audit log
11. Suite + Sfida 100 giorni + Thumbnail Studio + Abbonamenti
12. Webhook Skool + riconciliazione + churn (accesso ritirato, grazia, email bozza)
13. Sicurezza: filtri riga, rate limit, CSP, suite d'attacco
14. Test browser (Playwright) + loop QA 1 con report difetti
15. Preparazione hosting (env, segreti, send lock) — deploy solo con il tuo sì

Ogni milestone = un commit locale. Mai push, mai deploy, mai spese senza il tuo sì scritto.

## Regole dei commit (gli 8 cancelli)

Prima di ogni commit, in ordine, stop al primo fallimento: typecheck, lint zero warning, test unit, controllo testi (niente trattini em/en, "crediti" non l'altra parola, niente anni, nomi vietati), controllo ambito file, niente verde dipinto nei due temi, scansione segreti, test browser.
