# sf2-4c-livello: lettori del possesso senza filtro di livello (pf2e-math, sheetStats, strikeData, strikeMap, weaponRange e affini)

## Esito
Fatto. Branch `lavoro/sf2-4c-livello` (da `lavoro/seguiti-finali-2`), un commit, nessun push. Nessuna regola di gioco cambiata: si tolgono solo effetti di talenti inattivi (slot archetipo senza Archetipo Gratuito) o non ancora presi (voce con livello sopra quello del PG).

## File e comportamento
Lettura dalla forma «attivo, ma senza livello della voce» (`characterHasFeatId` / `getActiveFeats`) a `getEffectiveFeats` (stessa logica, `featIdMatches` per slug e `_id`):
- `src/utils/weaponRange.ts`: `has` (Far Shot, Strong Arm, Far Throw, Legendary Shot, Monster Hunter, Legendary Monster Hunter). 1 lettura.
- `src/utils/strikeMap.ts`: `hasAgileGrace` (e quindi `getPassiveMapStep`, usato da pf2e-math, strikeData, weaponCalculations, WeaponsPanel). Tipo del parametro allargato con `Partial<Pick<Character,'variantRules'|'level'>>` senza cambiare i chiamanti. Un oggetto «nudo» `{ feats }` (senza `variantRules` ne `level`) continua a contare ogni voce a qualunque livello come prima di `characterHasFeatId`: il filtro di livello si applica solo se `character.level` e' definito (correttivo: prima un nudo valeva livello 1; test in `strikeMap.test.ts`). La riga e' segnata `// feats-grezzo:` per l'audit. 1 lettura.
- `src/utils/sheetStats.ts`: `hasElegantBucklerOn` da `getActiveFeats` a `getEffectiveFeats`. 1 lettura (getActiveFeats -> getEffectiveFeats).
- `src/utils/rangerFeatEffects.ts`: `hasAtLevel` (Animal Strength, ...): oltre alla soglia di livello del PG, ora anche la voce deve essere effettiva. 1 lettura.
- `src/utils/rogueDailyResources.ts`: `hasPoisonWeapon`, `hasInspiredStratagem` (helper locale `hasEffective`). 2 letture.
- `src/utils/rogueManualTicks.ts`: `has` (Dread Striker, Powerful Sneak). 1 lettura.
- `src/utils/inventorConstruct.ts`: `hasConstructCompanion`, `getConstructStage` (helper locale `hasEffectiveFeat`). 2 letture.
- `src/utils/barbarianRagingResistance.ts`: `getRagingResistanceValue` (Unstoppable Juggernaut). Chiamato anche dal ricalcolo (`recalcDefenses`): il filtro di livello della voce e' corretto anche li' (un Juggernaut preso a livello superiore non ha ancora effetto); commento breve nel codice.
- `src/utils/livello.activeFeats.test.ts` (nuovo, 53 test).

Conteggio: migrate a `getEffectiveFeats` 10 letture (weaponRange 1, strikeMap 1 [vale su `getActiveFeats` + filtro locale], sheetStats 1, ranger 1, rogueDaily 2, rogueManualTicks 1, inventor 2, barbarian 1); migrate a `getActiveFeats` (da sole) 0. Effettive «piene» (cioe' con filtro di livello): 10.

### Lasciati come sono (nessuna modifica)
- `pf2e-math.ts` (Shield Warfare, Mighty Bulwark): passano da `hasShieldWarfare`/`hasMightyBulwark` di `guardianSimpleFeats.ts`, gia' su `getEffectiveFeats` (migrato altrove). Nessuna lettura propria.
- `sheetStats.ts` Sure-Footed / Raise Haft / Great Shield Mastery: idem (`guardianSimpleFeats`).
- `strikeData.ts`: nessuna lettura propria dei talenti (usa `strikeMap`, `barbarianFeatEffects`, `commanderSimpleFeats`, `rangerWeaponEffects`... gia' effettivi o fuori gruppo).
- `alchemistPoisons.ts` (Pernicious Poison): `hasPerniciousPoison` di `alchemistSimpleFeats.ts` (66 `getEffectiveFeats`), gia' effettivo; il punto era coperto da `effectiveFeats.test.ts` caso B.
- `magusSpellstrikeStrike.ts`: i rilevatori vengono da `magusSimpleFeats.ts` (gia' effettivo).
- `agileShieldGrip.ts`: ha gia' il proprio filtro di livello sulla voce (`f.level <= (character.level || 1)`) sopra `getActiveFeats`: lasciato (non filtrare due volte con semantica diversa).

## Comandi eseguiti
- `npm install`, `npm run generate:pf2e-data`: ok.
- `npx vitest run` mirato sui 14 file dei lettori + test collegati (primo giro): 14 file, 132 test verdi.
- Mutazione a mano: ripristinati i lettori originali (`git checkout HEAD -- <8 file>`, copia di backup nello scratchpad) e rilanciato `livello.activeFeats.test.ts`: 26 test su 53 ROSSI (tutti i casi `(b)` di weaponRange, strikeMap, ranger, rogue, inventor, barbarian e i due di Elegant Buckler); i casi `(a)` restano verdi perche' `characterHasFeatId` gia' rispettava gli inattivi; i casi guardiano (Sure-Footed, Raise Haft, Mighty Bulwark) restano verdi perche' passano da `guardianSimpleFeats` gia' effettivo. File poi ripristinati dal backup.
- `npx vitest run` (43 file: pf2e-math, effectiveFeats, activeFeatsResidui, activeEffects, grantedItems*, shieldStats, __reference__ vari, alchemist*/magus*/guardian*/strike*/weaponCalc*, ...): 43 file, 842 test verdi.
- `npx vitest run src/utils/rawFeatsReads.audit.test.ts src/utils/importCycles.test.ts`: verdi (1 rosso intermedio su strikeMap risolto con il marcatore `// feats-grezzo:`).
- `npx tsc -b`: pulito. `npx eslint <file toccati>`: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow ...`: VERDE alla consegna del gruppo.
- Correttivi (2026-11-19): (1) `hasAgileGrace` su `{feats}` nudo; (2) test Unstoppable Juggernaut con entryLevel 20 / low 18 (talento di classe di livello 20) e riga «Da ricontrollare» con L18/L20. Riverifiche dopo il correttivo 2: `npx vitest run` su livello.activeFeats, strikeMap*, importCycles, rawFeatsReads.audit: 4 file, 77 test verdi (livello.activeFeats 53); `npx tsc -b` 0 errori; eslint 0 problemi; `check:delegato --base 6df250820` (merge-base, perche' `lavoro/seguiti-finali-2` e' avanzato) con `--allow` sugli 11 file del branch: VERDE.

## Non verificato
- Suite completa (`test:all`), `src/audit/*` (sweep/equipment), browser. Test non rilanciati: tutti quelli che importano `weaponRange`/`sheetStats` solo in modo indiretto oltre i 43 file elencati.
- Nessuna fixture esistente e' stata cambiata: nessun test esistente e' diventato rosso.

## Da ricontrollare nel browser
- Scheda Spadaccino, L1 con Elegant Buckler preso a L2 (piano): CA con buckler alzato e segno Elegant Buckler acceso: niente +1; a L2 +1.
- Scheda Guerriero L8 con Agile Grace preso a L10 (piano): MAP di un'arma agile resta -4/-8; a L10 -3/-6.
- Scheda con talento di tiro (Far Shot) in slot archetipo e Archetipo Gratuito spento: gittata non raddoppiata; con Archetipo Gratuito acceso raddoppiata.
- Scheda Barbaro L18 con Unstoppable Juggernaut (talento di classe di livello 20) inserito a mano o pianificato a L20: Resistenza Furiosa 3 + Cos; a L20 8 + Cos.
- Scheda Ladro L8 con Dread Striker / Powerful Sneak a L10 (piano): nessun segno manuale nel pannello; a L10 compaiono.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: `characterHasFeatId` (featIdMatch.ts) rispetta gli inattivi ma NON il livello della voce; 7 file lo usano per decidere effetti. Un'opzione unica `characterHasEffectiveFeatId` (o un parametro di livello) in featIdMatch.ts eviterebbe i helper locali duplicati (`hasEffective` in rogueDailyResources, `hasEffectiveFeat` in inventorConstruct, `has` in weaponRange/rogueManualTicks); fuori dal mio gruppo, non toccato.
- Candidato strumento: audit parametrico «voce a livello 20 su PG L1 -> false» per tutti i rilevatori `has*` esportati (gia' proposto in sf2-livello-has).
