# L-K16-3b-2 audit: `audit:effects` rosso dopo 3b-2

Branch `claude/vigilant-allen-5a616c` (base `lavoro/k16-3b` f1e9bf357). Stato: finito. Nessun push. Codice dell'app NON toccato.

## Causa
Il ratchet «regole ignorate non può salire» (`src/audit/loader.fidelity.audit.test.ts`) contava come ignorata ogni `AdjustDegreeOfSuccess` degli effetti della libreria (`unmapped-key`, perché non è in `EFFECT_RULE_KEYS`), e ogni `ActiveEffectLike`. Le 8 voci aggiunte da 3b-2 a `effect-library.json` portavano 28 regole di grado + 4 ActiveEffectLike.

## Classificazione per voce
| Voce | Regola contata | Esito |
|---|---|---|
| Discord Fulu | AdjustDegreeOfSuccess (Diplomazia, fallimento → peggiore) | **applicata** (`staticDegree`, provata in `checkRollDegree.test.ts`) |
| Orchestral Brooch | AdjustDegreeOfSuccess (Intrattenere, successo → migliore) | **applicata** (idem) |
| Reckless Abandon (Goblin) | AdjustDegreeOfSuccess (`saving-throw`) | **applicata** (`saveRollDegree.test.ts`); approssimazione nota: ogni TS finché l'effetto è acceso (seguito 3 del report 3b-2) |
| Tempt Fate | AdjustDegreeOfSuccess (`saving-throw`) | **applicata** (`saveRollDegree.test.ts`) |
| Silvertongue Mutagen (Lesser/Moderate/Greater/Major), 5 regole di grado ciascuno | AdjustDegreeOfSuccess (4 abilità sociali + `skill-check` con predicato recall-knowledge) | **applicate** (4 statiche + 1 spunta, `checkRollDegree.test.ts`) |
| Silvertongue Mutagen (x4), 1 regola ciascuno | ActiveEffectLike (+ ChoiceSet `config: skills`): «diventi non addestrato in un'abilità scelta» | **ignorata: l'infrastruttura degli effetti non legge ActiveEffectLike né ChoiceSet con config** (seguito 2 del report 3b-2) → `KNOWN_GAPS` |
| Skinstitch Salve (già in baseline: 1) | AdjustDegreeOfSuccess (Medicina, predicato `action:treat-wounds`/`battle-medicine`) | **applicata** da 3b-2 (spunta su Medicina): baseline 1 → 0 |

## Cosa cambia nell'audit (solo `src/audit/**` e docs)
- `analyzeEffectFidelity`: `AdjustDegreeOfSuccess` è «applicata» solo se OGNI selettore è di un tiro con esito (`degreeRollSelector`: abilità, Lore, Percezione, TS), con o senza predicato; altrimenti (attacco, iniziativa, nessun selettore, scelta non fatta) è contata come `unmapped-selector` `AdjustDegreeOfSuccess:<selettore>`. Non è una scorciatoia: rispecchia la condizione con cui l'app la applica (`situationalEffects.ts`, `isDegreeRollEffect`).
- Nuova mappa `KNOWN_GAPS` (motivo + seguito obbligatori, ogni voce deve restare viva, mai in `INTENTIONALLY_IGNORED`): i buchi veri non entrano nella baseline (non alzata) e non restano silenziosi; il JSON `loader-fidelity.json` ha `knownGapsByReason` e le voci in `entries`. Per ora 4 voci: Silvertongue `ActiveEffectLike`.
- Baseline: **solo ribassata** (Skinstitch Salve 1 → 0); nessun aumento. Totale effetti 5 → 4.
- Test nuovi (`loader.fidelity.audit.test.ts`): analizzatore su AdjustDegreeOfSuccess (skill/TS/Percezione/predicato = applicate; `attack-roll` e senza selettore = contate), le 6 famiglie di effetti 3b-2 non hanno più AdjustDegreeOfSuccess ignorata, Silvertongue ha 0 `unexpected` e il solo `ActiveEffectLike` come buco noto, ogni `KNOWN_GAPS` è viva e nomina un seguito.
- `docs/EFFECTS-AUDIT.md`: nuova sezione.

## Desperate Swing (3b-3, arriverà da riserva-b2)
La correzione è generica, non per nome: l'analizzatore legge il selettore con `degreeRollSelector` (la stessa funzione con cui l'app decide se applica la regola). Desperate Swing (AdjustDegreeOfSuccess sugli attacchi) oggi risulterebbe `unmapped-selector AdjustDegreeOfSuccess:attack-roll`, cioè ignorata e ratchet rosso, ed è corretto finché il tiro di attacco non la applica. Quando 3b-3 la fa applicare, basta che estenda `degreeRollSelector` agli attacchi (l'audit la riconoscerà da solo); se invece 3b-3 la lascia come promemoria, la voce va in `KNOWN_GAPS` (`Desperate Swing|unmapped-selector|AdjustDegreeOfSuccess:<selettore>`, con motivo e «seguito»), non nella baseline. Se estendendo `degreeRollSelector` cambia il comportamento di `isDegreeRollEffect`, ricontrollare anche i test di non regressione di 3b-2.

## Verifiche
`npm run audit:effects` VERDE (vedi esito sotto); `tsc -b` 0 errori; eslint sul file toccato pulito.

## Non verificato / seguiti
- Nessun cambio al codice dell'app: nessuna regola che doveva applicarsi risulta non applicata (tutte le AdjustDegreeOfSuccess hanno test di tiro in 3b-2).
- Il rilevatore `ruleCoverage.ts` (K16) non è stato riguardato: non rosso.
- Seguiti invariati rispetto al report 3b-2: spegnimento automatico dopo il tiro, ActiveEffectLike/ChoiceSet `config: skills` di Silvertongue, Reckless Abandon limitato agli effetti dannosi.

Lezione nuova: docs/lezioni/test-tipi-lint.md — quando un lotto fa applicare dall'app un tipo di regola degli effetti (es. AdjustDegreeOfSuccess), aggiorna anche `analyzeEffectFidelity` in `loader.fidelity.audit.test.ts` (e la baseline solo in giù); un buco vero va in `KNOWN_GAPS`, non nella baseline.
