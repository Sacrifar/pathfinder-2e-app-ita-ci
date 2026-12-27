# sf2-attivi-guardia: audit delle letture grezze di `character.feats`

Branch `lavoro/sf2-attivi-guardia` (da `lavoro/seguiti-finali-2`). Niente push.

## Esito
Fatto. Nuovo test `src/utils/rawFeatsReads.audit.test.ts`: scansiona `src/**/*.ts(x)` (esclusi test, `src/data/pf2e|module|scripts|util`, `src/audit`) e diventa rosso se un file ha una lettura grezza di `character.feats` e non sta né in ALLOWED né in PENDING. PENDING (stato attuale del branch) ha 212 file in lotti; ALLOWED ne ha 34.

## File e comportamento
- `src/utils/rawFeatsReads.audit.test.ts` (nuovo, nessun altro file toccato).
- **Cosa conta come lettura grezza** (righe senza commenti): `.feats.some|find|filter|includes|every|findIndex|indexOf|map|forEach|reduce|flatMap|flat|slice|sort|at|entries|keys|values` (anche `?.`), `.feats || []` / `?? []`, `.feats[i]`, `for (… of x.feats)`, alias/spread/argomento (`= x.feats;`, `[...x.feats]`, `f(x.feats)`; non la chiave di oggetto `feats: x.feats,`), `const { feats } = character`. Il confronto è per file.
- **ALLOWED** («deve vedere tutto: …» o «non e' character.feats: …»): featSlotUsage, featIdMatch, featSlotRows, characterRecalculator, characterSelections, levelSections, FeatsPanel, printLevels, archetypeDedication, featChoiceMigration, kineticistPlanMigration, featSelection, `types/character.ts` (migrateCharacter), MobileCharacterSheet (indice), mobileSheetUpdates, customSlotRemoval, clearFeatSlotConfirm, classChange, CharacterSheetPage, i file dei piani per indice (featPlanChoices, featurePlanChoices, featPlanChoicePreview, kineticistPlanChoices, kineticistJunctionSelection, PlanChoiceSummary), le viste a livello (planRecalc, characterAtLevel, animistApparitionCasting), `__reference__/specs/monk.ts`, e 5 falsi positivi (`classFeatures.ts`, i 4 modali archetipo con `summary.feats`).
- **PENDING** raggruppato in `PENDING_BY_BATCH` (ogni file diventa «da migrare (lotto X)»). Lotti, come in docs/report/sf2-talenti-attivi.md e HANDOFF: 1 effetti e situazionali (23 file), 2 motore e scheda (33), 3 SimpleFeats (26), 4a champion/cleric/druid (12), 4b dragonDisciple/exemplar/barbarianRage/beastLord/alchimia/customPack (12), **4c altri sistemi di classe e archetipi non ancora assegnati** (91: monk*, wizard*, rogue*, oracle*, investigator*, … fuori dai SimpleFeats; il report del pezzo 1 non li aveva censiti), 5 componenti desktop (13), 6 mobile/stampa/schede (2: battleFormTab, sheetTabs; il resto di mobile/stampa è già in ALLOWED o pulito).
- **L'elenco non invecchia**: una riga di PENDING o ALLOWED senza più letture grezze (file migrato, sparito) → rosso («tolta dall'elenco»). Un file non può stare in tutti e due.
- **Eccezione di riga**: `// feats-grezzo: <motivo>` sulla riga (o su quella prima) la esclude dal conteggio; marcatore senza motivo non vale.
- Motivi con formato verificato (PENDING `da migrare (lotto X)`, ALLOWED `deve vedere tutto: …` / `non e' character.feats: …`).

## Aggiornamento dopo l'unione dei lotti 2-6 (merge di lavoro/seguiti-finali-2)
Stato reale: ALLOWED 44 file, PENDING 150. Usciti da PENDING 52 file migrati (25 SimpleFeats, 10 modali/componenti, battleFormTab, sheetTabs, inventorArmor, classFeatEntries, ancestryBackgroundEffects, classSpellExtras, dedicationSpellcasting, deepLore, barbarianRage, beastLord, dragonDisciple, exemplarSpark, champion*, clericDivineFont, druidOrderSystem). Passati in ALLOWED con il motivo dei report sf2-attivi-*.md (10): clericDomainSystem, druidGaps, exemplarImmanence, customPack, archetypeDomainFeats, alchemicalCraftingFormulas, commanderSimpleFeats, FeatBrowser, DesktopCharacterLayout, SummonPickerModal. Nessun file nuovo con letture grezze.

Conteggi PENDING per lotto: **1 effetti 23, 2 motore e scheda 27, 3 SimpleFeats 1, 4a 4, 4b 5, 4c 90**.
Attenzione: oltre al lotto 1 e al 4c restano 37 file che i lotti uniti NON hanno migrato e NON hanno dichiarato «da lasciare grezzi» nei report:
- lotto 2 (27): data/{classGrantedSpells,devotionSpellSources,innateSpellSources}, allyOffers, archetypeSpellFeats, backgroundSkillFeat, characterActions, classArchetypeDedication, classFeatureChoices, dedicationAnalyzer, focusCalculator, grantedItems, grantedItemsLabels, preparedSlots, recalcAbilitiesSkills, recalcDefenses, recalcModifiers, recalcMovementSenses, rogueGrantedFeats, runesmithGrantedFeats, sheetStats, specializationGrantedFeats, spellHeightening, spellSources, summonModifiers, summonSources, treatWounds. Alcuni potrebbero girare gia' su una copia filtrata dal ricalcolo (il report motore lo dice per il corpo di `recalculateCharacterInner`, ma non per file): da verificare uno per uno.
- lotto 3 (1): necromancerSimpleFeats.
- lotto 4a (4): clericReminders, clericSyncretism, clericWeapon, druidWildShape.
- lotto 4b (5): alchemicalFamiliar, alchemistBombs, barbarianFeatEffects, barbarianFuryFeat, exemplarIkons.

## Come si usa quando un lotto si unisce
Il lotto che migra un file toglie la sua riga da `PENDING_BY_BATCH` (il test dice quale: «Righe non più vere»). Se il file deve conservare una lettura grezza motivata: o `// feats-grezzo: motivo` sulla riga, o spostarlo in ALLOWED con il motivo. Una lettura nuova in un file non elencato è rossa con il messaggio «usa getActiveFeats / characterHasFeatId».

## Test
10 test (verdi): 4 sul repo reale (nessun file sconosciuto, nessuna riga vecchia, nessun file in due elenchi, formato dei motivi) e 6 su sorgenti finti (forme riconosciute, forme pulite, commenti/marcatore, lettura nuova in file non elencato = rosso, riga di elenco senza letture = vecchia, file migrato). I test finti usano le stesse funzioni `unlistedFiles` / `staleEntries` del controllo reale.
Prova a mano: file sonda temporaneo `src/utils/zzProbeRawFeats.ts` con `c.feats.some(...)` → il test sul repo reale rosso con il nome del file e la riga; sonda cancellata (non committata).

## Comandi eseguiti
- `git checkout -B lavoro/sf2-attivi-guardia lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data` (serve al setup dei test del worktree nuovo; l'esecuzione supera 2 minuti).
- `npx vitest run src/utils/rawFeatsReads.audit.test.ts`: 10 verdi (e 1 rosso voluto con la sonda).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "src/utils/rawFeatsReads.audit.test.ts,docs/report/sf2-attivi-guardia.md"`: vedi sotto.

## Non verificato
- Suite completa e browser non eseguiti.
- Il test non conosce il tipo del ricevente: un `.feats` di un altro tipo conta come lettura (5 falsi positivi già in ALLOWED). Non cattura letture indirette (es. passare `character` a un helper che legge `character.feats`: quello è il file dell'helper) né `Object.values`/`JSON` su `character`.
- La classificazione in lotti di PENDING è mia: per i file fuori dalle liste dei brief (4c in particolare) il lotto è indicativo; il coordinatore la corregge spostando le righe.
- Letture grezze con altre forme (`character['feats']`) non coperte.

## Da ricontrollare nel browser
Niente (solo test).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: i `useMemo`/`useEffect` che passano da `getActiveFeats(character)` devono avere `character.variantRules` tra le dipendenze (errore visto in ImpulsePanel e FeatsPanel nei lotti 1-2): un controllo sulle dipendenze dei hook lo vedrebbe.
