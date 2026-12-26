# B389, B390, B392: incantesimi dell'Animista

Esito: corretti. Fonte: War of Immortals, Animist (r. 596 e 603) e tabella "Animist Spells per Day" (Foundry `journals/classes.json:40`; il numero dopo il «+» = apparition spellcasting).

## Modifiche
- **B389** `src/data/spellSlotProgression.ts` `getCantripsKnown`: l'Animista prepara 2 trucchetti (era 5). Gli altri incantatori invariati (5; Psichico 3).
- **B390** `src/utils/animistApparitionCasting.ts` `getApparitionSlotCounts`: 1 slot per rango fino al 9° livello; dal 10° i ranghi bassi hanno 2 e i due più alti 1 (L10 `2,2,2,1,1`; L18 `2×7,1,1`). Il 10° rango (Supreme Incarnation, dal 19°) è il rango più alto: L19-20 `2×8,1,1`.
- **B392** stesso file, nuova `getApparitionCantripCount`: trucchetti da apparizione 2, 3 dal 7°, 4 dal 15° (era 2 fisso).

## Test
- `animistAudit.test.ts`: slot da apparizione a L1/4/9/10/11/18/19/20 come da tabella (la forma vecchia fissata dal test è stata sostituita, citando la tabella); trucchetti da apparizione a L1/6/7/14/15/20; trucchetti preparati 2 a L1 e L20 (Mago 5, Psichico 3 invariati); il test «builds a derived entry» usa ora L10 (rango 1 = 2 slot).
- `dormantSlots.test.ts` (punto 3 Animista): spostato da L8 a L14, perché a L8 il rango 4 ha ora 1 slot e non 2.
- `__reference__/specs/animist.ts`: tolte le known di B389/B390/B392 (restano quelle di B391, Natura/Occultismo).

## Comandi
- `npx vitest run src/utils/animistAudit.test.ts src/utils/dormantSlots.test.ts src/utils/animistApparitions.malformed.test.ts src/utils/spellSlotsRecalc.test.ts src/utils/__reference__/referenceCharacters.test.ts`: 809 test verdi.
- `npx vitest run src/utils/__reference__` (prima dello spostamento di dormantSlots): verde; il ratchet delle known passa.
- `npm run check:delegato -- --base lavoro/fase5`: vedi la riga finale del messaggio di report.

## Non verificato
- Nessuna prova nel browser. Suite completa non lanciata (spetta al coordinatore).

## Da ricontrollare nel browser
- Animista L10 e L20: pannello incantesimi, riga delle apparizioni = slot per rango come da tabella (L10: 2,2,2,1,1) e 4 trucchetti da apparizione a L15+; trucchetti preparati: massimo 2.
