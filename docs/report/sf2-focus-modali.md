# Report sf2-focus-modali (P1-a + P1-b del QA SF2-3)

Branch: `lavoro/sf2-focus-modali` (da `lavoro/seguiti-finali-2`), commit `32f58551c`. Nessun push.

## Esito
Fatto, VERDE su `check:delegato`. Non verificato nel browser (vedi sotto).

## File cambiati
- `src/hooks/useEscapeToClose.ts`
- `src/hooks/useEscapeToClose.dom.test.tsx` (7 test nuovi; nessun componente toccato, nessun CSS)

## Comportamento
- **P1-a**: nuova `isTabbableVisible` (hidden/inert/display:none/visibility:hidden/antenato nascosto, stessa logica di `tabbablesIn`) usata anche da `focusIntoOverlay`: la checkbox `display:none` dei filtri a 375 px non è più il bersaglio, il focus va al primo controllo visibile. Se non c'è nessun controllo valido (o il focus non attecchisce) va al contenitore del modale (`.selection-modal`/primo figlio, `tabindex=-1` aggiunto al volo). Overlay vuoto: resta `false` come prima.
- Trap: modale senza controlli con Tab → Tab/Maiusc+Tab restano sul contenitore (prima il Tab nativo usciva sulla pagina dietro).
- **P1-b**: le liste con `tabindex="0"` erano già in `OVERLAY_FOCUSABLE`, quindi già nel giro (ora coperto da test). Il caso reale del QA è lo scroller che Chrome rende focalizzabile SENZA tabindex (fuori elenco, `index === -1`): ora Maiusc+Tab da lì va al controllo che lo precede nel documento (nessuno → l'ultimo), Tab lascia il nativo finché ne segue uno (nessuno → il primo). Prima Maiusc+Tab mandava sempre all'ultimo (ciclo Annulla→lista→Svuota).

## Prova (test, happy-dom)
`npx vitest run src/hooks/useEscapeToClose` → 25/25 verdi. Casi: primo input `display:none` → primo visibile (touch e desktop); antenato nascosto/visibility:hidden scartati; nessun valido → contenitore; Tab dall'ultimo→primo e Maiusc+Tab dal primo→ultimo senza passare dal nascosto; lista tabindex 0 inclusa (`tabbablesIn` = [s, lista, ok]); scroller senza tabindex: Maiusc+Tab → filtro (non Annulla), Tab nativo, scroller in fondo → primo; modale senza controlli resta nel modale.
Non ho verificato che i nuovi test falliscano sul codice vecchio (niente stash).

## Comandi
- `npx vitest run src/hooks/useEscapeToClose` verde.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: ESITO VERDE (tsc -b 0 errori, eslint 0, i18n ok). Area SALTATA (manca `--allow`).

## NON verificato
- Browser: non ho avviato dev server né ricontrollato a 375/1440 px.
- Da ricontrollare nel browser: a 375 px (touch) apri il selettore talenti dello slot («Talento di stirpe», «Aggiungi · Talenti di classe»): il focus entra nel modale (primo controllo visibile) e 12 Tab restano dentro; a 1440 nel selettore talenti Maiusc+Tab ripetuto da «Annulla» raggiunge filtri e ricerca. Fixture `G-chierico-L5.json`.
- Le funzioni di `jsdom/happy-dom` non hanno layout: la visibilità si basa su `checkVisibility`/stili, come già `tabbablesIn`.

Lezione nuova: nessuna. Candidato strumento: nessuno oltre a quello già nel QA.
