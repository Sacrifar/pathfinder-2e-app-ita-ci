# sf2-ricalcolo-wol: limite di morte nello stesso ricalcolo della concessione Diehard + id slug/_id in Combat Flexibility

## Esito
Fatto. Branch `lavoro/sf2-ricalcolo-wol` (da `lavoro/seguiti-finali-2` al commit `3f03fe07a`), commit sul branch, nessun push.

## File e comportamento
1. `src/utils/characterRecalculator.ts` (`recalculateCharacterInner`): dopo `applyWarriorOfLegend`, se `feats` ha cambiato identità (la concessione del Diehard è stata aggiunta o tolta) si riesegue `applyGeneralFeatEffects`. Prima il limite di morte (`generalStats.dyingMax`) restava quello del ricalcolo precedente fino al cambiamento successivo: scendendo da L3 a L2 con Diehard a mano a L3 e Warrior of Legend la scheda mostrava 4 invece di 5; togliendo Warrior of Legend restava 5 invece di 4. Nessun riordino dei passi (`recalculateResistances` deve restare prima di `applyWarriorOfLegend`, che scrive la debolezza derivata). `applyWarriorOfLegend` restituisce lo stesso array `feats` quando la concessione non cambia, quindi nel caso normale non c'è nessun lavoro in più.
2. `src/utils/fighterCombatFlexibility.ts`: `removeTemporaryFeat` (filtro) e `isTemporaryFeat` (nel brief «hasTemporaryFeat», nome reale `isTemporaryFeat`) confrontano con `featIdMatches` (slug e `_id` Foundry, in entrambe le direzioni) invece dell'uguaglianza esatta.

### Altre concessioni nello stesso punto del ricalcolo (richiesto dal brief)
Letto l'ordine dei passi di `recalculateCharacter` / `recalculateCharacterInner`: tutte le `ensure*Feat` e le concessioni di talenti (`ensureOriginGrantedFeats`, `ensureRogueGrantedFeats`, `ensureSpecializationGrantedFeats`, `ensureOracleMysteryFeat`, `ensureFuryBonusFeat`, `ensureRunesmithGrantedFeats`, Dedizioni di classe, `syncTemporaryFeats`, ecc.) girano in `prepared`, PRIMA del ricalcolo vero e proprio, o in testa a `recalculateCharacterInner` (`ensureDruidGrants`, `ensureThaumaturgeShieldBlock`, `ensureCommanderShieldBlock`, `ensureExemplar*`), cioè prima di ogni passo che legge i talenti. L'unica concessione di una voce di `character.feats` nel mezzo della pipeline, dopo un passo che la leggerebbe, è `applyWarriorOfLegend` (dopo `applyGeneralFeatEffects`); le sue conseguenze sui passi seguenti (`processFeatFlatModifiers`, ecc.) sono già corrette perché girano dopo. Nessun altro caso identico trovato. Non esaustivo: verificato per lettura dell'ordine dei passi e dei punti che aggiungono voci a `feats`, non con un controllo automatico.

## Test
- Nuovo `src/utils/fighterWarriorOfLegend.recalc.test.ts` (6 test, UN solo `recalculateCharacter` per salto): L3 con Diehard a mano e Warrior of Legend → una voce, dyingMax 5; da L3 a L2 → concessione presente e dyingMax 5 subito (la voce a mano resta); ritorno a L3 → concessione tolta, una sola voce attiva, dyingMax 5; togliendo Warrior of Legend → concessione tolta e dyingMax 4 subito; partenza da zero a L2 → dyingMax 5 subito; secondo ricalcolo stabile (stessi `feats` e `generalStats`). Scritti prima del fix: 4 su 6 rossi (dyingMax 4 invece di 5, e 5 invece di 4 nel caso inverso), ora verdi.
- Nuovo `src/utils/fighterCombatFlexibility.featIds.test.ts` (4 test): `isTemporaryFeat` e `removeTemporaryFeat` con rawId→slug e slug→rawId (un altro talento non viene toccato); rimosso il temporaneo con l'altra forma lo specchio in `feats` sparisce e la scelta torna possibile (`canAddTemporaryFeat`). Prima del fix 3 su 4 rossi, ora verdi.
- Nessuna asserzione esistente cambiata.

## Comandi eseguiti
- `git worktree add -b lavoro/sf2-ricalcolo-wol … lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data`: ok.
- Test nuovi prima del fix: 7 rossi su 10 (4/6 + 3/4). Dopo: 10 verdi.
- `npx vitest run --config vitest.audit.config.ts src/audit/featSlugOnly`: 2 file, 16 test verdi (nessuna riga di `featSlugOnly.known.ts` da cambiare: `fighterCombatFlexibility.ts` non è nell'elenco).
- `npx vitest run src/utils/fighter src/utils/generalFeatEffects src/utils/characterRecalculator src/utils/importCycles.test.ts src/utils/rawFeatsReads.audit.test.ts src/utils/gunslingerFighter src/utils/recalc`: 15 file, 180 test verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui 4 file toccati: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<5 file>"`: VERDE (5 file cambiati).

## Non verificato
Suite completa, browser.

## Da ricontrollare nel browser
- Guerriero con Warrior of Legend a L3 con Diehard preso a mano a L3: scendendo a L2 con UNA sola azione (cambio livello) il limite di morte mostra subito 5 (prima 4 fino a un secondo ricalcolo); risalendo a L3 resta 5 con un solo Diehard attivo. Togliendo Warrior of Legend torna subito 4.
- Guerriero L9+ con un talento temporaneo di Combat Flexibility e lo stesso talento preso in modo permanente: rimuovere il temporaneo funziona qualunque sia la forma dell'id salvata.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: un controllo (test o audit) che per ogni passo del ricalcolo che aggiunge/toglie voci a `character.feats` verifichi che nessun passo PRECEDENTE nello stesso ricalcolo legga i talenti concessi (oggi lo si scopre solo con «due ricalcoli di fila»); o un test generico «ricalcolo idempotente» (`recalculateCharacter(recalculateCharacter(c))` uguale a `recalculateCharacter(c)` su un campione di schede di classe).
