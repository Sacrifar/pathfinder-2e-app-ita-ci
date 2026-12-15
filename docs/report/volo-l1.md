# Volo, Lotto 1: impulsi del Cinetista con volo mancante

Esito: fatto, 3 prove verdi, `check:delegato -- --base lavoro/k16-3b` VERDE.

## File
- `src/data/featSupplementRules.ts`: 
  - Crowned in Tempest's Fury: `BaseSpeed fly 20` (predicato `self:effect:crowned-in-tempests-fury`) e `BaseSpeed fly max(30, terra)` con in più `feat:cyclonic-ascent` (si tiene il più alto).
  - Liberating Dive: `BaseSpeed fly max(40, terra)` con `self:effect:liberating-dive`.
  - Furnace Form: `BaseSpeed fly 40` con `self:effect:furnace-form` (benefici di Fiery Body: volo 40).
- `src/utils/kineticistFlightSupplements.test.ts` (nuovo, 4 test).
- Nessuna chiave i18n aggiunta: le spunte `self:effect:*` si etichettano già con il nome del talento (verificato: `collectSituationalEffects` elenca le spunte di Liberating Dive e Furnace Form).

Descrizioni JSON lette per intero: Crowned («If you don't have a fly Speed, you gain a 20-foot fly Speed. If you have the Cyclonic Ascent impulse, you instead gain that fly Speed and the extra benefits»), Liberating Dive («fly Speed equal to your land Speed or 40 feet, whichever is greater», fino a fine turno), Furnace Form (benefici di Fiery Body, non esprimibili tutti come regola; il volo 40 sì).

## Comandi
- `npx vitest run src/utils/kineticistFlightSupplements.test.ts src/utils/kineticistFeats.test.ts` → 7/7 verdi (il test esistente di Crowned +10 terra resta verde).
- `npm run check:delegato -- --base lavoro/k16-3b` → VERDE (tsc 0 errori, eslint 0 su 2 file; area saltata: nessun `--allow`).

## Prove
- Crowned L18 Cinetista: spunta accesa → fly 30; spenta → undefined. Con Cyclonic Ascent accesa → fly ≥ 35 (valore esatto dipende dal Lotto 4, doppio conteggio del bonus di stato).
- Liberating Dive L14, terra 25: accesa → 40; spenta → undefined; spunta elencata.
- Furnace Form L12: accesa → 40; spenta → undefined; spunta elencata.

## Non verificato
- Caso terra > 40 per Liberating Dive (fly = terra): non provato con un bonus di stato aggiuntivo (la formula `max(40, terra)` è identica a quella di Cyclonic Ascent in libreria).
- Valore esatto di Crowned + Cyclonic Ascent (Lotto 4).
- Suite completa, UI (le caselle `tempestFury`/`furnaceForm` di ImpulsePanel restano `useState` locali: Lotto 2).
- Il resto di Furnace Form (+1 dado di blast fuoco, Fiery Body) non è modellato qui.

## Da ricontrollare nel browser
- Pannello situazionale con Cinetista L12/L14/L18: compaiono le spunte «furnace-form», «liberating-dive», «crowned-in-tempests-fury»; accese, la Velocità in TopBar mostra il volo 12 m / 9 m + stato; spente, sparisce.

Lezione nuova: nessuna.
Candidato hook: nessuno.
Candidato strumento: nessuno.
