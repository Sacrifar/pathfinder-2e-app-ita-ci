# Report sf2-tastiera (P1-c + F3, accessibilità da tastiera)

Branch `lavoro/sf2-tastiera` (da `lavoro/seguiti-finali-2`). Destinatario: Coord-B.

## Esito
Tutti e tre i controlli ora si raggiungono con Tab e si attivano con Invio/Spazio; dopo Esc il focus torna al controllo (lo restituisce già `useEscapeToClose`, che non è stato toccato: basta che l'opener sia focalizzabile).

## File cambiati e comportamento
- [TopBar.tsx](../../src/components/desktop/TopBar.tsx): `span.character-class` con `tabIndex 0` + Invio/Spazio (solo se c'è `onClassClick`, `preventDefault` per non scorrere). Tenuto lo `span` con `role="button"` (un `<button>` avrebbe richiesto reset di stile sul testo maiuscolo con puntini di `.character-class`).
- [FeatsPanel.tsx](../../src/components/desktop/FeatsPanel.tsx): `.feat-item` con `role="button"`, `tabIndex 0`, Invio/Spazio come il clic (dettaglio con `detailFirst`, altrimenti `onFeatClick`). Vale anche per il desktop, dove la riga apriva solo col mouse la finestra di modifica. Il tasto è ignorato se il bersaglio non è la riga stessa. Nome accessibile = testo della riga («Lv. 1 Fleet»).
- [SurvivalHeader.tsx](../../src/components/desktop/SurvivalHeader.tsx): `.hp-bar-container` con `role="button"`, `tabIndex 0`, `aria-haspopup="dialog"`, `aria-label` «Manage Hit Points: 30/40» / «Gestisci punti ferita: 30/40» (chiave esistente `hp.manageTitle`, nessuna stringa nuova), Invio/Spazio. Senza `onHPChange` resta un indicatore inerte.
- [desktop.css](../../src/styles/desktop.css): anello `:focus-visible` (outline oro, come le scintille di slot) su `.feats-panel .feat-item` (interno, -2px), `.character-class[role="button"]` e `.hp-bar-container[role="button"]` (esterno, 2px). Solo `outline`.
- Test: [keyboardControls.dom.test.tsx](../../src/components/desktop/keyboardControls.dom.test.tsx) (8 test): per ciascun controllo Tab (tabIndex 0 + focus), Invio apre, Spazio apre, Esc chiude e il focus torna al controllo; più i casi senza handler, `detailFirst`, tasto su elemento interno, italiano.

## Comandi eseguiti (con risultato)
- `npx vitest run src/components/desktop/keyboardControls.dom.test.tsx`: 8/8 verdi.
- `npx vitest run` su TopBar*, FeatsPanel*, MobileCharacterSheet(.nav.dom).test, touchTargets.dom: 6 file, 77/77 verdi.
- Browser (vite su 5193, fermato a fine lavoro), tasti reali: 1440 px: barra PF Invio→finestra PF, Esc→focus di nuovo sulla barra con anello (`outline solid 2px`); nome classe Spazio→modale di classe, Esc→focus sul nome. 375 px: scheda Talenti, riga Invio→dettaglio (focus su «Edit»), Esc→focus di nuovo sulla riga, anello presente, altezza riga 44 px.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi sotto (esito riportato nel messaggio).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole messe in desktop.css accanto a `.feats-panel .feat-item:hover` perché le classi `.feat-item`, `.character-class`, `.hp-bar-container` stanno già lì (non c'è un CSS dedicato); niente `!important`, niente stile in linea nuovo.
- Elementi toccati: `.feats-panel .feat-item` (Talenti, desktop e mobile), `.character-class` (testata desktop), `.hp-bar-container` (testata desktop).
- Le regole sono solo `outline` su `:focus-visible`: non cambiano misure. Misurato dopo, prima = dopo per costruzione.

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .hp-bar-container | 90×6 (invariata, solo outline) | 90×6 | n/d (non mostrata a 375: sul mobile c'è `.mobile-hp-bar`) | n/d |
| .feat-item | invariata | non misurata a 1440 (nessun talento visibile in quel layout nel personaggio di prova) | 44 (regola esistente `min-height: 44px`) | 44 |
| .character-class | invariata | non misurata (solo outline) | n/d (testata desktop) | n/d |

## Da ricontrollare nel browser
- Anello di focus delle righe talento nella scheda desktop a 1440 px (non visibile nel personaggio di prova) e che non venga tagliato dallo scroller della lista (è interno alla riga, offset -2px).
- Aspetto dell'anello sulla barra PF (altezza 6 px, anello 2px esterno) a 1440 px: verificato come stile calcolato, non a occhio.

## Non verificato
- Tab reale tra i controlli (la sequenza di Tab è provata con `tabIndex 0` + focus, non premendo Tab; nel browser il focus è stato dato via script e poi si sono premuti Invio/Esc reali).
- Suite completa, `tsc -b` e lint sull'integrato: spettano al coordinatore (eseguiti solo i test pertinenti più `check:delegato`).
