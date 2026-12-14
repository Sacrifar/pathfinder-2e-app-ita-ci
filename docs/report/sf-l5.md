# SF-L5 CSS avviso (B564, B565, B566)

## Esito
Fatto. Branch `lavoro/sf-css-avviso` (da `lavoro/seguiti-finali`), un commit. Nessun test unitario nuovo: sono solo regole CSS, provate nel browser (script sotto).

## File e comportamento
- [storage-error-notice.css](../../src/styles/storage-error-notice.css)
  - **B564**: `html[data-storage-notice] .desktop-main > .modal-btn.modal-btn-secondary:first-child { translate: 0 calc(-1 * (var(--storage-notice-h) + 1rem)) }`. Il pulsante «Mostra/Nascondi piano» ha `position:absolute; bottom:4` in `style={{}}` (DesktopCharacterLayout.tsx:722, fuori ambito), quindi si sposta con `translate` (proprietà non toccata dallo stile in linea) e sta sopra l'avviso, ridotto o espanso. Solo mentre l'avviso è visibile.
  - **B566**: lo spazio riservato (`::after` alto `--storage-notice-h`) ha `max-height: max(1rem, calc(100% - 3rem))`: se l'area che scorre è più bassa dell'avviso, a fine corsa restano almeno 3rem di contenuto sopra lo spazio invece del solo spazio (percentuale non risolvibile = `none`, lo spazio resta intero).
  - Tolta la regola `html[data-storage-notice] .main-content-area > :is(.gear-panel,.details-container)` (ora generale, vedi sotto).
- [desktop.css](../../src/styles/desktop.css) (**B565**, il file indicato nella riga del registro): `.main-content-area > :is(.gear-panel, .details-container) { height:auto; min-height:100% }` sempre, non solo con l'avviso: il box ora contiene il contenuto (prima `height:100%`, contenuto che sforava il box).

## Comandi eseguiti (con risultato)
- Browser: Playwright (kit `scripts/qa`), dev server su 5191, PG `shadow-L18`, avviso forzato con `QuotaExceededError`; script di misura nello scratchpad (`misure.mjs`, `layout.mjs`) e `scripts/qa/b556-check.mjs` (vedi sotto).
- `scripts/qa/b556-check.mjs --chars shadow-L18,stampa-incantesimi-L9` (desktop 1440×900/1200 e mobile 375×812): dopo le modifiche 204 controlli, 0 KO, 27 N/D. Prima (solo shadow-L18 desktop): 104 controlli, 0 KO, 27 N/D. Gli N/D restano perché il controllo classifica «area più bassa dell'avviso + 48 px» come non applicabile: non misura il tetto dello spazio (che l'ultima riga resti in vista l'ho misurato con `misure.mjs`: scrollHeight 1610 → 1453, spazio 232 → 75).
- Il dev server di un worktree serviva il CSS vecchio dopo la modifica: riavviato e verificato con `curl … | grep` (lezione già in LEZIONI-AGENTI).

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; regole in `storage-error-notice.css` (CSS del solo avviso, caricato dal componente) e `desktop.css` (B565, regola sul pannello `.main-content-area`, subito sotto la regola che governa il contenitore). Niente `!important`, niente `style={{}}` nuovo.
- Elementi toccati: pulsante piano (`.desktop-main > button`), `.gear-panel`, `.details-container`, spazio `::after` dei pannelli che scorrono, tutti nella scheda desktop `/sheet/<id>` con l'avviso di salvataggio fallito.

| elemento (PG L18, piano visibile) | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| pulsante piano, avviso espanso (avviso 448×232 a y652) | 122×21 a y875: sovrapposto 39% | 122×21 a y627: sovrapposto 0% | n/a (layout mobile, nessun pulsante) | n/a |
| pulsante piano, avviso ridotto (avviso 448×46 a y839) | 122×21 a y875: sovrapposto 39% | 122×21 a y813: 0% | n/a | n/a |
| pulsante piano, piano nascosto (espanso / ridotto) | 108×21 a y875: 38% / 38% | 108×21 a y627 / y813: 0% / 0% | n/a | n/a |
| `.gear-panel` box / contenuto (Equipaggiamento, senza avviso) | 123 / 1314 (sfora) | 1346 / 1346 | invariato (regola con `.main-content-area`, assente su mobile) | invariato |
| `.details-container` box / contenuto (Dettagli, senza avviso) | 123 / 2024 (sfora) | 2024 / 2024 | invariato | invariato |
| `.gear-panel` con avviso espanso | 1346 / 1346 | 1346 / 1346 (uguale) | invariato | invariato |
| area `.main-content-area` (alta 155, piano visibile): scrollHeight Equipaggiamento con avviso espanso | 1610 (spazio 232) | 1453 (spazio 75 = 155−32−48) | n/a | n/a |
| stessa area con avviso ridotto | 1424 (spazio 46) | 1424 (uguale) | n/a | n/a |
| area alta 1200 (viewport 1440×1200) | spazio 232 | spazio 232 (il tetto non interviene, vedi b556) | n/a | n/a |

- 1280×800: stesse conclusioni (pulsante piano y775 → coperto 39% prima, 0% dopo).
- 375 px: nessuna regola cambia aspetto (`.desktop-main` non esiste nel layout mobile; il tetto dello spazio agisce solo se l'area è più bassa dell'avviso + 3rem). Confermato con `b556-check.mjs` (righe mobile senza KO).
- Tema chiaro/scuro: non pertinente, i colori non sono toccati.
- Caso residuo (dichiarato): a 1440×900 l'area che scorre di questo PG è alta solo 155 px anche senza avviso (il blocco sopra occupa 745 px): è il layout della scheda, non dell'avviso. Con l'avviso espanso resta comunque da ridurlo per leggere tutta l'area; ora almeno l'ultima riga non esce dalla vista.

## Da ricontrollare nel browser
- 1440×900 e 1280×800, `/sheet/<id>` con salvataggio fallito (PG alto livello): «Mostra/Nascondi piano» sta sopra l'avviso, cliccabile, sia con avviso espanso sia ridotto; con avviso chiuso/salvataggio riuscito il pulsante torna in basso a sinistra.
- Tab Equipaggiamento e Dettagli a 1440×900 senza avviso: nessuna doppia barra di scorrimento, fine pagina raggiungibile (la regola ora vale sempre).
- Tab Incantesimi e Impulsi (scorrono dentro di sé) con avviso espanso a 1440×900 / 1280×800.

## Non verificato
- 768–1024 px e `PwaUpdateNotice` reale (non compare in dev). Suite completa non lanciata (solo CSS).
