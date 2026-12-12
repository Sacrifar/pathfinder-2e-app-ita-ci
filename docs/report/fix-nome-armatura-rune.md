# Fix nome armatura nel flusso rune (BRIEF W)

Branch `claude/fix-nome-armatura-rune` da `origin/lavoro/migliorie-6` (0d71ef743).

## Esito
Il torto era dell'atteso del flusso, non dell'app. Aggiornato l'atteso in `scripts/qa/flussi/rune.mjs`; l'app non cambia.

## Causa
- Il flusso attendeva «+2 Resiliente (Superiore) Armatura di Cuoio» (ordine vecchio: rune prima del nome).
- Dal commit `8f430def6` («Nomi italiani di armi, armature e scudi: nome base, potenziamento, rune in parentesi», 2026-12-07, arrivato su `lavoro/migliorie-6` dopo `origin/main`) il nome composto italiano è **nome base, «+N», rune e materiale in un'unica parentesi; il grado perde la sua parentesi**: «Armatura di Cuoio +2 (Resiliente Superiore)». Funzione `italianItemName` (`weaponName.ts`), usata da `armorName.ts`.
- Fonte della decisione: «decisione del coordinatore» in `docs/report/fix-qa-n257-testi.md` (tabella prima/dopo: «+2 Resiliente Corazza» → «Corazza +2 (Resiliente)») e test già aggiornati in quel commit (`src/data/runeGradeNamesIt.test.ts`: «Cotta di Maglia +1 (Resiliente Superiore)»). Quel commit aggiornò 12 test ma non il flusso QA.
- Lo scudo («Scudo d'Acciaio (Rinforzo Inferiore)») era già nel formato nuovo: per questo falliva solo l'armatura.

## Cambiato
- `scripts/qa/flussi/rune.mjs`: `NOME_ARMATURA = 'Armatura di Cuoio +2 (Resiliente Superiore)'`, con commento sulla fonte.
- `src/utils/armorName.test.ts` (nuovo, 4 test): nome composto dell'armatura in italiano (+2 Resiliente Superiore, solo rune, solo potenziamento), inglese invariato, e una guardia che legge `NOME_ARMATURA` da `rune.mjs` e lo confronta con quello che compone l'app. Prima dell'atteso corretto la guardia falliva («+2 Resiliente (Superiore) Armatura di…» ≠ «Armatura di Cuoio +2 (Resiliente Superiore)»), poi passa: se il formato dei nomi cambia ancora, il flusso non resta più indietro in silenzio.
- `docs/GLOSSARIO-IT.md`: nota sul nome composto (il grado perde la parentesi) e corretto l'esempio vecchio «+2 Colpo Potente (Superiore) Spada Lunga».

## Comandi
- `npx vitest run src/utils/armorName.test.ts` prima dell'atteso: 1 rosso (la guardia), 3 verdi; dopo: 4 verdi; con `runeGradeNamesIt.test.ts`: 12 verdi.
- `npm run qa:flussi -- --solo rune`: VERDE a 1440 e 375 (7 passi, 25 attese, 0 non rispettate; prima 3 non rispettate per larghezza).

## Non verificato
Gli altri flussi (invariati dal rilievo: tutti verdi nel riassunto di partenza).
