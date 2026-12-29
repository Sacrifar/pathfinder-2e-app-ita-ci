# sf2 lotto 1: effetti e situazionali su getActiveFeats

## Esito
Fatto (esiti delle verifiche in «Comandi eseguiti»). Branch `lavoro/sf2-attivi-effetti` (base `lavoro/seguiti-finali-2`), commit sul branch, nessun push. I `*SimpleFeats` non sono toccati (li fa `lavoro/sf2-talenti-effettivi` con `getEffectiveFeats`); `SituationalEffectsPanel.tsx` non toccato.

## File e comportamento
Regola: con Archetipo Gratuito spento un talento in slot `archetype` (e il figlio concesso solo da lui) non «è posseduto» da chi decide il possesso/applica gli effetti. Le 23 voci del lotto 1 di `rawFeatsReads.audit.test.ts` sono tutte uscite da PENDING.

Migrate a `getActiveFeats(character)` (lettura «possiede/applica»):

| File | Letture migrate |
|---|---|
| `activeRules.ts` | `ancestryFeaturesOf` (GrantItem dei talenti), `getActiveRules` (regole dei talenti), `buildSheetFacts` (slug dei talenti, roll options delle scelte): tutta la catena di regole, spunte (`collectSituationalEffects`) e predicati `feat:<slug>` |
| `activeFeatBonuses.ts` | Well-Versed (2 punti) |
| `archetypeChoiceOptions.ts` | domini di Domain Acumen |
| `customEffects.ts` | effetti dei talenti del pacchetto personalizzato |
| `effectInstances.ts` | livello minimo dell'effetto «proprio» del talento (`ownEffectMinLevel`) |
| `effectSuggestions.ts` | talenti posseduti per i suggerimenti di effetti, `hasEnhancement` |
| `featChoiceOptions.ts` | predicato `feat:<x>` delle scelte, opzioni Miglioria dell'Automa, scelte in sospeso (`getPendingFeatChoices`) |
| `featDailyPicks.ts` | `listFeatDailyPicks`, `featRulePickState`, `featRuleNeedsMissingPick`, `featRuleReadsEmptyPick`, `isFeatOwnOptionAtom` |
| `featGrantedActions.ts` | azioni concesse da regole dei talenti (due letture); firma con `variantRules` |
| `featPredicates.ts` | `processRollOptions` |
| `featProficiencies.ts` | competenze dei sotto-talenti |
| `featSkillEffects.ts` | effetti sulle abilità, GrantItem di abilità, incantesimi innati da talenti, abilità delle divinità dalle Dedizioni |
| `featSkillGrantWalk.ts` | abilità di Witch Dedication, Lore aggiuntivi concessi |
| `grantedUnarmedStrikes.ts` | `hasFeatNamed`; firma con `variantRules` |
| `initiativeSkill.ts` | `hasInitiativeFeat` (Battle Planner, ecc.) |
| `initiativeSubstitution.ts` | sostituzione dell'iniziativa |
| `originGrants.ts` | `getAdoptedAncestrySlugs` |
| `prereqValidator.ts` | tutti i controlli di possesso dei prerequisiti (10 punti: `hasVersatilePerformance`, dedizioni «A o B», talento esatto, lineage, Dedizione per archetipo, Muse, nome del talento) |
| `spellDamageMaterial.ts` | `getSpellDamageMaterial` |
| `weaponFamiliarity.ts` | Unconventional Weaponry e simili |
| `characterActions.ts` | una sola riga: `getFeatGrantedActionNames` ora vuole `variantRules`, passata dal personaggio (non decisione di possesso) |

Lasciate grezze di proposito (segnate `// feats-grezzo: motivo` o in ALLOWED):
- `featAvailability.ts`: `isFeatTaken` (un talento inattivo resta «preso» per il builder, non si riprende) e il tetto `maxTakable` del pacchetto (conta anche le copie inattive).
- `featChoiceDisplay.ts`: chiave = indice in `character.feats` (voci complete).
- `featChoiceOptions.ts`: `takenByCopies` e `takenFeats` (scelte già fatte dalle copie, anche inattive: nessun doppione quando la variante si riaccende).
- `featDailyPicks.ts`: `setFeatDailyPick` (scrive la scelta sulla voce nella lista completa).
- `featSkillEffects.ts`: due controlli di presenza della lista (`if (character.feats)`), il filtro è `getActiveFeats` nel ciclo.
- `originGrants.ts`: `ensureOriginGrantedFeats` (riscrive la lista), `spellDamageMaterial.ts`: `clearSpellDamageMaterial` (azzera la scelta spesa, anche sulle copie inattive), `prereqValidator.ts`: `buildSlugFeatIds` (copia con id in slug sulla lista completa).
- `heritageFeatChoices.ts`: tutto il file in ALLOWED (riscrive il talento del retaggio e le voci che concede; il talento del retaggio non sta in slot archetipo).

Audit (`rawFeatsReads.audit.test.ts`): lotto 1 rimosso da PENDING (commento di riga), aggiunto ALLOWED per `heritageFeatChoices.ts`.

### Test esistenti adattati (solo la fixture, nessuna attesa cambiata)
La prima suite completa ha avuto 22 rossi in 8 file: tutti con un talento in slot `archetype` costruito a mano con la variante di default (Archetipo Gratuito spento), che ora, correttamente, è inattivo per `getActiveRules` / prerequisiti / azioni concesse. Le fixture dichiarano ora `variantRules.freeArchetype: true` (il caso reale in cui quel slot esiste), le asserzioni restano come prima: `levelSections.test.ts` (Palatine Detective/Eldritch Archer), `__reference__/stacking.test.ts` (Posizione della Gru), `characterAtLevel.test.ts` (due helper `fighter`), `direGrowth.test.ts`, `situationalEffects.test.ts` (Dire Growth), `mindSmithWeapon.test.ts`, `fixQaSeguiti3.test.ts`, `prereqValidatorFeatNames.test.ts`.
- `src/audit/featSlugOnly.known.ts`: tolta la riga `clericDivineFont.ts` (debito dichiarato 1, casi 0): era già rossa sulla base, dal merge `sf2-versatile-font` (Versatile Font riconosciuto per `_id`); fuori area, ma l'audit chiede di togliere la riga.
- `importCycles.test.ts` rosso anche sulla base (ciclo `data/custom*Loaded … utils/featSlotUsage`, già segnalato): non mio, non toccato.

## Prova
`src/utils/sf2AttiviEffetti.test.ts` (9 test), tutti con FA spento / acceso e la voce che resta in `feats`:
- Twitchy in slot `archetype`: `getActiveRules` e `collectSituationalEffects` (spunta sul tiro +1 CA/TS) assenti con FA spento, presenti con FA acceso; stesso talento in slot `class` resta attivo; giro con `recalculateCharacter` spento → acceso.
- Aquatic Pirouette: roll option (`buildSheetFacts`, `processRollOptions`) assente / presente.
- Well-Versed (`getActiveFeatBonuses`), Battle Planner (`hasBattlePlanner`), Versatile Performance (`hasVersatilePerformance`), `hasFeatNamed`, azioni concesse da un talento (`getFeatGrantedActionNames`), suggerimenti di effetti (`getSuggestedEffects`).
- Mutazione provata a mano e ripristinata: con `activeRules.getActiveRules` e `effectSuggestions.ownedFeatNames` riportati al grezzo, 4 test su 9 diventano rossi.

## Comandi eseguiti
- `git checkout -B lavoro/sf2-attivi-effetti lavoro/seguiti-finali-2`.
- `npx tsc -b`: errori di tipo sulle firme `Pick<Character, 'feats'>` (richiedono `variantRules`) corretti (`featGrantedActions`, `grantedUnarmedStrikes`) e sul chiamante `characterActions`.
- `npx vitest run src/utils/rawFeatsReads.audit.test.ts`: 10 verdi. `npx vitest run src/utils/sf2AttiviEffetti.test.ts`: 9 verdi.
- Suite completa (`npx vitest run --maxWorkers=2`, stato finale): 894 file verdi, 1 rosso = `importCycles.test.ts` (ciclo della base, identico, nessun mio file dentro); 12531 test verdi. Prima delle fixture adattate: 22 rossi in 8 file (vedi sopra).
- `npm run audit:effects`: 20 file, 117 test verdi (include featSlugOnly, rawFeatsReads non è in audit:effects ma gira nella suite: verde).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow <35 file>`: ESITO VERDE (area, residui, i18n, dati, tsc -b, eslint).

## Da ricontrollare nel browser
- Scheda con una Dedizione e un talento con effetto numerico (es. Nervoso/Twitchy, Ben Addestrato/Well-Versed) messi a mano in slot archetipo, variante Archetipo Gratuito spenta: nessuna spunta sul tiro, nessun bonus nei totali, nessuna azione concessa, nessun effetto suggerito dalla libreria; accendendo la variante tornano.
- Prerequisiti nel selettore talenti con la Dedizione in slot archetipo e FA spento: i talenti che la richiedono non risultano soddisfatti.

## Non verificato
- Nessuna prova nel browser. `*SimpleFeats` e `SituationalEffectsPanel.tsx` non toccati (altre sessioni).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: il test `rawFeatsReads` conta come lettura grezza anche `if (character.feats) {` (pattern «argomento»: `(x.feats)`), un semplice controllo di presenza: forzato un marcatore `// feats-grezzo:` inutile. Escludere `if (…feats)` / `!…feats` dallo scanner.
