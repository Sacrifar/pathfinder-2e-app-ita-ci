# Integrazione SF2 talenti attivi (6 branch) + correttivo Comandante

## Esito
Fatto. Branch `lavoro/sf2-attivi-integrato` (base `lavoro/seguiti-finali-2`), nessun push. I sei branch `lavoro/sf2-attivi-a…f` sono uniti con `git merge --no-ff`, una per volta; le due BASSE del gruppo B sono chiuse.

## File e comportamento
- Merge A, B, C, D, E, F: 993 letture migrate a `getActiveFeats` (dettaglio per gruppo in `docs/report/sf2-attivi-workflow.md` sul branch `lavoro/sf2-attivi-report`).
- **Conflitto risolto**: i quattro `classSimpleFeats.activeFeats.test.ts` omonimi (A, B, D, E; add/add su B, silenzioso su D/E perché il percorso era già stato rinominato) sono stati rinominati per gruppo: `classSimpleFeats.activeFeats.a.test.ts`, `.b.`, `.d.`, `.e.` (git checkout dal branch + git mv, nessun editing a mano). Ogni file è identico alla versione del suo branch (verificato con `git diff` blob contro blob). Nessun test perso. C, F avevano già nomi propri (`simpleFeats.activeFeats.test.ts`, `magus…`, `oracle…`). Nessun altro conflitto.
- **BASSA 1** (`commanderSimpleFeats.ts` `grantLevel`): il livello della concessione ora si cerca tra `getActiveFeats(character)` (livello minimo tra le attive), ripiego sul grezzo solo se nessuna attiva corrisponde. Caso: Deceptive Tactics in slot `archetype` L2 (FA spento, inattivo) + slot di classe L4 → Lengthy Diversion al L4, non al L2. Test scritto prima: 2 rossi (L4 atteso, uscito L2; minimo tra attivi), poi verdi col fix.
- **BASSA 2** (copertura): `src/utils/commanderSimpleFeats.activeGrant.test.ts` (5 test): oltre al grantLevel, con `recalculateCharacter`: FA spento → nessuna voce `feat:deceptive-tactics:lengthy-diversion`, il genitore in slot archetype resta; acceso → torna al livello del genitore (L2); rispento → sparisce di nuovo. Il comportamento di ricalcolo era già corretto (test verde subito): era solo un buco di copertura.
- Frase di `description` implementata: non applicabile (correttivo di infrastruttura sui talenti inattivi, nessuna nuova regola di gioco; Lengthy Diversion è concesso da Deceptive Tactics come già nel codice).

## Comandi eseguiti (con risultato)
- `npm install`, `npm run generate:pf2e-data`: ok.
- `npx tsc -b`: 0 errori. `npm run lint`: 0 errori (158 warning `no-explicit-any` preesistenti).
- `npm run audit:effects`: VERDE, 17 file / 97 test (sweep: 112 finding report-only, nessuno fuori da KNOWN_BUGS).
- `npx vitest run src/utils src/components`: 748 file; al primo giro 724 verdi + 24 file `.dom.test` falliti in caricamento con «Timeout calling fetch … feats.it.json» (altre 7 sessioni vitest in parallelo sulla macchina). Rilancio `npx vitest run dom.test --maxWorkers=2`: **29 file / 273 test verdi**, quindi 0 rossi reali. Totale primo giro: 9961 test verdi, 3 skipped.
- `npx vitest run commanderSimpleFeats.activeGrant + activeFeats.b`: 16 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<SimpleFeats, test activeFeats, report>"`: VERDE (33 file, area, residui, i18n, tsc, eslint).

## Rossi
Nessuno causato dalla migrazione. I 24 file DOM erano timeout d'ambiente (già in LEZIONI-AGENTI), verdi al rilancio.

## Da ricontrollare nel browser
PG con Archetipo Gratuito spento e una Dedizione multiclasse in slot archetipo con un talento di quella classe: modali di classe e stance/effetti non devono mostrare né applicare il talento (resta barrato nella scheda Talenti); riaccendendo la variante torna attivo. Comandante con Deceptive Tactics in slot archetype (inattivo) e in slot di classe L4: Lengthy Diversion compare al L4.

## Correttivo 2 (revisione, 3 BASSE; dopo `git merge lavoro/seguiti-finali-2`, che include classFeatEntries migrato)
1. `oracleSimpleFeats.ts` `getOracleFeatCountAtLevel`: ora `getActiveFeats(character)`; test FA spento/acceso in `oracleSimpleFeats.activeFeats.test.ts` (rosso prima, verde dopo).
2. `championSimpleFeats.ts` `getChampionFeatsByLevel` e `getChampionFeatCountByLevel`: `getActiveFeats` calcolato una volta fuori dal ciclo. `commanderSimpleFeats.ts` `hasDeceptiveTactics`/`hasOfficersMedicalTraining`: helper `hasActiveFeat(character, slug, id)` = una sola chiamata invece di due (le altre ~77 coppie slug/id del file restano com'erano: stesso schema, nessuno nel ciclo).
3. `ensureGrantedFeat.ts`: quarto parametro opzionale `owner` (`{ variantRules, feats }`); una copia propria INATTIVA (`isInactiveArchetypeFeat`) non rende più ridondante la concessione. Passato dai chiamanti Commander, Exemplar (Shield Block e Leap), Rogue (Predictive Purchase), Runesmith, Thaumaturge. Omesso = nessun filtro (test di logica pura invariati). Test nuovi in `ensureGrantedFeat.activeCopies.test.ts`: FA spento + copia in slot archetype → concessione; FA acceso o slot attivo → ridondante; Commander Lengthy Diversion e Battle Medicine (2 rossi prima, verdi dopo).
- **DECISIONE PRESA (coordinatore): `rogueEldritchTrickster.ts` passa `owner`** come gli altri; le 2 fixture di `rogueEldritchTrickster.test.ts` mettono ora la copia in slot di classe (attivo), stesso significato «copia propria attiva copre la concessione»; nuovo test: copia in slot archetype con FA spento → la concessione avviene, con FA acceso copre. Dopo un secondo merge di `lavoro/seguiti-finali-2`: 35 file/464 test pertinenti verdi, tsc 0, check:delegato verde. Testo originale della domanda, ora superato: `rogueEldritchTrickster.ts` NON passa `owner`. `rogueEldritchTrickster.test.ts` (2 test) asserisce che una copia a mano di Wizard Dedication in slot `archetype` al livello 1 (FA spento nella fixture) copre la concessione; col filtro i due test diventano rossi. Non ho toccato le asserzioni. Se la copia inattiva non deve più coprirla, vanno riscritte quelle due fixture (slotType non archetype o FA acceso).
- Comandi: tsc -b 0 errori; 42 file/526 test pertinenti verdi (--maxWorkers=2); audit:effects verde 17 file/97 test; check:delegato verde (area `src/utils/*.ts`).

## Non verificato
- Suite completa (`test:all`) e `src/data`/`src/services`/altri `src/` fuori da utils+components; test isolati.
- `npm run build`, browser.
- `src/utils/classFeatEntries.ts` NON toccato (lotto a parte, come da brief): elenchi/contatori dei modali (Comandante, Ladro, Summoner, Swashbuckler, Inventore) vedono ancora i talenti inattivi.

## Lezione nuova / Candidato hook / Candidato strumento
Nessuna lezione nuova (il timeout di `fetch` sotto carico è già scritto). Candidato hook: «`vitest run src/utils src/components` con molte sessioni vitest attive → 20+ `.dom.test` in timeout» → rilanciare i soli `dom.test` con `--maxWorkers=2`.
