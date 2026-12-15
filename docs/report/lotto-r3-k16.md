# Lotto R3b: le 14 regole Foundry non coperte (K16)

Branch `claude/lotto-r3-k16` (base `lavoro/migliorie-6` con #251 unita, merge 92f5f6100). L'elenco viene da `audit-out/rule-coverage.json` e da una corsa reale dell'audit alla fine.

## Numeri

| | fonti | occorrenze |
|---|---|---|
| prima | 14 | 17 |
| dopo (corsa reale dell'audit, dopo la revisione) | **4** | **4** |

Tetti in `src/audit/ruleCoverage.audit.test.ts`: DamageAlteration ≤ 1, DamageDice ≤ 2, totale ≤ 4 (confermato: `[K16] … non coperte nei tipi parziali: 4`).

**Revisione di #254 (due correzioni):** (1) Il motivo dell'ignorato di Energy Blessed era falso: Energy Emanation esiste, è un'azione (`actions/ancestry/dwarf/energy-emanation.json`, `@Damage[ceil(@actor.level/2)d6[tipo]|options:area-damage]`) concessa dal retaggio Elemental Heart Dwarf. Ora è **(a) implementata**: `getHeritageGrantedActionNames` (`featGrantedActions.ts`) elenca le azioni concesse dal retaggio (prima l'azione non compariva proprio), `dwarfEnergyEmanation.ts` riscrive il tiro nel testo (EN e IT) con i dadi al livello della scheda e il tipo scelto col retaggio (`heritageChoices.elementalHeartDwarf`); con Energy Blessed i dadi sono `max(ceil(livello/2), max(6, livello − 3))`: 6d6 al 9°, 8d6 all'11°, senza il talento ceil(livello/2). Tolto l'ignorato (json e test); il rilevatore conta coperta la regola. (2) Elemental Wrath: il tipo scelto (ChoiceSet `element`, `feats[].choices`) è ora applicato alla riga innata di Acid Splash del talento (`elementalWrath.ts`, chiamato da `getInnateSpellList`): danno e tratto del tipo scelto invece di acido (le righe di Acid Splash di altre fonti restano com'erano); regola coperta nel rilevatore. Resta fuori dal codice «solo componenti verbali» (nessun effetto sui numeri). Le sette voci (b) sono in `src/audit/ruleCoverage.json` (`DamageAlteration.ignoredOccurrences`) e nell'elenco `ignoredKeys` del test.

## Tabella: regola / scelta / motivo / file

Scelte: (a) implementata, (b) «non serve» con motivo in `ignoredOccurrences`, (c) lasciata aperta.

| Regola (fonte, forma) | Scelta | Motivo e verifica | File |
|---|---|---|---|
| **On Borrowed Time** (Oracolo 10), DamageAlteration `dice-number` con `clamp(2+Cursebound,4,5)` | **a** | Description: con Cursebound 2 il persistente mentale passa a 4d6, con 3 a 5d6. `formulaEvaluator.ts` dà ora `@actor.conditions.cursebound.value` (valore applicato, 0 senza Oracolo, come `getOracleCurseboundApplied`); `featInlineAlterationRead` accetta quella sola condizione. Il tiro in linea della description mostra 3d6 / 4d6 / 5d6 a Cursebound 0-1 / 2 / 3-4. | `formulaEvaluator.ts`, `featInlineDamage.ts` |
| **Artokus's Fire** (Alchimista 6), DamageDice persistente 1d4 fuoco | **a** | Description: l'additivo dà 1d4 persistente fuoco in più al fuoco dell'alchimista creato con Advanced Alchemy (una volta al round). Resta una spunta da confermare a mano sul Colpo del fuoco dell'alchimista, mai sempre attiva: `getArtokusFireModifiers` (`alchemistSimpleFeats.ts`) entra nelle spunte del Colpo e la fusione dei persistenti la mostra come tiro «Danno persistente» (1d4 fuoco), senza toccare il totale. Anche `hasArtokussFire` ora riconosce lo slug `artokuss-fire`. | `alchemistSimpleFeats.ts`, `weaponOptionalModifiers.ts`, `ruleCoverage.ts` |
| **Elemental Wrath** (Elfo 1): il buco vero | **a** | Description: «cast the Acid Splash cantrip as an innate primal spell at will, except … deals the type of damage you chose … the spell gains the trait appropriate to its damage». Il talento non concedeva nulla (rawId `yMfZulJcoSomQ6dO` assente da ogni `innateSpellSources*`): ora Acid Splash è concesso come trucchetto innato primordiale a volontà (`innateSpellSourcesAncestry.ts`) e la riga mostra e tira il tipo e il tratto scelti (`elementalWrath.ts` in `getInnateSpellList`). | `innateSpellSourcesAncestry.ts`, `elementalWrath.ts`, `spellListData.ts` |
| **Energy Blessed** (Nano 9), `dice-number` su `energy-emanation-inline-damage` | **a** | Energy Emanation è un'azione (`actions/ancestry/dwarf/energy-emanation.json`) concessa dal retaggio Elemental Heart Dwarf; il testo «6d6 più 1d6 per ogni livello sopra il 9°» = `max(6, livello − 3)`d6. L'azione ora compare per il retaggio e il suo tiro nel testo ha i dadi giusti (6d6 al 9°, 8d6 all'11°; senza il talento ceil(livello/2)) e il tipo scelto. | `dwarfEnergyEmanation.ts`, `featGrantedActions.ts`, `characterActions.ts` |
| Versatile Mutation (Ostilli), `damage-type` su `spit-ambient-magic-inline-damage` | **b** | Il tipo lo sceglie il giocatore a ogni Spit Ambient Magic: azione del compagno, la description non ha un `@Damage` da alterare. | `ruleCoverage.json` |
| Pass Vengeful Judgment (mitico), `damage-type` | **b** | La description ha `@Damage[20d10[spirit]]` e dice «you can choose to match this damage type»: il tipo si sceglie al tavolo a ogni uso. | `ruleCoverage.json` |
| Explosion of Power (Stregone 8), 4 `damage-type` per tradizione | **b** | La description non ha un tiro in linea (danno «1d6 per rango» a parole) ed elenca il tipo per tradizione (forza, spirituale, mentale, fuoco; Player Core 2). | `ruleCoverage.json` |
| Kobold Breath (Coboldo 1), `damage-type` su `{item\|id}-inline-damage` | **b** | Il tipo è quello del benefattore draconico (tabella Draconic Benefactors), che la scheda non modella; la description lo dice. | `ruleCoverage.json` |
| Essence Overflow (Draconic Acolyte 6), stessa regola | **b** | «The damage's type matches the breath of your draconic benefactor»: stesso motivo. | `ruleCoverage.json` |
| Energized Spark (Esemplare 1), `damage-type` sul danno spirituale | **b** | Letta da codice dedicato: `exemplarSpark.ts` (`getEnergizedSparkTraits`, `getActiveEnergizedType`, `setEnergizedType`). | `ruleCoverage.json` |
| Dokkaebi Fire (Goblin 1), DamageAlteration su `ignition-inline-damage` | **c** | Ignition è concesso (`innateSpellSourcesAncestry.ts`), ma il danno diventa mentale e i tratti illusione/mentale: la scheda non ha un modo di cambiare tipo di danno e tratti di un incantesimo innato. **Taglia: medio-grande**, un lotto con Elemental Wrath (stesso meccanismo: tipo/tratti dell'incantesimo innato + la scelta dell'elemento di Elemental Wrath). | — |
| Stonebane (Stone Brawler), DamageDice `stonestrike-damage` +1d6 contro costrutti/terra | **c** | Dipende dal Colpo di Stonestrike Stance (azione concessa da Stone Brawler Dedication), non fra le `STANCE_STRIKES` di `grantedUnarmedStrikes.ts`. Serve la posizione con il suo Colpo + una spunta «bersaglio costrutto/terra». **Taglia: media.** | — |
| Gird Champion (mitico, Godling 16), DamageDice `{actor\|flags.system.godlingWeapon}-damage` | **c** | Richiede la scelta dell'arma preferita (`godlingWeapon`) e del tipo di danno del dominio (`godlingDomainDamage`), non modellate. **Taglia: media**, contenuto mitico raro. | — |
| Secrets of Steel (War Mage 10), CriticalSpecialization `item:tag:bespell-strikes` | **c** | Bespell Strikes (azione base del War Mage) non è modellata: senza di essa né la specializzazione critica né l'1d8 extra del critico hanno su cosa atterrare. **Taglia: medio-grande.** | — |

## Cosa resta (4 occorrenze, 4 fonti) e la coda

1. **Dokkaebi Fire** (DamageAlteration): Ignition mentale con tratti illusione/mentale; ora che `withElementalWrath` cambia tipo e tratti di una riga innata, il meccanismo si può generalizzare («tipo e tratti della riga innata di una fonte»). Medio.
2. **Stonebane**: Stonestrike Stance con il suo Colpo + spunta. Medio.
3. **Gird Champion**: scelte e Colpi dei mitici Godling. Medio, raro.
4. **Secrets of Steel**: Bespell Strikes. Medio-grande.

## Verifiche

- `tsc -b` pulito; test pertinenti con maxForks=2: `r3K16.test.ts` (nuovo: Elemental Wrath a volontà per _id e slug, On Borrowed Time 3d6/4d6/5d6, Artokus's Fire presente solo con il talento e sul fuoco dell'alchimista), `featInlineDamageRoll.test.ts` (On Borrowed Time ora letta), `innateSpellSourcesAncestry.test.ts`, `innateSpellSourcesOrphans.test.ts`.
- Audit reale: `npm run audit:effects -- src/audit/ruleCoverage.audit.test.ts` → 22 test verdi, non coperte 5.
- Vedi nel messaggio finale gli esiti di eslint e di `test:guardie`.
- NON verificato nel browser: la spunta «Fuoco di Artokus» sulla carta del fuoco dell'alchimista, il tiro in linea di On Borrowed Time e Acid Splash negli Innati di un elfo con il talento.

## Da ricontrollare nel browser
Un Alchimista di 6° con Artokus's Fire e un Fuoco dell'Alchimista in inventario (spunta e tiro «Danno persistente»), un Oracolo con On Borrowed Time a Cursebound 0/2/3 (dadi della description), un elfo con Elemental Wrath (Acid Splash fra gli Incantesimi innati).
