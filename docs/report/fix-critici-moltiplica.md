# Fix: critici e «Triplo» tirano la formula normale e moltiplicano il totale

## Esito
Un colpo critico (×2) o il tasto «Triplo» (×3) ora tira i dadi UNA volta (stessa formula del danno normale, es. `2d8+4`) e moltiplica il totale. Prima `doubleDamageFormula` tirava `4d8+8`. Test mirati verdi, `tsc -b` pulito, eslint senza errori (4 warning preesistenti di fast-refresh). Suite completa, audit e build non lanciati (spettano al coordinatore).

## Regola (verificata sui manuali)
- **Player Core (`PF 2e - Player Core 1.txt`), «Doubling and Halving Damage», p. 407, righe ~31322-31345**: quando il danno va raddoppiato o dimezzato (colpo critico, TS base riuscito) «you roll the damage normally, adding all the normal modifiers, bonuses, and penalties. Then you double or halve the amount». Il GM *potrebbe* concedere di tirare i dadi due volte e raddoppiare solo i modificatori, ma è una variante («usually works best for single-target… low levels»), non la regola base. I benefici che vengono *specificamente* dal critico, come il dado extra del tratto fatale, non si raddoppiano.
- **Letale** (Player Core, tratti armi, righe ~21678): dado extra aggiunto sul critico, «Roll this after doubling the weapon's damage»; due dadi con striking superiore, tre con maggiore.
- **Fatale** (riga ~21697): il dado dell'arma diventa del dado indicato E si aggiunge un dado extra di quella taglia (non raddoppiato).
- **Splash** (Player Core riga ~22467; GM Core riga 14235): «don't multiply splash damage on a critical hit».
- **Persistente**: il danno persistente «can be doubled» come il danno normale (si tira una volta, ×2).
- **Precisione** (Player Core ~31464): il danno di precisione aumenta il danno già elencato, stesso tipo, non è un pool a parte: sul critico si raddoppia con tutto il resto.

## Casi limite e come sono trattati
| Caso | Comportamento |
|---|---|
| ×2 / ×3 | Formula normale tirata; totale = base × fattore |
| Letale | `+Nd` in coda alla formula, sommato DOPO la moltiplicazione |
| Fatale | i dadi dell'arma cambiano taglia, `+1d` extra in coda non moltiplicato (`1d12+4 ×2 + 1d12`) |
| Extra «solo su critico» / splash piatto | in coda, non moltiplicati (`undoubledDice` / `undoubledFlat`) |
| Persistente (impulsi con più parti) | ogni parte tirata una volta, tutte moltiplicate insieme |
| Precisione / tipi misti | nel corpo della formula: moltiplicati |
| Modificatori negativi / totale minimo | il minimo 1 si applica PRIMA di moltiplicare (`max(1, base) × fattore + parte non moltiplicata`): `1d4-6` con un 1 → 2 (×3: 3) |
| Note dei dadi di altro tipo | `+2d6 vitale ×2`, non `+4d6` (`formatTypedDiceNote`) |

Revisione #147: corretti `formatTypedDiceNote`, il minimo 1 prima della moltiplicazione, i test su `doubleDamageFormula` (rimossa) e aggiunto `useDiceRoller.multiply.dom.test.tsx` (rollDice con `multiply`, dado letale in coda, `Math.random` stubbato, atterraggio dei dadi 3D).

## File
- `src/utils/diceFormula.ts`: nuovi `planMultipliedRoll`, `multipliedTotal`, `multipliedBreakdown`; `doubleDamageFormula` marcata `@deprecated`.
- `src/types/dice.ts`: `undoubledFlat`, `undoubledText` (affiancano `doubled`/`undoubledDice`/`damageFactor` già usati per i mostri del GM; i tiri viaggiano nella sessione GM con questi flag).
- `src/hooks/useDiceRoller.tsx`: opzione `multiply` di `rollDice`.
- `src/utils/rollFrom3DResults.ts`: ricalcolo del totale a dadi 3D atterrati con la stessa funzione (i dadi 3D mostrano solo la formula base).
- `src/utils/weaponCriticalDamage.ts`: ritorna `plan`; `rollFormula` è la formula tirata. Il `title` dei tasti «Critico»/«Triplo» era già `(2d8+4)×2`, ora coincide col tiro.
- `src/utils/impulseRollModifiers.ts` (`armImpulseDamage` → `multiply`), `src/components/common/GlobalDiceDisplay.tsx` (Colpi, impulsi, incantesimi, riga di dettaglio `(2d8+4) ×2 + 1d10 = 37`), `ItemActivationsSection.tsx` (×2 sul fallimento critico), `BarbarianBlastCards.tsx`, `DragonetBreathCard.tsx`, `MindShardsCard.tsx` (tasti con «3d4 ×2» al posto di «6d4»).
- Test: nuovo `criticalMultiply.test.ts` (scritto prima del fix); aggiornati i test che fissavano il vecchio raddoppio.
- Nessuna stringa UI nuova (il dettaglio usa solo numeri e «×»), quindi `en.ts`/`it.ts` invariati.

## Non fatto / decisioni richieste
- Le note testuali dei danni persistenti (`monkStrikeAlterations.ts`, `weaponOptionalModifiers.ts`: «2d6 con un colpo critico») restano come sono: non sono tiri e hanno test sul testo. Per coerenza andrebbero scritte «1d6 ×2». Decisione al coordinatore.
- «Totali per tipo»: il tiro ha un unico totale (come prima); non esiste un totale per tipo da correggere nel codice di tiro. Per i tipi misti il tiro moltiplica tutto insieme.
- `doubleDamageFormula` resta esportata (deprecata) perché 3 test vecchi la usano; si può rimuovere.

## Da ricontrollare nel browser (1440 e 375 px)
1. Danno critico di un'arma (es. 2d8+4): sul tavolo 3D 2 dadi, non 4; il totale è `(somma+4)×2`; sotto il totale compare `(2d8+4) ×2 = …`.
2. «Triplo»: stessa cosa con ×3. Arma letale/fatale: dado extra in coda, `(…) ×2 + 1d10 = …`.
3. Impulso con persistente, incantesimo con critico, attivazione oggetto sul fallimento critico, Soffio Dragonet / Schegge Mentali / Barbaro: dadi 3D = formula base, tasto con «×2».
4. Il dettaglio non deve uscire dal pannello a 375 px.
5. Un tiro critico condiviso in una sessione GM mostra lo stesso totale.

## Lezione nuova
Nessuna.
