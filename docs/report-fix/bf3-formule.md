# BF3, formule (B325, B326)

Branch di lavoro: `claude/busy-fermi-a8fcf6`, partito da `lavoro/seguiti-registro` (9bb4c338).

## Esito per bug

**B325 (corretto).** Il caso reale nel corpus è «(10d4+7)» (Retreat Among the Rains, Drain Planar Connection, Holy Host, Unholy Army…: parentesi esterne attorno a tutta la formula), non «(2)d6» (quello `simplifyFoundryFormula` lo toglie già). La riga incantesimo ora passa per la stessa pulizia dell'ImpulsePanel (`cleanImpulseFormula`), senza duplicarla: nuova funzione `spellDescriptionDamageFormula` in `src/utils/spellDescriptionDamage.ts` (estrae `@Damage`, semplifica, pulisce, unisce con « + »); `SpellsPanel.tsx` la chiama al posto delle due righe inline. `impulseRollModifiers.ts` non è toccato.

**B326 (corretto).** `simplifyFoundryFormula` valuta ora prodotti/quozienti di due numeri semplici fuori dalle parentesi («5d6+5*4» → «5d6+20», «@actor.level*2» → numero), da sinistra, con decimali conservati (si arrotonda una volta alla fine come prima). Non tocca i dadi: «1d6*2» e «2*3d6» restano com'erano. La regola sta nel ciclo a passate, DOPO la valutazione delle parentesi numeriche (messa prima rompeva `(13/2)` → «(6)»). L'audit formule ha una categoria nuova `average-unparsed` (la formula semplificata non è `NdS ± F`: prima `averageOf` dava NaN e il controllo «scende col livello» saltava in silenzio). Sul corpus reale la categoria è a 0: nessuna voce da aggiungere alla baseline né a `WHY`.

## File
- `src/utils/spellDescriptionDamage.ts` (nuovo), `src/utils/spellDescriptionDamage.test.ts` (nuovo, 5 test: B325 «(10d4+7)», «(2)d6+4», più danni, «(2d6)+3» invariato, nessun danno; B326 «2*3», «@actor.level*2», catena, divisione, dadi intatti)
- `src/components/desktop/SpellsPanel.tsx` (solo import e blocco formula)
- `src/utils/pf2e-math.ts` (regola prodotti)
- `src/audit/formulas.audit.test.ts` (categoria `average-unparsed`, controllo in `analyzeDamageFormula`, caso fisso B326)
- `docs/LEZIONI-AGENTI.md`

## Comandi
- `npx vitest run` su spellDescriptionDamage, pf2e-math, impulseRollModifiers, impulseDamageTitle: 127 test verdi.
- `npx vitest run src/audit/formulas.audit.test.ts --config vitest.audit.config.ts`: 15 verdi, conteggi invariati (solo `heighten-unparsed: 1`).
- `npx tsc -b`: 0 errori. `npx eslint` sui file toccati: pulito.
- `npm run audit:effects`: 16 file, 77 test verdi.
- `npm run check:delegato -- --base lavoro/seguiti-registro`: vedi messaggio al coordinatore.

## NON verificato
- Suite completa (tocca il coordinatore). Nessun browser.
- Le righe incantesimo che prima mostravano «(10d4+7)» ora mostrano «10d4+7» (senza spazi nella formula, come negli impulsi): il tiro dei dadi usa la stessa stringa, ma non l'ho aperto a schermo.

## Da ricontrollare nel browser
1. Scheda di un incantatore con Retreat Among the Rains (o Holy Host / Unholy Army) nel libro incantesimi: la riga mostra il danno senza parentesi esterne e il bottone tira i dadi giusti.
