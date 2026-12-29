# Seguiti: lotti STRUMENTI S3 e S4

Base `e7e8a1ef0`, ramo `claude/seguiti-strumenti`. Nessun file dell'app cambiato, niente push.

## Esito

Fatti S3.1-S3.9, S3.11, S4.2-S4.4 e S4.6-S4.9. S3.10 era già risolto. Fuori per brief: S3.12, S4.1, S4.5, S4.10.

Nessuna prova più severa ha trovato difetti nuovi dell'app. Le due differenze rimaste nel giro 20-1 sono giuste e dichiarate una per una (sotto, S3.11).

## File e comportamento

### Prove dell'app (S3)

| voce | prima | adesso |
|---|---|---|
| S3.1 | il finto accettava un dono del GM di qualunque forma | l'oggetto è una mappa; l'effetto ha solo `effectId`, `rank` e `choices`, coi limiti delle regole |
| S3.2 | `runTransaction` ignorava `maxAttempts` | riprova solo dopo errori passeggeri, fino a `maxAttempts` (5 se non detto), senza le pause dell'SDK |
| S3.3 | `orderBy` ignorato | ordina davvero e lascia fuori i documenti senza quel campo; un vincolo sconosciuto ferma la prova |
| S3.4 | `riapri()` lasciava «in invio» i tiri della pagina di prima | li dimentica, come una pagina ricaricata |
| S3.5 | `writtenAtoms` vedeva solo gli atomi scritti sul posto | segue variabili, `concat`, `push`, `Set.add` e parametri, anche da un file all'altro |
| S3.6 | due prove su sette dipendevano dall'ordine | cinque prove valide in ogni ordine, con gli stessi controlli |
| S3.7 | attesa fissa di 80 ms per il popstate | aspetta che la cronologia sia ferma; due casi in più col popstate a 150 ms |
| S3.8 | il commento di `testSetup.ts` diceva che `src/data` non viene mai rivalutato | commento corretto e guardia sulla strada che lo fa rivalutare |
| S3.9 | 13 forme di battaglia date per «LACUNA VERA» | gestite, con le prove che lo dimostrano |
| S3.11 | confronto 20-1-20 dipendente dall'ordine | confronto per contenuto (`src/audit/sweepLib.ts`) |

- **S3.2, guasto nuovo.** `scrive-e-cade`: il server scrive, la risposta si perde e la rete manca anche ai tentativi dopo. Con `scrive-e-tace` ora riprova l'SDK, quindi «i danni in volo…» usa quello nuovo.
- **S3.3, dati di prova.** L'app legge membri, tiri e doni con `orderBy('createdAt')`. Le prove che li seminavano senza data usano `rete.crea`, che la mette. Il finto non è stato ammorbidito.
- **S3.8.** 29 moduli di `src/data` su 161, `pf2e-loader` compreso, si rivalutano perché `utils/customPack.ts` importa `services/firestoreArrays.ts`. Non ho cambiato cosa si azzera: sposterebbe la cache di tutta la suite, che qui non posso lanciare.
- **S3.10.** Non ho cambiato niente. La causa (un import rimasto a metà nel file precedente) è descritta in `docs/report/nightly-rossi.md`, «Correttivo 2», e corretta da `a283e227f` il 18 dicembre. I tre timeout registrati sono tutti precedenti.
- **S3.11.** L'ordine non conta. Un talento perso, aggiunto, ripetuto o con una scelta diversa resta visibile. `choices` senza `choiceMap` passa solo se la mappa che arriva contiene proprio quelle scelte. Una mappa che sparisce è una differenza.
  - I sette background con Additional Lore, Bloodrager e Way of the Spellshot: nessuna differenza.
  - Restano due differenze al 1° livello, dichiarate in `src/audit/sweep.known.ts` col motivo: a Cleric / Battle Creed manca Reactive Strike (concesso al 9°), a Order Explorer / Druid / Human manca Animal Companion (concesso al 2°).
  - Ogni voce vale per quel caso e per quella riga esatta. Lo stesso talento perso in un altro caso, un talento in più o una differenza al ritorno al 20° restano rilievi. Una voce che non si verifica più è un rilievo anche lei.
  - **Le scelte tornano** (`src/audit/sweepScelte.audit.test.ts`): il personaggio scende al 1°, è salvato e riaperto, poi risale al 20°. Il compagno resta cavallo selvaggio, Wrecker, Medio, con il suo nome: queste scelte stanno in `druidCompanion`, non nella voce che sparisce. Per ogni ordine, quello scelto con Order Explorer resta e concede lo stesso talento. Nel Battle Creed, Reactive Strike torna una volta sola e la Dedizione tiene Atletica.

### Script, tipi, documenti (S4)

- **S4.2.** `src/audit` non è più escluso da `tsconfig.json`, quindi lo controllano `tsc -b`, la CI e `npm run build`. Corretti sei errori in cinque file. In `general.audit.test.ts` il campo `savingThrows` non esiste: quel resoconto scriveva sempre vuoto, ora riporta i tiri salvezza.
- **S4.3.** `check:delegato` è rosso se un file ha avvisi di lint in più rispetto alla base, anche se rinominato.
- **S4.4.** Con `--cert` lancia le `*.cert.test.ts` cambiate, in un processo solo. Senza, le elenca come saltate. Le `*.emulator.test.ts` le elenca e basta.
- **S4.6.** `costi.json` rigenerato con `costi.mjs` dall'`esito.json` verde del run 52177761905: 219 costi, stesse chiavi. `numeri-difetti` 45 → 64, `scheda-difetti` 63 → 95, `rimozione-difetti` 137 → 86.
- **S4.7, S4.8.** `print-pdf.mjs`: `stampa-molte-righe-L5` è fra i PG con incantesimi; `PRINT_LANG=en` cerca i titoli in inglese; di un titolo accorciato con «…» cerca i primi 20 caratteri.
- **S4.9.** `gm-elimina-sessione.md` dice che l'emulatore gira in CI.
- `DELEGA.md` e `MAPPA-APP.md` descrivono i controlli nuovi di `check:delegato`.

Altri lettori controllati: i 16 file di prova che usano il Firestore finto, chi usa `riapri()`, chi legge `KNOWN_RANGE_RULES`, chi importa i file di `src/audit` corretti.

## Comandi eseguiti

| comando | risultato |
|---|---|
| i 10 file di prova toccati dell'app, più `SpellsPanel.innateSummon`, `maxForks=2` | 539 su 539 |
| `situationalRowNames.test.ts` | 37 su 37 |
| `MinionEffects.windows.dom.test.tsx` | 22 su 22 |
| altri file che usano il Firestore finto (16 file) | 800 verdi e 2 rosse, corrette e rilanciate |
| `sweepLib.audit.test.ts` e `rangeRules.audit.test.ts` | 26 su 26 |
| `general.audit.test.ts` e `compagni.audit.test.ts` | 13 su 13 |
| `backgroundHeritage.audit.test.ts` (parte 1, a campione) e `testoItLib.audit.test.ts` | 73 su 73 |
| `sweep.audit.test.ts` con `SWEEP_ONLY`, 18 casi | 2 differenze, quelle di S3.11 |
| `sweepScelte.audit.test.ts` e `sweepLib.audit.test.ts`, dopo le dichiarazioni | 26 su 26 |
| `sweep.audit.test.ts` con `SWEEP_ONLY`, 5 casi, dopo le dichiarazioni | 0 rilievi, 2 differenze dichiarate |
| `npx tsc -b` ed eslint su `src/audit/sweep*.ts`, dopo le dichiarazioni | 0 errori, 0 avvisi |
| `tsc` su `src/audit` | 0 errori |
| `node --test scripts/giro-banco/*.test.mjs` | 167 su 167 |
| `print-pdf.mjs`, `PRINT_MODE=route`, italiano e inglese | 9 PG su 9 in ogni lingua |
| `check:delegato` con un file sonda che ha un avviso di lint | rosso sull'avviso nuovo, come voluto; sonda tolta |
| `check:delegato -- --base e7e8a1ef0`, senza `--audit` | tutto verde tranne un errore di tipo in una prova nuova (`SessionQueue.doni`), poi corretto |
| `npx tsc -b`, eslint e `SessionQueue.doni.dom.test.tsx` dopo quella correzione | 0 errori, 0 avvisi, 18 su 18; `check:delegato` intero non ripetuto |

test:guardie: esito **non lanciato**. Sul PC giravano i vitest di altre sessioni, e le guardie non vanno insieme ad altri comandi pesanti.

## Checklist

1. Test rosso prima del fix: sì, elenco sotto.
2. Stringhe in due lingue: n.a., nessun testo dell'app.
3. Nomi inglesi nell'interfaccia: n.a.
4. Slug e `_id`: n.a., nessun rilevatore toccato.
5. Livello: sì per S3.11, che confronta 20, 1 e di nuovo 20.
6. Righe inerti: n.a.
7. Dati calcolati non salvati: n.a.
8. Desktop e mobile: n.a.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, numeri presi dai log di questa consegna.
11. Regola dal manuale: n.a.
12. Giro di critica: sì. Ha tolto una spiegazione sbagliata di S3.10 e aggiunto il guasto `scrive-e-cade`.
13. Estensione: sì, le 13 forme di S3.9 sono provate una per una da `battleFormRange.test.ts`.
14. Test di tutta l'area: sì, i file che usano gli strumenti cambiati.
15. Tutte le strade del dato: sì, vedi «Altri lettori controllati».
16. Collisioni: n.a.

## Test visti rossi prima del fix

- `firestoreFintoTestUtils.test.ts` sul finto vecchio: 9 rosse su 52 (forma dei doni, tentativi, ordine).
- **`maxAttempts`, la prova che prima l'errore passava.** Tolto in memoria `{ maxAttempts: 1 }` da `gmSession.ts`: col finto vecchio 5 verdi su 5, col nuovo 3 rosse. Il file dell'app non è stato toccato.
- `SessionQueue.doni.dom.test.tsx` › «la coda dei tiri dopo una ricarica»: rossa senza il nuovo passaggio di `riapri()`.
- `situationalRowNames.test.ts`: 12 casi nuovi rossi con la funzione vecchia.
- `MinionEffects.windows.dom.test.tsx`: 2 rosse coi casi a 150 ms e l'attesa vecchia.
- `unstubGlobalsRule.test.ts`: rossa in ordine mescolato prima, verde coi semi 90210, 1 e 42 adesso.
- S4.7: lo script vecchio su `stampa-molte-righe-L5` dà KO («sezioni pagina 4, attese 3»), il nuovo ok.
- S4.2: sei errori di `tsc` prima, zero adesso.
- `sweepScelte.audit.test.ts` è verde sull'app di oggi. Diventa rossa se, in memoria, al 1° livello si butta `druidCompanion` o la scelta della Dedizione: una mutazione, una prova rossa.
- Mai viste rosse: `sweepLib.audit.test.ts` e le prove nuove di `delegateCheck.test.ts`, nate insieme alle funzioni che provano; la guardia di S3.8, che descrive lo stato attuale.

## Da ricontrollare nel browser

Niente: l'app non cambia.

## Non verificato

- `test:guardie`, suite completa, audit completi, build: da fare in CI. Il ramo tocca `src/testSetup.ts` (solo un commento) e `tsconfig.json`, che valgono per tutti.
- Il giro 20-1 completo: lanciati solo i 18 casi scelti dal filtro.
- `testoItHarness.ts`: cambia solo un tipo; l'audit del testo italiano non è stato rilanciato.
- L'audit dei background su tutte le fonti (`AUDIT_FULL=1`): lanciata la parte 1 a campione. Un background tolto lì è ora `''`, come in un personaggio nuovo, invece di `undefined`.
- `check:delegato --cert` su una prova del banco vera: provata solo la scelta dei file.
- `costi.json`: il guadagno si vede al prossimo giro del banco.
- `print-pdf.mjs` nella modalità predefinita (Ctrl+P).

## Decisioni richieste

Nessuna. Decise dal coordinatore il 28 dicembre:

1. **S3.8, da fare più avanti.** Spostare `services/firestoreArrays.ts`, che non usa Firebase, in `utils/`: sì, ma dopo l'unione dei lotti di Codex, per non creare conflitti. Lo chiederà il coordinatore. Con lo spostamento `src/data` non si rivaluta più fra una prova e l'altra: si aggiornano la guardia in `testResetModulesScan.test.ts` e il commento di `testSetup.ts`, e serve la suite in CI.
2. **S3.11.** Le due differenze si dichiarano, perché le scelte tornano.

## Correttivo dopo la CI (28 dicembre)

Il giro 52203267587 su `0f6579a98` ha dato cinque prove rosse in tre file, tutte su elenchi di file.

- **`storageWritesScan.test.ts`.** `testSetup.ts` toglie `pf2e-active-session` dal 22 novembre. Il rilevatore non lo vedeva: un commento `//` lì sopra conteneva `src/data/**`, letto come inizio di un commento a blocco. Il commento corretto per S3.8 non ha più quel testo. Eccezione per quel file, quella funzione e quella chiave, una volta sola; se non serve più, la prova diventa rossa.
- **`grantedFeatLevels.audit.test.ts`.** `audit/sweep.known.ts` è in `WRITER_FILES`, col motivo: descrive voci concesse, non ne scrive.
- **`elenchiNoti.audit.test.ts`.** `sweep.known.ts` è fra le esclusioni motivate di `scripts/obsidian/fonti.mjs`: sono differenze giuste, non difetti.

| comando | risultato |
|---|---|
| i tre file rossi, più le altre scansioni di `src` (25 file) | 619 su 619 |
| audit che leggono elenchi di file, più quelli del giro 20-1 (13 file) | 198 su 198 |
| `node --test scripts/giro-banco/inventario.test.mjs` | 2 su 2 |
| `npx tsc -b`, eslint sulle due prove cambiate | 0 errori, 0 avvisi |

## Correttivo dopo la revisione (28 dicembre)

Ogni voce ha una prova vista rossa prima della correzione.

- **Guardia dello storage.** Un `/*` dentro un commento `//` o dentro una stringa non apre più un commento a blocco. Prima nascondeva 55 righe di codice in 7 file (45 in `BiographyPanel.tsx`, per `'image/*'`), adesso nessuna, contate col lettore di TypeScript. Non sono emersi accessi veri nei file dell'app.
- **`check:delegato`.** La riga finale dice quante prove non sono state lanciate, per esempio `ESITO: VERDE, NON lanciate: 1 del banco e 1 dell’emulatore`. L'uscita resta 0. Provato con due prove sonda, poi tolte.
- **Scelte e mappa.** Una `choiceMap` che arriva con due scelte scambiate è una differenza.
- **Elenchi con la posizione.** `preparedSlots` e `lastPreparedSlots` si confrontano nell'ordine, a ogni profondità. Sono gli unici, fra i campi confrontati, in cui l'indice è uno slot. Gli altri restano senza ordine.
- **Firestore finto.** `scrive-e-cade` chiesto per una scrittura fuori da una transazione lancia un errore che lo dice. Vale anche per `appeso-altrove`, che aveva lo stesso buco.

| comando | risultato |
|---|---|
| prove nuove sul codice di prima | 9 rosse |
| guardie, `check:delegato`, Firestore finto e tre file che lo usano (11 file) | 411 su 411 |
| `sweepLib`, `sweepScelte`, `elenchiNoti`, `inventarioCopertura`, `obsidianEsporta` | 94 su 94 |
| `sweep.audit.test.ts` con `SWEEP_ONLY`, 124 casi | 0 rilievi, 2 differenze dichiarate |
| `npx tsc -b`, eslint sui file cambiati | 0 errori, 0 avvisi |

## Un solo lettore dei commenti (28 dicembre)

`src/utils/stripComments.testhelper.ts` toglie i commenti dal codice per le prove che cercano un testo nei sorgenti. `stripComments.scan.test.ts` lo confronta col parser di TypeScript su tutto `src` (dati Foundry esclusi, circa 4000 file): nessuna riga di codice nascosta, nessun commento rimasto. Lo usano le sette prove che avevano la vecchia espressione. Nessuna guardia segnala qualcosa nelle righe tornate visibili, quindi non è emerso alcun difetto dell'app.

| prova | righe di codice che non vedeva |
|---|---|
| `storageWritesScan` | nessuna: già corretta nel commit precedente, ora usa il lettore condiviso |
| `rawFeatsReads.audit` | 54 in 5 file |
| `animistBoundReadsScan` | 69 in 8 file |
| `testResetModulesScan` (legge le prove) | 218 in 37 file |
| `articoliSImpura` | 5 in 3 file |
| `variabiliCss`, solo `.ts` e `.tsx` | 69 in 8 file |
| `soglieMedia`, solo `.ts` e `.tsx` | 68 in 7 file |

- Nell'app quasi tutte stanno in `BiographyPanel.tsx` (46, dopo `'image/*'`); le altre in `App.tsx`, `creatureTextLoaders.ts`, `creatureTextSources.ts` e `pf2e-loader.ts`. Il resto è in `src/audit`.
- I conteggi superano i 55 di prima perché comprendono anche le righe nascoste solo in parte.
- `articoliSImpura` leggeva anche i commenti in coda a una riga di codice; ora no, perché non si vedono a schermo. `variabiliCss` e `soglieMedia` leggevano anche i commenti `//` del codice; nei CSS la regola non cambia.

| comando | risultato |
|---|---|
| casi nuovi con la vecchia espressione | 3 rossi (`/*` in un commento di riga, in una stringa, in un template); altri 2 rossi con la variante di `rawFeatsReads` |
| scansioni di `src` (29 file) | 381 su 381 |
| `importCycles`, `unstubGlobalsRule` | 14 su 14 |
| `elenchiNoti`, `inventarioCopertura`, `featSlugOnlyLib`, `rangeRulesLib` | 49 su 49 |
| `npx tsc -b`, eslint sui file cambiati | 0 errori, 0 avvisi |

**Resta aperto.** `src/audit/featSlugOnlyLib.ts` ha un lettore suo, diverso, usato da quattro audit sugli slug. Scambia per un commento la fine di un'espressione regolare come `/^image\//`: perde un pezzo di 16 righe in 11 file fuori dalle prove. `spellDamageLocalizeScan.test.ts` ne ha un altro e ne perde una, in `MyAllyOffersSection.tsx`. Non toccati.

## Lezione nuova

- Le prove di `scripts/giro-banco` leggono la punta del ramo: un commit fatto mentre girano ne fa fallire 42 con «Punta diversa dal piano». Aggiunta in `docs/LEZIONI-AGENTI.md`, su richiesta del coordinatore, alla riga che parla già di quelle prove.
- 26 file di prova con il lanciatore di dadi hanno un `localStorage` finto che risponde `'en'` a ogni chiave, quindi anche «c'è una sessione salvata». Finora non ha causato errori.
