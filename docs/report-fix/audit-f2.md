# Lotto F2: miglioria a `scripts/audit-class.mjs`

## Esito
- **Punto 1 (schemi ricorrenti)**: fatto. `node scripts/audit-class.mjs --index` aggiunge a `docs/audit/INDEX.md` la sezione "Schemi ricorrenti": 41 schemi (>=3 file). Logica in `scripts/audit-class-lib.mjs` (`groupRecurringPatterns`, `normalizeNote`, `parseOpenRows`). Chiusura per gruppo: `docs/audit/overrides/_schemi-chiusi.json` (`{"schemi": {"<frase>": "motivo"}}`, la frase viene normalizzata).
- **Punto 2 (completezza)**: fatto. `classify()` declassa A -> P/M le voci con `RollOption` a >=2 `suboptions` o `ChoiceSet` senza `rulesSelections.` nelle regole e senza slug in `docs/audit/overrides/_scelte-gestite.json` (`{"slugs": {"<slug>": "motivo"}}`, contiene solo `weapon-infusion`, commit 1e5238ab).
- **Punto 3 (rigenerazione)**: rigenerato solo `INDEX.md` (+48 righe, solo la nuova sezione). **I report per classe NON sono stati rigenerati** (vedi sotto).

## Deviazioni dal brief
- Stati "aperti" = P, D **e C**: le 23 righe "scelta del talento ... non offerta" sono in stato C, con P/D soli lo schema che ha motivato il lotto non sarebbe emerso.
- Emerge "scelta del talento <classe> (meta' livello) non offerta" con 3 occorrenze (fighter, guardian, monk, priorita' H), ma le formulazioni variano ("solo contatore flag:", "nessun riferimento: scelta di un talento"...), quindi il raggruppamento a frase esatta ne separa altre. Possibile passo successivo: normalizzare anche i prefissi.
- Schemi piu' grossi: dedication "limite dei due talenti" (87 file, ma e' una nota di voci gia' gestite), GrantItem non letto (63), ItemAlteration non letta (60), filtro livello non verificato (23), ChoiceSet+GrantItem concede un talento <classe> 1-2 (19).

## Riclassificazioni (punto 2)
Rigenerando tutte le 29 classi + 256 archetipi: **0 voci** con la nota "senza gestione dichiarata" (le 88 voci talento con scelte non gestite sono gia' P/B/C/V oppure sono nei report non toccati). Cambi di lettera per il punto 2: 0.

## Perche' i report non sono rigenerati (fermata richiesta dal brief)
La rigenerazione cambia ~1300 righe in 135 file per motivi estranei ai due punti: colonne "rif:" (nuovi file `src` citano le voci, es. `barbarian`, `aliases`), `alchemist` e `bard` con totali diversi, `archetype-hellknight` con conteggi nuovi, `archetype-testmatrix.md` ridotto da 320 a 6 righe. Ripristinati con `git checkout docs/audit` (nessuna modifica altrui li toccava). Decisione al coordinatore.

## Test e controlli
- `src/utils/auditClass.test.ts`: 6 test verdi (3 note -> 1 schema; note diverse -> nessuno; schema chiuso; 3 suboptions -> P/M; `rulesSelections` -> A; slug gestito -> A).
- `npx tsc -b` 0 errori; `npm run check:delegato -- --shared --allow ...` VERDE.

## Da ricontrollare nel browser
Nulla.
