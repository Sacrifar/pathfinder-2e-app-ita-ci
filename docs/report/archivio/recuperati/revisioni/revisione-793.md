# Revisione della PR #793 (L0 misura del banco di certificazione)

Ramo `claude/cert-l0`, punta `d1659ecb2`, diff contro `git merge-base origin/claude/cert-l0 origin/lavoro/migliorie-6` (`6dad6d0b1`), 8 file.
Revisione in sola lettura, nessun commit. Gravità secondo la scala di `docs/QA-PLAYBOOK.md`. Prove fatte su un worktree temporaneo della
punta (nello scratchpad, poi rimosso), con `npm run generate:pf2e-data` e test singoli a `maxForks` 1-2.

## Esito

**Non accettabile così, ma la correzione è piccola:** un solo rilievo alto (A1, una guardia della suite principale diventa rossa).
Il resto regge: la configurazione non tocca `npm test`, la CI né gli altri config; i numeri del report sono coerenti con quello che il
codice misura; la proposta di 6 parti tiene, con le riserve sotto. Il Ladro che perde Natura dipende dal **copione**, non dall'app
(scenario riprodotto, §4); resta un piccolo difetto di interfaccia dell'app, segnalato come B3.

## Rilievi

| # | Gravità | File | Rilievo |
|---|---|---|---|
| A1 | alta | `src/certificazione/misura/costruzione.ts` | **Fa diventare rossa `src/utils/rawFeatsReads.audit.test.ts`**, che sta nella suite principale e nella CI: «certificazione/misura/costruzione.ts (3 letture, es. riga 136: `getOwnedFeatIds(character.feats)`)». Il file non è un `*.test.ts`, quindi le scansioni di `src/` lo leggono. Il delegato non ha lanciato `test:guardie`: lo dichiara tra le cose non verificate, ma DELEGA lo chiede prima della PR. Correzione proposta: aggiungere `certificazione` a `SKIP_DIRS` di quella guardia, con lo stesso motivo di `utils/__fixtures__` (codice che costruisce personaggi di prova). Meglio che segnare a mano tre `// feats-grezzo`, perché i lotti L1-L11 aggiungeranno altri aiuti in quella cartella. Le altre guardie che scandiscono `src/` provate sulla punta sono verdi: `importCycles`, `featIdDetectors`, `jsxEnglishCallsScan`, `italianLiteralPropsScan`, `glossarioVietati`, `storageWritesScan`. Prima della PR va lanciato `test:guardie` intero |
| M1 | media | `src/certificazione/misuraScheda.cert.test.ts` | Stato globale lasciato nel worker. Con `isolate: false` (config del banco) restano dopo il file: `window.matchMedia` all'ultima larghezza (375, quindi telefono), `Element.prototype.scrollIntoView` e `scrollTo` sostituiti, `IS_REACT_ACT_ENVIRONMENT` e i `vi.mock` di `pwaUpdates` e `dice-box`. Oggi gli altri file del banco non montano niente, quindi non si rompe nulla. Ma L9/L10 monteranno la scheda in altri file dello stesso worker, e una scheda a 1440 verrebbe disegnata a 375 senza errori. Da sistemare quando si estrae il montaggio: ripristino in `afterAll`, o `matchMedia` impostato nell'aiuto a ogni montaggio. Da scriverlo come regola nel progetto per L9 |
| M2 | media | `costruzione.ts` (`elencoOfferto`) | Per i posti di classe il copione offre solo i talenti col tratto della classe. `FeatBrowser` (righe 336-340) offre anche **tutti i talenti d'archetipo** (`\|\| isArchetypeFeat(f)`). Effetti: 1) «elenco offerto (class)» si misura su un elenco molto più corto di quello reale (centinaia di talenti d'archetipo in più, ognuno con `checkPrerequisites`). Il tempo del posto di classe è sottostimato, ma sul totale pesa poco (gli elenchi sono una frazione dei 7-9 s); 2) il personaggio misurato non prende mai dedizioni nei posti di classe, a parte quella gratuita dell'Eldritch Trickster: le build più pesanti (dedizioni lunghe, compagni) non sono misurate. Il report lo ammette in parte («talenti presi in ordine di nome»), ma non dice che il criterio di classe esclude gli archetipi. Va aggiunto a «Cosa NON è verificato»; L3 lo risolve estraendo il criterio vero |
| B1 | bassa | `misura.cert.test.ts` (togli e rimetti) | Toglie la voce del talento con un `filter` sull'oggetto e la rimette in coda, senza passare dalla rimozione dell'app. Restano le voci concesse (`grantedBy`) e le scelte collegate. Come misura del costo va bene; come proprietà è più debole di quella del §2.5 (può nascondere difetti della rimozione vera). Il file lo dice in generale («replica alla buona»), ma il report presenta «togli e rimetti» tra le proprietà che tornano, senza questa riserva |
| B2 | bassa | `docs/report/cert-l0.md`, `progetto-banco.md` §2.8 | Proposta di 6 parti: il conto (41-47 personaggi × 37-42 s = 25-33 min di CPU, × 1,6 sul runner = 40-53 min, quindi 7-9 min a parte) torna, ma: a) il fattore 1,6 viene da un solo file (`levelRoundTrip`) su commit diversi; b) mancano il costo fisso di ogni parte (installazione, `generate:pf2e-data`, primo montaggio da 5,7 s) e la memoria di circa 80 montaggi happy-dom × 7-8 personaggi in un processo solo (non misurata: un `unmount` per montaggio, nessuna misura dell'heap); c) dal 2026-11-22 la CI si lancia solo a mano (`workflow_dispatch`): «a ogni PR» va letto come «al lancio del coordinatore», che è lo stesso requisito già scritto in AGENTS. Niente di tutto questo fa saltare le 6 parti, ma la frase va riformulata come stima, da verificare alla prima corsa in CI |
| B3 | bassa (app, preesistente) | `src/utils/featurePlanChoices.ts:195-199` | Le caselle «Scelta N» dell'addestramento iniziale scrivono `manual[index] = value` e poi fanno `manual.filter(Boolean)`. Se si riempie una casella con una casella vuota prima di lei, il valore si compatta e finisce nella prima casella vuota. Esempio: con 6 scelte fatte, «Scelta 8» = Natura compare in «Scelta 7». Nessun dato si perde (la casella si vede piena), ma la riga scelta dal giocatore non è quella in cui il valore compare. Fuori da questa PR: da registrare in BUG-REGISTRO se si vuole correggere |
| C1 | cosmetica | `costruzione.ts` | `elencoOfferto` filtra i talenti di discendenza solo con il tratto `human`: va bene per Umano, ma è scritto fisso e non dipende dal personaggio. Una nota nel commento basta |

## 1. Configurazione e script

- `vitest.config.ts`: aggiunge solo `src/**/*.cert.test.{ts,tsx}` a `exclude`. Le shard della CI (`npx vitest run --shard`), la nightly,
  `test:shuffle` (conta i file con `vitest list`, quindi segue la stessa esclusione) e `test:guardie` non cambiano. Il glob non prende
  i test della PR 792 in `src/certificazione` (`*.test.ts` senza `.cert`), che restano nella suite principale.
- `vitest.cert.config.ts`: stessi plugin e stesso `setupFiles` della suite principale (`src/testSetup.ts`), `isolate: false`,
  `unstubGlobals: true`, stessi fork (core-1, massimo 6). Include solo `src/certificazione/**/*.cert.test.*`. Ambiente predefinito
  node, la scheda va in happy-dom con il commento in testa al file. Non tocca isolated, audit né emulator. I timeout di 30 minuti e
  5 minuti sono larghi ma motivati.
- `package.json`: `pretest:cert` genera i dati come `pretest`/`pretest:guardie`. Coerente.
- `audit-out/`, dove scrive il JSON, è nel `.gitignore`.

## 2. Il test costruisce come la UI?

- `salva` è la stessa sequenza di `handleCharacterUpdate` (`CharacterSheetPage.tsx:144-146`: riconcilia le dedizioni, ricalcola, slot).
  Al posto di `upsertCharacter` c'è un `JSON.stringify`: va bene per i tempi, la scrittura nello storage è sincrona e costa circa quella.
- Talenti con `applyFeatSelection` e posti presi da `buildLevelSections` cliccando le righe vuote. Scelte con le caselle del piano
  (`getFeaturePlanChoices`/`getFeatPlanChoices`, il loro `select`). Ascendenza, background e classe con `characterSelections`, apertura
  con `prepareStoredCharacter`: sono le funzioni dell'app.
- Scorciatoie (il file le dichiara): aumenti e incrementi di abilità scritti direttamente nei campi, abilità iniziali scritte in
  `skills` e `manualSkillTraining` (la finestra fa un conto più ricco: esclude abilità di classe, background e specializzazione), incantesimi del
  Bardo aggiunti a `knownSpells`, elenco dei talenti copiato a mano (M2). Per una **misura** non falsano l'ordine di grandezza.
  Possono nascondere difetti, ed è per questo che L1-L3 vanno fatti prima del banco vero.
- Stato condiviso: `Cronometro` ed `esito` sono per file o per classe; i test dello stesso `describe` dipendono da `costruito` del
  primo `it` (se la costruzione fallisce, gli altri cadono con un errore poco chiaro: accettabile per una misura). Lo stato globale
  della scheda è in M1.

## 3. Numeri

Le voci del report corrispondono a quello che il codice cronometra (`fase(...)` per i totali, `crono.misura` per le operazioni).
Il totale a personaggio torna (7-9 + 9-12 + 2-3 + 3-4 = 21-28 s). La stima della scheda montata: 80 montaggi × una media fra 72 e 384 ms,
quindi circa 15 s. Plausibile, ma interpolata da due soli livelli. Il tempo del montaggio esclude correttamente l'attesa di conferma
di 200 ms (`assesta` restituisce l'istante dell'ultimo cambiamento). Riserve sulla proposta in B2.

## 4. Il Ladro che perde Natura: copione, non app

Riprodotto sulla punta con un test usa e getta (nello scratchpad, non nel ramo), giocando le azioni del 1° livello nei due ordini.

- **Ordine originale:** il copione riempie le caselle vuote in ordine: `class-training-6` = Intimidazione, `-7` = Natura, `-8` = Occultismo, `-9` = Esibizione.
  Risultato: 10 scelte, Natura addestrata.
- **Ordine permutato:** arriva prima `class-training-7` = Natura, quando le scelte sono solo 6. `manual[7] = 'Nature'` lascia un buco e
  `filter(Boolean)` lo compatta: Natura finisce in **posizione 6** (in «Scelta 7»). Poi arriva `class-training-6` = Intimidazione,
  che **sovrascrive la casella 6, già piena con Natura**: Natura torna non addestrata.

Il difetto è del copione: l'azione registrata dice «casella numero 6», e rigiocata in un altro ordine finisce su una casella che non è più
vuota. Nell'app il giocatore vedrebbe «Scelta 7» già piena con Natura e non la sostituirebbe senza volerlo. Per il banco: `chiaveCasella`
per le caselle `class-training-*` deve essere il valore, oppure `applica` deve rifiutare una casella già piena con un altro valore o
riempire la prima vuota. Il comportamento di compattazione dell'app è B3. Il delegato aveva detto «probabile effetto del mio copione»:
confermato.

## Comandi eseguiti

| Comando (worktree temporaneo della punta) | Risultato |
|---|---|
| `npm run generate:pf2e-data` | ok |
| `npx vitest run` sulle 7 guardie elencate in A1, `maxForks=2` | 6 verdi, **`rawFeatsReads.audit.test.ts` rossa** su `costruzione.ts` |
| `npx vitest run --config vitest.cert.config.ts` sul test usa e getta del Ladro, `maxForks=1` | scenario del §4 riprodotto |

## Non verificato

- `test:guardie` intero, suite completa, `tsc -b`, lint, `misura.cert` e `misuraScheda.cert` non rilanciati (i tempi non sono stati
  rimisurati: ho controllato solo che i conti tornino con il codice).
- Il conteggio dei talenti d'archetipo offerti in un posto di classe (M2) non è stato misurato: dico solo che esistono e che il copione li esclude.
