# BF7: tre difetti di layout (B246, B350, B368)

Data: 2026-11-15. Branch `claude/heuristic-joliot-74e88f` (base `lavoro/seguiti-registro`). Solo CSS + baseline L7; nessun componente, nessuna stringa, nessuna logica toccata.

## Esito per bug

| Bug | Esito | File | Perché lì |
|---|---|---|---|
| B246 (mobile) | **già risolto, nessuna modifica**: misurato a 375 px | — | Le tre parti erano già corrette da lotti precedenti (vedi sotto) |
| B350 (desktop) | **corretto** | `src/styles/desktop.css` | Il minimo 11 px e il capo-riga dei nomi abilità esistevano solo in `@media (768–1023px)` (B351): portati a ogni larghezza del layout desktop |
| B368 (mobile 375) | **corretto** | `src/styles/mobile-character-sheet.css` | La regola del dettaglio del selettore talenti (stesso file, stesso selettore) |

### B246: verifica senza modifiche (375x812, PG seminati da `scripts/qa/fixtures`)
- Pannello «Effetti situazionali» (Difesa, Investigatore L5): largo 351 px su 375 (gutter 12 px), cioè tutta la larghezza utile. Le regole per riga (`flex-wrap`, stato `nowrap`, `min-height: 44px`, voci opzionali a colonna) sono già in `mobile-character-sheet.css` righe ~488-497.
- Glifi azione nel planner (tab Creazione, ~9 glifi): tutti 20x20 px (regola «Glifi azione >= 20px», `mobile-character-sheet.css` ~515).
- Riga bloccata «Dedizione del Detective Palatino»: il tap apre un dialogo con il motivo («Concessa dalla tua scelta di Detective Palatino.»; `MobileCharacterSheet.tsx` ramo `lockedNote`).
- **Non verificato**: righe del pannello situazionale con interruttori e modificatori opzionali a 375 px. Nessuna fixture seminabile ne ha (Guerriero, Investigatore, Evocatore, Cineta, Necromante: pannello aperto ma senza righe; provato anche con Werecreature + Dire Growth aggiunti a mano, senza righe). Il layout delle righe è quindi verificato solo leggendo il CSS e dal QA di buff già fatto (`docs/report-fix/qa-buff-seguiti-3-B6.md`).

### B350: cosa è cambiato
- `desktop.css`: nuovo blocco «Testo minimo 11 px e nomi abilità interi» valido a ogni larghezza (`.desktop-layout :is(.choice-label, .progress-label, …, .prof-badge)` a 11 px; `.icon-overlay`/`.skill-proficiency`/`.prof-badge` ridimensionati come nel tablet; `.combat-column .skill-name` a capo invece di «…»). Le stesse regole sono state tolte dal blocco tablet (restano solo i bersagli 24 px, il contrasto e la tabella incantesimi stretta).
- `desktop.css`, tabella incantesimi: intestazione «AZIONI» a 11 px (era 10) e colonna azioni 44/40 → 52 px nei tre container query compatti; colonna gittata minimo 48/44 → 56 px («GITTATA» era troncata a 1024: «testo 52px in 45px»).
- `docs/audit/layout-baseline.json`: abbassato con `--abbassa` (255 → 13 voci). Per lo stato mobile restano le voci di `browse-equip` (ellissi su `h3.card-title`, `a.mobile-nav-item > span`) e `classe-witch@375/360|span.stat-label` (non desktop, non toccate).
- Whitelist L7 (`scripts/qa/layout-whitelist.json`): è vuota, niente da togliere.
- Controllo L7 (`npm run qa:layout`) sulle schermate difesa, attacchi, incantesimi, talenti, equipaggiamento, impulsi, impulsi-tiri-a-parte, classe-witch a 1440/1280/1024 e incantesimi anche a 768: **0 voci `testo-piccolo`/`ellissi` desktop**, 0 errori di script.

### B368: cosa è cambiato
- `mobile-character-sheet.css`: `.feat-browser-modal .browser-detail:has(> .detail-header)` passa da `max-height: max(34dvh, calc(100dvh - 400px))` (a 375x812 = 412 px) a `30dvh` (244 px) con `overflow-y: auto; overscroll-behavior: contain`. La lista visibile passa da ~3 righe a ~6 (misurato: 45 px a riga) e il dettaglio scorre nel suo pannello. Le regole a filtri aperti (18dvh, 44dvh) restano invariate.
- Stessa formula `max(34dvh, 100dvh - 400px)` esiste in `mobile-item-browsers.css` (browser incantesimi/equipaggiamento) e nella regola generica del `.browser-detail`: **non toccate** (fuori dall'elenco del brief); possibile seguito se lì la lista risulta corta.

## Scatti prima/dopo (`scripts/qa/scatti.mjs`, schermate difesa, attacchi, incantesimi, talenti, selettore-talenti, impulsi; 1440 e 375)
- 375: **tutte uguali** (nessun effetto collaterale sul mobile; il selettore dello scatto non apre il dettaglio, per B368 vedi le misure sotto).
- 1440: tutte «DIVERSA» (3-11 % pixel): le differenze sono solo le etichette (slot, TEML, sigle, stat) da 8-10 px a 11 px e il conseguente a capo/altezza dei riquadri del piano (colonna sinistra «Livello 1»: alcune etichette occupano una riga in meno o in più). Letti difesa@1440 prima/dopo: nessun elemento fuori posto, nessun overflow.
- Misure B368 (script a parte, 375x812): lista 496 px scorrevole, dettaglio 411 → 244 px; screenshot dopo: 6 righe visibili sopra il dettaglio.
- Cartella degli scatti e dei diff: nello scratchpad della sessione (non nel repo).

## Verifiche
- `npx tsc -b`: verde. Test `MobileCharacterSheet.test.tsx` (legge il CSS mobile): 21/21. Nessun file `.ts/.tsx` modificato.
- `npm run check:delegato -- --base lavoro/seguiti-registro`: **ESITO VERDE** (residui, nessun `!important` nuovo, i18n allineati, dati intatti, tsc 0 errori, eslint 0; area saltata perché senza `--allow`).

## NON verificato
- Righe del pannello situazionale a 375 px (nessuna fixture con righe, vedi sopra).
- Larghezze 768 e 360 per il pannello e il planner; B350 a 768 solo per «incantesimi» (L7: 0 voci).
- Tema chiaro; altre classi/fixture oltre quelle elencate; hover/focus.
- Le schermate L7 non elencate sopra (modali di classe oltre witch): la baseline le conteneva già con 0 voci desktop `testo-piccolo`/`ellissi`, non rieseguite.

## Da ricontrollare nel browser
1. 1440 e 1024: scheda con colonna sinistra del piano (etichette degli slot a 11 px) e tab Difesa/Abilità: nomi abilità interi nella colonna di combattimento, sigle TEML leggibili, nessun testo che esce dal riquadro (viewport 1440 e 1024).
2. 1440/1024: tab Incantesimi, intestazione «AZIONI» e «GITTATA» (anche con lingua EN: «ACTIONS», «RANGE») non tagliate (viewport 1440 e 1024).
3. 375: selettore talenti (Talento di classe) → tocca un talento: lista con ≥ 4 righe visibili, dettaglio che scorre; provarlo anche con «Filtri» aperti e a 360 px.
4. 375: pannello «Effetti situazionali» con un PG che ha interruttori (es. Werecreature con scelte fatte).
