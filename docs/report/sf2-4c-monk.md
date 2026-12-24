# sf2-4c-monk: lettori di talenti del Monaco su getActiveFeats / getEffectiveFeats

## Esito
Fatto. Branch `lavoro/sf2-4c-monk`, base `lavoro/seguiti-finali-2`, commit unico (hash nel messaggio di ritorno). 37 letture migrate a `getEffectiveFeats` (16 monkKiPool + 12 monkStances + 9 monkWeapons), 5 a `getActiveFeats` (monkFlurry 1, monkStrikeAlterations 1, qiSpellDamageTypes 1, fistStrike 2); nessuna lettura lasciata sul grezzo; 7 righe tolte da PENDING (4c). Nessuna fixture esistente riallineata, nessuna asserzione cambiata.

## File e comportamento
Nessuna regola di gioco cambia: la migrazione toglie solo effetti che non dovrebbero esserci (talento inattivo con Archetipo Gratuito spento, o voce con livello sopra quello del PG).

- `src/utils/monkKiPool.ts`: 16 rilevatori `has…` (Elemental Fist, Ki Cutting Sight, Inner Fire Monk, Diamond Soul, Tongue of Sun and Moon, Lightning Qi, Qi Spells + Advanced/Master/Grandmaster, Clinging Shadows Initiate, Entwined Energy Ki, Cobra Envenom, Disrupt Qi, Sense Ki, Qi Center) -> `getEffectiveFeats(character)` (non avevano controllo di livello; usati dalla scheda/modale, fuori dal ricalcolo; `recalcMovementSenses` gia' passa voci attive e filtrate per livello, nessun cambio di comportamento).
- `src/utils/monkStances.ts`: 12 rilevatori (Stumbling Stance, Crane Flutter, Water Step, Fuse Stance, Mountain Stronghold, Tangled Forest Stance, Wake to Strife, Whirling in the Summer Storm, Winding Flow, Peafowl Strut, Wave Spiral, Whirling Blade Stance) -> `getEffectiveFeats`.
- `src/utils/monkWeapons.ts`: 9 rilevatori (Monastic Weaponry, Advanced Monastic Weaponry, Ancestral Weaponry, Shattering Strike, Flinging Blow, Improved Knockback, Projectile Snatching, Pinning Fire, Focused Shot) -> `getEffectiveFeats`.
- `src/utils/monkFlurry.ts` (`hasStunningBlows`), `src/utils/monkStrikeAlterations.ts` (`hasFeatNamed`), `src/utils/qiSpellDamageTypes.ts` (`monkFeat`), `src/utils/fistStrike.ts` (`fistSourceNames`, `hasArcaneFistsFeat`) -> `getActiveFeats(character)`: hanno gia' un proprio controllo di livello sulla voce (`f.level <= level`, in fistStrike con default 20), mantenuto per non filtrare due volte con semantica diversa.
- Tipi allargati senza toccare i chiamanti: `FistSubject` e `hasArcaneFistsFeat` con `'variantRules'`, `hasFeatNamed` (monkStrikeAlterations) con `Partial<Pick<Character,'variantRules'>>`.
- `src/utils/monk.activeFeats.test.ts` (nuovo): rilevatori di tutte e tre le famiglie (archetipo con Archetipo Gratuito spento/acceso, livello sopra/pari) + Stunning Blows, Entwined Energy Ki / Elemental Fist (qi), Effortless Reach (strike), Monk Dedication / Arcane Fists (pugno).
- `src/utils/rawFeatsReads.audit.test.ts`: tolte da `PENDING_BY_BATCH` (4c) le 7 righe dei file del gruppo.

## Comandi eseguiti
- `npm install` + `npm run generate:pf2e-data`: ok (lenti, ~6 min in totale).
- `npx vitest run` su monk.activeFeats, rawFeatsReads.audit, importCycles, fistStrike, monkStrikeAlterations, qiSpellDamageTypes, monkStances, monkStanceAc, monkStanceEffects, italianMetersSr4a, situationalToggleCoverage.audit, spellDamageLocalizeScan, grantedUnarmedStrikes, monkClassDC, battleFormView, rangerFeatEffects: 16 file, 273 test verdi. importCycles: nessun nuovo ciclo.
- Mutazione a mano: rimessi tutti e 7 i lettori sul grezzo -> 81 test su 85 di monk.activeFeats rossi (i 4 verdi sono i controlli di livello gia' presenti in monkFlurry / monkStrikeAlterations / qiSpellDamageTypes / fistStrike, che restano come erano: i lettori li mantengono). Poi ripristinato, tutto verde.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: vedi esito in chiusura.

## Non verificato
Suite completa e browser: non lanciati (fuori dal brief).

## Da ricontrollare nel browser
- MonkModal (Ki / posture / armi): con Archetipo Gratuito spento e Monk Dedication + un talento monaco preso in slot archetipo, le voci ki/qi/posture non risultano attive; con la variante accesa si.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: `npm install` + `generate:pf2e-data` in un worktree nuovo richiedono ~6 minuti e `ls node_modules/.bin` e' l'unico segnale di fine install; uno script `npm run setup:worktree` con messaggio di fine lo renderebbe attendibile.
