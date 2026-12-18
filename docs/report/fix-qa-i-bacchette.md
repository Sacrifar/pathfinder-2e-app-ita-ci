# Fix cosmetiche del QA giro I: bacchette (righe 7 e 12b)

## Esito
Fatto. Branch `claude/fix-qa-i-bacchette` da `origin/lavoro/migliorie-6`. `test:guardie` **non ancora lanciato** (aspetto il via del coordinatore).

1. **Ordine delle parole (riga 7).** Il dettaglio mostrava «subisce 1d6 persistente, fuoco danni»: il parser delle annotazioni (`pf2eAnnotationParser.ts`) unisce i tipi di `@Damage[1d6[persistent,fire]]` nell'ordine dei dati e il testo italiano aggiunge poi «danni». Ora, in italiano, `italianPersistentDamage` (chiamata da `processAnnotations`) scrive **«1d6 danni persistenti da fuoco»**; se il testo dopo l'annotazione dice già «danni persistenti da veleno» (traduzioni per esteso, ce ne sono molte in `actions.it.json`) tengono solo i dadi, così nulla è detto due volte (prima uscivano duplicati: «1d6 persistente, veleno danni persistenti da veleno»). L'inglese è invariato. Vale per **tutte** le descrizioni, non solo le bacchette.
2. **Tipo nel registro del GM (riga 12b).** Gli altri danni mostrano il tipo perché la formula lo porta («6d6 fire»). Il tiro persistente della bacchetta passava solo «1d6». Ora `WandRollButtons` tira `1d6 persistent fire` (convenzione dei persistenti degli incantesimi) con `element: 'fire'` (segna il tiro come danno: il registro lo localizza, «1d6 fuoco persistente [2]»).
3. **Altri pulsanti persistenti dello stesso percorso.** `PersistentStrikeButtons` (munizione elementale, Furia di Sangue, ecc.: persistente e splash dei Colpi) passava la formula senza tipo: stesso difetto, corretto (`2d4 persistent fire`; lo splash `2 fire`, senza «persistent»). Il critico ×2/×3 usa la stessa formula: i test del dado moltiplicato restano verdi. I persistenti degli incantesimi (`spellData`) e degli impulsi avevano già il tipo nella formula.

## Revisione di #208 (1 media + 3 basse, corrette)
`italianPersistentDamage` riscritta (parte dal contenuto dell'annotazione, non dal testo già reso):
- **Media**: se il testo dopo comincia con «danni (da|di) <parola>» (anche «danni persistenti da …» o «danni persistenti <aggettivo di tipo>»: mentali, acidi…) restano solo i dadi: niente doppioni («danni da veleno», «danni da fuoco aggiuntivi»).
- **Bassa 1**: «danni persistenti» senza tipo dopo → «1 danni persistenti da vuoto per 1 minuto» (il tipo si aggiunge).
- **Bassa 2**: forma del glossario `${dadi} danni persistenti da ${tipo}` (non più «danni da fuoco persistenti»); test aggiornati.
- **Bassa 3**: «persistent» tolto dai tipi ovunque stia ([acid,persistent], [fire,persistent]); senza tipo ([persistent]) → «1d6 danni persistenti».
Test nuovi/aggiornati nel blocco «danni persistenti in italiano» (4 test, 10 casi). Non li ho rivisti rossi sul vecchio codice uno per uno: i casi della revisione sono quelli che il vecchio codice duplicava o scriveva col tipo perso (il test già rosso della prima versione copre la causa). 144 test verdi (parser, bacchette), `tsc -b` pulito. `test:guardie` da rilanciare con il tuo via.

### Seconda revisione (bassa)
Senza «danni» dopo l'annotazione il testo usciva invariato («1d6 acido, persistente.»). Ora esce comunque `${dadi} danni persistenti[ da tipo]` lasciando il seguito com'è. Test (3 casi, visto rosso: `1d6 acido, persistente.`). Il vecchio test dell'Acid Splash (frase inglese resa in modalità italiana) ora si aspetta «danni persistenti da acido» (rosso prima: usciva «… da acido damage»): la parola inglese «damage» rimasta in una descrizione non tradotta si consuma come «danni», niente testo misto. 142 test verdi (parser, I3), tsc pulito.

## Test (visti rossi prima del fix)
- `pf2eAnnotationParser.test.ts`, nuovo blocco «danni persistenti in italiano» (3 test): rosso con `1d6 persistente, fuoco danni` e `1d6 persistente, veleno danni persistenti da veleno`; verde dopo.
- `WandRollButtons.dom.test.tsx`: rosso (`expected '1d6' to be '1d6 persistent fire'`), verde dopo; verifica anche il dettaglio del registro («1d6 fuoco persistente [2]»).
- `PersistentStrikeButtons.registro.dom.test.tsx` (nuovo): rosso (`'2d4'`), verde dopo («2d4 fuoco persistente [3, 4]»).

## Controlli
- 9 file pertinenti (annotazioni, bacchette I3, scan di `localizeSpellDamage`, persistenti dei Colpi, dado moltiplicato): 178 test verdi. `tsc -b` e eslint sui file toccati: puliti. `test:guardie`: da lanciare con il via del coordinatore.

## Non verificato
- Nessun controllo nel browser.

## Da ricontrollare nel browser
1. Inventario → «Bacchetta delle Palle di Fuoco Fumanti (3° rango)»: nel dettaglio «subisce 1d6 danni persistenti da fuoco» (prima «1d6 persistente, fuoco danni»). Guarda anche una descrizione con «danni persistenti da veleno» (es. un'azione): niente ripetizioni.
2. Giocatore: tira «1d6 fuoco persistente» della bacchetta; nel pannello del GM il dettaglio è «1d6 fuoco persistente [n]».
3. Un Colpo con munizione elementale: il pulsante «Danno persistente» nel registro dice «2d4 fuoco persistente [..]».

## Lezione nuova / Candidato hook / Candidato strumento
- Nessuna.
