# sf2-talenti-effettivi: passo 0, `getEffectiveFeats` e migrazione dei `*SimpleFeats.ts`

## Esito
Fatto (punti 1-4). Branch `lavoro/sf2-talenti-effettivi` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push.

## File e comportamento
- `src/utils/featSlotUsage.ts`: nuova `getEffectiveFeats(character)` = `getActiveFeats` + `(f.level ?? 1) <= (character.level || 1)`. `getActiveFeats` invariata (livello lasciato ai chiamanti che mostrano o pianificano voci future).
- Migrazione di 24 dei 26 `src/utils/*SimpleFeats.ts` (`getActiveFeats(character)` → `getEffectiveFeats(character)`, Edit con `replace_all` per file + riga di import; nessuno script di riscrittura): **977 siti** migrati. Non toccati: `exemplarSimpleFeats.ts` (`getExemplarFeats` ha già il proprio filtro di livello) e `necromancerSimpleFeats.ts` (nessuna lettura di `feats` con `getActiveFeats`).
- **Escluse e annotate** (restano su `getActiveFeats`, con commento nel codice «vede anche le voci pianificate»): elenchi e contatori per il piano/builder.
  - champion: `getChampionFeats`, `getChampionFeatsByLevel`, `getChampionFeatCountByLevel`
  - fighter: `getAllFighterFeats`, `getFighterFeatsByLevel`, `countFighterFeatsByLevel`
  - oracle: `getCurseboundFeats`, `getOracleFeatCountAtLevel`, `getAllOracleFeats`
  - ranger: `getRangerFeatCount`, `getRangerFeatsByLevel`
  - magus: `getMagusFeatCount`
  - druid: `getAnimalOrderFeats`, `getLeafOrderFeats`, `getStormOrderFeats`, `getUntamedOrderFeats`, `getDruidFeatCount` (solo l'helper locale `hasFeat` è migrato)
  - commander: `grantLevel` (serve il livello di presa del genitore anche se sopra il livello attuale)
  - Residui `getActiveFeats(` nei `*SimpleFeats.ts`: 18 righe, tutte annotate o in `getExemplarFeats`.
- Contatori che danno effetto (non elenchi) sono migrati: `getDomainAcumenCount`, `getArcaneBreadthCount`, i conteggi Witch (`getWitchsArmamentsCount`, lezioni), `getDailyScrollSlots`/`getDailyTalismanCrafting` (Thaumaturge), `getFavoredTerrain` (Ranger), `getWildNailsDamage`.
- Test:
  - `src/utils/effectiveFeats.test.ts` (6 test, nuovo): sopra il livello escluso / al livello incluso / `feats` intatto; inattivo d'archetipo escluso (e sopra il livello anche da acceso); livello mancante (ripiego 1); sottoinsieme di `getActiveFeats`; regressione **A** (Guardiano L4 con `shield-warfare` a L6: `calculateWeaponDamage` Shield Bash `1d4 + 1`, a L6 `1d6 + 1`, anche con `_id`) e **B** (Alchimista L4 con `pernicious-poison` a L6: `hasPerniciousPoison` e `hasPerniciousPoisonAvailable` false, a L6 true).
  - Fixture alzate (asserzioni invariate): vedi «Rossi».

## Misura: `vitest run --maxWorkers=3` (equivalente della prima parte di `test:all`; `generate:pf2e-data` già fatto)
- Primo giro con la sola migrazione: **894 file, 890 verdi, 4 rossi file / 5 test rossi** (12 519 verdi, 4 skip).

### Rossi (5)
| # | test | causa | azione |
|---|---|---|---|
| 1 | `classSimpleFeats.activeFeats.e.test.ts` › psychic › Amp Focus by _id | PG L10, voce `ikjPRBeBUWV6hYFF` presa a L12 (livello casuale della fixture) | PG a L12 (`make(..., { level: 12 })`), asserzione invariata |
| 2 | stesso file › wizard › hasWizardFeat | PG L10, voce `shift-spell` a L14 | `wizard = { classId, level: 14 }`, asserzione invariata |
| 3 | `oracleSimpleFeats.activeFeats.test.ts` › con Archetipo Gratuito acceso | `createEmptyCharacter()` L1, voce `domain-acumen` a L2 | `withFeats` con `level: 20`, asserzione invariata |
| 4 | `importCycles.test.ts` | ciclo `customPack.ts → featSlotUsage.ts → pf2e-loader → … → types/character → customPack` **già presente sul branch base** (`customPack.ts:24` importa `getActiveFeats` da `featSlotUsage`; HANDOFF: «ciclo import da rompere»); non introdotto da questo lavoro (nessun import nuovo in `featSlotUsage.ts`) | non toccato, **segnalato** |
| 5 | `sessionCharacter.test.ts` › sessione da giocatore | passa da solo (3 file, 27 test verdi); rosso solo nella suite completa: stato condiviso (`isolate: false`, store/localStorage) | non toccato, flaky di ordine |

Nessun rosso in cui il test volesse davvero l'effetto di un talento sopra il livello: nessuna domanda al coordinatore.
- Dopo le correzioni: i 3 file toccati + `sessionCharacter` = 27 test verdi.
- Il test `rawFeatsReads.audit.test.ts` e gli altri `*.activeFeats.*.test.ts` sono verdi nel giro completo.

## Aggiornamento dopo il merge di `lavoro/seguiti-finali-2` (rottura del ciclo di import)
Merge pulito nel branch (commit `951a88a18`). `featSlotUsage.ts` non importa più valori dal loader (resolver registrato con `registerFeatSlugResolver`); `getEffectiveFeats` non aggiunge import. Riverificati: `tsc -b` 0 errori; `importCycles.test.ts` VERDE (il rosso n. 4 sopra è chiuso dal merge), `effectiveFeats`, `featSlotUsage.resolver`, `rawFeatsReads.audit`, i due file con le fixture alzate, `archetypeFeatInactive`, `archetypeActiveReaders`: 8 file, 58 test verdi.

## Correttivo della revisione (3 BASSE)
1. `commanderSimpleFeats.ts` `grantLevel`: commenti riscritti. La concessione (Lengthy Diversion / Battle Medicine) parte solo quando il genitore è EFFETTIVO (`active` usa `hasDeceptiveTactics`/`hasOfficersMedicalTraining`, che leggono `getEffectiveFeats`, come Predictive Purchase del Ladro). Il livello della concessione è il minimo tra le copie effettive; il vecchio ripiego sul grezzo era irraggiungibile (senza copia effettiva `active` è falso e il livello non serve) e il vecchio `getActiveFeats` dava lo stesso minimo (il minimo delle copie attive è sempre una copia effettiva quando ne esiste una): comportamento invariato, codice semplificato su `getEffectiveFeats` (import di `getActiveFeats` tolto).
2. `commanderSimpleFeats.test.ts`: nuovo test: Comandante L2 con `deceptive-tactics` preso a L4 → nessuna voce con `grantedBy: feat:deceptive-tactics:lengthy-diversion`; a L4 → voce a L4; scendendo a L2 sparisce di nuovo; voce del genitore sempre intatta (1). Stessa regola per Officer's Medical Training / Battle Medicine (L1 con parente a L2: niente; L2: concessa a L2).
3. Componenti con possesso/effetto su `getActiveFeats` → `getEffectiveFeats` (grep di `getActiveFeats(` in `src/components`: 17 punti, 7 file):
   - migrati: `AnimistModal.tsx` (`hasEternalGuide`), `CommanderModal.tsx` (Pennant of Victory), `DesktopCharacterLayout.tsx` (`characterHasImpulses`: Kineticist Dedication), `DruidModal.tsx` (Fire Lung), `InventorModal.tsx` (memo `activeFeats`: Manifold Modifications, Munitions Master, Full Automation, Boost Modulation), `ClassModalHost.tsx` (Dedizione che apre il modale d'archetipo), `GuardianModal.tsx` (posture utilizzabili: nuovo memo `effectiveFeats`).
   - lasciati su `getActiveFeats` (elenchi/piano/già filtrati per livello): `DruidModal` righe 122/569/590 (elenco talenti d'ordine, usa le liste escluse nel passo 0), `GuardianModal` `ownedFeats` (elenco dei talenti di classe), `RunesmithModal` (elenco dei talenti Runesmith), `ImpulsePanel`, `KineticistModal`, `NecromancerModal`, `MyAllyOffersSection` e `SummonPickerModal` (già filtrano per `level <= character.level` o passano il livello all'util).
   - Test: `AnimistModal.eternalGuide.dom.test.tsx` (4): PG L20 con Guida Eterna a L20 → sezione visibile; PG L18 con la voce a L20 → nessuna sezione e la voce resta in `feats`; slot d'archetipo con Archetipo Gratuito spento → nascosta, acceso → visibile. Mutazione (`character.feats` grezzo in `hasEternalGuide`): 2 rossi; ripristinato. Montato con il vero `LanguageProvider`.

Verifiche del correttivo (dopo `git merge lavoro/seguiti-finali-2`, HEAD sul branch): `tsc -b` 0 errori; 17 file di test, 165 verdi (commander, effectiveFeats, rawFeatsReads.audit, AnimistModal.eternalGuide, InventorModal.talentiRipetuti, i due file con fixture alzate, tutti i `*SimpleFeats*`/`classSimpleFeats*`). **1 rosso: `importCycles.test.ts`**: nuovo ciclo `agileShieldGrip → armorSpecialization → barbarianFeatEffects → bardComposition → classFeatureStrikes → fighterStrikeModifiers → initiativeSkill → investigatorVials → optionalRollStore → pf2e-math → recalcDefenses → situationalEffects` portato dal branch base (file introdotto da `5626d8fb1`/`1a93112a8`); nessuno di questi file differisce da `lavoro/seguiti-finali-2` e questo lavoro non aggiunge import in essi. Non toccato, da rompere sul base.

## Comandi eseguiti
- `npx tsc -b`: 0 errori (dopo la migrazione).
- `npx vitest run --maxWorkers=3` (suite principale): come sopra.
- `npx vitest run` sui 3 file corretti + sessionCharacter: 27 verdi.
- `npm run audit:effects`: 17 file, 97 test verdi.
- `check:delegato`: vedi messaggio al coordinatore.

## Da ricontrollare nel browser
- Guardiano L4 con Shield Warfare preso a L6: danno dello Scudo invariato (1d4); a L6 sale. Alchimista L4 con Pernicious Poison a L6: la voce non compare nel pannello veleni. Quando si scende di livello nel builder i talenti sopra il livello non danno più effetto in tutti i pannelli di classe, e tornano risalendo.

## Non verificato
- `test:isolated` (`gmItemLibraryCloud`) non lanciato: non coinvolto.
- Dopo la correzione delle fixture non ho rilanciato l'intera suite, ma i 4 file rossi.
- Le funzioni di elenco/contatore escluse sono state scelte per natura (piano/builder), non una per una con prova nel browser.
- Fuori dai `*SimpleFeats.ts` restano molti rilevatori senza filtro di livello (altre utils, es. `pf2e-math`, `sheetStats`, `alchemistPoisons` che usa direttamente `character.level`): passi successivi.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento (già proposto in `sf2-livello-has.md`): audit statico dei `getActiveFeats(` residui nei `*SimpleFeats.ts` (devono essere solo elenchi/contatori annotati).
- Lezione: un `cd` in una chiamata Bash persiste anche per le chiamate dopo (già nella lista breve); usare percorsi assoluti o subshell.
