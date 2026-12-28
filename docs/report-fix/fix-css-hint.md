# Fix CSS: `.feat-kind-hint` troppo alto a 375 px

**Esito**: fatto. Una sola modifica: `src/styles/mobile-character-sheet.css` riga 334, aggiunto `.feat-kind-hint` all'elenco del `:not(...)` della regola `.selection-modal > :not(...)`. Gli altri figli del modale non cambiano.

## Misure (Playwright, fixture F-guerriero-monk-dedication-L16, ultimo slot "Talento di classe", ricerca "Avanzat")
| Viewport | Prima (flex forzato `1 1 auto`) | Dopo |
|---|---|---|
| 375 | avviso alto 237,8 px; distanza testo → primo `.browser-item` 190 px | avviso alto 63,5 px (testo su più righe); distanza 16 px |
| 1440 | 19,5 px, distanza 16 px | identico (19,5 / 16) |

- Senza ricerca (nessun avviso) a 375 e 1440: avviso assente, lista che scorre e riempie il modale (375: modale 812 px = viewport; 1440: scroll 5180/354), come prima.
- A 375 con "Avanzat" i risultati sono pochi (lista 58 px), quindi "riempie il modale" vale per la lista senza ricerca; la regola per `.browser-list` non è stata toccata.
- "Prima" misurato forzando `flex: 1 1 auto` sull'elemento nella stessa pagina (la regola originale), non su un build precedente.

## Comandi
- `npx vite --port 5214 --strictPort` (fermato a fine lavoro, PID 35060 e 31152).
- Script Playwright nello scratchpad (`qa/hint.mjs`), `QA_PORT=5214`.
- `npm run check:delegato`: VERDE (tsc 0 errori, eslint 0 problemi, nessun `!important` nuovo; avviso preesistente su `ContentBrowser.tsx`, non mio; area SALTATA per mancanza di `--allow`).

## Non verificato
- Screenshot salvati solo nello scratchpad (`qa/shots/hint-375.png`, `hint-1440.png`), non guardati a occhio.
- Altri modali con `.feat-kind-hint` (se ce ne sono) e altri viewport.
- Nessun test Vitest (modifica solo CSS). Nessun git eseguito.

## Lezione per LEZIONI-AGENTI
Nel Playwright desktop il click sulle righe slot (`.choice-content`) è intercettato da `.level-choices-new`: usare `.evaluate(e => e.click())`.
