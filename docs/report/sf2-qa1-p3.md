# sf2-qa1-p3: UI e accessibilità

## Esito
Tutti i punti di P3 chiusi tranne uno che non si può rendere rosso (vedi punto 5). Commit sul branch `claude/sf2-qa1-p3-bec14a`, nessun push.

## Cosa cambia
1. **Browser degli incantesimi** ([SpellsPanel.tsx](../../src/components/desktop/SpellsPanel.tsx)): ricerca → `BrowserFiltersToggle` → casella «lista completa» (la label resta dopo la casella). Solo queste righe, niente dei plasmaggi. Test nuovo [BrowserTabOrder.dom.test.tsx](../../src/components/desktop/BrowserTabOrder.dom.test.tsx): monta FeatBrowser e SpellsPanel (Mago, slot vuoto) in modalità mobile con il CSS del toggle e confronta gli indici di `tabbablesIn`. Su mobile la casella «lista completa» è dentro il blocco che «Filtri» chiude, quindi il test apre «Filtri» prima. **Rosso senza il fix** (rimesso il toggle prima della ricerca: «expected 2 to be less than 1»), verde con il fix. Su FeatBrowser è solo una guardia.
2. **Area** ([spellshapeAreaCell.tsx](../../src/components/desktop/spellshapeAreaCell.tsx)): l'helper avvolge l'area semplice in uno span con `title` dell'area intera (copre SpellRow e le righe innate/oggetto), «—» resta senza title; nel ramo plasmato il title ora dice `<nome>: <area nuova> (normalmente <area vecchia>)`. Minimi del Nome: ≤1040 da 140 a 128 (−8 chiesto, poi −4 su richiesta del coordinatore per 701-704), ≤700 da 130 a 122 ([desktop.css](../../src/styles/desktop.css)).
3. **Modale Monaco**: `aria-label` = «Attiva posizione: <nome>» / «Disattiva posizione: <nome>» (verbo visibile dentro il nome accessibile). Test in MonkModal.ironblood.dom.test.tsx.
4. **Suggerimento Posizione in riga**: regola `.gear-actions .carry-position-hint` in desktop.css, clip (1×1 px, `clip: rect(0 0 0 0)`), non `display:none`: resta letto dai lettori di schermo via `aria-describedby`, non allarga la riga. Controllato da un test sul testo del CSS (non misurato a 375 con un oggetto investito: vedi «Non verificato»).
5. **Test**: «Rango N» esatto per tutti e dieci i ranghi, IT e EN, in featChoiceLabels.numeric.test.ts (verde da subito: le traduzioni c'erano, è copertura). **Castigazione, Guarigione: non si può far fallire.** Il fix di dcb29bef9 non cambia il valore del dettaglio di Guarigione (prima `labelHealing=false` senza etichetta «Healing», dopo `omitLabel='healing'`: stesso testo); l'asserzione `toBe('1d8 vitality · Damage: 1d8 spirit')` è già esatta e passa prima e dopo. Quella che fallisce senza il fix è l'asserzione del dettaglio di Danno (`Healing: 1d8 void · 1d8 spirit`). Test lasciato com'è (confermato dal coordinatore).

## Misure CSS
Letto docs/CSS-MAPPA.md (riga incantesimo, `.spell-row-name` con ellissi). Dev server mio su 5190 dal worktree (verificato con curl che serviva `minmax(132px`), fermato a fine lavoro (PID 33572). Misura su markup sintetico delle classi reali (`.spell-rows` > `.spell-row`, stesso desktop.css, nome lungo, area lunga in IT), larghezza del contenitore impostata a mano perché le fasce dipendono dal contenitore, non dalla finestra.

| Contenitore | Fascia | Larghezza Nome | Overflow riga |
|---|---|---|---|
| 1440 | piena | 546 | no |
| 1280 | piena | 386 | no |
| 1000 | ≤1040 | 288 | no |
| 800 | ≤1040 | 128 | no |
| 711 / 710 | 711: ≤1040; 710: ≤710 | 128 / 180 | no |
| 709 / 705 / 701 | ≤710 (Durata e Area nascoste) | 179 / 175 / 171 | no |
| 700 | ≤710 | 170 | no |
| 600 / 581 | ≤710 | 122 | no |
| 580 / 575 / 565 / 561 / 560 | ≤580 | 112 | no |
| 500 | ≤580 | 112 | sì, 36 px (sotto la somma minima 536 della fascia più stretta: preesistente, non toccato) |
| 375 | nessuna fascia desktop: sotto 768 px vale il layout flex di mobile-character-sheet.css, le regole toccate stanno in `@media (min-width: 768px)` | – | non applicabile |

**Correzione dopo la revisione.** La misura precedente (scrollWidth contro clientWidth) non contava il padding destro e dava «nessuno sforamento» a 701-704: sbagliata. Ora si misura il bordo destro dell'ultima cella contro il bordo interno del padding della riga. Con le soglie vecchie (700 / 560) sforava di 9 px a 701 fino a 0 a 710, e di 19 px a 561 fino a 0 a 580. Somma reale: fascia ≤1040 = colonne minime 636 + 9 gap da 6 + padding 20 = 710; fascia senza Durata e Area = 518 + 7 gap da 6 + 20 = 580. Soglie `@container` portate a **710** (era 700) e **580** (era 560, anche la copia a desktop.css:518); misurato di nuovo a 701, 705, 709, 710, 711, 561, 565, 575, 579, 580, 581: nessuno sforamento da 536 px in su. Il Nome minimo è 128 / 122 / 112 nelle tre fasce. Server 5190 riavviato (serviva CSS vecchio) e poi fermato. Suggerimento Posizione su mobile: regola in mobile-character-sheet.css (`@media (max-width: 767px)`, `.gear-item .gear-actions .carry-position-hint`, torna visibile e va a capo a tutta riga), verificata solo da test sul testo del CSS. Il 375 reale (scheda mobile con mobile-character-sheet.css) non è stato misurato: la sintetica non carica quel file.

## Advisor
Una consultazione prima di implementare. Ha cambiato: la regola «hint nascosto con clip, non display:none» (soddisfa entrambe le opzioni del piano); il title messo nell'helper invece che nelle singole righe; l'obbligo di misurare i contenitori vicini alla soglia (ha fatto emergere il buco 701-704); il test dell'ordine del Tab con il CSS mobile reale (ha fatto scoprire che la casella «lista completa» su mobile sta dentro il blocco chiuso da «Filtri»); la verifica del rosso a mano senza stash. Consultazione finale non fatta: budget.

## Comandi
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- vitest (3 fork): BrowserTabOrder, BrowserFiltersToggle, spellshapeAreaCell, MonkModal.ironblood, featChoiceLabels.numeric, SpellsPanel.spellshapeEffects, SpellsPanel.castigation: 7 file, 46 test verdi.

## Non verificato
- `check:delegato --audit` non eseguito (lungo): da lanciare al coordinatore o al prossimo giro.
- Riga della lista Equipaggiamento a 375 con oggetto investito dopo il clip del suggerimento.
- Titolo del cambio Area nel browser reale (solo test).

## Da ricontrollare nel browser
Tab nel browser incantesimi del Mago su mobile; riga Equipaggiamento con oggetto investito; colonna Area a 701-704 px di contenitore.

Lezione nuova: nessuna.
