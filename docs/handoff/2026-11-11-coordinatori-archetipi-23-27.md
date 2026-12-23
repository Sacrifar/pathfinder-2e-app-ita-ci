## 2026-11-11 (coordinatore archetipi 23 -> 24, fine budget)
- Coordinatore corrente: **Coordinatore archetipi 24 (ex riserva-205)**, local_796b35f4-b3b8-4619-9611-6aaecbe79c1b (fable/low). Stato completo: side-session-notes\local_230dc7ea-...\STATO-coordinatore-23.md.
- Regole utente del giorno: il coordinatore solo coordina (lavori su sessioni separate, niente subagenti in-sessione salvo pf2e-checker); Codex solo per disegnare icone, sostituzione nell'app a sonnet.
- Non committato (HEAD 004e9818): libreria Effetti + suggeriti per personaggio (effectSuggestions.ts), catalogo icone (src/icons, Icon.tsx, icons.css) e sostituzione emoji per aree: fatte B0, B2-B7; in corso B8 (riserva-208), B9/B10 (riserva-207), B11 (riserva-210); test instabile FeatBrowserUnmetPrereq (riserva-209); da fare B1 (i18n), ritocchi CSS, QA browser desktop+mobile, giro integrato.
- Baseline (prima delle icone, 2026-11-11): tsc/lint (0 errori, 124 warning)/validate:data/build ok; test:all 1 rosso order-dependent (FeatBrowserUnmetPrereq "Furious Focus, EN and IT", da solo verde), isolati 16/16.
- Prossimo passo: attendere i report, B1, QA, controlli, poi OK utente per commit per lotti. Mai `_e.mjs`.

## 2026-11-11 (coordinatore archetipi 24 -> 25, fine budget)
- Coordinatore corrente: **Coordinatore archetipi 25 (ex riserva-222)**, local_0cca05a4-f731-4245-bce6-805215311243 (fable/low). Stato completo: side-session-notes\local_230dc7ea-...\STATO-coordinatore-24.md (sezione "FINE BUDGET Coordinatore 24").
- Non committato (HEAD 004e9818), nessuna sessione sta scrivendo: libreria Effetti + suggeriti; catalogo icone SVG e sostituzione completa (aree B0-B11, C1-C6, i18n, ritocchi CSS, icone planner scelte dall'utente + 3 nuove di Codex); Esc globale (`useEscapeToClose`); fix dei QA24 e QA25 (modali di classe, pagine GM, difetti minori); test instabile FeatBrowserUnmetPrereq stabilizzato.
- Baseline: lint 0 errori / validate:data / build verdi alle 14:32 (prima degli ultimi fix e delle icone planner); test:all 1 rosso poi corretto (asserzione MobileCharacterSheet), isolati 16/16. Da rifare tutto sullo stato finale.
- Prossimo passo: giro di fix dei 7 LOW di QA25-B2.md, controlli integrati, QA di ricontrollo finale su build nuova (parte GM con login dell'utente nel browser integrato), decisioni aperte, poi OK utente per commit per lotti. Mai `_e.mjs`.

## 2026-11-11 sera (coordinatore archetipi 25 -> 26, fine budget)
- Coordinatore corrente: **Coordinatore archetipi 26 (ex riserva-232)**, local_fdd2618c-fb8b-4f4d-8c54-37d236600a63 (fable/low). Stato completo: side-session-notes\local_230dc7ea-...\STATO-coordinatore-25.md (sezione "FINE BUDGET Coordinatore 25").
- Non committato (HEAD 004e9818): come sopra, più fix QA25-B2/QA26/QA27/QA28 (LOW vari, Armatura Cromatica, tab mobile delle modali di classe, passo-dado Giunzione del Fuoco in `impulseDieStep.ts`, pagine GM e sessione: "Disconnetti" vs "Esci dalla sessione", ricollegamento dopo reload).
- In corso (unico scrittore): riserva-231 local_fc059d49-b439-4e00-b6ed-7ebf66508e1e = tiro di caricamento dei dadi 3D da non pubblicare alla sessione + mostri del GM nel cloud (modello `gmItemLibraryCloud`, migrazione dei locali; eventuali regole in `firestore.rules` scritte ma NON deployate: serve OK utente).
- Baseline: ultimo giro completo verde alle 16:38 (422 file, 4987 test, isolati 16/16, build), PRIMA dei fix tab Druido e sessione e del lavoro di 231: da rifare sullo stato finale.
- Decisioni utente: giocatore che si disconnette o fa logout resta in roster e iniziativa (voluto); rango predefinito degli effetti = rango base; Zaino in Pronto+Riposto corretto.
- Prossimo passo: report di 231, controlli integrati (pf2e-checker haiku), QA finale (GM a due browser su localhost:5651 con login dell'utente + Playwright), domande aperte all'utente, poi OK utente per commit per lotti. Mai `_e.mjs`.

## 2026-11-11 sera (coordinatore archetipi 26 -> 27, fine budget)
- Coordinatore corrente: **Coordinatore archetipi 27 (ex riserva-238)**, local_aa30092e-8444-43e7-bfc9-ebec7630bda5 (deve girare fable/low). Stato completo: side-session-notes\local_230dc7ea-...\STATO-coordinatore-26.md (sezione "FINE BUDGET Coordinatore 26").
- Non committato (HEAD 004e9818), nessuna sessione sta scrivendo: come sopra, più tiri pubblicati alla sessione solo a dadi fermi (`utils/rollPublishing.ts`), mostri GM nel cloud (`services/gmMonstersCloud.ts`), un solo "Disconnetti" (rimossa `exitSession`), rimozione del giocatore da parte del GM, etichette dei tiri nella lingua di chi guarda (`utils/rollLabel.ts`), iniziativa di gruppo per tipologia (`services/gmGroupInitiative.ts`), individuazione con iniziativa in Furtività (`services/gmStealthDetection.ts`), riga difese con CD Percezione anche per scollegati, `.name-edit-btn` a 1024px.
- `firestore.rules` (members: read del proprio doc + delete per il GM) DEPLOYATE con OK utente, non committate.
- Baseline: lint 0 errori/126 warning, validate:data, tsc, test:all 431 file/5087 test + isolati 27, build 17:55:24 (`index-qyjayM_A.js`): tutto verde sullo stato finale.
- In corso: QA29-A Playwright (riserva-236); QA29-C a due browser parziale (riserva-235 a budget finito), resto da dare alla riserva-237 (già rinominata, senza brief).
- Prossimo passo: completare il QA, un giro di fix (logout "Esci" del menu mobile senza conferma, overflow editor mostri a 375px, nome doppio nel registro), controlli, OK utente per commit per lotti. Mai `_e.mjs`.

## 2026-11-11 notte (coordinatore archetipi 27, commit a lotti)
- Coordinatore: **Coordinatore archetipi 27**, local_aa30092e-8444-43e7-bfc9-ebec7630bda5. QA29-32 chiusi, fix fatti. Commit a lotti sul branch integrazione/fix-classi (effetti, icone, GM/sessione, fix QA, docs) con OK utente; NIENTE push/PR/merge/deploy.
- Fuori dai commit: `_e.mjs`, `icon-preview/` (galleria scratch), `.claude/launch.json` (config locale preview-effetti).
- Prossimi passi: push/PR/merge/deploy con OK separati. Backlog: togliere `initiativeSkill` dai dati leggibili dal client del giocatore.

