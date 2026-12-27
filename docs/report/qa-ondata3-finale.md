# QA ondata 3, ricontrollo finale prima del deploy

Base `origin/lavoro/migliorie-6` a `20131314f`. Server riavviati su quel codice: 5181 GM (Fabio Gatti) e 5182 giocatore (Sacrifar), entrambi con login valido. Le misure a 375 sono prese dopo il ricaricamento con l'emulazione del telefono (`pointer: coarse`).

## Esito

| # | Riga | Esito |
|---|---|---|
| 1 | Riga 7, copia del codice e del link (`fix-copia-375.md`, passi 1-6) | OK a 375 e 1440 |
| 2 | Schede reali: Taren Voss, Shamal Whitecloud, Horatio | OK, tutte e tre |
| 3 | Sessione chiusa vista dal giocatore | Nessuna DIF; 2 fuori lista bassi (FL-F1, FL-F2) |

Altro fuori lista: FL-F3, basso (titolo del pulsante «Sync»). Nessuna NP.

## 1. Riga 7, copia (GM 5181)

Sessione nuova **FEF6A1FF**, creata con «Crea sessione» e chiusa alla fine con «Chiudi sessione» → «Sì, chiudi». Misure in px (x,y e larghezza×altezza), riga del codice nella vista «Sessione».

### 375

| Stato | «Copia codice» | «Copia link invito» | Nuvoletta | «Chiudi sessione» y | «Esci» y | scrollWidth |
|---|---|---|---|---|---|---|
| 1. A riposo | 151,206 44×44 | 207,206 44×44 | nascosta 1×1 (`position: absolute`) | 258 | 310 | 375 |
| 2. «Copia non riuscita» sul codice, 300 e 3800 ms | 151,206 44×44 | 207,206 44×44 | 66,249 129×20 | 258 | 310 | 375 |
| 3. Dopo, 4800 ms | 151,206 44×44 | 207,206 44×44 | nascosta 1×1, testo «Copia codice» | 258 | 310 | 375 |
| 4. «Copia non riuscita» sul link, 300 e 3800 ms | 151,206 44×44 | 207,206 44×44 | 122,249 129×20 | 258 | 310 | 375 |
| 4. Dopo, 4800 ms | 151,206 44×44 | 207,206 44×44 | nascosta 1×1, testo «Copia link invito» | 258 | 310 | 375 |
| 5. «Codice copiato!», 300 e 1800 ms | 151,206 44×44 | 207,206 44×44 | 80,249 114×20 | 258 | 310 | 375 |
| 5. «Codice copiato!», 2800 ms | 151,206 44×44 | 207,206 44×44 | nascosta | 258 | 310 | 375 |
| 5. «Link copiato!», 300 ms | 151,206 44×44 | 207,206 44×44 | 154,249 96×20 | 258 | 310 | 375 |

Il codice «FEF6A1FF» resta sempre a 28,212, 111×32, e le righe restano 6.

- **Copia non riuscita:**
  - la copia fallisce con l'override della ricetta `navigator.clipboard.writeText = () => Promise.reject(new DOMException('x','NotAllowedError'))`;
  - anche senza override il pannello nega gli appunti, e il risultato è identico;
  - durante l'errore ci sono `data-done=true` e `data-failed=true`.
- **Bordo rosso:** confermato.
  - Con il pannello nascosto le transizioni CSS (0,3 s su sfondo e bordo, regola globale `body, body::before, *`) restano ferme a `currentTime 0`. Per questo, letto subito, il bordo risultava `rgb(248, 250, 252)` e lo sfondo trasparente.
  - Portate a termine con `getAnimations().finish()`, il bordo è `rgb(196, 43, 43)` (`--desktop-accent-red`) e lo sfondo `rgb(37, 37, 37)`. Le regole che si applicano sono quelle di `gm-monsters.css:94` e `:101`.
  - In un browser visibile la transizione finisce da sola in 0,3 s.
- **Bordo grigio** del caso riuscito: `rgb(68, 68, 68)`.
- **«Chiudi sessione» resta toccabile:** durante «Copia non riuscita», `elementFromPoint(120, 262)`, punto sotto la nuvoletta, dà il pulsante «Chiudi sessione».
- **Passo 5, caso riuscito:** qui gli appunti sono negati anche senza override. L'ho simulato con `navigator.clipboard.writeText = () => Promise.resolve()`, lo stesso metodo della ricetta in versione «riesce». Testi e tempi come da ricetta: «Codice copiato!» c'è ancora a 1800 ms e non più a 2800 ms.

### 1440 (passo 6)

| Stato | codice | «Copia codice» | «Copia link invito» | «Chiudi sessione» / «Esci» y | scrollWidth |
|---|---|---|---|---|---|
| A riposo | 672,65 | 796,68 129×26, etichetta «Copia codice» 85×16 `static` | 936,68 147×26 | 68 / 68 | 1440 |
| «Copia non riuscita» sul codice, 400 ms | 640,65 | 763,68 161×26, etichetta 118×16 `static` | 936,68 147×26 | 68 / 68 | 1440 |
| «Copia non riuscita» sul link, 400 ms | 658,65 | 781,68 129×26 | 922,68 161×26, etichetta 118×16 `static` | 68 / 68 | 1440 |
| Dopo, 4900 ms | 672,65 | 796,68 129×26 | 936,68 147×26 | 68 / 68 | 1440 |

Nessuna nuvoletta: l'etichetta resta accanto all'icona, nel flusso. La riga non va a capo (y 68 per tutti). Gli elementi a sinistra si spostano di 14-32 px in orizzontale per i 4 s dell'esito, come nel giro 3.

## 2. Schede reali (account Sacrifar, 5182)

Per ogni scheda:
1. apertura, sia con il ricaricamento sia navigando dentro l'app;
2. cambio innocuo, acceso e poi spento;
3. ricaricamento.

Ho letto i valori dalla scheda.

| Scheda | Valori all'apertura | Cambio (acceso → spento) | Valore durante il cambio | Dopo il ricaricamento |
|---|---|---|---|---|
| Taren Voss | PF 73/73, CA 21, Tempra +13, Riflessi +12, Volontà +12, Percezione +10 | «Aura cinetica» spenta e poi riaccesa (era ATTIVO) | Velocità 12 m → 9 m → 12 m | uguali; «Aura cinetica» ATTIVO, Velocità 12 m |
| Shamal Whitecloud | PF 288/288, CA 41, Tempra +27, Riflessi +33, Volontà +28, Percezione +28 | «Parata da Duello» accesa e poi spenta | CA 41 → 43 → 41 | uguali; «Parata da Duello» spento |
| Horatio | PF 68/68, CA 20, Tempra +10, Riflessi +11, Volontà +12, Percezione +12 | «Seguire una Pista» accesa e poi spenta | Percezione +12 → +13 → +12 | uguali; «Seguire una Pista» spento |

- **Console:** nessun errore in nessuna delle tre schede, né all'apertura, né al cambio, né al ricaricamento (`read_console_messages`, solo errori).
  - Il buffer della console tiene gli ultimi 500 messaggi e in sviluppo il caricamento ne scrive centinaia (log di `[JunctionSkills]` e simili).
  - Per questo durante ogni caricamento ho letto gli errori 6-8 volte di fila, a pochi secondi l'una dall'altra.
  - Nessun errore in nessuna lettura.
- **Firestore:** nessuna richiesta fallita.
  - Il buffer delle risorse della pagina si riempie con i moduli di Vite (250 voci) e lo strumento di rete scarta le richieste vecchie. Per questo ho allargato il buffer (`performance.setResourceTimingBufferSize(20000)`) e letto `responseStatus` delle richieste a `*.googleapis.com`.
  - Apertura: ricaricamento della pagina, oppure navigazione nell'app per Shamal e Horatio.
  - Ricaricamento: buffer allargato appena la pagina riparte.

  | | Richieste Firestore | Stato |
  |---|---|---|
  | Apertura dentro l'app | Taren: 3 `Listen/channel`; Shamal e Horatio: 1 `Write/channel` | tutte 200 |
  | Cambio | Taren 4, Shamal 2, Horatio 3 `Write/channel` | tutte 200 |
  | Ricaricamento | `identitytoolkit … accounts:lookup`, 6 `Listen/channel`, 2 `Write/channel` | tutte 200 |

- **Altro toccato:** nient'altro. Ogni interruttore è tornato allo stato iniziale.

## 3. Sessione chiusa F3394477 vista dal giocatore (5182)

La sessione F3394477 è stata chiusa dal GM nella pulizia di oggi. Il personaggio con cui il giocatore era entrato («Avventuriero sconosciuto») è stato eliminato nella stessa pulizia.

- **Intestazione:** il pulsante dice «Sessione chiusa dal GM · F3394477», sia in home sia nella scheda (`topbar-btn session-link`, `title` «Sessione chiusa dal GM · F3394477»). L'app dice quindi che la sessione è chiusa.
- **Clic sull'intestazione → `/join`:**
  - «Connesso come: Sacrifar · Avventuriero sconosciuto · F3394477 · Copia codice · Apri scheda · Iniziativa · Disconnetti»;
  - avviso: «Il GM ha chiuso la sessione. Puoi uscire; se il GM la riapre torni a vederla in corso.»;
  - si vedono ancora l'iniziativa (QA Goblin 30, Anguilla Elettrica 0, Avventuriero sconosciuto 0) e «Tiri della sessione (2)».
- **«Apri scheda»:** porta a `/sheet/81880940-…` con «404 · Personaggio non trovato. Potrebbe essere stato eliminato o il link è errato.», perché il personaggio collegato è stato eliminato. Vedi FL-F2.
- **Scheda di Taren:**
  - il pannello dell'iniziativa mostra lo stesso avviso «Il GM ha chiuso la sessione…»;
  - la riga del giocatore è «Avventuriero sconosciuto: 0 Tu».
- **Tiro:** «Tira Atletica» dalla scheda di Taren.
  - In locale esce normalmente: finestra dei dadi «Prova di Atletica · TOTALE 11 · +9».
  - Nessun messaggio dice che il tiro non va in sessione.
  - Tornando su `/join` i tiri sono **3**: in cima c'è il nuovo «Avventuriero sconosciuto · Prova di Atletica · PUBBLICO · = 11 · 1d20+9 [2]».
  - Dopo il ricaricamento di `/join` restano 3: il tiro è stato scritto nella sessione chiusa. Vedi FL-F1.
- **Ricaricamento:** dopo il ricaricamento (home, scheda e `/join`) restano intestazione, avviso e tiri.
- **Confronto con i docs:**
  - `docs/report/fix-ux-gm.md:22`: la sessione chiusa «resta visibile ai giocatori come chiusa», giocatori e iniziativa non si toccano, e la sessione si riapre se il GM rientra.
  - Nessun doc né test dice che i tiri verso una sessione chiusa vadano bloccati o segnalati.
  - Quindi niente DIF: è un fuori lista.

## Fuori lista

- **FL-F1, basso:** con la sessione chiusa il giocatore può ancora tirare in sessione.
  - Il tiro viene scritto nel registro della sessione chiusa senza nessun avviso.
  - Il tiro di Taren (+9) è firmato con il nome del personaggio con cui il giocatore era entrato («Avventuriero sconosciuto»), non con quello della scheda da cui tira.
  - L'avviso «Il GM ha chiuso la sessione» si vede solo nel pannello dell'iniziativa e in `/join`.
- **FL-F2, basso:** se il personaggio collegato alla sessione viene eliminato, `/join` continua a offrire «Apri scheda», che porta a una pagina 404. L'intestazione resta sul nome del personaggio eliminato.
- **FL-F3, basso:** nella pagina «I miei personaggi» il pulsante «Sync» accanto all'utente ha sempre il `title` «Sincronizzazione in corso...».
  - Causa: `CharacterListPage.tsx:410`, `title={t('auth.syncing')}` fisso, anche quando non sincronizza.
  - Anche l'etichetta «Sync» è scritta a mano in inglese (riga 413).

## Non verificato

- Screenshot: il pannello del browser è nascosto. Le prove sono i testi e le misure del DOM riportati sopra.
- Il caso riuscito della copia (passo 5) è simulato, perché il pannello nega sempre gli appunti. La resa reale con gli appunti permessi è coperta da `GMCopyButton.dom.test.tsx` e dalle misure Playwright di `fix-copia-375.md`.

## Dati creati e toccati in questo giro

- **GM:** sessione FEF6A1FF, creata e chiusa. Il documento resta nel cloud: si cancella solo dalla console Firebase.
- **Giocatore:**
  - un tiro «Prova di Atletica» nel registro della sessione chiusa F3394477;
  - interruttori situazionali di Taren, Shamal e Horatio tornati allo stato iniziale.
- Nessuna cancellazione.
