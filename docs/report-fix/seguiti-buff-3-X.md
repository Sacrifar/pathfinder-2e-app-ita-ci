# Seguiti buff 3, Lotto X: danni e formule

Branch: `claude/buff3-x-502af8` (da `fix/seguiti-buff-3`, 9aa2f01d). Report di una sessione delegata; coordinatore `local_7520f03c-434e-41f4-b9b8-2a63ee4faf55`.

## Punto 1: Indebolito e Ladro (Des ai danni): CORRETTO

**Causa.** Due difetti nello stesso punto:
- `calculateDamageBreakdown` (riga danno della scheda) già sommava Des al posto di For per il Ladro, ma calcolava `usesStrDamage` solo da "mischia / lancio / propulsivo": con Des ai danni Indebolito veniva tolto lo stesso.
- `calculateWeaponDamage` (il tiro dei danni, finestra dadi) non applicava per nulla la Des del Ladro: riga della scheda e tiro dicevano due cose diverse (riga `1d6+4`, tiro `1d6+0`).
- Lato attacco nessun difetto: `getAttackPenaltyParts(penalties, attackAbility)` già applica Indebolito solo se l'attacco usa For (con Des accurato: niente Indebolito; con Des resta Maldestro).

**Testo che il fix implementa** (`class-features/thief.json`): "When you make a melee Strike with a finesse weapon or finesse unarmed attack, you can add your Dexterity modifier to the damage roll instead of your Strength modifier." Regola Foundry: `FlatModifier` ability `dex`, predicato `item:trait:finesse`, selettore `melee-strike-damage`.

**Fix.** [pf2e-math.ts](../../src/utils/pf2e-math.ts): nuove `usesThiefDexDamage` (racket Ladro, mischia, tratto finesse, Des migliore di For: la scelta "puoi" resta al modificatore migliore) e `weaponDamageUsesStrength` (mischia/lancio/propulsivo, tranne quando il Ladro usa la Des); `getWeaponAbilityDamage` restituisce la Des in quel caso, quindi il tiro la somma; `calculateWeaponDamage` passa a Indebolito `weaponDamageUsesStrength`. [damageBreakdown.ts](../../src/utils/damageBreakdown.ts) usa gli stessi due helper (una sola definizione per riga e tiro).

**Prove** ([damageBreakdown.test.ts](../../src/utils/damageBreakdown.test.ts), blocco "Ladro (Thief)"): Ladro con stocco For 10 / Des 18 → riga e tiro `1d6 + 4`; Indebolito 2 → danni invariati (riga e tiro, stesso totale); Ladro con For 18 / Des 14 → For, Indebolito 2 toglie 2; racket Brutale con Des 18 → For (`1d6`), Indebolito −2; attacco accurato con Des: Indebolito non lo cambia, Maldestro 2 sì (−2).

## Punto 2: `simplifyFoundryFormula` con decimali e negativi: CORRETTO

**Causa.** (a) l'espressione tra parentesi con un decimale (`(6.5+2)`, da `((@actor.level/2)+2)d6` a livello dispari) non veniva valutata e usciva `(6.5+2)d6`; un `(13/2)` piatto usciva `6.5`; (b) conteggio di dadi negativo (`(8-12)d6` o `(floor(..)-1)d6` sotto la soglia) usciva `-3d6`; (c) un piatto negativo dava `2d6+-4`.

**Fix** ([pf2e-math.ts](../../src/utils/pf2e-math.ts), `simplifyFoundryFormula`): le parentesi con decimali si valutano; gli intermedi tengono i decimali e si arrotonda una volta sola alla fine, per difetto (regola PF2e; `(13/2)+(13/2)` = 13, non 12); un numero di dadi negativo diventa `0` (anche nei tre `replace` del floor sul livello e in ceil/floor/round); `+ -` → `-` e `- -` → `+`.

**Formule reali toccate:** Burning Demand `((@actor.level/2)+2)d6[fire]` e `(floor((@actor.level -12)/2)+2)d6[persistent,fire]`.

**Prove** ([pf2e-math.test.ts](../../src/utils/pf2e-math.test.ts)): Burning Demand 12/13/14/15 → `8d6, 8d6, 9d6, 9d6`; persistente 11/12/13/14/15 → `1d6, 2d6, 2d6, 3d6, 3d6`; dadi negativi → `0d6`; `(@actor.level/2)` a 13 → `6`; `2d6+(@actor.level-12)` a 8 → `2d6-4`; `2d6-(…)` → `2d6+4`; floor su livello pari/dispari. I test esistenti di `impulseRollModifiers.test.ts` restano verdi.

## Punto 3: CA del Mortaio Leggero senza condizioni: NON È UN DIFETTO (comportamento fissato)

Testo (`class-features/light-mortar-innovation.json`): "Its AC is equal to your inventor class DC and it has Hardness 5." La CA è una statistica del mortaio (un oggetto/arma d'assedio separato) fissata sul valore base della CD di classe; le condizioni dell'inventore (stato, ecc.) non si applicano a un altro oggetto. La CD del Lancio ("the Reflex save is equal to your class DC") è invece la CD in gioco dell'inventore e cala con le penalità. Il codice (`getLightMortarStats`: `ac = calculateClassDC`, `launchDc = calculateClassDCWithConditions`) già lo fa e un test (Spaventato) già lo fissava. Aggiunto in [inventorLightMortar.test.ts](../../src/utils/inventorLightMortar.test.ts) un test più ampio: Nauseato 2 / Spaventato 3 / Stupefatto 1 + Maldestro 2 non cambiano la CA; Nauseato 2 abbassa la CD del Lancio di 2. Nessuna modifica al codice.

## Comandi e risultati
- `npx vitest run` su `damageBreakdown`, `pf2e-math`, `impulseRollModifiers`, `inventorLightMortar`, `rogueSneakAttack`, `penaltyStacking`, `classFeatureStrikes`, `rogue*`, `weaponCustomOptionsIntegration`, `fistStrike`, `barbarian*`, `guardianFixes`: tutti verdi (60 + 47 + 161 test nelle tre tornate).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- `npm run check:delegato -- --base fix/seguiti-buff-3`: vedi messaggio finale al coordinatore.

## Cosa NON è verificato
- Suite completa e browser non lanciati (spetta al coordinatore).
- Il Ladro con Des e For uguali o For migliore resta su For (scelta "puoi": si usa il modificatore migliore); la regola non obbliga a Des.
- Non ho cercato altri punti dell'app che leggano `getWeaponAbilityDamage` oltre a `calculateWeaponDamage` (il solo chiamante trovato).

## Da ricontrollare nel browser (1440 e 375 px)
- Scheda di un Ladro (racket Ladro) con stocco/pugnale, For bassa e Des alta: la riga danno nella card arma e il tiro "Danno" nella finestra dadi devono mostrare lo stesso modificatore (Des); con Indebolito 2 né riga né tiro perdono 2.
- Cineticista L13 con Burning Demand (pannello impulsi/incantesimi che mostra la formula): dadi interi (8d6 e 2d6 persistente a L13), mai decimali.
