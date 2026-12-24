# QA v8 R4-V2 — ricontrollo mobile su dist-v8c (PARZIALE, budget sessione esaurito)

Build: `dist-v8c` (produzione) con `vite preview` porta 5611. Playwright, un Chromium, `serviceWorkers: 'block'`, touch. Horatio L6 (Investigatore), IT 390x844 e 360x640.
Script/screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\97b204cf-da54-4134-aa3a-642d2c2e95e8\scratchpad\` (`e5.mjs`, `r1.mjs`; immagini in `...\scratchpad\out4\`, es. `...\out4\e5-it-390x844-1-sel.png`).

## Esito dei punti controllati

### MEDIUM-1 (footer con "Rimuovi") — NON RISOLTO (MEDIUM)
- Passi: IT, slot "Talento di stirpe", toccare un talento già selezionato.
- Atteso: Annulla / Svuota / Rimuovi / Seleziona sulla stessa riga.
- Osservato: 390x844 e 360x640: "Seleziona" resta sulla seconda riga (y 736 vs 788 a 390; 532 vs 584 a 360). Footer computato `display:flex; flex-wrap:wrap; gap:8px; width 390`, pulsanti 86+83+90+103px. Le regole R7b (`.feat-browser-modal > .modal-footer { gap:6px; padding-inline:12px }`, `.modal-btn { flex:1 1 auto; padding-inline:8px; min-width:0 }`) sono presenti nel CSS della build (`CharacterSheetPage-C_JV2D1M.css`) ma non risultano applicate (gap resta 8px, larghezze invariate). Probabile che stiano in un media query non attivo a 390/360 o che siano superate per specificità da `flex-wrap: wrap` (mobile-character-sheet.css riga ~307). Non indagato oltre.

### MEDIUM-2 (pannello Filtri) — NON RISOLTO a 390; migliorato il titolo (MEDIUM)
- Osservato 390x844, slot stirpe con "Filtri" aperti: la casella "Nascondi non disponibili" è ancora tagliata in basso (visibile solo a metà), pannello con scroll interno (`filtersScrollable: true`, altezza 253px). A 360x640 invariato: altezza 192px, scroll interno. Righe di lista intere con Filtri aperti: 360x640: 6 (4 con talento selezionato e "Rimuovi"); 390x844: 8–10 (8 con talento selezionato).
- Miglioramenti: titolo "Talento di classe" a una riga a 390 (prima 2 righe); placeholder dettaglio vuoto non rilevato come nel report precedente a 390 (non misurato con precisione).
- Non verificato se "Nascondi non disponibili" sia raggiungibile con scroll touch reale.

## NON verificato (budget esaurito)
- MEDIUM-3 `/browse` classi/stirpi/background e non-regressione sulle altre categorie.
- MEDIUM-4 `/characters`, `/`, azioni "Nuovo personaggio"/apertura personaggio.
- LOW-5 `/browse/traits` redirect e console.
- Nuovi in FeatBrowser: avviso "Mostrati 300 di N", motivo "Richiede Livello N", Esc.
- Passaggio EN a 390; LOW-1/2 (Produce Flame ecc.).

Conteggio parziale: HIGH 0, MEDIUM 2 (entrambi ancora aperti), LOW 0 nuovi.
