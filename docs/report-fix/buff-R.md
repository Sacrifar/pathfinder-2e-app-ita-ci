# Report lotto R: danni di armi e impulsi (2026-11-13)

Branch: vedi SHA nel messaggio al coordinatore (worktree `seguiti3-c-5c52d2`, base `fix/buff-seguiti-2`).

## Esito
Tutti e 3 i punti fatti, con test.

### Punto 1: Indebolito solo sui danni con Forza (`damageBreakdown.ts`)
- Causa: `calculateDamageBreakdown` usava `calculateActiveModifiers(...).damage`, che calcola la penalità di Indebolito sempre come "basata su Forza". Per un'arma a distanza senza For (es. arco) il totale scendeva comunque di 2. Inoltre la penalità (nessun bonus di stato) non finiva in nessuna riga di `buffs`, quindi la riga mostrata sulla scheda (`formatDamageInline`) non la riportava, mentre il tiro sì.
- Fix: stessa regola di `calculateWeaponDamage` (pf2e-math): `usesStrDamage = !isRanged || thrown || propulsive`, `getDamagePenaltyParts(calculateConditionPenalties(getEffectiveConditions(character)), usesStrDamage)` e `getBuffBonus('damage', ..., penalità)` = unico pool per tipo (niente doppio conteggio con un buff di stato negativo). Il netto non spiegato dai bonus (penalità, bonus senza tipo) compare come riga "Penalità" / "Bonus senza tipo" in `buffs`, così la riga inline e il tiro coincidono. `getEffectiveConditions` al posto di `character.conditions` (come il resto dell'app: maledizione dell'Oracolo, ingombro).
- Regola del testo (condizione Indebolito): penalità di stato ai tiri per i danni basati sulla Forza.
- Prove (`src/utils/damageBreakdown.test.ts`, nuovo): Indebolito 2 + Spada lunga (For +2): riga `1d8 slashing` (era `1d8+2`), totale −2 e uguale a `calculateWeaponDamage`; Arco corto: totale e riga invariati; Giavellotto (thrown, For ai danni): −2; Indebolito 2 + buff −1 di stato ai danni: −2 (non −3); arco + buff −1 di stato: −1 (Indebolito non si applica, il buff sì).

### Punto 2: Consume Power (`ImpulsePanel.tsx`, `impulseRollModifiers.ts`)
Frase della description del talento (`consume-power.json`) implementata: "If this reaction prevents any damage, you gain a status bonus equal to half your level to the damage roll of the next metal impulse you use before the end of your next turn." Effetto collegato (`effect-consume-power.json`): FlatModifier status `floor(@actor.level/2)` con predicato `item:trait:metal` + `item:trait:impulse`, selettori `inline-damage`/`impulse-damage`. Il testo NON è limitato all'Esplosione: vale per ogni impulso di metallo con tiro per i danni.
- Fix: `getImpulseDamageBuffs(character, consumePower)` mette Consume Power nello stesso pool di stato dei buff ai danni (vale il più alto, Inno compreso). `ImpulsePanel` calcola `getImpulseConsumePower(impulse)` (impulso con `metal` in elementi/tratti, spunta "Consuma Potere" attiva e talento posseduto) e lo usa sia nella formula mostrata (`getImpulseDamageFormula`) sia nel tiro (`handleOpenImpulseDiceBox`); l'Inno Coraggioso riceve lo stesso valore come "già sempre attivo" (la sua spunta aggiunge solo la differenza).
- La spunta "Consuma Potere" resta quella del blocco Metallo (stesso stato `elementalStanceActive.metal.consumePower`), nessuna stringa nuova.
- Prove (`impulseRollModifiers.test.ts`): senza buff +5 (livello 10); con Inno +1 di stato resta 5 (non 6); con buff di stato +7 vale 7; un bonus di circostanza +1 si somma (6).

### Punto 3: buff sull'ultima parte `@Damage` (`impulseRollModifiers.ts`, `ImpulsePanel.tsx`)
- Causa: `appendImpulseDamageFlat` fondeva il modificatore nel modificatore finale della stringa unita, cioè l'ultima parte (es. il danno persistente di Turn the Wheel of Seasons / Retch Rust). `extractDamageFromDescription` scartava l'informazione "persistente".
- Fix: nuovi `extractImpulseDamageParts(description)` (parti `@Damage` con flag `persistent`, riconosce i tipi tra parentesi annidate e le virgole di primo livello) e `buildImpulseDamageFormula(parts, flat)` (il piatto va alla prima parte non persistente; nessuna parte non persistente → nessun modificatore). `ImpulsePanel` li usa per la formula mostrata e per il tiro.
- Prove: "2d6 fuoco + 1d4 persistente" con +1 → `2d6+1 + 1d4`; penalità −1 → `2d6-1 + 1d4`; persistente scritto per primo → bonus alla seconda parte; solo persistente → nessun modificatore; due tipi nello stesso tag → una sola parte iniziale.
- Il test esistente `appendImpulseDamageFlat('2d6 + 1d4', 1)` era stato tolto per errore nel primo giro: ripristinato (vedi "Giro di correzione").

## Giro di correzione dopo la revisione opus
1. Virgole dentro le parentesi: `extractImpulseDamageParts` (`impulseRollModifiers.ts`) e `extractDamageFromDescription` (`pf2e-math.ts`, usata anche da `SpellsPanel`) contano ora anche `()` oltre a `[]` (stessa logica, stesso difetto): `ternary(gte(@actor.level,20),17,13)` e `max(12,@actor.level)` non spezzano più la parte. Prove: Hell of 1,000,000 Needles → una sola parte `(ternary(...))d6`; Rain of Razors → due parti corrette; al 18° la formula diventa `13d6` e con Consume Power 9 → `13d6+9`.
   - Conseguenza trovata scrivendo la prova: `simplifyFoundryFormula` non valutava né `ternary(gte(...))` né le parentesi aritmetiche annidate (`(floor((max(12,14)-12)/2)+3)` restava com'era), quindi la formula mostrata/tirata sarebbe rimasta illeggibile. Aggiunti in `pf2e-math.ts`: valutazione di `ternary(gte|gt|lte|lt|eq(a,b),x,y)` con numeri, e ciclo "floor/ceil/round + parentesi di sola aritmetica, dalla più interna" (Rain of Razors al 14° → `4`). Provato in `impulseRollModifiers.test.ts`; `pf2e-math.test.ts` e `spellHeightening.test.ts` verdi.
2. Ripristinato il test `appendImpulseDamageFlat('2d6 + 1d4', 1) → '2d6 + 1d4+1'` con commento "lavora su una sola formula" (il difetto era nel chiamante, non nella funzione). Correggo quanto scritto sopra al punto 3: il test non era "da correggere".
3. `damageBreakdown.ts`: propulsive con For negativa usa la For intera (come `getWeaponAbilityDamage`); etichetta "Propulsivo (penalità FOR)". Prova: fionda (propulsiva) con For 6 (−2) → −2, con For 18 (+4) → +2, riga e tiro (`calculateWeaponDamage`) uguali.

## File cambiati
`src/utils/pf2e-math.ts` (giro di correzione), `src/utils/damageBreakdown.ts`, `src/utils/damageBreakdown.test.ts` (nuovo), `src/utils/impulseRollModifiers.ts`, `src/utils/impulseRollModifiers.test.ts`, `src/components/desktop/ImpulsePanel.tsx`. Nessuna stringa i18n nuova (le etichette "Penalità"/"Bonus senza tipo" della riga del breakdown sono nel campo `label`/`labelIt` del componente, come le altre righe di `damageBreakdown.ts`).

## Comandi eseguiti
- `npm install`, `npm run generate:pf2e-data` (poi `git checkout public/assets/themes`).
- `npx vitest run` su: damageBreakdown, impulseRollModifiers, courageousAnthem, penaltyStacking, kineticistBlast, kineticistBlastInfusion, conditionModifiers → 124 test verdi.
- `npx tsc -b` pulito. `npx eslint` sui 5 file: 0 errori (1 warning preesistente di `useMemo` in ImpulsePanel riga 298, non toccata).
- `npm run check:delegato -- --base fix/buff-seguiti-2 --allow "..."`: vedi sotto.

## Non verificato
- Suite completa non lanciata (lo fa il coordinatore). Nessun browser.
- La riga "Penalità" aggiunta al breakdown di `DamageBreakdown.tsx` (tooltip/dettaglio del danno arma): non ho guardato come la mostra il componente.
- Impulsi non-metallo con Consume Power attivo: per costruzione non ricevono nulla (la spunta sta sul blocco Metallo).

## Da ricontrollare nel browser (1440 e 375 px)
1. Scheda → tab Attacco: Spada lunga con Indebolito 2 (condizione "Infiacchito"): la riga Danno deve scendere di 2 (es. `1d8+2` → `1d8`); Arco corto con Indebolito 2: danno invariato.
2. Tab impulsi (Cineticista di metallo con Consume Power): spuntare "Consuma Potere" e aprire un impulso di metallo con `@Damage` (es. Molten Wire / Rain of Razors): il bonus di metà livello compare nella formula e nel tiro; con Inno Coraggioso +1 di stato attivo non si sommano.
3b. Hell of 1,000,000 Needles (liv. 18) e Rain of Razors (liv. 12): la formula mostrata è numerica (`13d6`, non `(ternary(...))d6`) e, se `simplifyFoundryFormula` è usata dalla lista incantesimi, i danni di incantesimi con formule simili restano invariati.
3. Impulso con danno persistente (Turn the Wheel of Seasons liv. 18, Retch Rust liv. 8): con un buff +1 di stato ai danni il +1 sta sul danno iniziale, il persistente resta senza modifiche.

## Decisioni richieste
Nessuna.
