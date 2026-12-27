# L-K16-3b-3 correttivi: gradi di successo sugli attacchi dopo la revisione

## Esito
Fatto. Branch `claude/k16-3b-3b` (da `claude/k16-3b-3` + merge `lavoro/k16-3b`), un commit, nessun push. `tsc -b` pulito, eslint 0 su tutti i file toccati, test mirati verdi (vedi comandi). `audit:effects` (17 file) e `check:delegato` verdi.

## File e comportamento
- **Savage Critical, Piercing Critical, Keen Flair: sempre valide, nessuna spunta** (decisione Coord-B).
  - `collectSituationalEffects` ha una nuova lista `weaponDegree` (`situationalEffects.ts`): le regole di grado su un attacco con Strike (`attack`, `strike-attack`, `ranged-attack`) che hanno `when.natural` e per il resto solo atomi `item:*` (esclusi `item:tag:physical-ikon:*`). Non finiscono più né nelle spunte né nei promemoria.
  - `weaponDegreeRulesFor(character, weapon, selector)`: filtra quelle regole col predicato dell'arma (`evaluateWeaponPredicate`, atomi `check:*` tolti, solo `pass`: nel dubbio la regola NON vale, a differenza delle spunte). `getWeaponDegreeStatics` (`weaponOptionalModifiers.ts`) la chiama con la `PredicateWeapon` della scheda (rango di competenza con l'override della scheda).
  - `WeaponsPanel`: `degreeStatics` = regole statiche generali (Desperate Swing…) + regole dell'arma.
- **Keen Flair, una sola fonte**: `getKeenFlairCritThreshold` è stata rimossa (usava la scala di rango 2/4/6/8 con `>= 6`, quindi includeva anche il leggendario, mentre la regola Foundry e il testo dicono «maestro» esatto: `item:proficiency:rank:3`). L'intestazione (`critOnNatural`, il d20 sul dado) ora viene da `criticalNaturalOf(degreeStatics)`, quindi dalle stesse regole che calcolano l'esito con la CA; resta in `min()` la soglia dell'Esemplare (`getExemplarCritThreshold`). Effetto collaterale voluto: anche Savage Critical e Piercing Critical alzano l'intestazione critica sul 19 (prima solo la spunta).
  - Testo rilletto: «When you Strike with a weapon or unarmed attack with which you have master proficiency, if you roll a 19 on the die and the roll is a success, you critically succeed instead» → solo maestro (leggendario no, come la regola Foundry).
- **Spunte di grado d'attacco solo sulla scheda arma**: `isWeaponOnlyModifier` ora include le spunte con `degreeRule` e selettori solo di attacco; `generalPanelModifiers` le toglie dal pannello situazionale generale (dove, armate, passavano a ogni arma). Final Shot ecc. restano sulla scheda arma (filtrate per arma). Le spunte di grado di abilità e TS restano nel pannello.
- **Desperate Swing**: nota `effects.note.desperateSwingOneStrike` (en+it, `EFFECT_EXTRA_NOTES` in `errataSystem.ts`): «Vale per un solo Colpo e ignora la penalità di attacchi multipli: spegni l'effetto dopo quel Colpo». Il MAP soppresso resta un seguito (non applicato).
- **Audit**: `loader.fidelity.audit.test.ts` ha in `KNOWN_GAPS` la voce `Desperate Swing|unmapped-key|AdjustModifier` con motivo e seguito; la `Note` è già coperta da `*|unmapped-key|Note`. Baseline non toccata.

## Branched Tree of Pain (punto 4)
NON diventa spunta né regola statica: scartata dal predicato `item:tag:physical-ikon:*` (la sistema l'Esemplare: `getExemplarCritThreshold` per l'intestazione sul 19). Il suo esito con la CA (19 naturale che colpisce = critico) non è ancora calcolato dal tiro: seguito se serve.

## Prove (test)
- `attackRollDegree.test.ts`: Guerriero L18 con Savage Critical, spada a maestro, 19 che colpisce (totale 22 vs CA 20) → Successo; stessa spada con override leggendario → Successo critico (Savage Critical); nessuna voce `Savage Critical` in `rollModifiers`/`unresolved`/`listOptionalRollModifiers`/scheda arma; Piercing Critical solo su pistola leggendaria (non sulla spada); nessuna spunta di grado d'attacco in `generalPanelModifiers` con Final Shot acceso, mentre la scheda della pistola ha la spunta e Sure Feet (abilità) resta nel pannello generale.
- `swashbucklerFixes.test.ts`: Spadaccino L15, stocco a maestro: regola `Keen Flair` con `when.natural 19`, `criticalNaturalOf = 19` (intestazione) e `resolveDegree` 19 che colpisce → critico, 19 che manca → fallimento; L14 e Ladro L15 nessuna regola; nessuna spunta sulla scheda.

## Decisioni da riportare
1. Savage/Piercing Critical e Keen Flair applicate quando il predicato dell'arma è decisamente vero; un'arma personalizzata senza gruppo (Piercing Critical) = dubbio = non applicata.
2. Keen Flair solo maestro esatto (prima l'app includeva il leggendario per via del `>= 6`).

## Comandi
- `npx vitest run` mirato: 6 file (attackRollDegree, swashbucklerFixes, situationalNoChange, checkRollDegree, weaponPredicateFilter, fighterStrikeModifiers): 87 verdi; poi `src/components/desktop`, optionalDiceInDamageRoll, activeEffects, effectSuggestions, situationalEffects*, weaponOptionalModifiers*, saveRollDegree, rollAtomLabel, gunslinger*: 85 file, 834 test verdi.
- `npx tsc -b`: 0 errori. `npx eslint <file toccati>`: 0 problemi.
- `npm run audit:effects`: 17 file, 95 test verdi (il ratchet «effects/Desperate Swing 0→1» è chiuso con `KNOWN_GAPS`, baseline non toccata).
- `npm run check:delegato -- --base lavoro/k16-3b`: VERDE (area saltata: nessun `--allow`).
- Il file `docs/audit/archetype-testmatrix.md` risultava già modificato prima del mio lavoro (rigenerato dall'audit): NON incluso nel commit.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
1. Spadaccino L15 (stocco, competenza maestro): finestra dadi dell'attacco, tirare finché esce un 19: l'intestazione mostra il critico e, con la CA digitata (totale ≥ CA), l'esito «Successo critico (Keen Flair)».
2. Guerriero L18 con Savage Critical: scheda arma senza spunta «Savage Critical»; spada con override leggendario nella scheda arma: il 19 che colpisce dà «Successo critico (Savage Critical)»; con la spada a maestro «Successo».
3. Pannello situazionale generale con Pistoliere L18 e Final Shot acceso: nessuna riga «Final Shot» tra le spunte; la scheda della Pistola a Pietra Focaia la mostra.
4. Effetto «Colpo Disperato» acceso: la riga dell'effetto mostra la nota «Vale per un solo Colpo e ignora la penalità di attacchi multipli…» (nessun overflow a 375 px).

## Non verificato
Nessun controllo nel browser; suite completa e `test:isolated` non lanciate.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: `npx vitest run src/audit/...` → «No test files found» (l'audit è escluso dalla config principale): usare `npx vitest --run --config vitest.audit.config.ts <file>`. Già implicita in `npm run audit:effects`.
