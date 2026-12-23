# seguiti3-e: riserva focus, nessun residuo se la fonte è tolta

**Esito**: fatto. `npm run audit:effects` verde (13 file, 42 test).

## Causa e fix
`updateFocusPool` ([recalcSpells.ts](../../src/utils/recalcSpells.ts)): con `max` a 0 salvava sempre `dormantCurrent`, anche quando la riserva spariva perché il talento/dedizione era stato TOLTO (residuo in `spellcasting.focusPool` → REMOVE_RESIDUE ×37).
Ora `dormantCurrent` si conserva solo se esiste una fonte di focus a un livello più alto: `calculateMaxFocusPoints({ ...updated, level: 20 }) > 0` (i talenti sopra il livello restano in `character.feats`, invariante builder intatto). Altrimenti niente `dormantCurrent`.

## Test (`src/utils/focusPoolLevelChange.test.ts`)
- (a) già coperto (livello 3 → max 0, livello 4 → current 0): verde.
- (b) Blessing of the Sun Gods tolto dopo la spesa → `focusPool` = quello del PG base, senza `dormantCurrent`.
- (c) Bard Dedication + Lingering Composition aggiunti e rimossi → `focusPool` = base.
Nota: i test confrontano `focusPool`, non l'intero `spellcasting` (resta `focusSpells: []` / blocco della dedizione: fuori dallo scopo, l'audit è comunque verde).

## Comandi
- `vitest run focusPoolLevelChange + focusCalculator`: `focusCalculator` 15/15; `focusPoolLevelChange` 12/12 dopo aver ristretto il confronto a `focusPool`.
- `npm run audit:effects`: verde. L'audit riscrive `docs/audit/archetype-testmatrix.md`: ripristinato con `git checkout`.
- `npm run check:delegato -- --base fix/seguiti-3`: VERDE (tsc 0, eslint 0).

## Non verificato
Suite completa non lanciata. Probe a livello 20: se una fonte esistesse solo oltre il 20 (non esiste) non verrebbe vista.

## Test aggiunti dopo la revisione (pf2e-reviewer)
Spesa, livello 3 (dormantCurrent 0), talento tolto → nessun `dormantCurrent`; talento tolto e riaggiunto al 4° → 1/1; la stessa sequenza con `featId` = `rawId` (Foundry `_id`). File: 15/15 verdi, nessun bug emerso.

## Da ricontrollare nel browser
Nessuno: i percorsi (spendi/scendi/risali, talento tolto e riaggiunto) sono coperti dai test. Resta solo un controllo a vista che la riserva focus nella scheda mostri 0/1 e 1/1 come sopra, se si vuole.
