# sf2-4c-incantatori: lotto 4c, gruppo incantatori (talenti attivi/effettivi)

## Esito
Fatto. Branch `lavoro/sf2-4c-incantatori` (da `lavoro/seguiti-finali-2`), commit sul branch indicato dal messaggio finale. Nessuna regola di gioco cambiata: la migrazione toglie solo effetti che non dovevano esserci (talento inattivo con Archetipo Gratuito spento, o preso a un livello sopra quello del PG).

## File e comportamento
Letture di `character.feats` migrate in 15 file di produzione (nessun nuovo import `@/`, tutti relativi da `./featSlotUsage`):

getEffectiveFeats (rilevatori fuori da ricalcolo/piano, senza controllo di livello proprio sulla voce): 8 letture
- `wizardArcaneSchool.ts`: `getAdvancedSchoolSpell` (Advanced School Spell)
- `wizardSpellbook.ts`: `hasSpellbookProdigy`, `hasSpellMastery`, `hasReclaimSpell`
- `witchLessons.ts`: `hasWitchLesson`, `getCharacterWitchLessons` (lezioni scelte dal talento)
- `oracleCurse.ts`: `canUseForestallCurse`, `initializeForestallCurseResource`

getActiveFeats (il file ha gia' il proprio controllo di livello sulla voce, mantenuto identico, oppure lettura dentro il ricalcolo): 15 letture
- `wizardBond.ts` (`hasActive`), `wizardSpellshape.ts` (2: `hasWizardSpellshape`, `hasIrresistibleMagic`)
- `sorcererBloodlineSpells.ts` (`characterHasFeatNamed`), `sorcererCrossblood.ts` (`findFeat`), `sorcererEvolutions.ts` (`hasFeatAtLevel`, `getBlessedBloodEntryIndex`, `getEvolutionEntryIndex`)
- `witchSpells.ts` (2: lezioni e Cackle), `oracleChoices.ts` (`hasFeat`), `oracleExtras.ts` (`hasFeatAtLevel`)
- `magusSpellcasting.ts` (`getConfluxSpellNames`), `bloodlineSkills.ts` (Dedizione Stregone, dentro il ricalcolo delle abilita'), `magicalKnowledge.ts` (idem)

Indici: `findFeat` (Crossblooded), `getBlessedBloodEntryIndex`, `getEvolutionEntryIndex` cercano la voce tra gli attivi e poi ne ricavano l'indice con `indexOf` sulla lista completa (le scelte del piano sono indicizzate su `character.feats`): la riga e' marcata `// feats-grezzo:`. Prova: con una copia inattiva davanti a quella attiva l'indice e' quello giusto.

Lasciate sul grezzo di proposito (marcate `// feats-grezzo: <motivo>`):
- `wizardThesisTools.ts` `ensureImprovedFamiliarFeat`: riscrive le voci concesse (Familiar bonus) sulla lista completa. Correttivo (rilievo BASSO del revisore): il «Familiar gia' preso» ora usa `getActiveFeats` (una copia inattiva in slot archetipo con Archetipo Gratuito spento non impedisce piu' la concessione); resta grezza solo la riscrittura della lista. Niente `getEffectiveFeats`: il filtro di livello farebbe comparire e sparire il talento concesso.
- `wizardUnifiedTheory.ts` `getUmtFeatEntry` (voce concessa dalla scuola, `grantedBy` non e' un talento: mai inattiva) e `setUmtFeat` (riscrive la lista).
- `oracleMysteryFeat.ts` `ensureOracleMysteryFeat`: rigenera la voce concessa dal mistero sulla lista completa. Correttivo (stesso rilievo): `owned` ora usa `getActiveFeats`; resta grezza solo la riscrittura (`rest`).
- `sorcererEvolutions.ts` righe `character.feats[index].choiceMap` / `character.feats[i].choiceMap`: scelta salvata nella voce gia' trovata (e filtrata) per indice.

PENDING: tolte tutte e 18 le righe del gruppo (lotto '4c') perche' nessuna ha piu' letture grezze non marcate. Nessun'altra riga toccata.

Test: nuovo `src/utils/incantatori.activeFeats.test.ts` (17 test, un talento reale per file migrato: Advanced School Spell, Bonded Focus, Spellbook Prodigy, Spell Mastery, Reclaim Spell, Elemental Defense, Irresistible Magic, Advanced Bloodline, Crossblooded Evolution, Bloodline Perfection, Arcane Evolution, Blessed Blood, Basic Lesson, Cackle, Diverse Mystery, Revelation's Focus, Forestall Curse, Force Fang, Sorcerer Dedication, Magical Knowledge). (a) slot 'archetype' senza Archetipo Gratuito -> falso/assente, con `freeArchetype:true` -> vero; (b) voce sopra il livello del PG -> nessun effetto e la voce resta in `character.feats` (solo dove si usa getEffectiveFeats: 5 test). Nessuna fixture esistente e' diventata rossa: nessuna fixture ritoccata.

Mutazione a mano (poi ripristinata, `git diff` su featSlotUsage.ts vuoto): getActiveFeats che restituisce tutto -> 17/17 rossi; getEffectiveFeats senza filtro di livello -> rossi esattamente i 5 test (b) (Advanced School Spell, Spell Mastery/Reclaim, Spellbook Prodigy, Forestall Curse, Basic Lesson witchLessons). Mutazione fatta sulle due funzioni condivise (equivale a rimettere ogni lettore sul grezzo) anziche' su 18 file uno per uno.

## Comandi eseguiti
- `npx vitest run` sui test dei 18 file e dei loro importatori (43 file): 43/43 verdi (448 test), prima e dopo la modifica a PENDING.
- `npx vitest run src/utils/rawFeatsReads.audit.test.ts src/utils/importCycles.test.ts src/utils/incantatori.activeFeats.test.ts`: 32/32 verdi, nessun nuovo ciclo.
- `npx tsc -b`: pulito. `npx eslint <20 file toccati>`: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "..."`: vedi messaggio finale.

## Non verificato
- Suite completa e browser (non richiesti). Nessun CSS toccato.
- Le altre letture lasciate in grezzo non hanno un test dedicato (nessuna logica cambiata). Le due del correttivo hanno un test ciascuno (scritto prima del fix, rosso poi verde): `oracleCurseEffects.test.ts` («a copy that is inactive…») e `wizardThesisTools.test.ts` («una copia inattiva…», chiamata diretta a `ensureImprovedFamiliarFeat`: nel ricalcolo un altro passaggio concede il Familiar comunque, quindi il bug era visibile solo sulla funzione); con Archetipo Gratuito acceso la copia e' attiva e non si aggiunge nulla.

## Da ricontrollare nel browser
- Scheda Mago con Archetipo Gratuito spento e Advanced School Spell / Spellbook Prodigy / Bonded Focus in slot archetipo: nessun incantesimo di scuola avanzato, nessun effetto; con la variante accesa compaiono.
- Scheda Stregone con Crossblooded Evolution / Arcane Evolution in slot archetipo (variante spenta): nessun lignaggio secondario e nessuna scelta giornaliera; il pannello scelte del piano agganciato alla voce giusta quando esistono due copie.
- Scheda Strega con Cackle o Basic Lesson in slot archetipo (variante spenta): niente Cackle ne' hex della lezione tra gli incantesimi focus.
- Scheda Oracolo con Forestall Curse / Revelation's Focus in slot archetipo (variante spenta): pulsante Forestall Curse non disponibile, Rifocalizza non riempie la riserva.
- Scheda Mago con Sorcerer Dedication in slot archetipo (variante spenta): nessuna abilita' del lignaggio addestrata.

## Correttivo 2 (rilievi del coordinatore: 1 media, 1 bassa)
- **MEDIA** `src/utils/wizardThesisTools.ts` `ensureImprovedFamiliarFeat`: con Familiar in slot archetipo e Archetipo Gratuito spento la voce concessa si aggiungeva (giusto), ma riaccendendo la variante il ramo `wanted && has` lasciava due Familiar. Ora segue lo schema di `ensureOracleMysteryFeat`: `ownedActive` = copia attiva, non concessa da questa tesi (`grantedBy !== IMPROVED_FAMILIAR_GRANT`), con confronto slug/_id via `featIdMatches` (nuovo import da `featIdMatch.ts`, nessun ciclo); `want = tesi && !ownedActive`; `want && !has` aggiunge, `!want && has` toglie la concessa, altrimenti invariato.
- **Test** (`wizardThesisTools.test.ts`): «riaccendendo Archetipo Gratuito…» parte dalla scheda con la voce concessa, variante accesa -> la concessa sparisce e resta un solo Familiar, di nuovo spenta -> torna e la funzione e' idempotente. Rosso sul codice precedente (`expected true to be false`), verde dopo. In piu' un test: copia con Foundry `_id` (`bcxIg7wi8ZAhvhOD`) conta come gia' presa (stesso oggetto restituito).
- **BASSA** `oracleCurseEffects.test.ts`: nel test «a copy that is inactive…» aggiunto il caso `ensureOracleMysteryFeat({...grantedOff, variantRules:{freeArchetype:true}})` -> voce concessa tolta, una sola copia del talento. Il codice dell'oracolo era gia' corretto: il test passa subito (copertura, non fix).
- Verifiche: `npx vitest run` su wizardThesisTools, oracleCurseEffects, importCycles, rawFeatsReads.audit, grantedFeatLevels.audit: 5 file, 208/208 verdi; `npx tsc -b` pulito; `npx eslint` sui 3 file toccati pulito.
- Non verificato: suite completa, browser (nessun CSS toccato). Da ricontrollare nel browser: Mago con tesi Improved Familiar Attunement e Familiar in slot archetipo, accendendo/spegnendo Archetipo Gratuito: un solo Familiar in elenco in entrambi i casi.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: gli indici `character.feats[i]` ottenuti cercando tra gli attivi si ripetono in piu' file (`findFeat`, `getBlessedBloodEntryIndex`, `getEvolutionEntryIndex`, `getAlchemicalCraftingFeatIndex`) -> un helper `getActiveFeatIndex(character, predicate)` in featSlotUsage.ts li renderebbe uno solo e dispenserebbe dal marcatore `feats-grezzo` su ogni `indexOf`.
- Candidato strumento: il test di mutazione sulle due funzioni condivise (getActiveFeats/getEffectiveFeats) potrebbe essere uno script che rende rossi tutti i `*.activeFeats.test.ts` e verifica che nessuno resti verde.
