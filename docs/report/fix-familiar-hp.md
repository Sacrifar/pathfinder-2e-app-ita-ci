# Fix: pulsanti dei PF del famiglio a 375 px

## Esito
Il QA lingua e layout (schermata `compagno-famiglio`, 375 px) segnalava `bersaglio-piccolo` sui 4 pulsanti di `div.familiar-hp` (difetto di 2M, #381): 36×42 px. Sotto i 767 px ora hanno almeno 44×44. Branch `claude/fix-familiar-hp` da `origin/claude/fix-2m-carte` (`5278f3174`).

## File e comportamento
- `src/styles/familiar-abilities.css`: blocco `@media (max-width: 767px)` con `.familiar-hp button { min-width: 44px; min-height: 44px; }`. La soglia è quella del QA (`lingua-layout-controlli.mjs`, 44 px) e della scheda mobile (`mobile-character-sheet.css`, `gm-monsters.css`, …). Il desktop non cambia.
- `src/styles/familiarHpButtons.css.test.ts` (nuovo): legge il CSS.

## Comandi eseguiti
- Test nuovo prima del fix: 1 rosso (regola del telefono), 1 verde (regola di base).
- Dopo il fix, con `PetsPanelFamiliarCard.test.tsx`: 17 verdi.
- `test:guardie` e `check:delegato --base origin/claude/fix-2m-carte` (senza `--audit`): esito nel messaggio al coordinatore.

## Checklist
1. Test rosso prima del fix: sì.
2. Stringhe in entrambe le lingue: n.a., nessun testo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: sì; la regola vale solo sotto i 767 px. Da misurare nel browser.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì.
11. Regola dal manuale: n.a.
12. Advisor: n.a., una regola CSS.
13. Estensione ad altri oggetti: n.a., solo i pulsanti segnalati.
14. Test di tutta l'area: sì; `familiar-hp` compare solo in `PetsPanel.tsx`, nel suo test della carta e nel CSS.
15. Tutte le strade dello stesso dato: n.a.
16. Collisioni e doppioni: sì; `.familiar-hp` non è definita in altri CSS.

## Test visti rossi prima del fix
- `src/styles/familiarHpButtons.css.test.ts` › telefono (≤ 767 px): almeno 44×44.

«la regola di base (desktop) resta 36×28» è una guardia: era verde anche prima.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regola messa in `familiar-abilities.css` perché è il file che definisce già `.familiar-hp`.
- Elementi toccati: `.familiar-hp button` (scheda Compagni, carta del famiglio).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .familiar-hp button | non misurato: nessun browser | uguale a prima (regola solo sotto i 767 px) | 36×42 (misura del QA) | non misurato: nessun browser (minimo 44×44 da CSS) |

## Da ricontrollare nel browser
- `compagno-famiglio` a 375 px: i 4 pulsanti almeno 44×44, la riga dei PF va a capo senza uscire dalla carta.
- A 1440 px: pulsanti invariati.

## Non verificato
Nessuna prova nel browser (la rifà il coordinatore). `lingua-layout-noti.json` non toccato.
