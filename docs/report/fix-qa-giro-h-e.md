# Fix QA giro H, parte E (residui del quarto giro, docs/report/qa-giro-h-4.md)

## Esito

Branch `claude/fix-qa-h-e` da `origin/lavoro/migliorie-6` (89bdf3b06). Nessuna prova nel browser.

| Nota QA | Esito |
|---|---|
| 1. «Effetto: Disarmare (Success)» in inglese | **Corretto** in un punto solo |
| 2. Riquadro fluttuante che copre l'ultima riga del dettaglio su mobile | **Corretto** (margine in basso dei dettagli a tutto schermo) |
| 3. Cercando «Trip» nessuna carta | **Non è un difetto**: la carta c'è e la cerca la trova; il QA cercava «Sgambetto» |

## 1. Esito tradotto nelle etichette degli effetti

- Causa: il parser delle annotazioni (`parseUUIDAnnotation`, pf2eAnnotationParser.ts) traduce il nome dell'effetto («Disarm» → «Disarmare») ma lascia «tra parentesi» il qualificatore così com'è, anche quando è un grado di successo.
- Correzione: se il qualificatore è «Success», «Critical Success», «Failure» o «Critical Failure» si traduce con le parole dei gradi già in uso (`situational.degree.*`): «Successo», «Successo critico», «Fallimento», «Fallimento critico»; gli altri qualificatori restano come scritti (es. «(Bonus)», «(Ally)»). Un punto solo: vale per tutte le etichette degli effetti, quindi per tutte le azioni di abilità che hanno quella riga.
- Test (`pf2eAnnotationParser.test.ts`): i quattro gradi in italiano, e in inglese invariati. Rosso prima («Effetto: Disarmare (Success)»).

## 2. Riquadro fluttuante su mobile

- Letto `docs/CSS-MAPPA.md`, «Prima di toccare un CSS»: file giusto `mobile-character-sheet.css` (dentro `@media (max-width: 767px)`, selettori `body:has(.mobile-sheet-host) .modal-overlay …`), nessun `!important`, nessuno stile in linea, token invece di numeri.
- Causa: il riquadro è l'avviso di azione (`ActionNotice`, `action-notice.css`: fisso in basso al centro per 3 s, `pointer-events: none`): quando compare mentre un dettaglio è aperto copre l'ultima riga; i dettagli lasciavano in fondo solo lo spazio per la barra di sistema.
- Correzione: token `--action-notice-clearance` (5rem + area sicura) definito in `action-notice.css`, accanto al riquadro; i tre contenitori dei dettagli a tutto schermo (`.spell-detail-content`, l'ultimo `.modal-content` di `.detail-modal`, l'ultimo `.modal-content`/`.modal-body` di ogni modale) lo usano come margine in basso. Vale per **tutti** i dettagli a tutto schermo su mobile (azioni, incantesimi, oggetti, talenti), non solo per quello di Disarmare: l'ultima riga si fa scorrere sopra il riquadro. `docs/CSS-MAPPA.md` aggiornato (riga dell'avviso di azione).
- Test: `src/styles/actionNoticeClearance.test.ts` (il token esiste e le tre regole lo usano; rosso prima). **Il layout vero a 375 px non è provabile in un test**: sezione «Da ricontrollare nel browser».

## 3. «Trip» nel pannello Azioni

- La carta c'è: per qualunque personaggio (Atletica non addestrata compresa; Trip non richiede addestramento) il pannello ha la carta «Sgambettare» (Trip), nome italiano del glossario (`docs/GLOSSARIO-IT.md`: Trip = Sgambettare, come Disarmare, Afferrare, Spingere).
- La cerca la trova scrivendo il nome inglese «Trip» e il nome italiano («Sgambett…»), sia con la lingua italiana sia con l'inglese. Il QA ha cercato «**Sgambetto**» (il sostantivo): non contenuto in «Sgambettare», quindi nessuna carta. Non è un difetto: il nome italiano della carta è l'infinito come le altre manovre.
- Test aggiunto (verde subito, il comportamento era giusto): `ActionsPanel.search.dom.test.tsx` (IT «Trip», IT «Sgambett», EN «Trip»).

## Comandi eseguiti

- Test mirati: `pf2eAnnotationParser` (123), `ActionsPanel.search.dom` (3), `actionNoticeClearance` (2): verdi.
- `test:guardie` e i quattro file chiesti: dopo il via del coordinatore (sezione «Controlli pesanti»).

## Test visti rossi prima del fix

- Esito tradotto (rosso: «(Success)»); margine sotto il riquadro (rosso: token e regole assenti).
- Trip: nessun rosso (la carta e la cerca erano già giuste).

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; la regola dei dettagli a tutto schermo sta in `mobile-character-sheet.css` (dentro `@media (max-width: 767px)`, `body:has(.mobile-sheet-host) .modal-overlay …`) perché è lì che la mappa mette i dettagli mobile e le regole esistenti sono le stesse tre righe; il token sta in `action-notice.css` accanto al riquadro che misura.
- Elementi toccati: `.spell-detail-content`, `.detail-modal > .modal-content:last-child`, `.modal-content:last-child` / `.modal-body:last-child` (dettagli a tutto schermo su mobile); `:root { --action-notice-clearance }`.
- Modifica: solo il `padding-bottom` in fondo ai contenitori (da 4/12/16 px + area sicura a 5rem + area sicura); nessuna larghezza cambia, quindi a 1440 nessuna variazione (le regole sono solo in `max-width: 767px`).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| contenitore del dettaglio (padding-bottom) | non misurato: nessun browser (regola solo mobile) | uguale | 4–16 px + area sicura (dal CSS) | 80 px + area sicura (dal CSS) |

Non misurato: nessun browser aperto (il brief non lo autorizza); i valori sono quelli scritti nel CSS, non scatti. Da misurare nel QA (sezione sotto).

## Da ricontrollare nel browser

1. Spadaccino con Disarming Flair e Atletica addestrata, italiano → Azioni → «Disarmare» → dettaglio: l'effetto dice «Effetto: Disarmare (Successo)» (e «(Successo critico)» ecc.).
2. Mobile 375 px, personaggio con scelte da fare: sale di livello (compare «Livello N: X scelte da fare» per 3 s) mentre un dettaglio è aperto (azione, incantesimo, oggetto, talento): scorrendo in fondo l'ultima riga («Abilità: Atletica») si legge sopra il riquadro. Prova anche un dettaglio senza il riquadro: il margine in più in fondo è un po' di spazio vuoto, non un difetto.
3. Mobile 375 px: **dettaglio di una tattica del Commander** (TacticsPanel: `.modal-content.tactic-detail` > `.modal-body`, annidati, tutti e due `:last-child`): il margine in fondo è uno solo (~80 px), non doppio (revisione di #188: la regola dell'ultimo `.modal-content`/`.modal-body` e quella del `.detail-modal` escludono il contenitore che ha dentro un ultimo figlio dello stesso tipo; test sul CSS, caso annidato, rosso prima).
4. Azioni → cerca «Trip» (anche in italiano): la carta «Sgambettare».

## Checklist

1. Test rosso prima del fix: **sì** dove c'era un difetto (vedi sopra).
2. Stringhe en/it: **sì** (i gradi usano le parole già esistenti; nessuna chiave nuova).
3. Nomi inglesi nell'interfaccia italiana: **sì** (i gradi di successo tradotti).
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: **sì**.
8. Desktop e mobile: da ricontrollare (sopra); CSS letto da CSS-MAPPA.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: **sì**; la riga 3 è dichiarata non difetto.
11. Regola dal manuale: n.a. (presentazione).
12. Advisor: nessuna consultazione (correzioni piccole e indipendenti).

## Controlli pesanti

- `test:guardie`: esito **verde** (99 s). `allyExtraRules`, `effectSuggestions`, `featOptionPicks`, `damageDiceOwnRules`: 4 file verdi. `check:delegato --base origin/lavoro/migliorie-6`: eseguito dopo questo commit (esito nel messaggio al coordinatore).

## Decisioni richieste

- Nessuna: «Sgambettare» è il termine di glossario; i gradi di successo riusano le parole esistenti.

## Advisor

- Nessuna.

## Lezione nuova / Candidato hook / Candidato strumento

- Nessuna.
