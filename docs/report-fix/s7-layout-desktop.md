# S7 — layout desktop: B349 (contrasti) e B347 («AZIONI» fuori dal box)

Esito: B349 corretto, B347 ancora presente prima della modifica e ora corretto. Solo CSS, nessun commit.

## File cambiati
- `src/styles/desktop.css`: `.hp-btn.damage` (e hover), `.impulse-level`, nuova regola `.spell-row-header .spell-row-actions`.
- `src/styles/components.css`: `.mobile-nav-item`.

## B349: contrasti (WCAG AA 4,5:1), misurati con il calcolo di `scripts/qa/layout-controlli.mjs` (sfondo effettivo)
| Elemento | Prima | Dopo | Cambio |
|---|---|---|---|
| `.hp-btn.damage` (scudo, PF) | 4,45 (`#ff6b6b` su rgb(85,39,39)), uguale a 1024/1440/375 | 4,89 (`#ff7a7a`) | colore base |
| `.hp-btn.damage:hover` | 3,62 (non rilevato dal controllo, fondo più chiaro con alpha 0,5) | 5,79 (`#ffb0b0`) | nuovo colore in hover |
| `.impulse-level` | 3,92 (`#4a9eff` su rgb(48,62,85)), 1024/1440/375 | 5,12 (`#7ab6ff`) | era `var(--desktop-accent-blue)` |
| `.mobile-nav-item` (375, browse) | 3,75 (`#64748b` su rgb(15,23,42)) | 5,23 (`#7d8ca3`) | era `--text-muted`; hover/attivo invariati |

Stessa tonalità, più chiara. L'override a 768-1023 (`desktop.css:495-496`) resta com'è. Il tema chiaro non esiste (nessun `data-theme` / `prefers-color-scheme: light` nei CSS): solo scuro.
Verifica: `layout.mjs --solo difesa,impulsi,impulsi-tiri-a-parte,browse-equip,incantesimi --vp desktop,1024,mobile --senza-baseline` prima: 10 voci `contrasto`; dopo: 0. Misura diretta nel browser dopo: damage 4,89 a 1024 e 1440; impulse-level 5,12 a 1024 e 1440; nav 5,23 a 375.

## B347: «AZIONI» nella lista incantesimi
Prima: ancora presente (`testo-fuori-box`, `span.spell-row-actions`, 1024: testo 628…680 fuori da 634…674; 1440: 732…784 fuori da 736…780). Causa: `.spell-row-actions` impone `font-size: 14px` anche all'intestazione, che altrove è 10px; nella griglia compatta la colonna è 44px e «AZIONI» a 14px ne misura 52.
Fix: `.spell-row-header .spell-row-actions { font-size: inherit; letter-spacing: 0; }` (10px come le altre intestazioni; con 0,5px di spaziatura «ACTIONS» inglese misurava 45,4px > 44, senza 41,9).
Dopo: `testo-fuori-box` 0 voci; misura diretta: «AZIONI» 34,6px nel box da 44 (1440) e da 40 (1024).

## Effetti collaterali da sapere
- `testo-piccolo` (bassa): +2 voci (`span.spell-row-actions` in `incantesimi@1024` e `@1440`, 10px, come le altre intestazioni della tabella già in baseline). Se `docs/audit/layout-baseline.json` fa da ratchet, `layout.mjs` senza `--senza-baseline` segnalerebbe queste 2 voci nuove: decidere se aggiornare la baseline (le voci `contrasto` e `testo-fuori-box` corrispondenti vanno invece abbassate con `--abbassa`: in baseline ci sono `difesa@*|contrasto|button.hp-btn.damage`, `impulsi*@*|contrasto|span.impulse-level`, `browse-equip@36x|contrasto|a.mobile-nav-item > span`).

## NON verificato
- Aspetto in lingua inglese dell'intestazione (calcolato 41,9px con canvas, non misurato a schermo).
- Stato hover di `.hp-btn.damage` calcolato a mano (bg miscelato), non misurato nel browser.
- Altre larghezze oltre 1024/1440/375 (768-1023 invariato, 1280/360 non rimisurati); nessun test/tsc/lint (solo CSS).

## Da ricontrollare nel browser
- Scheda Difesa a 1024 e 1440: pulsanti «−» dei PF scudo (rosso più chiaro, hover). Tab Impulsi (Cineticista) a 1440: badge livello. Tab Incantesimi a 1024/1440 con lingua inglese: intestazione «Actions». Barra inferiore a 375.

Dev server 5233 fermato. Screenshot (scratchpad): `.../scratchpad/s7/shots/dopo-*.png`.
