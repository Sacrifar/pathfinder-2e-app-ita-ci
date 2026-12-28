# Report sf-ciclo: ciclo di import activeRules ↔ situationalToggles

**Esito**: ciclo rotto, `importCycles.baseline.json` intatto. Branch `lavoro/sf-ciclo` (da `lavoro/seguiti-finali`).

## Cosa è cambiato
- `src/utils/situationalToggles.ts`: tolto `import { getActiveRules } from './activeRules'`. `setSituationToggle` ora chiede i toggle richiesti a un resolver registrabile (`registerRequiredToggleResolver`, default: nessun requisito). Corretto lo spazio in `activateArcaneCascade, deactivateArcaneCascade`.
- `src/utils/activeRules.ts` (già importa `situationalToggles`): ospita `requiredToggleAtoms` (logica invariata, spostata da `situationalToggles`) e la registra a caricamento del modulo.

Scelta: inversione di dipendenza invece di un parametro o di un modulo nuovo, perché `setSituationToggle` ha ~50 file chiamanti (8 di produzione) e tutti devono continuare a ottenere il comportamento «Ghoul pienamente sazio ⇒ sazio» senza modifiche.

## Verifiche
- `npx vitest run src/utils/importCycles.test.ts src/utils/situational`: 6 file, 45 test verdi (include `situationalGhoulSatiated`).
- `npm run check:delegato -- --base lavoro/seguiti-finali`: VERDE (tsc 0 errori, eslint 0 problemi).

## Non verificato / da sapere
- Suite completa non lanciata (compito del coordinatore).
- Il resolver è registrato quando `activeRules.ts` viene caricato (lo fa ogni percorso di ricalcolo). Un test che importasse solo `situationalToggles.ts` e chiamasse `setSituationToggle` su un'opzione con requisiti non vedrebbe i requisiti: nessun test attuale è in questo caso.
