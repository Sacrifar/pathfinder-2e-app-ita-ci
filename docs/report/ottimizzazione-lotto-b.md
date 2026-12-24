# Ottimizzazione, Lotto B: ricalcoli del piano scelte

Esito: chiuso. Cambio di livello nel piano scelte: da 7 a 2 chiamate a `recalculateCharacter` (PG L10 -> L11, fixture `G-cineta-scudi-frantumati-L12`, livello abbassato), risultati identici.

## File e comportamento
- `src/utils/planRecalc.ts` (nuovo): `recalculateForPlan(input)` memoizza (24 voci, LRU) i ricalcoli ipotetici del piano. Chiave = input uguale per struttura su tutti i campi TRANNE i derivati `hitPoints, skills, saves, abilityScores, speed, perception, weaponProficiencies` (campi che il ricalcolo ricostruisce da zero: cambiano da un livello all'altro ma il risultato per un dato (livello, talenti) è identico). Ogni altra modifica (talenti, equipaggiamento, scelte, spellcasting, toggle, livello dell'input) è un miss. La voce vale solo se non sono cambiate le librerie homebrew lette dal ricalcolo (`getCustomPackRevision` + `getCustomGearRevision`). `planCharacterAtLevel` = stessa regola di `characterAtLevel` passando dalla memo. `resetPlanRecalcMemo()` per i test (isolate:false). `sameData` spostato qui.
- `src/utils/featPlanChoices.ts`: il ricalcolo `baseline` e `characterAtLevel` passano da `recalculateForPlan`/`planCharacterAtLevel`; `buildSheetFacts` ora è lazy e calcolato una volta per livello (prima una volta per talento, anche se non serviva: era ~38% del piano a memo calda). `applyChoice` (azione dell'utente, riga 106) resta un `recalculateCharacter` vero.
- `src/utils/featPlanCache.ts`: importa `sameData` da `planRecalc` (nessun cambio di comportamento).
- `src/utils/featPlanCache.recalc.test.ts` (nuovo, 5 test): contatore con `vi.spyOn` (7 -> 2, piano uguale a quello a memo vuota); abbassare e rialzare il livello dà lo stesso piano; su ogni fixture di `scripts/qa/fixtures` il risultato memoizzato (derivato a un altro livello) è identico (JSON) a un ricalcolo vero; ogni modifica sorgente è un miss; `planCharacterAtLevel` restituisce lo stesso oggetto se nulla è successivo.

Regola implementata: invariante builder («il ricalcolo ignora ciò che sta sopra il livello») invariata; si salta solo un ricalcolo il cui input sorgente è identico.

## Misure (vitest, Node, PG L10 -> L11, stessa esecuzione, macchina rumorosa)
- Prima (memo vuota = comportamento precedente per le chiamate): 7 ricalcoli; 160-185 ms (prima misura con log di debug 296 ms).
- Dopo: 2 ricalcoli; 70-83 ms. Calo ~55-60%, non < 40 ms: i 2 rimasti sono i baseline a livello 11 (dipendono davvero dal livello) ~35 ms; il resto (~30 ms) è il piano stesso a memo calda (`getChoiceOptions` ~7 ms, `checkPrerequisites` ~13 ms su migliaia di talenti per scelta di tipo talento).
- Non misurato nel browser (CPU 1x/4x).

## Comandi
- `npx vitest run src/utils/featPlanCache.recalc.test.ts`: 5/5 verdi.
- 24 file test del piano (`featPlan*`, `featurePlan*`, `planChoice*`, `plannerFuture*`, `kineticistPlan*`, `specializationPlan*`, `characterAtLevel`, `fighterCombat*`): 231/231 verdi.
- 24 file che importano featPlanChoices/featPlanCache (componenti, utils): 395/395 verdi.
- `npx tsc -b`: pulito. `npm run check:delegato -- --base lavoro/ottimizzazione`: VERDE.

## NON verificato
- Suite completa; misura nel browser; altri PG oltre alla fixture Cineta (la prova di equivalenza del ricalcolo copre tutte le fixture, non il piano per ognuna). L'elenco dei campi derivati è empirico (fixture): un campo derivato non elencato produce solo un miss; un campo elencato che in futuro diventasse sorgente darebbe un risultato vecchio (il test sulle fixture lo vedrebbe).
- `characterAtLevel.ts` (usato anche da `FeatBrowser.tsx`) non toccato: resta con la sua cache per oggetto e il ricalcolo vero.

## Da ricontrollare nel browser
Aprire `/sheet` con un PG con più dediche/talenti a livelli alti (es. Taren L5 alzato a 12), premere livello +1 / -1: il pannello scelte deve restare identico a prima (stesse scelte aperte, stesse opzioni nelle liste di talenti) e la risposta al click deve essere più rapida. Cambiare un oggetto Custom Pack/Gear e riaprire una lista talenti: deve riflettere la modifica.

## Candidato strumento
- Il piano a memo calda costa ancora ~30 ms: `getChoiceOptions`/`checkPrerequisites` filtrano ~5000 talenti per ogni scelta di tipo talento. Un indice dei talenti per livello/tratto (Lotto successivo, in `featChoiceOptions.ts`) lo ridurrebbe. Un `npm run bench:avvio` (già proposto) lo mostrerebbe.
- Lezione nuova: nessuna.
