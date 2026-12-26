# Report sf2-ex-testi-3 (correttivo 3 di sf2-ex-testi)

**Esito**: fatto, commit `e5848a958` sul branch `lavoro/sf2-ex-testi-3` (base `1e71a7d69`). Niente push.

## Cosa è cambiato
- [exemplarSimpleFeats.ts](../../src/utils/exemplarSimpleFeats.ts): la chiave di dedupe di `getExemplarFeats` passa da `id@livello` a `id|livello|slotType ?? source|planChoiceId`, identica a quella di `getCommanderFeats`. Due prese legittime allo stesso livello con slot diverso (Scintilla Energizzata di classe + quella concessa da Ambizione Naturale, `source: 'bonus'`) restano due righe; la stessa voce salvata due volte (slug e `_id`, stesso slot) resta una.
- Helper condiviso NON estratto: la funzione del Comandante con quella chiave esiste solo su `lavoro/seguiti-finali-2` (la mia base `1e71a7d69` non ce l'ha), quindi toccarla qui avrebbe creato conflitti di merge. Chiave replicata inline con commento che rimanda al Comandante. Se si vuole l'helper, va estratto dopo l'unione dei due branch.
- [exemplarSimpleFeats.test.ts](../../src/utils/exemplarSimpleFeats.test.ts): nuovo test «stesso livello, slot diverso»: due voci `energized-spark` a L1 (slotType class + source bonus) → 2 righe; slug+`_id` stesso slot → 1; due copie identiche → 1.

## Comandi
- `npx vitest run src/utils/exemplarSimpleFeats.test.ts`: 10/10 verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (tsc 0 errori, eslint 0, i18n allineati, dati intatti). Il diff contro `seguiti-finali-2` conta 10 file perché include tutto `sf2-ex-testi`; i miei sono 2. Area non verificata (`--allow` non dato).

## Non verificato
Suite completa non lanciata (compito: coordinatore). Nessuna verifica nel browser.

Lezione nuova: nessuna.
