# sf2-slug-monk: helper condiviso `characterHasEffectiveFeatId` + rilevatori del Monaco per slug e _id

## Esito
Fatto. Worktree dedicato `.claude/worktrees/sf2-slug-monk`, branch `lavoro/sf2-slug-monk` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push.

## 1. Helper condiviso
- `src/utils/featIdMatch.ts`: nuova `characterHasEffectiveFeatId(character, ...ids)` = `getEffectiveFeats(character).some(f => ids.some(id => featIdMatches(f.featId, id)))` (attivo e livello ≤ al personaggio; slug o `_id` in ogni combinazione). `featIdMatch` importava già `featSlotUsage`: `importCycles.test.ts` verde.
- Sostituiti con essa (alias, call site invariati) gli helper locali equivalenti: `hasEffectiveFeat` in `championSimpleFeats.ts` e `inventorConstruct.ts`, `has` in `weaponRange.ts` e `rogueManualTicks.ts`, `hasEffective` in `rogueDailyResources.ts`; e le forme in linea di `rangerFeatEffects.ts` (la parte `getEffectiveFeats(c).some(...)`, il controllo di livello resta) e `barbarianRagingResistance.ts` (identiche). Import inutilizzati tolti. Comportamento invariato: i test esistenti (championSimpleFeats.featId, livello.activeFeats, rogue*, weaponRange, inventorConstruct, ranger, barbarian) verdi senza modifiche.

## 2. `src/utils/monkSimpleFeats.ts` (59 casi dell'audit)
- I 121 rilevatori `has*` ora usano `has(character, 'slug')` (alias dell'helper condiviso). Prima ognuno confrontava lo slug e un `_id` SCRITTO A MEMORIA: i 19 `_id` erano reali (le 14 posizioni e i primi talenti: Wolf Stance … Stunning Blows, Immortal Techniques), i **59** dell'audit erano inventati (17 caratteri tipo `TuV8eB2fF10iJ4kMn`, mai esistiti nei dati: un talento salvato con l'`_id` vero non veniva riconosciuto), gli altri 43 appartengono a slug assenti dai dati (vedi sotto). Ora l'`_id` si ricava dai dati. Nessun `_id` reale perso: verificato con una stampa temporanea di ogni letterale contro `getFeatById` (nessun letterale risolveva a un talento diverso dallo slug accanto; temporaneo tolto).
- Solo il riconoscimento dell'`_id` cambia; `canWalkOnLiquids/WallRun/WindJump`, `getMonkFeatsByLevel` e i commenti sono invariati.
- `src/audit/featSlugOnly.known.ts`: tolta la riga `monkSimpleFeats.ts` (59 → 0); la riga druid non è toccata.

## Scoperta, fuori scopo (nessun cambio): 43 rilevatori del Monaco su slug che NON sono nei dati
Slug scritti nel file ma assenti da `getFeatById` (nomi pre-Remaster o inventati): abundant-step, adamantine-mountain-soul, calm-of-the-forest, deflecting-burst, disorienting-foil, elemental-resists, empty-body, evasion, evasion-14, expansive-windmill, fast-movement, fist-of-the-unbound-air, flowing-motion, focused-deflection, focused-shot-12, form-of-the-flying-star, gentle-breeze, imitation-devilry, iron-blood, kata-form, ki-rush, ki-stand, ki-strike-burst, ki-strike-push, ki-vibration, lightning-ki, mastery-of-the-stars, mind-palace, mirrored-pose, mystic-acuity, mystic-resistance, mystic-shadows, path-to-perfection, quaking-palm, rebounding-form, resonant-reflections, returning-obi, slow-fall, steady-from-the-storm, stillness-of-the-forest, tongue-of-sun-and-moon-14, unbalancing-wind, zen-transcendence. Questi `has*` non riconoscono niente oggi (né slug né `_id` reale) e continuano così; il test li elenca esplicitamente (`SLUG_NOT_IN_DATA`) così la scoperta non si perde. Da portare ai nomi Remaster (decisione del coordinatore: `docs/GLOSSARIO-IT.md`/dati) in un lotto a parte. Decisione richiesta: se vale la pena (sono usati da `MonkModal`?).

## Test
- `src/utils/monkSimpleFeats.featId.test.ts` (nuovo, 81 test): tabella nome → slug ricavata dal SORGENTE (nessun elenco a mano), copre tutti i 121 `has*` esportati; per i 78 con slug nei dati: `_id` preso dai dati → true, slug → true, assente / altro talento → false; i 43 slug assenti dai dati coincidono con l'elenco noto; un talento sopra il livello del personaggio non conta né con `_id` né con slug.
- Rosso prima: sul sorgente originale 59 test rossi sull'`_id` (tutti e soli quelli con `_id` inventato) + il controllo sugli slug; 19 verdi (gli `_id` reali).

## Comandi eseguiti (con risultato)
- `npx vitest run --maxWorkers=2` su barbarianRagingResistance, championSimpleFeats.featId, classSimpleFeats*, featIdMatch, inventorConstruct, monkSimpleFeats.featId, rangerFeatEffects, rogueDailyResources, rogueManualTicks, weaponRange, activeFeatsResidui, livello.activeFeats, monk.activeFeats, champion*, importCycles, rawFeatsReads.audit, situationalToggleCoverage.audit: 24 file / 523 verdi. `src/utils/monk*` e `MonkModal`: 8 file / 206 verdi.
- `npx vitest run --config vitest.audit.config.ts src/audit/featSlugOnly`: 2 file / 16 verdi.
- `npx tsc -b` pulito; eslint sui file toccati 0; `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: VERDE.

## Da ricontrollare nel browser
- Monaco con una posizione o un talento di classe scelto dal selettore (salvato con l'`_id`), es. Waterfowl Stance / Flurry of Maneuvers: la posizione compare e `MonkModal` la riconosce come con lo slug. Per le schede già migrate in slug nessun cambio visibile.

## Non verificato
Nessun browser; `audit:effects` completo non rieseguito.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: un controllo che ogni slug letterale di un rilevatore `has*` esista nei dati (`getFeatById(slug)`): qui 43 su 121 dei rilevatori del Monaco puntano a talenti inesistenti e nessun audit lo vedeva (l'audit featSlugOnly guarda solo i letterali che sono talenti reali). Modello: il test `SLUG_NOT_IN_DATA` di `monkSimpleFeats.featId.test.ts`, generalizzabile agli altri `*SimpleFeats.ts` (druid, fighter, gunslinger…).
