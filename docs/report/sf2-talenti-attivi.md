# Report sf2-talenti-attivi (primo pezzo: lettori diretti dei talenti d'archetipo inattivi)

Branch `lavoro/sf2-talenti-attivi` (da `lavoro/seguiti-finali-2`). Niente push.

## Esito
Helper `getActiveFeats` + i tre lettori del brief (characterHasFeatId, unmetFeatPrereqs, ImpulsePanel) ora ignorano i talenti d'archetipo inattivi (Archetipo Gratuito spento). Nessuna voce viene cancellata (invariante builder): `character.feats` resta completo.

## Modifiche
- `src/utils/featSlotUsage.ts`: nuovo `getActiveFeats(character)` = `feats` senza le voci per cui `isInactiveArchetypeFeat` (Dedizione a mano in slot 'archetype' e figli concessi solo da lei). **Decisione sul livello**: il filtro di livello NON è uniforme oggi (alcuni lettori mostrano di proposito i talenti pianificati sopra il livello: schede stampa, sidebar), quindi resta ai chiamanti; l'helper applica solo la regola Archetipo Gratuito. Documentato nel commento della funzione.
- `src/utils/featIdMatch.ts` `characterHasFeatId`: firma allargata a `Pick<Character,'feats'> & Partial<Pick<Character,'variantRules'>>` (compatibile con tutti i ~25 chiamanti, che passano un `Character` completo: nessun chiamante cambiato). Legge `variantRules` dal character: se c'è, una voce inattiva non conta (basta UNA voce attiva dello stesso talento per risultare posseduto); se manca (oggetto nudo `{ feats }`) vale come prima, tutte le voci. Slug e `_id` restano entrambi riconosciuti.
- `src/utils/unmetFeatPrereqs.ts` `getUnmetDedicationFeats`: firma `Pick<Character,'feats'|'variantRules'>`, passa `getActiveFeats(character)`: una Dedizione inattiva non conta come posseduta e le voci inattive (già barrate) non ricevono l'avviso «Dedizione mancante». `FeatsPanel.tsx`: aggiunto `character.variantRules` alle dipendenze del `useMemo`. Gli altri chiamanti (levelSections, printLevels, characterActions) passano già un `Character`.
- `src/components/desktop/ImpulsePanel.tsx`: il ciclo sui talenti usa `getActiveFeats(character)`; `character.variantRules` aggiunto alle dipendenze del `useMemo` degli impulsi.

## Test
- `src/utils/archetypeFeatInactive.test.ts` (+3 test): `getActiveFeats` (FA spento: Dedizione e figlio esclusi; acceso: inclusi; lista non cambia; livello non filtrato); `characterHasFeatId` (slug e `_id`, inattivo = non posseduto, acceso/fuori slot archetipo = posseduto, oggetto senza `variantRules` = tutte le voci, figlio della Dedizione inattiva non posseduto); `getUnmetDedicationFeats` (Wrestler Dedication in slot archetype con FA spento + Clinch Strike in slot di classe → `missing: ['Wrestler Dedication']`; FA acceso o Dedizione in slot di classe → nessun avviso). Nota: la prova del brief usa un talento d'archetipo Wrestler reale (Clinch Strike), non Titan Wrestler, che è un talento di abilità.
- `src/components/desktop/ImpulsePanel.test.tsx` (+1 test, render statico): Cyclonic Ascent in slot 'archetype': FA spento → nessun «Activate effect» (la voce resta in `feats`); FA acceso → presente.
- Fixture riallineata (premessa «slot 'archetype' a mano ⇒ serve Archetipo Gratuito acceso», come in sf2-feats-archetipo-3): `src/utils/printLevels.test.ts`, test «keeps the sidebar's "invalid" signals»: la Dedizione messa nello slot archetipo per cancellare l'avviso ora richiede `freeArchetype: true`; nessuna asserzione cambiata. Prima del fix falliva proprio perché la Dedizione inattiva non conta più come posseduta (comportamento voluto dal punto 3).

## Comandi eseguiti
- `npm install`; `npx vitest run src/utils/archetypeFeatInactive.test.ts src/components/desktop/ImpulsePanel.test.tsx src/utils/unmetFeatPrereqs.test.ts`: verdi (dopo aver sostituito Titan Wrestler con Clinch Strike nel test).
- 52 file di test dei moduli che usano `characterHasFeatId`/unmet (animalCompanion, barbarian, craftingSlots, grantedUnarmed, inventor, monk, ranger, rogue, sorcerer, strikeMap, weaponRange, printActions, spellSources, FeatsPanel, levelSections, printLevels, characterActions): 477 verdi + 1 rosso (printLevels, fixture sopra), poi verde.
- 72 file di test con slot 'archetype' (`__reference__`, FeatBrowser, MobileCharacterSheet.nav, featPlanChoices, dedicationRule, …): 2315 verdi, 3 skipped (già tali).
- `npm run audit:effects`: verde (97 test).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (tsc -b 0 errori, eslint 0 problemi su 8 file, 9 file cambiati; area saltata, nessun `--allow`).

## Non verificato
Suite completa, `tsc -b`/lint a livello integrato (competenza del coordinatore); nessuna prova nel browser; effetto del cambio di `characterHasFeatId` solo sui test elencati sopra (i chiamanti in 11 file passano un `Character` completo: confermato da `tsc`).

## Da ricontrollare nel browser
1. Personaggio con Archetipo Gratuito spento e una Dedizione scelta a mano nello slot archetipo + un talento dello stesso archetipo in slot di classe: nel pannello Talenti il talento in slot di classe mostra l'avviso «Dedizione mancante»; riaccendendo la variante l'avviso sparisce.
2. Cinetista (o archetipo Kineticist) con un impulso in slot archetipo e FA spento: il pannello Impulsi non lo mostra; con FA acceso torna.

## Lotti proposti (NON fatti): lettori diretti ancora da migrare
Regola di migrazione: sostituire `character.feats` / `feats.some(...)` con `getActiveFeats(character)` (o `characterHasFeatId`) nei rilevatori; prova per lotto = test FA spento (assente) / acceso (presente) su un talento reale dell'area. Ordinati per rischio (talenti d'archetipo in slot 'archetype' sono di solito Dedizioni e talenti multiclasse).
1. **Effetti e situazionali** (alto impatto, pochi file): `activeRules.ts` (6), `activeFeatBonuses.ts` (2), `effectSuggestions.ts` (2), `effectInstances.ts`, `customEffects.ts`, `featGrantedActions.ts` (2), `featDailyPicks.ts` (6), `featChoiceOptions.ts` (6), `featAvailability.ts` (3).
2. **Ricalcolo e scheda** (lettori nel motore): `characterRecalculator.ts` (15 accessi, molti già dopo il filtro: verificare quali leggono il grezzo), `characterAtLevel.ts` (5), `characterSelections.ts` (3), `deepLore.ts`, `ancestryBackgroundEffects.ts`, `classSpellExtras.ts`, `dedicationSpellcasting.ts` (3), `archetypeDomainFeats.ts` (3), `archetypeDedication.ts` (15: attenzione, gestisce proprio le Dedizioni).
3. **Rilevatori per classe, famiglia SimpleFeats** (~1015 accessi in 26 file, da migrare un file per sessione, ordine per accessi/rischio multiclasse): `monkSimpleFeats` (121), `sorcererSimpleFeats` (88), `fighterSimpleFeats` (72), `championSimpleFeats` (67), `alchemistSimpleFeats` (65), `gunslingerSimpleFeats` (63), `summonerSimpleFeats` (60), `swashbucklerSimpleFeats` (59), `magusSimpleFeats` (55), `inventorSimpleFeats` (51), `investigatorSimpleFeats` (46), `thaumaturgeSimpleFeats` (45), `psychicSimpleFeats` (44), `witchSimpleFeats` (42), `oracleSimpleFeats` (41), `wizardSimpleFeats` (37), `bardSimpleFeats` (31), il resto ≤ 9. Idea per ridurre il lavoro: nei file con un `has(feat)` locale cambiare solo quello.
4. **Sistemi per classe fuori dai SimpleFeats** (un lotto per classe, 2-3 file ciascuno): champion (`championBlessingSystem` 10, `championReactionSystem` 9, `championAuraSystem` 3, `championFeatEffects` 5), cleric (`clericDomainSystem` 13, `clericDivineFont` 4), druid (`druidOrderSystem` 7, `druidGaps` 4), dragonDisciple (7), exemplar (`exemplarImmanence`, `exemplarSpark`), `barbarianRage` (3), `beastLord` (4), `alchemicalCraftingFormulas` (5), `customPack` (10), `customSlotRemoval` (5, gestione propria dello slot: verificare prima).
5. **Componenti desktop** (42 accessi in 17 file): DruidModal (4), InventorModal (5), GuardianModal (3), FeatBrowser (3), KineticistImpulseBrowser/KineticistModal (2+2), NecromancerModal, RunesmithModal, DesktopCharacterLayout (2), AnimistModal, CommanderModal, ClassModalHost, MyAllyOffersSection, SummonPickerModal. Nota: `FeatsPanel` e `levelSections` hanno già gestione propria (mostrano anche gli inattivi, barrati) e NON vanno migrati.
6. **Mobile / stampa**: non censiti in questo giro (`src/components/mobile`, `src/utils/print*`): da contare prima del lotto.

Candidato strumento: test/audit che per ogni lettore elencato sopra (o per un campione di talenti di Dedizione) confronta l'output con FA spento tra «Dedizione in slot archetype» e «assente», e segnala le differenze (un lettore che vede l'inattivo = bug). Si può ricavare da `archetype-testmatrix.audit.test.ts`.

Lezione nuova: nessuna.
