# sf2-4c gunslinger-fighter: letture di character.feats (Pistolero e Guerriero)

## Esito
Fatto. Branch `lavoro/sf2-4c-gunslinger-fighter` (commit: vedi git log). Nessun push, nessun merge.

## File e comportamento
Regole di gioco invariate: la migrazione toglie solo effetti di talenti inattivi (slot archetype con Archetipo Gratuito spento) o non ancora presi (livello voce > livello PG).

- `gunslingerWay.ts`: 27 rilevatori `has<Talento>` (Sword and Pistol ... Ricochet Legend) da `character.feats?.some` a `getEffectiveFeats(character).some` (effetto, fuori dal ricalcolo).
- `fighterStanceSystem.ts`: `getFighterStanceFeats` e `hasFighterStance` a `getEffectiveFeats` (2 letture; `getAvailableStances` e `setActiveFighterStance` ne ereditano).
- `fighterStrikeModifiers.ts`: `hasFeatSlug` a `getEffectiveFeats` (1 lettura; slug e _id invariati).
- `fighterWeaponSpecialization.ts`: `hasAdvancedWeaponTraining`, `getAdvancedWeaponTrainingGroup`, `getAdvancedWeaponGroups` a `getEffectiveFeats` (3 letture).
- `fighterCombatFlexibility.ts`: `findUltimateFlexibilityEntry` a `getActiveFeats(...).find` (e' dentro piano/ricalcolo via `getCombatFlexibilitySlotLevel`; il controllo di livello proprio della funzione resta, non duplicato); `canAddTemporaryFeat` a `getEffectiveFeats` (correttivo 2: una copia permanente sopra il livello del PG non ha effetto e non impedisce lo specchio). Vedi «Correttivi» sotto per `ownedFeatKeys` e `owned` di `syncTemporaryFeats`.
- `fighterWarriorOfLegend.ts`: il controllo «ha gia' Diehard» in `applyWarriorOfLegend` (dentro il ricalcolo) a `getActiveFeats(character)`: un Diehard solo in slot archetype inattivo non impedisce piu' la concessione del Diehard bonus.

Totale dopo i correttivi: `getActiveFeats` in `findUltimateFlexibilityEntry` (controllo di livello proprio, non duplicato) e nel controllo Diehard di `applyWarriorOfLegend` (dentro il ricalcolo); `getEffectiveFeats` nei 33 rilevatori sopra (27 + 2 + 1 + 3) piu' le tre decisioni di possesso di `fighterCombatFlexibility.ts` (`canAddTemporaryFeat`, `ownedFeatKeys`, `owned` di `syncTemporaryFeats`).

### Correttivi
1. (revisore, media) Le tre decisioni di «possesso» di `fighterCombatFlexibility.ts` concordano: un talento posseduto solo in slot archetype inattivo (Archetipo Gratuito spento) e' scegliibile e specchiato; con Archetipo Gratuito acceso no.
2. (decisione del coordinatore) Il controllo «gia' posseduto» usa `getEffectiveFeats` (non `getActiveFeats`) in `canAddTemporaryFeat`, `ownedFeatKeys` (elenco di `getEligibleFlexibilityFeats`) e `owned` di `syncTemporaryFeats` (sulle voci non specchio `kept`, con `level` del PG): una voce permanente sopra il livello del PG non ha effetto e non impedisce lo specchio del temporaneo. Caso: temporaneo Exacting Strike a L9 e Exacting Strike permanente preso a L10: PG L9 specchiato e scegliibile; PG L10 non duplicato.
3. (coordinatore) `applyWarriorOfLegend`: la concessione del Diehard si ricalcola a ogni passaggio (schema di `ensureOracleMysteryFeat`): `wanted = Warrior of Legend && nessuna copia ATTIVA di Diehard non concessa da questa feature`; `wanted && !hasGrant` aggiunge, `!wanted && hasGrant` toglie. Prima la concessione si aggiungeva con il Diehard a mano inattivo e non si toglieva quando Archetipo Gratuito si riaccendeva (due Diehard). La voce a mano non si cancella mai.
4. (coordinatore, 2 BASSE) (a) `ownedActive` in `applyWarriorOfLegend` su `getEffectiveFeats` (coerente con Combat Flexibility): Diehard a mano in slot generale a L3 con PG sceso a L2 → la concessione c'e' (il Diehard a mano non ha ancora effetto); a L3 la concessione sparisce, riscendendo a L2 torna. **Verifica delle regole (richiesta dal coordinatore):** il limite di morte (`dyingMax`) e' calcolato da `computeGeneralFeatStats` (`generalFeatEffects.ts`) dalle regole attive e filtra per livello della voce: Diehard a mano a L3 con PG L2 → `dyingMax` 4, con PG L3 → 5 (test sulla funzione, senza concessione); con Warrior of Legend e PG L2 la concessione (livello 1) porta `dyingMax` a 5. (b) confronti con uguaglianza esatta dell'id sostituiti con `featIdMatches` (slug e `_id` Foundry, `featIdMatch.ts`): `applyWarriorOfLegend` (Diehard a mano salvato con l'`_id` → nessuna concessione) e in `fighterCombatFlexibility.ts` `canAddTemporaryFeat` (permanente e temporaneo gia' scelto) e il filtro `owned` di `syncTemporaryFeats` (temporaneo salvato con il rawId e permanente con lo slug, e viceversa → niente doppione). `ownedFeatKeys`/`getEligibleFlexibilityFeats` confrontano gia' `f.id` e `f.rawId` con l'insieme degli id salvati: nessuna modifica. Non toccati (fuori dai punti richiesti): `removeTemporaryFeat` (riga `f.featId !== featId`) e `hasTemporaryFeat` confrontano ancora l'id esatto.
   - **Osservazione (fuori dai miei file, per il coordinatore):** nel ricalcolo `applyGeneralFeatEffects` (characterRecalculator.ts:196) gira PRIMA di `applyWarriorOfLegend` (:199), quindi nel passaggio in cui la concessione del Diehard viene aggiunta o tolta `generalStats.dyingMax` e' ancora quello del passaggio precedente (4 → 5 solo al ricalcolo successivo). Scendendo da L3 a L2 con un solo ricalcolo la scheda mostra 4 finche' non cambia altro. Non risolto qui: servirebbe rieseguire `applyGeneralFeatEffects` quando `feats` cambia dopo `applyWarriorOfLegend` (o riordinare i passi, con attenzione a `recalculateResistances` che precede perche' non cancelli la debolezza derivata). I test usano due ricalcoli di fila per assestarsi.

Lasciate sul grezzo, marcate `// feats-grezzo:`:
- `fighterCombatFlexibility.ts`: `hadMirrored` e `kept` (syncTemporaryFeats): rigenerazione delle voci concesse (specchio dei talenti temporanei), la lista torna completa.
- `fighterWarriorOfLegend.ts`: `let feats = character.feats || []` e il confronto `featsSame` (rigenerazione della voce concessa; la lista torna completa).

PENDING (lotto 4c): tolte 6 righe: fighterCombatFlexibility, fighterStanceSystem, fighterStrikeModifiers, fighterWarriorOfLegend, fighterWeaponSpecialization, gunslingerWay. Nessun'altra riga toccata.

Prove: nuovo `src/utils/gunslingerFighter.activeFeats.test.ts` (12 test, talenti reali: sword-and-pistol, deadeye, ultimate-flexibility, power-attack, disarming-stance, advantageous-assault, diehard, advanced-weapon-training): (a) slot archetype con Archetipo Gratuito spento falso/assente, acceso vero; (b) voce sopra il livello del PG senza effetto, a livello pari con effetto, voce che resta in `feats`. Mutazione a mano (lettori rimessi sul grezzo): 11 test su 12 rossi; l'unico verde e' «Ultimate Flexibility livello 20 a livello 19», previsto perche' la funzione ha gia' un proprio controllo di livello (non doppio). Mutazioni ripristinate.

Prove dei correttivi: nel nuovo test 3 casi per il correttivo 1 (elenco scegliibili, specchio, la voce inattiva resta in feats), con Exacting Strike (Power Attack non e' un talento di classe del guerriero); 3 casi per il 2 (PG L9 specchiato / L10 non duplicato; scegliibile a L9 non a L10; la voce permanente resta in feats) e 2 per il 3 (accendi/rispegni Archetipo Gratuito: la concessione sparisce e torna, la voce a mano resta, secondo passaggio invariato; senza Warrior of Legend la concessione sparisce comunque). Scritti prima del fix: i test del 2 (2 su 3) e del 3 erano rossi; nessuna asserzione esistente cambiata.

Nessuna fixture di test esistente riallineata; nessuna asserzione cambiata.

## Comandi eseguiti
- `git checkout -B lavoro/sf2-4c-gunslinger-fighter lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data`: ok.
- `npx vitest run src/utils/fighter src/utils/gunslinger src/utils/rawFeatsReads src/utils/importCycles src/utils/strikeMap src/utils/grantedFeatLevels src/utils/situationalToggleCoverage`: 12 file, 269 test verdi (prima della sola correzione di tipo nel nuovo test).
- Correttivo (`lavoro/sf2-4c-gunslinger-fighter-correttivo`): `npx vitest run` su gunslingerFighter.activeFeats, fighter*, gunslinger*, rawFeatsReads.audit, importCycles: 9 file, 92 test verdi; `npx tsc -b` e eslint dei file toccati: puliti.
- Correttivi 2 e 3 (2026-11-19): vedi la sezione «Esiti dei correttivi 2 e 3» qui sotto.

## Esiti dei correttivi 2 e 3
- `npx vitest run` su gunslingerFighter.activeFeats (ora 20 test), fighter*, gunslinger*, strikeMap, importCycles, rawFeatsReads.audit: 10 file, 105 test verdi. Prima del fix i test nuovi erano rossi (3 su 20: i due di Combat Flexibility sopra livello e quello del Diehard che si toglie); dopo, verdi.
- `npx tsc -b`: 0 errori. eslint sui 3 file toccati: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<9 file del gruppo e del correttivo>"`: VERDE (9 file cambiati; il base include anche i file della migrazione, quindi l'allow e' esteso).
- Correttivo 4 (2 BASSE): merge di `lavoro/seguiti-finali-2` nel branch (conflitto solo nell'elenco PENDING di `rawFeatsReads.audit.test.ts`: unione delle rimozioni → lotto 4c vuoto). Test nuovi scritti prima del fix (3 rossi su 24; il test sulle regole del dying max era gia' verde: conferma che il limite filtra per livello): ora `gunslingerFighter.activeFeats.test.ts` 24 test verdi. `npx vitest run --config vitest.audit.config.ts src/audit/featSlugOnly`: 2 file, 16 test verdi dopo aver tolto la riga `fighterWarriorOfLegend.ts` (debito 1 → 0) da `src/audit/featSlugOnly.known.ts`. `npx vitest run` su gunslingerFighter.activeFeats, fighter*, gunslinger*, strikeMap, generalFeatEffects, importCycles, rawFeatsReads.audit: 11 file, 124 test verdi. `npx tsc -b` 0 errori, eslint 0 problemi, `check:delegato --base lavoro/seguiti-finali-2` (allow sui 10 file del gruppo e del correttivo): VERDE.
- Non verificato: suite completa, browser.

## Non verificato
- Suite completa non lanciata (come da brief). Nessun browser.

## Da ricontrollare nel browser
- Scheda Guerriero con Archetipo Gratuito spento e una posizione (es. Disarming Stance) in slot archetype: la posizione non compare tra le disponibili e non si puo' attivare.
- Scheda Pistolero, talento sopra il livello del PG (es. Deadeye al livello 12 con PG a livello 8): nessun effetto nei pannelli del pistolero.
- Guerriero della Leggenda con Diehard solo in slot archetype (Archetipo Gratuito spento): compare il Diehard bonus concesso; riaccendendo Archetipo Gratuito il Diehard concesso sparisce (resta quello a mano), rispegnendo torna.
- Guerriero L9 con Combat Flexibility: un talento scelto come temporaneo e preso anche in modo permanente a livello 10 compare come temporaneo (specchiato) finche' il PG e' L9; a L10 non si duplica.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i file `has<Talento>` identici a decine (gunslingerWay) si migrano con 27 Edit uguali; una funzione helper `hasFeatActive(character, slug)` unica nel modulo ridurrebbe il diff e la superficie per lo scanner.
