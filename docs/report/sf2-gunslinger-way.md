# sf2-gunslinger-way: gunslingerWay.ts a slug + _id, doppioni tolti da gunslingerSimpleFeats.ts

## Esito
1. `src/utils/gunslingerWay.ts`: i 27 confronti solo-slug di `featSlugOnly` sono a 0 (riga `gunslingerWay.ts` tolta da `featSlugOnly.known.ts`; `gunslingerArchetype.ts` 7 intatta). I 27 rilevatori di talento passano da `characterHasEffectiveFeatId` (alias locale `hasEffectiveFeat`): slug e Foundry `_id`, stessi filtri di prima (`getEffectiveFeats`: attivi e a livello ≤ del personaggio). Nessun `_id` scritto a mano, rimosso l'import di `getEffectiveFeats`.
2. Doppioni: `gunslingerWay.ts` e' la fonte unica. In `gunslingerSimpleFeats.ts` ho tolto i 27 rilevatori omonimi, i 5 privilegi di classe omonimi (`hasAdvancedDeed`, `hasGreaterDeed`, `hasSlingersPrecision`, `hasGunslingerExpertise`, `hasGunslingingLegend`) e il secondo `isGunslinger` (versione debole, con un `_id` di classe scritto a mano). Restano 34 rilevatori di talento che esistono solo li', `hasShootistsEdge` (ora con `isGunslinger` importato da `gunslingerWay.ts`), `getGunslingerFeats` e `getGunslingerFeatCount`.

## Chiamanti (controllo richiesto: «i rilevatori sono usati dall'app»)
Verificato con grep su `src` dei 27 nomi (e dei 5 privilegi): **nessun codice dell'app li chiama**. L'app usa da `gunslingerWay.ts` solo `getGunslingerWay`, `GUNSLINGER_WAYS`, `isGunslinger`, `GunslingerWay`/`GunslingerWayInfo`; da `gunslingerSimpleFeats.ts` solo `getGunslingerFeats` (`GunslingerModal.tsx`). I rilevatori di talento hanno come unici chiamanti i test: `gunslingerFighter.activeFeats.test.ts` (`hasSwordAndPistol`, `hasDeadeye` da `gunslingerWay`) e `simpleFeats.activeFeats.test.ts` (`hasBlastLock`, `hasDeadeye`, che importavano il doppione da `gunslingerSimpleFeats`: spostati su `gunslingerWay`, nessun re-export). Quindi riconoscere l'`_id` **non accende nessun effetto**: nessun numero della scheda cambia, nessun test d'effetto necessario.

## Cosa e' cambiato
- `gunslingerWay.ts`: alias `hasEffectiveFeat`, 27 rilevatori → `hasEffectiveFeat(character, '<slug>')` (slug tutti nei dati, trait `gunslinger`: sword-and-pistol, blast-lock, crossbow-crack-shot, dual-weapon-reload, munitions-crafter, warning-shot, pistol-twirl, risky-reload, fake-out, defensive-armaments, alchemical-shot, black-powder-boost, instant-backup, ostentatious-reload, paired-shots, advanced-shooter, triggerbrand-salvo, called-shot, trick-shot, deadeye, ricochet-shot, headshot, hair-trigger, fatal-bullet, final-shot, perfect-readiness, ricochet-legend).
- `gunslingerSimpleFeats.ts`: da 61+6 `has*` a 34+1; nota in testa che la fonte unica per i rilevatori in comune e' `gunslingerWay.ts`. Import `isGunslinger` da `gunslingerWay.ts` (nessun ciclo: `importCycles` verde).
- Test: nuovo `gunslingerWay.featId.test.ts` (modello summoner/gunslinger: tabella dal sorgente, 27 rilevatori, `_id` dai dati → true, slug → true, assente/altro → false, sopra livello e archetipo inattivo → false, slug nei dati con trait `gunslinger`, nessun confronto grezzo, i 6 privilegi di livello esclusi per elenco). `gunslingerSimpleFeats.featId.test.ts` aggiornato (34 rilevatori, privilegio `hasShootistsEdge`, caso «sopra livello» su `hasCoverFire`) con in piu' una guardia: nessun `has*`/`isGunslinger` esportato da entrambi i moduli. `simpleFeats.activeFeats.test.ts`: import spostato su `gunslingerWay`.
- Nota «rosso prima»: non rieseguito sul vecchio file; e' l'audit `featSlugOnly` (27 casi dichiarati → 0) e la guardia sui doppioni (prima 33 nomi in comune).

## Comandi eseguiti (2 worker, un comando alla volta)
- `npx vitest run --maxWorkers=2`: gunslingerWay.featId, gunslingerSimpleFeats.featId, simpleFeats.activeFeats, gunslingerFighter.activeFeats, gunslingerPrecision, classFeatEntries, slugApostrofi.featId, importCycles, rawFeatsReads.audit: 9 file, 179/179 verdi.
- `npx vitest run --config vitest.audit.config.ts --maxWorkers=2 --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/audit/featSlugOnly src/audit/featSlugUnknown`: 4 file, 40/40 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 6 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio finale.

## Non verificato
- Suite completa e audit completo (limite risorse), browser (nessuna UI toccata).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i 34 rilevatori rimasti in `gunslingerSimpleFeats.ts` (e i 61 di Evocatore, Monaco ecc.) non hanno chiamanti: un controllo «export mai importato fuori dai test» li elencherebbe tutti; decisione al coordinatore se toglierli.
- Lezione nuova: nessuna.
