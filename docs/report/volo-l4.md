# Volo, Lotto 4 (motore) — report del delegato

Origine: `docs/report/analisi-volo-talenti.md` sez. 5-6. Branch: worktree `busy-fermi-a8fcf6`, base `lavoro/k16-3b` (478efddd7).

## Esito
I tre difetti sono corretti; le prove della sez. 6 sono nel nuovo `src/utils/flySpeedEngine.test.ts` (11 test; 7 falliscono senza il fix, verificato togliendo le modifiche e riapplicandole).

1. **`kinetic-gate:<elemento>` non scelto = fail** (`activeRules.ts::atomOutcome`): regex chiusa `^kinetic-gate:(air|earth|fire|metal|water|wood)$` dopo il controllo di `rollOptions`/toggle, come `junction:`. `initial|first-element|second-element` non toccati. Air Gate + Elemental Apotheosis: `conditionalSpeeds` undefined, fly 80; Metal: land 40/fly 20; Earth: niente volo, burrow 20; gate doppia aria+metallo: fly 80.
2. **`hasConstantLevitation`** (`psychicSimpleFeats.ts`): riconosce slug e `_id` (`PiKWzPloAR2nqIcC`, con commento `// slug`). L16 con `_id` → fly = max(terra,20); L15 → niente (il controllo di livello resta nel chiamante).
3. **Bonus di stato contato due volte** (`recalcMovementSenses.ts::recalculateSpeed`): un `BaseSpeed` (o grant di Custom Pack, o Constant Levitation) il cui valore segue la Velocità terrestre (rilevato valutando la formula con `land` e `land+1000`) riceve dai modificatori propri solo ciò che la terra non ha già: `stack(terra ∪ propri) − stack(terra)`. Per questo i `FlatModifier` che colpiscono più Velocità (`all-speeds`) e i buff d'oracolo sono ora lo STESSO oggetto in `mods.land` e `mods[tipo]` (dedupe per identità; prima l'oracle curse sulle Velocità era contato due volte sul volo derivato). Terra 25 + giunzione d'aura Aria (+10 stato) + Celestial Form → fly = terra (35, non 45); Shory Aerialist (+5 stato solo volo) senza aura → fly = terra+5; con aura (+10) → assorbito.

## Correttivi dopo la revisione pf2e-reviewer (secondo commit)
- **Modello nostro (non quello di Foundry) al posto del probe land+1000** (`recalculateSpeed`). Foundry valuta la formula sulla terra FINALE e aggiunge solo i modificatori `<tipo>-speed`; noi teniamo un ibrido perché applica bene penalità e bonus a «tutte le Velocità» nei casi `max(N,terra)` e «= terra». Limite: una formula moltiplicativa (Ascend, 2×terra) raddoppia la terra BASE e aggiunge il bonus una volta (terra 25 + 10 stato → 60, non 70). una Velocità derivata (formula con `speeds.land`, grant Custom Pack con valore `land`, Constant Levitation) = formula sulla terra BASE (prima dei modificatori) + stack(modificatori terra ∪ propri); una fonte fissa (fly 30) = valore + propri. Le fonti si confrontano DOPO il bonus (punto 2), una per candidato (`candidates`). Il probe `land+1000` è tolto (dava falsi positivi con `max(N,terra)`).
  - Provato: Oracolo Ninfa Oceanide (nuoto `max(25,terra)`), maledizione a cursebound 4 (−10 stato a tutte le Velocità): nuoto 15 (senza maledizione 25). Custom Pack: +10 stato alla terra 25, volo = terra → 35; volo fisso 30 contro volo = terra → 35 (non 30); senza bonus → 30.
  - Il grant Custom Pack con `land` si riconosce chiamando `getCustomSpeedGrants(character, Infinity)`: resta infinito solo se c'è una voce `land` (il pacchetto fonde fisso e `land` con max).
- **`kinetic-gate:<el>` dalla Kineticist Dedication** (`activeRules.ts::buildSheetFacts`): gli elementi di `getKineticistDedicationElements` entrano in `rollOptions` come `kinetic-gate:<el>` (rispettano il livello). Bardo L5 con dedica fuoco: `kinetic-gate:fire` pass, `kinetic-gate:air` fail; dedica sopra il livello: fail.
- Nuovo `src/utils/flySpeedEngineCustom.test.ts` (3 test).
- **Non provati** (le fonti non sono in questo albero: stanno nel Lotto 3 / libreria effetti): nano + 5 stato a tutte + Cyclonic Ascent → 35; Adapt Self (Swim) `floor(terra/10)*5` → 20; Ascend 2×terra → 60. Il modello li copre (formula sulla terra base + stack una volta); ritestare dopo l'unione del Lotto 3. Anche «+10 stato a tutte le Velocità» con volo fisso non è provato per mancanza di una fonte nell'albero (il Custom Pack dà bonus solo alla terra): la logica è `v + stack(propri)` per il fisso.

## Ritocchi della seconda revisione (terzo commit)
- Commento in `recalculateSpeed` e riga sopra riscritti: modello nostro, limite sulle formule moltiplicative.
- Velocità condizionale derivata dalla terra (BaseSpeed con predicato non decidibile): il valore mostrato è `v + bonus` come nel ramo attivo (derivato: stack terra ∪ propri; fisso: propri), non più la terra finale. Provato solo con Arcane Propulsion (Automa, volo = terra) + 10 stato: mostrato = terra. Il caso 2×terra → 60 non ha una fonte condizionale nell'albero.
- `getKineticistDedicationElements`: uscita subito se nessun `featId` è slug o `_id` (`CbfszeYw3cf99kdv`, `// slug`) della Dedication, prima di `getFeats().find` (chiamata a ogni `buildSheetFacts`). Test: costante = `_id` del dataset; senza dedica nessun elemento.

## File
`src/utils/activeRules.ts`, `src/utils/recalcMovementSenses.ts`, `src/utils/psychicSimpleFeats.ts`, `src/utils/flySpeedEngine.test.ts` (nuovo).

## Comandi
- `npx vitest run flySpeedEngine kineticistApotheosis recalcMovementSenses` → 48 verdi.
- `npx vitest run` su activeRules, featPredicates, kineticistAuraJunctionSelf, auraJunctionEffects, kineticistPlanChoices, impulseEffects, situationalEffects → 87 verdi.
- `npm run audit:effects` → 17 file, 96 test verdi.
- `npx tsc -b` pulito; `npm run check:delegato -- --base lavoro/k16-3b --allow "…"` (vedi sotto).

## Non verificato
- Suite completa (compito del coordinatore).
- Nessuna fonte del dataset dà un bonus di **circostanza** solo-volo: il caso «circostanza solo sul volo si somma» è provato con lo stato (Shory Aerialist); il codice è indifferente al tipo (unione + stack per tipo).
- Le sorgenti `FlatModifier` condizionali (Strong of Wing, `take-flight`) non cambiano: restano fuori dal calcolo come prima.
- Sulla scheda nessuna verifica a schermo.

## Da ricontrollare nel browser
- Cinetista Aria L18 con Elemental Apotheosis: nel riquadro Velocità (desktop tooltip, mobile «Situazionale») non compaiono più 7 voci da confermare; volo 80.
- Cinetista Aria con giunzione d'aura + Celestial Form, aura cinetica accesa: terra e volo uguali.
- Psichico L16 con Constant Levitation scelto dal selettore: compare il volo.

## Correttivo 3 (decisione di Coord-B, sostituisce il modello sulla terra BASE descritto sopra)
La suite integrata aveva una regressione (`oracleCurseEffects.test.ts` «curse Speed penalty (-10) applies to the fly Speed too»: max(20, terra base 25) ignorava la terra scesa a 15). Nuovo modello in `recalculateSpeed`: `v` = formula valutata sulla terra FINALE; la formula è «segue la terra» se `formula(finale) !== formula(0)`; bonus = segue ? `stack(propri ∪ terra) − stack(terra)` : `stack(propri)` (propri compresi all-speeds e buff d'oracolo condivisi, stesso oggetto); fonti confrontate su `v + bonus`; il valore mostrato del condizionale usa lo stesso calcolo. Scelta nostra, vicina a RAW («your Speed» = Velocità attuale). Il limite «2×terra → 60» non c'è più: Ascend con terra 25 + 10 stato → 70.
Casi provati: Lighter than Air cursebound 4 → 20 (test esistente invariato); Ninfa Oceanide cursebound 4 → 15; Nano terra 20 + 5 stato a tutte + Cyclonic Ascent → 35; Celestial Form + aura Aria → volo = terra; Ascend terra 25 + 10 stato → 70; Adapt Self (Swim) terra 25 + 10 stato → 15; volo fisso 30 vs volo=terra con 10 stato a tutte → 40 (nuovi test in `flightEffectsL3.test.ts`, bonus inserito con `recalculateSpeed` perché il ricalcolo completo ricostruisce i buff d'oracolo).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: nessuno.
- Candidato strumento: una asserzione generica nell'audit «una Velocità derivata dalla terra non supera la terra più i bonus propri» (volo con formula su `speeds.land` vs `land` + modificatori solo-volo) per cogliere altri doppi conteggi.
