# SR3 — B424: copia duplicata di `getInventorFeats` (Inventore)

**Esito**: fatto. Una sola definizione di `getInventorFeats` e di `getInventorFeatCount`, in `src/utils/inventorSimpleFeats.ts`.

## Confronto delle due copie
Le copie **divergevano**:
- `inventorInnovation.ts` (eliminata): `feats.filter(f => f.source === 'class')`, versione precedente a CR13/B212.
- `inventorSimpleFeats.ts` (tenuta): `source === 'class'` e `slotType` diverso da `general`/`skill`, cioè solo talenti di classe (Shield Block e il talento di abilità concessi dalla classe restano fuori dal tab Talenti, come voleva CR13/B212).

La versione giusta è quella di `inventorSimpleFeats.ts`. La copia di `inventorInnovation.ts` non aveva alcun chiamante (stessa cosa per la sua `getInventorFeatCount`): `InventorModal.tsx` e il test `InventorInvestigatorModals.test.tsx` importavano già da `inventorSimpleFeats`. Quindi nessun cambio di comportamento visibile e nessun ciclo di import da gestire.

## Modifica
- `src/utils/inventorInnovation.ts`: rimosse `getInventorFeatCount` e `getInventorFeats` (sostituite da un commento che rimanda all'unica implementazione).

## Verifiche
- `grep "function getInventorFeat" src`: solo `inventorSimpleFeats.ts` (2 definizioni, una per funzione).
- Test prima: `InventorInvestigatorModals.test.tsx`, `src/utils/inventor*`, `classModalTextsB212.test.ts`: 10 file, 77 test verdi. Dopo (con in più `src/utils/__reference__`): 28 file, 1692 test verdi (3 skipped preesistenti).
- `npm run check:delegato -- --base lavoro/seguiti-registro`: VERDE (tsc -b 0 errori, eslint 0 problemi). Area saltata (nessun `--allow`); il secondo file "cambiato" è `docs/report-fix/s11-materiali-scudi.md`, sporco preesistente non mio, non committato.

## Non verificato
Suite completa non lanciata (compito del coordinatore). Nessun controllo nel browser: nessun cambiamento osservabile.
