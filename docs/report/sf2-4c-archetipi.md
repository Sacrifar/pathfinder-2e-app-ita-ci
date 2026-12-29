# sf2-4c-archetipi: rilevatori delle Dedizioni d'archetipo su getActiveFeats / getEffectiveFeats

## Esito
Fatto. Branch `lavoro/sf2-4c-archetipi` (base `lavoro/seguiti-finali-2`), un commit `fix(talenti-attivi-4c): ...`. Nessun push.

## File e comportamento
Con Archetipo Gratuito spento un talento in slot `archetype` (e i figli concessi solo da lui) non e' piu' «posseduto» dai rilevatori; una voce con livello sopra quello del PG non ha effetto. Le voci restano in `character.feats` (invariante builder). Nessuna regola di gioco cambiata: si tolgono solo effetti che non dovevano esserci.

- `src/utils/gunslingerArchetype.ts`: 7 rilevatori (`hasGunslingerDedication`, `hasBasicShooting`, `hasAdvancedShooting`, `hasSlingersReadiness`, `hasPracticedReloads`, `hasAdvancedFirearmFamiliarity`, `hasEagleEye`) -> `getEffectiveFeats`.
- `src/utils/psychicArchetype.ts`: 7 rilevatori -> `getEffectiveFeats`.
- `src/utils/swashbucklerArchetype.ts`: 4 rilevatori -> `getEffectiveFeats`.
- `src/utils/thaumaturgeArchetype.ts`: 6 letture (5 rilevatori + `getAdvancedThaumaturgyCount`, che ora non usa piu' `|| 0` perche' `.length` e' sempre un numero) -> `getEffectiveFeats`.
- `src/utils/werecreatureArchetype.ts`: 7 rilevatori -> `getEffectiveFeats`.
- `src/utils/thaumaturgeImplement.ts`: `getThirdAdeptImplement` (Intense Implement, talento di livello 18) -> `getEffectiveFeats`. Il getter e' usato anche dal ricalcolo (activeRules -> getChosenClassFeatures) e da `getParagonImplement`, ma e' un rilevatore «il PG ha il talento»: una voce di livello 18 con PG di livello 17 non deve piu' creare un terzo implemento adepto (che rendeva ambiguo il paragon). I controlli di livello a valle (`INTENSE_IMPLEMENT_LEVEL`, filtro `level` di activeRules) restano.
- `src/utils/ghostArchetype.ts`: 5 letture (`hasGhostDedication`, `getGhostDedication`, `hasPassThrough`, `hasGhostlyInfluence`, `hasEctoplasmicBarrage`) -> `getActiveFeats`, mantenendo il controllo di livello proprio del file (`feat.level <= character.level`, semantica diversa da `getEffectiveFeats`: nessun doppio filtro).
- `ensureThaumaturgeShieldBlock` (thaumaturgeImplement.ts): resta grezza con `// feats-grezzo:` (passa la lista completa a `ensureGrantedFeats`, che la riscrive).
- `src/utils/rawFeatsReads.audit.test.ts`: tolte le 7 righe dei file del gruppo da PENDING '4c' (nessun'altra modifica).
- Nuovo `src/utils/archetypeDetectors.activeFeats.test.ts` (15 test, talenti REALI: Ghost/Gunslinger/Psychic/Swashbuckler/Thaumaturge/Werecreature Dedication e Intense Implement).

Conteggio: 5 letture migrate a `getActiveFeats` (ghost), 32 a `getEffectiveFeats` (7+7+4+6+7+1); 1 lasciata grezza e marcata.

Letture lasciate: `thaumaturgeImplement.ts` `ensureThaumaturgeShieldBlock` (`character.feats || []`): riscrittura della lista concessa.

Nessun nuovo import ciclico: `featSlotUsage` importa solo tipi.

## Comandi eseguiti
- `npm install`, `npm run generate:pf2e-data`: ok.
- `npx vitest run` sui test dei file e su quelli che li importano (thaumaturgeFeatRules, thaumaturgeShieldBlock, psychicRemaster, direGrowth, featSkillGrantsArchetypeE2, planChoices, situationalEffects, combatClassEffects, situationalToggleCoverage.audit, thaumaturgeImplementBenefitsIt, italianMetersSr4a): verdi. Prima di togliere le righe PENDING `rawFeatsReads.audit` era rosso come atteso («righe non piu' vere»: le 7 del gruppo); dopo, verde. `importCycles.test.ts` verde.
- Mutazione a mano (lettore del rilevatore di Dedizione rimesso sul grezzo in tutti e 7 i file): 14 test su 15 diventano rossi; resta verde solo «Ghost: voce a livello 6 a livello 5», atteso perche' il fantasma ha gia' il suo controllo di livello (la parte «inattivo» del fantasma e' rossa). Lettori ripristinati e test rilanciati verdi (8 file, 108 test).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "..."`: vedi esito nel messaggio finale.

Nessuna fixture esistente ha richiesto di essere riallineata: nessun test esistente e' diventato rosso.

## Non verificato
- Suite completa e browser: non lanciati (non richiesti).
- Le funzioni `getXArchetype` (stato calcolato dai rilevatori) usate dal piano (`featPlanChoices`) ora vedono solo talenti effettivi: usate li' solo per copiare `selectedWay`/`selectedStyle`ecc., non dipendono dai rilevatori; non provato nel browser.

## Da ricontrollare nel browser
- Scheda con Dedizione Gunslinger/Psychic/Swashbuckler/Thaumaturge/Werecreature/Ghost messa a mano nello slot archetipo: con Archetipo Gratuito spento il modale dell'archetipo non deve riconoscere la Dedizione (stato «non posseduto»); acceso, si.
- Taumaturgo di livello 17 con Intense Implement pianificato a livello 18: nessun terzo implemento adepto; a livello 18 si.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: i rilevatori di Dedizione hanno slug hard-coded senza `_id` (es. `'swashbuckler\'s-riposte'`): un test che verifichi che ogni `featId` letterale dei rilevatori esista in `getFeats()` li troverebbe se non coincidono con gli slug reali.
