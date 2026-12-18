# SR6b: ritocchi di testo nella card Avvelenare (Vishkanya)

Esito: fatto, test verdi (12/12 in `vishkanyaVenom.test.ts`). Nulla committato (worktree condiviso).

## Cosa è cambiato
File: `src/utils/vishkanyaVenom.ts`, `src/utils/vishkanyaVenom.test.ts`.
1. IT «penalità di status» → «penalità di stato» (forma di `it.ts`).
2. `StageEffect` ha il nuovo campo `speedType?: 'status'`. Intralciante (Hampering) lo ha su tutte e tre le fasi; Destabilizzante (Stumbling) fase 3 no, perché il talento dice «off-guard and a –5-foot penalty to Speed». Testo senza tipo: EN «–5 ft penalty to Speed», IT «penalità di –1,5 m alla Velocità».
3. Le distanze delle penalità portano il segno meno «–» (en dash, come nel talento): «–5 ft» / «–1,5 m».

## Test
- Aggiornato il test italiano: Hampering «penalità di stato di –1,5 m / –3 m alla Velocità», nessun «ft/piedi/status».
- Nuovo: Hampering EN con «–5 ft status penalty» e «–10 ft status penalty».
- Nuovo: Stumbling fase 3 senza «status» (EN) e senza «di stato» (IT).

## Comandi
- `npx vitest run src/utils/vishkanyaVenom.test.ts`: 12 passati.
- `npm run check:delegato -- --shared --allow "src/utils/vishkanyaVenom*,docs/report-fix/sr6b-*"`: VERDE (area, residui, stili, i18n, dati, tsc -b 0 errori, eslint 0 problemi).

## Non verificato
Resa nella card nel browser (modifica di sola stringa).
