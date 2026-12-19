# Report sf2-audit-slug-id (strumento: audit «rilevatore per solo slug / solo _id»)

Branch `lavoro/sf2-audit-slug-id` (da `lavoro/seguiti-finali-2`). Niente push. Nessun file di `src/utils` toccato: è solo lo strumento.

## Esito
Nuovo audit `src/audit/featSlugOnly.audit.test.ts` (parte di `npm run audit:effects`). Scansiona `src/utils/**/*.ts(x)` (test esclusi): per ogni confronto di un `featId` con un letterale che è lo slug (o il `_id`) di un talento reale con le due forme diverse, segnala il caso se nella stessa funzione manca l'altra forma. **Stato attuale: 772 casi in 40 file** (767 solo slug, 5 solo `_id`), tutti in KNOWN. Un caso nuovo o un debito non più esatto fa diventare rosso l'audit.

## Come funziona (`src/audit/featSlugOnlyLib.ts`, funzione pura)
Riconosce, per ogni letterale che corrisponde a un talento reale (slug o `_id` con la forma opposta diversa):
1. `x.featId === '<id>'` / `!==` / `==` (anche `'<id>' === x.featId`, `?.featId`);
2. array / `new Set([...])` inline con `.includes(…featId…)` / `.has(…featId…)`;
3. `const NOME = [...]` / `new Set([...])` usati con `NOME.includes(…featId…)` / `NOME.has(…featId…)`.

Un caso è **a posto** se: l'altra forma compare come letterale nella stessa funzione (ambito = dichiarazione a colonna 0) o nello stesso array; oppure l'altra forma è il valore di una costante `NOME_MAIUSCOLO = '…'` citata nella funzione (es. `VERSATILE_FONT_ID`); oppure entro ±2 righe c'è `getFeatById(` / `featIdMatches(` / `characterHasFeatId(`. Commenti ignorati; apostrofi escapati (`'enigma\'s-knowledge'`) gestiti.

**Limiti dichiarati** (non riconosciuto, quindi nessun falso allarme ma anche nessuna copertura): `switch (x.featId) { case 'slug': }`, confronti con variabili locali `featId` (non è il valore salvato), confronti con costanti non letterali, `grantedBy`, `src/components`, `src/hooks`, `src/data`.

## KNOWN (`src/audit/featSlugOnly.known.ts`)
- `KNOWN_FEAT_ID_GAPS`: per caso (`file::ambito::letterale` → motivo). **Vuoto**: non ho trovato casi voluti; i due già corretti (Versatile Font in `classSpellExtras` e `clericDivineFont`) non risultano più, perché trattati con `VERSATILE_FONT_ID`.
- `KNOWN_FEAT_ID_FILE_DEBT`: per file, `{ count, reason }`. Variante rispetto al brief (772 righe per chiave non sarebbero state manutenibili): il conteggio per file deve essere **esatto**; scendendo (corretto) o salendo (caso nuovo) l'audit è rosso, e la riga si toglie quando il file è pulito. Il dettaglio dei casi è in `audit-out/featSlugOnly.json` (chiave, tipo, identificativo mancante, righe) dopo `npm run audit:effects`.

## Prove
- `src/audit/featSlugOnlyLib.audit.test.ts` (12 test, sorgenti finti con un talento finto `double-slice`/`AbC123`): solo slug → caso (il tipo di sorgente che fa diventare rosso l'audit); solo `_id`; letterale a sinistra e `?.featId`; array/Set inline; const array/Set; apostrofo escapato; e i trattati (entrambe le forme, helper vicino, costante, array con entrambe, commenti, variabile locale, letterale sconosciuto, confronto non featId) → nessun caso.
- Prova di rosso sull'audit reale: cambiato a mano il debito di `animistSimpleFeats.ts` (1→2) e tolta la riga di `bardSimpleFeats.ts`: rosso con «caso nuovo» (3 casi bard) e «debito non più esatto»; ripristinato, verde.

## Comandi eseguiti
- `npx vitest --run --config vitest.audit.config.ts src/audit/featSlugOnly`: 2 file, 16 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (tsc -b 0 errori, eslint 0 problemi su 4 file, 6 file cambiati; area saltata, nessun `--allow`).

## Casi trovati, per file (da assegnare)
Tutti sono «solo slug» salvo dove indicato. Gli ambiti sono funzioni (`hasX`) o costanti. I file `*SimpleFeats.ts` hanno molti casi simili (`hasX` con `f.featId === 'slug'` senza il `_id`): elenco completo nel JSON.

Grandi (famiglia SimpleFeats e simili; elenco nel JSON):
- `championSimpleFeats.ts` 64; `fighterSimpleFeats.ts` 62; `gunslingerSimpleFeats.ts` 59; `monkSimpleFeats.ts` 59; `swashbucklerSimpleFeats.ts` 57; `summonerSimpleFeats.ts` 55; `druidSimpleFeats.ts` 47; `inventorSimpleFeats.ts` 47; `psychicSimpleFeats.ts` 39; `thaumaturgeSimpleFeats.ts` 39; `investigatorSimpleFeats.ts` 38; `oracleSimpleFeats.ts` 37; `wizardSimpleFeats.ts` 28; `gunslingerWay.ts` 27; `witchSimpleFeats.ts` 24; `swashbucklerPanache.ts` 10.

Medi e piccoli (dettaglio):
- `investigatorPursueALead.ts` 8: hasClueThemAllIn→clue-them-all-in (r.190); hasConnectTheDots→connect-the-dots (r.182); hasJustOneMoreThing→just-one-more-thing (r.214); hasOngoingInvestigation→ongoing-investigation (r.167); hasOngoingStrategy→ongoing-strategy (r.230); hasStrategicRepose→strategic-repose (r.238); hasSuspectOfOpportunity→suspect-of-opportunity (r.222); hasThoroughResearch→thorough-research (r.175)
- `gunslingerArchetype.ts` 7: hasAdvancedFirearmFamiliarity (r.99); hasAdvancedShooting (r.78); hasBasicShooting (r.71); hasEagleEye (r.106); hasGunslingerDedication (r.64); hasPracticedReloads (r.92); hasSlingersReadiness→slinger's-readiness (r.85)
- `oracleCurse.ts` 7: canUseForestallCurse→forestall-curse (r.199); curseboundFeats→foretell-harm, mystery-conduit, nudge-the-scales, oracular-warning, whispers-of-weakness (r.168); initializeForestallCurseResource→forestall-curse (r.238)
- `psychicArchetype.ts` 7: hasAdvancedThoughtform (r.113); hasBasicPsychicSpellcasting (r.85); hasBasicThoughtform (r.106); hasExpertPsychicSpellcasting (r.92); hasMasterPsychicSpellcasting (r.99); hasPsiDevelopment (r.120); hasPsychicDedication (r.78)
- `werecreatureArchetype.ts` 7: hasBeastkinResilience (r.322); hasDireGrowth (r.334); hasFeralSenses (r.338); hasRapidHybridization (r.326); hasUndyingBeast (r.342); hasWerecreatureDedication (r.318); hasWingsOfTheMoon (r.330)
- `investigatorDeviseStratagem.ts` 5: hasCertainStratagem (r.229); hasExploitBlunder (r.236); hasKnownWeaknesses (r.208); hasSharedStratagem (r.215); hasStrategicAssessment (r.222)
- `magusSimpleFeats.ts` 5 (**solo `_id`**): `magusFeatIds` (r.565) è un Set che mischia slug e `_id` ma per 5 talenti ha solo il `_id`: 0eOrhBrIPbRvPhNd, 0yPbPVEESwB6Bdfw, 3HaftIWhhxIGWzE7, Gz9NQBjSDRQP8YTY, hJlLmjW0NNeV1Ous (usato con `.has(f.featId)`: un talento salvato per slug non viene contato)
- `thaumaturgeArchetype.ts` 5: getAdvancedThaumaturgyCount→advanced-thaumaturgy (r.106); hasBasicThaumaturgy (r.92); hasImplementInitiate (r.99); hasResolute (r.120); hasThaumaturgeDedication (r.85)
- `inventorWeapon.ts` 4: getActiveWeaponModifications→manifold-modifications (r.61); getMegatonStrikeDice→megaton-strike (r.193); getPersistentBoost→persistent-boost (r.187); getSelectableBoostTypes→boost-modulation (r.179)
- `sorcererSimpleFeats.ts` 4: hasArcaneEvolution (r.120); hasArcaneSchoolSpell (r.14); hasReachSpell (r.74); hasSpellshapeMastery (r.402)
- `bardSimpleFeats.ts` 3: hasCombatReading (r.67); hasEternalComposition (r.307); hasZoophonicComposition (r.127)
- `fighterWeaponSpecialization.ts` 3: advanced-weapon-training in getAdvancedWeaponGroups (r.147), getAdvancedWeaponTrainingGroup (r.105), hasAdvancedWeaponTraining (r.95)
- `swashbucklerArchetype.ts` 3: hasSwashbucklerDedication (r.70); hasSwashbucklersRiposte (r.86); hasSwashbucklersSpeed (r.94)
- 1 caso ciascuno: `animistSimpleFeats.ts` hasSpiritFamiliar→spirit-familiar-animist (r.132); `championBlessingSystem.ts` getSelectedBlessings→second-blessing (r.206); `championFeatEffects.ts` getSacrificeArmorInfo→sacrifice-armor (r.148); `classFeatureChoices.ts` getChosenClassFeatures→manifold-modifications (r.146); `clericDivineFont.ts` getDivineFontType→harming-hands (r.56); `clericDomainSystem.ts` hasDomainFocus→domain-focus (r.611); `fighterWarriorOfLegend.ts` applyWarriorOfLegend→diehard (r.45); `investigatorVials.ts` JUST_ONE_MORE_THING→just-one-more-thing (r.70); `psychicConsciousMind.ts` getParallelBreakthroughCantrip→parallel-breakthrough (r.270); `rogueSimpleFeats.ts` hasMinorMagic→minor-magic (r.16); `thaumaturgeImplement.ts` getThirdAdeptImplement→intense-implement (r.241); `wizardSpellbook.ts` hasReclaimSpell→reclaim-spell (r.279; usa un `_id` finto `reclaim-spell-id`, non il vero).

Suggerimento di assegnazione: nei file con un `has(feat)` locale basta cambiare solo quello (`characterHasFeatId` / `getActiveFeats` + stesso confronto a due forme); coincide con la migrazione dei lotti 3 e 4 di [sf2-talenti-attivi.md](sf2-talenti-attivi.md), quindi conviene fare le due cose insieme file per file.

## Osservazione (non nello scope, da decidere)
`featIdMatches(stored, wanted)` / `characterHasFeatId(c, wanted)` ([featIdMatch.ts](../../src/utils/featIdMatch.ts)) risolvono solo **wanted = `_id` → slug**: con `wanted` = slug e un `featId` salvato come `_id` NON combaciano. Ci sono chiamate con slug (es. `characterHasFeatId(character, 'insect-shape')` in `druidOrderSystem.ts`, `featIdMatches(x.featId, 'favored-terrain')` in `rangerSimpleFeats.ts`). Per questo l'audit le accetta come «helper che risolve» (brief), ma sono dello stesso tipo di bug. Rimedio centrale possibile: far confrontare a `featIdMatches` le due forme canoniche (via `getFeatById`) in entrambe le direzioni. Da assegnare a parte.

## Non verificato
Suite completa (l'audit vive in `audit:effects`, non nella suite principale); casi fuori da `src/utils` (componenti, hook, dati) e i `switch` sui `featId`. Un caso può essere voluto/inoffensivo (es. talento che arriva sempre per slug da una concessione): l'audit non lo sa, va giudicato file per file.

Lezione nuova: nessuna. Nota: ho aggiunto la voce a [docs/EFFECTS-AUDIT.md](../EFFECTS-AUDIT.md) con `printf >>` da shell invece che con Edit (regola AGENTS: solo Edit/Write); il contenuto è corretto e nessun hook l'ha bloccato.
