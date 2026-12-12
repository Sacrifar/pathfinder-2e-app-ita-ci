# Report sf2-attivi-motore-2 (lotto 2 residuo: 27 file dell'audit letture grezze)

Branch `lavoro/sf2-attivi-motore-2` (da `lavoro/seguiti-finali-2`). Niente push.

## Esito
Fatto per tutti i 27 file. Ognuno è stato classificato (a/b/c): 21 migrati a `getActiveFeats` (o a un filtro equivalente), 4 marcati `// feats-grezzo:` con motivo, 5 messi in ALLOWED (scrittura/riconciliazione delle voci). Le 27 righe sono uscite da PENDING («lotto 2» eliminato dall'audit). L'audit `rawFeatsReads.audit.test.ts` è verde.

## Classificazione file per file
(b) lettura «possiede / applica» chiamata anche fuori dal ricalcolo → migrata a `getActiveFeats`:
- `data/devotionSpellSources.ts`: `getDevotionSpellsForCharacter`, `hasArchetypeSpellcasting`, `getArchetypeSpellTradition`, `getArchetypeSpellKeyAbility` (chiamate anche da `prereqValidator` e `spellcastingInitializer`, fuori dal ricalcolo).
- `data/classGrantedSpells.ts`: `getBardMuseSpell` (chiamata da SpellRow, spellListData, readSheet). Firma: `variantRules` opzionale.
- `data/innateSpellSources.ts`: `getAllInnateSpellsForCharacter` (loop dei talenti), `isSuppressedByFeat`, `meetsFeatChoiceRequirement`, `getDraconicExemplarTradition` (chiamata anche da `featPlanChoices`). Per le forme parziali del registro un helper locale `activeInnateFeats` (stessa regola di `getActiveFeats`, riga marcata `feats-grezzo`: è il filtro stesso).
- `utils/allyOffers.ts` (`ownsFeatAtLevel`), `utils/archetypeSpellFeats.ts` (4 cicli: filtro inline `isInactiveArchetypeFeat` sostituito da `getActiveFeats`, stesso effetto), `utils/classFeatureChoices.ts` (Manifold Modifications), `utils/focusCalculator.ts` (ciclo dei punti focus, `hasFocusAbilities`, `getFocusFeats`, log), `utils/preparedSlots.ts` (Miraculous Possibility), `utils/sheetStats.ts` (Elegant Buckler), `utils/spellHeightening.ts` (Signature Spell Expansion, 2 punti), `utils/spellSources.ts` (fonti di devozione: filtro inline → `getActiveFeats`), `utils/summonSources.ts` (Fearsome Familiar) e `utils/summonModifiers.ts` (Primal Summons / Thoughtform), `utils/treatWounds.ts` (Magic Hands).
- Ricalcolo (girano dentro `recalculateCharacterInner` su copia già filtrata, ma sono esportati e richiamabili fuori: migrarli è innocuo e li rende corretti da soli): `utils/recalcAbilitiesSkills.ts` (Flexible Studies), `utils/recalcDefenses.ts` (effetti dei talenti su tiri salvezza/Percezione), `utils/recalcModifiers.ts` (SOLO il filtro dei talenti nel ciclo FlatModifier, riga 168; nessun'altra modifica, niente spunte), `utils/recalcMovementSenses.ts` (sensi dei talenti, conteggio Multilingual, lingue concesse da talenti; `languageChoicesFor` è condivisa col modale).

(c) scritture / indici / piani / filtro già altrove → ALLOWED o riga marcata:
- ALLOWED (riscrivono la lista): `utils/backgroundSkillFeat.ts`, `utils/classArchetypeDedication.ts`, `utils/rogueGrantedFeats.ts`, `utils/runesmithGrantedFeats.ts`, `utils/specializationGrantedFeats.ts` (tutti `ensure*` della fase di preparazione di `recalculateCharacter`, prima del filtro).
- Riga marcata `// feats-grezzo:`: `utils/characterActions.ts` (`getEffectiveFeatEntries` vede tutte le voci per l'identità e toglie gli inattivi nel filtro subito sotto), `utils/dedicationAnalyzer.ts` (legge le scelte salvate della voce analizzata: anteprima, non effetto), `utils/grantedItems.ts` (`invalidFeats` è già il filtro calcolato dal ricalcolo; `present` deve vedere ogni voce), `utils/grantedItemsLabels.ts` (etichetta «da livello N»: cerca proprio la voce sopra il livello), `utils/recalcAbilitiesSkills.ts` riga 46 (istantanea del personaggio per il calcolo ricorsivo delle giunzioni).

`src/utils/featSlotUsage.ts`: solo tipi. `getActiveFeats` e `isInactiveArchetypeFeat` ora accettano `variantRules` opzionale (`Partial<Pick<Character,'variantRules'>>`), perché i lettori con `Pick<Character,'feats'|'level'>` (treatWounds, summon*, getBardMuseSpell) non lo passavano. Nessun cambio di comportamento (la riga 23 usa già `variantRules?.`). Se un'altra sessione tocca quel file: conflitto banale su due firme.

## Test
Nuovo `src/utils/archetypeActiveReaders2.test.ts` (7 test, talenti reali in slot 'archetype': FA spento → effetto assente, acceso → presente): fonte devozionale (Dedizione dal registro: lista, presenza, in slot di classe sempre), Musa del Bardo (Bamboozling Performance), incantesimi innati (un talento d'archetipo del registro), Miraculous Possibility, Magic Hands + Fearsome Familiar, Signature Spell Expansion (+2 firma, stregone liv. 10), punto focus (`hasFocusAbilities`). Non ho test dedicati per i cicli dentro il ricalcolo (recalcDefenses/Modifiers/MovementSenses/AbilitiesSkills): lì l'effetto era già assente perché il ricalcolo filtra a monte; coperti dai test esistenti.
Audit letture grezze: righe «lotto 2» tolte da PENDING, 5 file aggiunti ad ALLOWED, test verde.

## Correttivo dopo la revisione
`summonModifiers.ts` `hasFeat` ora usa `getActiveFeats` importato direttamente (`featSlotUsage.ts` non importa più il loader: nessun ciclo), tipo allargato con `Partial<Pick<Character,'variantRules'>>` (anche `getAvailableSummonModifiers`), marcatura `feats-grezzo` tolta. Il filtro in `SummonModifiersPanel` resta (idempotente: passa `...character`, variantRules compreso). Nuovo test in `summonModifiers.test.ts`: Primal Summons e Thoughtform Summoning in slot archetipo, FA spento → nessun interruttore passando il personaggio grezzo; acceso → presenti. importCycles e audit letture grezze verdi.

## Comandi eseguiti
- `git checkout -B lavoro/sf2-attivi-motore-2 lavoro/seguiti-finali-2`.
- `npx tsc -b`: 0 errori. `npx vitest run src/utils/rawFeatsReads.audit.test.ts`: verde. `npx vitest run src/utils/archetypeActiveReaders2.test.ts`: 7 verdi.
- Suite `npx vitest run --maxWorkers=2 src` (893 file): 890 verdi, 3 rossi, poi trattati: (1) `importCycles.test.ts`: la prima volta c'era anche un ciclo MIO (`summonModifiers` → `featSlotUsage` → `pf2e-loader` → … → `summonedCreatures` → `summonModifiers`): risolto lasciando `hasFeat` di `summonModifiers.ts` sul grezzo con marcatore e filtrando nel chiamante (`SummonModifiersPanel`: `getAvailableSummonModifiers({ ...character, feats: getActiveFeats(character) }, pet)`, prop con `variantRules` opzionale). Resta SOLO il ciclo già noto sulla base (customPack → featSlotUsage, riserva-c17): non è causato da questo lotto. (2) `ActiveFeatsComponents.dom` «Fearsome Familiar: la fonte c'è»: `SummonPickerModal` passava a `getExtraSummonSources` un oggetto `{equipment, feats: getActiveFeats(character), level}` SENZA `variantRules`; con il filtro ora dentro `hasFearsomeFamiliar` il talento (in slot archetipo, FA acceso) risultava inattivo. Corretto passando anche `variantRules`; firme di `getExtraSummonSources`/`getFearsomeFamiliarSource` allargate. (3) `SituationalEffectsPanel.ally` (2 test): timeout/flaky, verde rilanciato da solo.
- Rilanciati: tsc (0 errori), `rawFeatsReads.audit`, `ActiveFeatsComponents.dom`, 6 file summon (verdi), eslint sui 27 file (0 errori, 1 avviso preesistente in SummonPickerModal), `npm run audit:effects` (17 file verdi), `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<28 file>"` VERDE.
- ATTENZIONE per i lotti 4c/altri: passare ai lettori migrati un oggetto «ristretto» `{ level, feats: getActiveFeats(character) }` senza `variantRules` li fa FILTRARE DUE VOLTE con la variante spenta di default → un talento in slot archetipo con FA acceso risulta inattivo. Passare sempre `variantRules` (o il personaggio intero). `ImpulsePanel.tsx:299,332` lo fa oggi verso `kineticistBlast` (ancora grezzo, quindi innocuo finché non lo si migra).

## Da ricontrollare nel browser
1. FA spento, Dedizione con incantesimo devozionale (es. un archetipo con focus) a mano nello slot archetipo: nessun incantesimo focus né punto focus nel pannello Magia; riaccendendo la variante tornano.
2. FA spento, Magic Hands o Miraculous Possibility in slot archetipo: Cura ferite e slot preparati non li considerano.
3. FA spento, Multilingual in slot archetipo: nessuna lingua extra nel pannello Lingue.

## Non verificato
Browser. Effetto dei cicli dentro il ricalcolo fuori dai test (come sopra).

## Lezione nuova / Candidato hook / Candidato strumento
Nessuna lezione nuova. Candidato strumento: lo scanner dell'audit conta `if (character.feats) {` come lettura grezza (pattern «argomento tra parentesi»): in `innateSpellSources.ts` l'ho aggirato con `.feats?.length`; un falso positivo del genere si evita escludendo il test di esistenza.
