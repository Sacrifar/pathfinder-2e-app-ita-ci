# Audit P4: QA di lingua e layout in un comando

## Esito
Fatto. Branch `claude/audit-p4-layout` (base `lavoro/migliorie-6`). `npm run qa:lingua-layout` apre **150 schermate** (296 aperture fra 1440×900 e 375×812, in italiano), controlla layout e lingua e confronta con l'elenco noto `docs/audit/lingua-layout-noti.json` (**314 righe, 1549 casi**). Il codice dell'app non è cambiato: i difetti sono in elenco, non corretti.

**Dopo la revisione del coordinatore** (3 basse, poi 1 nel ricontrollo, corrette: sezione in fondo) l'elenco è passato da 338 a 314 righe; i giri A, B e C qui sotto sono di prima di quelle correzioni.

- **Durata:** 1432-1572 s il giro intero (24-26 minuti, di cui 30-46 s di build); con `--solo` su una schermata, circa un minuto.
- **Ripetibilità:** due giri completi di seguito (giri A e B) hanno dato le stesse 338 righe con **0 differenze** in chiavi, conteggi e gravità. Dopo la revisione finale è cambiato il conteggio delle finestre a schede: rigenerate le 33 schermate a schede (66 aperture) e rifatto **un giro completo di verifica sul codice consegnato (giro C), lanciato con `npm run`: uscita 0, 338 righe, 0 nuove, aumentate, risolte o ridotte**.
- **Niente cloud:** nella build i sei moduli che parlano con Firebase sono sostituiti dagli involucri di `sessione-finta.mjs`; Chromium non risolve nomi esterni tranne i Google Fonts. In tutti i giri: «Richieste esterne bloccate: nessuna».

## File e comportamento
| File | Cosa fa |
|---|---|
| `scripts/qa/lingua-layout.mjs` | il comando: build, anteprima, giro, confronto, riassunto, uscita 0/1/2 |
| `scripts/qa/lingua-layout-schermate.mjs` | catalogo: passi per aprire ogni schermata, prova di apertura (`attendi`), componenti coperti (`copre`) |
| `scripts/qa/lingua-layout-controlli.mjs` | controlli nuovi: fuori schermo, pulsanti sovrapposti, parole spezzate, bersagli a 44 px, avviso di errore |
| `scripts/qa/lingua-raccolta.mjs` | raccolta delle stringhe nel DOM, estratta da `lingua.mjs` (che ora la importa) |
| `scripts/qa/vite-effimero.mjs` | build in cartella temporanea (rifiuta percorsi dentro il repo) e `vite preview` su porta libera, mai 5173/5181/5182 |
| `scripts/qa/sessione-finta.mjs` | plugin di build: GM, GM senza sessione, giocatore in sessione; nasce dall'harness di `docs/gm-dashboard/layout/harness` |
| `scripts/qa/gm/bestiario.json` | bestiario di prova (4 creature) |
| `scripts/qa/layout-schermate.mjs`, `lib.mjs` | agganci facoltativi (`apri` funzione, `attendi`, `prima`, opzioni del browser); `layout.mjs` e `scatti.mjs` non ne usano nessuno |
| `docs/audit/lingua-layout-noti.json`, `docs/QA-PLAYBOOK.md`, `package.json` | elenco noto, sezione «Lingua e layout in un comando», `qa:lingua-layout` |

**Conteggio dei casi** (requisito aggiunto dal coordinatore): ogni riga ha `n`, il numero di elementi (layout) o di punti dello schermo con quella stringa (lingua). Un caso in più fa uscire con 1 anche se la riga è già nota, senza eccezioni: nelle finestre a schede `n` è la somma di tutte le schede (un elemento fisso conta una volta per scheda).

**Cosa fa uscire con 1 oltre alle voci nuove o aumentate:** una schermata che non si apre; una scheda vuota o con l'avviso di errore (non si possono mettere in elenco nemmeno con `--aggiorna`); una finestra a schede in cui le schede non si trovano o non si cliccano; un errore del giro.

**Dove sta Playwright:** `QA_PLAYWRIGHT_DIR`, oppure `~/.pf2e-qa`. Lo scratchpad di questa sessione non resta: sul PC va installato una volta con `npm install --prefix "$HOME\.pf2e-qa" playwright@1.64.1` (non l'ho fatto io: è una cartella utente). Chromium è quello già in cache (`ms-playwright`).

**Scelta diversa dal brief:** il server è un `vite preview` della **build di produzione**, non il dev server. Col dev server ogni ricarica sono circa 1150 richieste e 6-20 s a schermata (circa un'ora il giro, stima); sull'anteprima la scheda si ricarica in circa 1,5 s e i CSS sono nell'ordine che va in deploy. `dist/` non viene toccata.

**Regole per non segnalare ciò che è voluto** (scritte nel codice con il motivo): contenuto che passa sotto un comando galleggiante e si libera scorrendo; piè di finestra incollato; pulsanti d'angolo sopra una carta cliccabile; nelle schermate che aprono un riquadro a comparsa del GM i controlli si fermano al riquadro; per la lingua, titoli dei manuali («Pathfinder …»), nomi delle creature nell'archivio e nel selettore delle evocazioni (dati Foundry), i nomi propri di divinità e pantheon **senza parole funzionali** (con and, of, the, e, di il nome è descrittivo e resta in elenco), le glosse «Italiano (English)» del Bigino del GM (stesso pattern dell'eccezione di #340, solo lì) e «For» da solo (Forza). `lingua-whitelist.json`, `lingua-regole.mjs` e le vecchie baseline non sono cambiate.

## Cosa cambia la build di produzione rispetto al dev server
Il comando prova la build, quindi **non vede ciò che esiste solo in sviluppo**:
- **Console:** `console.log`, `console.info`, `console.debug` e `debugger` sono tolti dal codice (`vite.config.ts`). `console.warn` e `console.error` restano, ma **non fanno fallire il comando**: finiscono solo in `console.log` nella cartella di lavoro.
- **React di produzione:** `<StrictMode>` è nel codice (`src/bootstrap.tsx`) ma in produzione non fa nulla; niente doppie esecuzioni e **niente avvisi di React** (chiavi doppie, `setState` durante il render). Per quelli c'è `npm run smoke:build -- --react-dev`.
- **Controlli di sviluppo spenti:** `devValidation` e `translationChecker` si caricano solo con `import.meta.env.DEV`.
- **Service worker bloccato:** niente cache PWA né avvisi di aggiornamento (in console resta l'errore di registrazione).
- **Errori:** si vedono solo le eccezioni non gestite (`pageerror`, riga `errore-pagina`) e l'avviso di errore a schermo (`errore-schermata`). Un errore catturato e scritto in console passa.
- Codice minificato e diviso in blocchi, CSS nell'ordine del deploy; i sei moduli cloud sono quelli finti.

## Interruzione e codice di uscita
Il codice parte da 1: **0 lo dice solo la fine del giro**. Con SIGINT (Ctrl+C), SIGTERM, SIGHUP o SIGBREAK il comando chiude Chromium e server ed esce con 130, 143, 129 o 149, senza toccare l'elenco noto. Provandolo è emerso un **falso verde**: `vite preview` ha un suo gestore su SIGTERM e sulla fine di stdin che fa `process.exit()` senza codice (uscita 0 a metà giro); ora il comando toglie quei gestori. Una chiusura forzata (`taskkill /F`, e su Windows un kill dall'esterno) non è intercettabile.

## Copertura
Rispetto alla tabella (c) di `INVENTARIO-COPERTURA.md` (PR #339):

| Lato | Erano senza controllo di layout | Ora in catalogo | Restano |
|---|---|---|---|
| GM | 17 | **17** | 0 |
| Giocatore | 100 | **89** | 11 |

- **Restano 9 componenti non montati da nessuna parte** (nessun `<Nome>` né apertura nel codice, candidati a codice morto): `BackgroundBoostModal`, `ClassSpecializationBrowser`, `HeritageSpellModal`, `KineticistImpulseBrowser`, `KineticistJunctionBrowser`, `MagicalItemsPanel`, `SkillOverlapBonusModal`, `StatsHeader`, `ZodiacSignModal`.
- **Restano 2 apribili ma non coperti:** `CustomMaterialGradePicker` (serve un materiale del pacchetto già applicato), `PlanChoiceModal` (serve una scelta di piano non risolvibile in riga).
- Dentro: tutte le schermate di `layout-schermate.mjs` con i modali di tutte le 28 classi (schede interne scorse una per una) e 8 finestre d'archetipo. `npm run qa:lingua-layout -- --elenco` dà la lista.
- `copre` è scritto a mano: la prova automatica (`attendi`) dice che la schermata si è aperta, non che ogni componente elencato sia a schermo.
- L'inventario di #339 legge solo `layout-schermate.mjs`: perché la riga «GM 0/17» si muova deve leggere anche `CATALOGO[].copre`.

## Difetti trovati (elenco noto, non corretti)
| Tipo | Alta | Media | Bassa | Righe |
|---|---|---|---|---|
| bersaglio-piccolo (solo 375, sotto 44 px) | 0 | 20 | 209 | 229 |
| lingua-sigla-inglese | 0 | 38 | 0 | 38 |
| lingua-inglese-funzionale | 0 | 6 | 18 | 24 |
| taglio | 5 | 0 | 3 | 8 |
| parola-spezzata | 0 | 3 | 3 | 6 |
| taglio-verticale | 0 | 5 | 0 | 5 |
| fuori-schermo | 2 | 0 | 0 | 2 |
| scorrimento-orizzontale | 2 | 0 | 0 | 2 |
| **Totale** | **9** | **72** | **233** | **314** |

La gravità è **assegnata dalla regola** del controllo, non a mano. Bersagli: sotto 24 px media, 24-43 bassa. Taglio: alta, ma **bassa** se i px nascosti in tutto sono meno di 6 o se a schermo c'è solo un'icona, senza lettere né cifre. Lingua: media (alta solo per i valori grezzi, nessuno trovato), bassa per i nomi di pantheon nella scelta della divinità (9 nomi descrittivi da tradurre, per esempio «Upion and Warrik», che la description italiana chiama già «Upion e Warrick»).

**Le righe alte:**
1. `pacchetto@375` (2 righe, 8 linguette): le linguette del Pacchetto personalizzato si leggono «Tale», «Reta», «Spec», «Back», «Inca», «Asce». **Visto a schermo.**
2. `gm-incontro-nuovo@375` (2 righe): la scelta della creatura arriva a 540 px e la pagina scorre di lato (misurato).
3. `gm-sessione-da-creare@375` (2 righe): «Sei un giocatore? Partecipa alla sessione» arriva a 546 px, scorrimento di lato (misurato).
4. `incantesimi-focalizzazione@1440` e `incantesimi-innati@1440` (2 righe, 4 casi): la colonna Area è tagliata («emanazione di 18 m»: 112 px in 80) (misurato).
5. `gm-editor@375`: «Aggiungi danno secondario o effetto» tagliato di 16 px (misurato).

Ora **bassa** (era alta): in `gm-condizione`, `gm-oggetto-nuovo` e `home-pacchetto` a 375 la «×» di chiusura esce di 2-4 px; gli stessi pulsanti restano però fra i bersagli medi, 20-23 px di larghezza.

**Medie degne di nota:** «Sopravvivenza» spezzata nelle abilità a 375; «junction» (parola inglese a schermo in italiano, vista dal controllo delle parole spezzate in `impulsi-tiri-a-parte@1440`, non da quello di lingua); «XP» nella Difficoltà e nel Cheat sheet del GM; sigle CHA, DEX, WIS nella finestra delle abilità bonus di INT; «Prodigious Will» in un suggerimento; «Psi Cantrips:» nell'archetipo Psichico.

## Comandi eseguiti (con risultato)
| Comando | Risultato |
|---|---|
| `qa:lingua-layout -- --aggiorna` (giro A) | uscita 0, 296 aperture, 0 non aperte, 1452 s |
| `qa:lingua-layout` (giro B, verifica) | uscita 0, 338 righe, 0 nuove/aumentate/risolte/ridotte, 1479 s |
| `--aggiorna --solo <33 schermate a schede>` dopo la revisione | uscita 0, 66 aperture, nessuna scheda mancata |
| `npm run qa:lingua-layout -- --out …` senza `QA_PLAYWRIGHT_DIR`, Playwright in `~/.pf2e-qa` di una home finta (giro C) | **uscita 0**, 296 aperture, 338 righe, nessuna differenza, 1432 s; provati `preqa` (dati rigenerati), argomenti dopo `--` e ripiego su `~/.pf2e-qa` |
| **Prova sovrapposizioni** (il controllo non è spento dalle eccezioni): `QA_CSS_EXTRA` con margine negativo fra i pulsanti degli incantesimi, `--senza-build` | uscita 1: `pulsanti-sovrapposti` a 1440 e `fuori-schermo` a 375 |
| **Prova B700:** tolte le righe del fix in `mobile-character-sheet.css`, `--solo incantesimi-pulsanti` | **uscita 1**: 3 righe nuove `parola-spezzata` («Aggiungi», «Tradizione», «Preparazione»); screenshot uguale al sintomo del registro |
| CSS ripristinato, stesse schermate degli incantesimi e altre | uscita 0 |
| **Prova «un caso in più»:** aggiunte per un momento una seconda copia del riassunto «Banale · 20 XP» e di «Reimposta round», `--solo gm-combattimento` | **uscita 1** con **0 nuove e 2 aumentate**: lingua `n=1→2`, bersaglio `n=1→2` |
| Codice ripristinato (`git diff -- src` vuoto), `--solo gm-combattimento` | uscita 0 |
| test:guardie: esito | verde, 197 s (63 file della corsa principale, 9 audit, 1 isolato) |
| `check:delegato --base origin/lavoro/migliorie-6 --allow "scripts/qa/**,docs/**,package.json"` | VERDE: area, residui, `tsc -b` 0 errori, fixture QA |

La prima prova B700 con soli due pulsanti **non** diventava rossa: il bug storico era la riga a tre colonne, e la schermata `incantesimi-pulsanti` ora ha tutti e tre i pulsanti. Anche il primo tentativo della seconda prova (un quarto filtro dei tiri) non valeva: il pulsante in più allargava le pillole oltre i 44 px.

## Checklist
1. Test rosso prima del fix: n.a., nessun fix al codice dell'app; il rosso è provato sul comando (sopra).
2. Stringhe nelle due lingue: n.a., nessuna stringa dell'app.
3. Nomi inglesi nell'interfaccia: n.a. (il comando li rileva, non li corregge).
4. Slug e `_id`: n.a.; le fixture derivate usano `_id` di talenti esistenti.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati: n.a.
8. Desktop e mobile: sì, ogni schermata gira alle due larghezze (3 esistono solo su mobile, 1 è la barra del GM).
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, numeri presi dai giri; la copertura è calcolata dal catalogo.
11. Regola dal manuale: n.a.
12. Advisor: sì (vedi sotto).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: sì, `test:guardie` verde; nessun file di `src/` cambiato.
15. Tutte le strade dello stesso dato: sì per i file condivisi modificati (`lingua.mjs`, `layout.mjs`, `scatti.mjs` leggono `layout-schermate.mjs`/`lib.mjs`): vedi «Non verificato».
16. Collisioni e doppioni: il catalogo rifiuta nomi doppi; memoria di prova ripristinata a ogni schermata.

## Test visti rossi prima del fix
Nessun fix al codice dell'app, quindi nessun test nuovo di Vitest. Il rosso del comando è quello delle due prove: B700 reintrodotto e un caso in più.

## Misure CSS
Nessun CSS toccato nel diff consegnato (la modifica per la prova B700 è stata annullata prima del commit).

## Da ricontrollare nel browser
- Pacchetto personalizzato a 375: le linguette (riga alta 1).
- GM a 375: «Nuovo incontro» e pagina Sessione senza sessione attiva (righe alte 2 e 3).
- Incantesimi di focalizzazione e innati a 1440: colonna Area.

## Non verificato / limiti
- Uno stato per schermata, con dati fissi: non percorre flussi e non copre ogni combinazione di personaggio.
- Bersagli: conta l'area allargata con `::before`/`::after` e il `label`; un contenitore cliccabile che non è un `label` non conta, quindi qualche casella piccola può essere un falso positivo (per esempio le 89 caselle delle rune in `arma-opzioni`/`armatura-opzioni`).
- Tagli: solo contenitori con `overflow` nascosto. Non controlla contrasto, testo piccolo né puntini di sospensione (non richiesti).
- Lingua: vede solo ciò che le regole di `lingua-regole.mjs` riconoscono (una parola inglese isolata fuori elenco passa: «junction»).
- Le finestre d'archetipo di Discepolo del Drago, Signore delle Bestie e Fantasma non hanno schede; per le altre 33 finestre a schede il comando richiede di trovarne almeno 2.
- Un aggiornamento dei dati Foundry o delle fixture cambia i conteggi: si rivede l'elenco con `--aggiorna --solo`.
- Servono i Google Fonts dalla rete (se mancano il riassunto avvisa). Solo Chromium headless, solo 1440 e 375, niente telefono vero; service worker bloccato, quindi gli avvisi PWA non si vedono.
- Vecchi script dopo le modifiche ai file condivisi: `lingua.mjs --solo home,difesa` uscita 0; `layout.mjs --solo home,difesa,riposo --vp mobile --senza-baseline` 3 schermate, 0 errori; di `scatti.mjs` provato solo il caricamento (messaggio d'uso), non un giro di scatti.

## Advisor
Due consultazioni. La prima, prima di scrivere codice: ha imposto la verifica che un controllo vedesse davvero il bug della prova, il controllo di allineamento del finto cloud, il promemoria di accesso distinto fra giocatore e GM, la prova di apertura obbligatoria e i due giri identici. La seconda, a lavoro committato: ha chiesto la prova che il controllo delle sovrapposizioni possa ancora scattare (dopo le eccezioni l'elenco non ne ha nessuna), di rendere rosse le schede sparite, di togliere l'eccezione al conteggio nelle finestre a schede, di non cancellare la cartella di `--out` e di lanciare il comando da `npm`. Tutto fatto; la prova da `npm` ha scoperto che le istruzioni d'installazione di Playwright (`npm init` in `.pf2e-qa`) non funzionavano, ora corrette. Lo stesso giro sulle schede ha mostrato una scheda spenta dall'app (Guerriero, «Flessibilità») che prima veniva saltata in silenzio per un clic fallito.

## Dopo la revisione del coordinatore (3 basse)
1. **Gravità del taglio:** le 3 righe della «×» da alta a bassa; le altre 5 righe di taglio restano alte.
2. **Falsi positivi di lingua:** escluse le glosse del Bigino, i nomi delle divinità e i nomi delle creature nel selettore delle evocazioni: **tolte 42 righe** (18, 18 e 6), nessuna nuova; le righe «XP» del Bigino restano.
3. **Build di produzione e interruzione:** le due sezioni sopra e in `QA-PLAYBOOK.md`; aggiunti i gestori dei segnali.

**Schermate rifatte** (le due larghezze, 20 aperture, `--aggiorna` e poi verifica: uscita 0, 0 nuove, aumentate, risolte o ridotte): `gm-condizione`, `gm-oggetto-nuovo`, `home-pacchetto`, `gm-editor`, `pacchetto`, `incantesimi-focalizzazione`, `incantesimi-innati` (tutte le righe di taglio), `gm-cheatsheet`, `divinita`, `evocazione-scegli` (le righe tolte). Erano le sole schermate con righe di quei tipi o con quei selettori. **Giro completo non rifatto** (richiesta del coordinatore); non rifatti nemmeno `test:guardie` e `check:delegato`: da allora sono cambiati solo `scripts/qa/lingua-layout.mjs`, `layout-controlli.mjs` (due campi in più nelle segnalazioni, che `layout.mjs` non legge), l'elenco noto e la documentazione.

**Ricontrollo (1 bassa):** l'esenzione di `span.deity-name` del punto 2 era troppo larga: copriva anche i pantheon descrittivi, che sono difetti veri. Ora esenta solo i nomi senza parole funzionali; le **18 righe sono tornate, tutte basse** (stesse chiavi di prima). Con le regole di lingua di oggi l'esenzione conta solo per un nome proprio che contenga una sigla riconosciuta: nell'elenco attuale non nasconde nessuna riga. Rifatta la sola schermata `divinita` alle due larghezze: `--aggiorna` (18 righe aggiunte, nessuna tolta o cambiata) e verifica, uscita 0.

**Prove dell'interruzione** (segnale emesso dentro il processo a metà giro, `--senza-build`; su Windows la shell non può mandare un SIGINT vero a un altro processo):
| Caso | Uscita | Processi e porte rimasti |
|---|---|---|
| SIGINT | 130 | 0 |
| SIGTERM (prima della correzione: **0**) | 143 | 0 |
| `process.exit()` estraneo | 1 | 0 |
| fine di stdin (prima la ascoltava Vite) | ignorata, il giro finisce: 0 | 0 |

## Seguiti (non fatti, fuori ambito)
- Far leggere `CATALOGO[].copre` allo script dell'inventario (#339).
- Elenco personaggi: «1 personaggi salvati» (singolare sbagliato), visto in uno screenshot; nessun controllo lo segnala.
- I 9 componenti non montati: da togliere o da ricollegare.

## Lezioni
- Lezione nuova: docs/lezioni/qa-browser-5.md — Playwright con `route` spegne la cache HTTP: col dev server ogni ricarica ri-scarica tutto (6-20 s a schermata); per giri lunghi usare `vite preview` di una build in cartella temporanea e bloccare la rete con `--host-resolver-rules`.
- Candidato strumento: nessuno oltre a quello consegnato.
