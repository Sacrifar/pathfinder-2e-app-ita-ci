# SF2 victor: test rosso «Victor's Wreath» in exemplarExtras

Branch `lavoro/sf2-victor` (da `lavoro/seguiti-finali-2`, punta 87156ec6f). Coordinatore: Coord-A.

## Esito
Non è una regressione del codice: l'aspettativa del test era superata da una decisione presa in questa fase (4° ikon utilizzabile solo con Additional Ikon). Corretto il test, con il motivo scritto nel test; nessuna modifica al codice.

## Causa
`src/utils/__reference__/exemplarExtras.test.ts` sceglieva 4 ikon (`SELECTED` = Scar, Bands, Gaze, Wreath) per un Esemplare di riferimento SENZA il talento Additional Ikon e metteva la scintilla su Victor's Wreath, che era il 4° ikon: si aspettava +1 all'attacco. Dal commit `cd988def9` (`getUsableIkonIds`: scintilla, imprimitura e immanenza limitate a `getMaxIkons`) e `9c3fe6e5f` (L-k: `setActiveIkon`/`sparkTranscend` rifiutano un 4° ikon non utilizzabile) il 4° ikon non conta senza Additional Ikon: l'attacco resta all'àncora (6 invece di 7 al 1°; stessa differenza a 5, 10, 20). Gli altri tre casi (Scar, Bands, Gaze: primi tre) restavano verdi, per questo falliva solo Wreath.
Regola (descrizione JSON di Additional Ikon, `src/data/pf2e/feats/class/exemplar/level-8/additional-ikon.json`, `_id` `z8ZtBvlXQ4VGCpJr`, livello 8): «You gain a fourth ikon»; i primi tre sono quelli di base (`getMaxIkons`: 3, o 4 con il talento alla voce di livello ≤ livello del personaggio).

## Stati limite considerati (prima del fix)
- Livello della voce del talento: `getMaxIkons` usa il livello della voce (se manca, 8) ≤ livello del personaggio; l'Esemplare di riferimento non ha il talento a nessuno dei livelli 1/5/10/20, quindi il 4° ikon è inattivo anche a 10 e 20.
- 4° ikon: salvato ma non utilizzabile (builder-mode: la scelta non si cancella), niente scintilla, Trascendenza ed effetti; già coperto da `exemplarImmanence.test.ts` (blocco «4o ikon … L-k correttivo»).
- Slug / `_id`: `getMaxIkons` riconosce `additional-ikon` e `z8ZtBvlXQ4VGCpJr` (l'`_id` coincide con il JSON).

## File e comportamento
Solo `src/utils/__reference__/exemplarExtras.test.ts`:
- ogni caso di immanenza sceglie 3 ikon, quello del caso per primo (`threeWith`): Scar, Bands, Gaze e Wreath si provano come ikon utilizzabili; commento col motivo accanto a `SELECTED`;
- nuovo test «4° ikon (Victor's Wreath) senza il talento Additional Ikon»: con 4 ikon scelti e la scintilla sul 4°, le àncore non cambiano (livelli 1, 5, 10, 20).

## Comandi
- `npx vitest --run src/utils/__reference__/exemplarExtras.test.ts` prima: 4 rossi (livelli 1, 5, 10, 20); dopo: verde.
- `npx vitest --run` su `exemplarExtras.test.ts`, `exemplarImmanence.test.ts`, `exemplarDestinedVictory.test.ts`: 3 file, 82 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE.

## Non verificato
- Non ho riletto il manuale .txt: la regola del 4° ikon si basa sulla descrizione JSON di Additional Ikon e sulla decisione già presa (cd988def9, 9c3fe6e5f).
- Con Additional Ikon alla voce di livello ≥ 8 il +1 di Wreath come 4° ikon è coperto da `exemplarImmanence.test.ts` (L-k), non da questo test di riferimento.

## Da ricontrollare nel browser
Nessuno (solo test).

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato hook: nessuno.
- Candidato strumento: nessuno.
