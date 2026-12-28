# SR23 — Salva bloccato con tradizione «Nessuna» (editor effetti custom)

## Esito
Corretto. Il `validate` di `set-proficiency` in `CustomEffectEditor.tsx` ora esenta dal controllo su `name` anche le categorie `spell-attack` e `spell-dc` (con `isSpellProficiencyCategory`): per queste `name` è solo la tradizione, e se manca l'effetto vale per il blocco di lancio (default «Nessuna»). Le altre categorie (abilità, tiro salvezza, arma, armatura) restano obbligatorie; percezione era già esente.

Ricalcolo: nessuna modifica necessaria. `applyCustomSpellProficiency` (`customEffects.ts`) tratta già un `name` assente come «nessuna tradizione» e alza il blocco di lancio; provato con un test (Mago L1, effetto `spell-dc` maestro senza name → `spellcasting.proficiency` = `master`, nessun crash).

## File
- `src/components/desktop/CustomEffectEditor.tsx` (validate, 3 righe)
- `src/components/desktop/CustomEffectEditor.test.ts` (nuovo, 6 test: validate × 5, ricalcolo × 1)
- `docs/report-fix/sr23-editor-tradizione.md`, `docs/LEZIONI-AGENTI.md`

## Comandi
- `npx vitest run src/components/desktop/CustomEffectEditor.test.ts src/utils/customEffectTradition.test.ts` → 11/11 verdi
- `npx tsc -b` → pulito
- `npx eslint` sui due file → 0 errori (6 avvisi `react-refresh/only-export-components` preesistenti)
- `npm run check:delegato -- --base lavoro/seguiti-registro` → vedi sotto

## NON verificato
- Il pulsante Salva non è stato provato nel browser (nessun browser, come da brief): il test copre `validateCustomEffects`, che è ciò che abilita Salva.
- Suite completa non lanciata (spetta al coordinatore).

## Da ricontrollare nel browser
1. Custom Pack → nuovo talento → effetto «Imposta competenza» → categoria «CD incantesimi» con tradizione «Nessuna (il blocco di lancio)»: niente «Un campo obbligatorio è vuoto», Salva abilitato; idem «Attacco incantesimi». Desktop e mobile.
2. Stesso effetto con categoria «Abilità» senza nome selezionabile: resta il comportamento attuale (il select ha sempre un valore di default).
