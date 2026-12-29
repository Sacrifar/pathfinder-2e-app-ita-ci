# BRIEF T: soglie di larghezza senza buchi (viewport frazionari)

## Esito

Fatto. Branch `claude/fix-soglia-1024` da `origin/lavoro/migliorie-6` (7ac4e79cd), non unito.

Secondo giro (coordinatore): rilievo B1 della revisione corretto (quattro righe delle lezioni a 767.98) e chiuse anche le sovrapposizioni preesistenti a 768.

**Nota per l'unione:** dopo questa unione ogni branch ancora aperto che aggiunge `max-width: 767px` o `768px` (o 1023, 1024, 1099, 1199) rende rosso `soglieMedia.test.ts` e prende l'avviso di `check:delegato`: va scritto `767.98px` ecc.

## File e comportamento

Forma scelta: **`max-width: (N − 0,02)px`** sotto la soglia, `min-width: Npx` da N in su (è quella di Bootstrap e `gm-session.css` la usava già). La sintassi a intervalli no: nel progetto non c'è un target di build che la garantisca.

| Soglia | Prima | Ora | Dove |
|---|---|---|---|
| 768 | `max-width: 767px` | `767.98px` | tutti i CSS che la usavano e le 7 query nel codice (`useMediaQuery.ts`, `ContentBrowser`, `GlobalDiceDisplay`, `GMCreatureBrowser`, `SessionQueue`, `GMMonstersPage`, `hpPopoverPlacement`) |
| 1024 | `max-width: 1023px` | `1023.98px` | `desktop.css` (3), `pwa-update-notice.css` |
| 1024 | `max-width: 1024px` (sovrapposta) | `1023.98px` | `desktop.css`: la regola stringe `.level-sidebar`, classe che nessun componente disegna più (si usa `.level-sidebar-new`): nessun effetto visibile in entrambe le forme, allineata |
| 1100 | `max-width: 1099px` | `1099.98px` | `gm-monsters.css` |
| 1200 | `max-width: 1199px` | `1199.98px` | `desktop.css` (testata su due righe) |
| 768/769 | `min-width: 769px` + `max-width: 768px`, stessa `height: 85dvh` | una sola regola senza media query | `condition-browser.css` |
| 768 (sovrapposta) | `max-width: 768px` | `767.98px` | 24 CSS (28 regole): finestre di classe, `components.css`, `condition-browser`, `desktop`, `free-dice-roller`, `gm-session`, `rest-modal`, `situational-effects`, `tactics-panel` |

Altri file: guardia nuova `src/styles/soglieMedia.test.ts` (aggiunta a `scripts/test-guardie.mjs`); `src/audit/testoItHarness.ts` (leggeva solo numeri interi: con `767.98px` il giro «telefono» non sarebbe più stato un telefono); `scripts/check-delegato-lib.mjs` (la soglia standard degli avvisi ora è 767.98/768); `docs/CSS-MAPPA.md`; due commenti di `scripts/qa` che descrivevano il vecchio difetto a 768; i test che citavano le stringhe vecchie.

La guardia (su tutti i CSS e sulle query del codice) fallisce in due casi:
- **buco**: una `max-width` sta fra N − 1 e N − 0,02 di una `min-width: N`;
- **sovrapposizione**: `max-width: N` e `min-width: N` con lo stesso N, se N è una soglia del layout (768, 1024) oppure se le due regole stanno nello stesso file o hanno un selettore in comune.

**Le 28 `max-width: 768px`:** controllate una per una, sono tutte regole «da telefono» (commenti «Responsive»/«Mobile», commit di correzioni mobili, nessun report che dica di volere dentro anche i 768 px). Nessuna lasciata a 768.

**Conseguenza da sapere:** un tablet verticale largo esattamente 768 px ora vede la scheda interamente desktop, bersagli più piccoli compresi (per esempio le caselle degli effetti situazionali). È quello che succedeva già da 769 px in su.

**Rimaste (innocue, la guardia le accetta):** 480, 1100 e 1200 hanno `max-width` e `min-width` uguali, ma in file diversi e senza selettori in comune. Le soglie senza una `min-width` gemella (380, 600, 640…) restano intere.

## Comandi eseguiti (con risultato)

- `npx vitest run src/styles/soglieMedia.test.ts` prima delle correzioni: ROSSO (2 test).
- `npx vitest run src/styles src/utils/delegateCheck.test.ts …` (29 file): 266 verdi, 1 rosso (`gmTouchTargets.css.test.ts`, leggeva solo numeri interi), corretto e rilanciato verde.
- Test dei componenti con query cambiate (17 file, 108 test): verdi.
- `check:delegato -- --base origin/lavoro/migliorie-6`: VERDE (64 file, `tsc -b` 0 errori, eslint 0 su 25 file, 52 file di test). Avvisi: 8 `@media` con soglie diverse da 767.98/768 (1023.98, 1099.98, 1199.98 e un `max-height: 500px`), volute.
- Altri lettori controllati: tutte le query del codice (`matchMedia`, `useMediaQuery`), il finto `matchMedia` di `testoItHarness`, l'avviso di `check:delegato`, i test dei CSS che citavano le stringhe, `docs/CSS-MAPPA.md`, `.claude/` (nessuna soglia scritta); `scripts/qa` cita 767 solo in un commento.
- Secondo giro: la guardia nuova delle sovrapposizioni lanciata prima di correggere: ROSSA (24 file); dopo, `npx vitest run src/styles src/components/desktop/classiCondiviseModali.test.ts`: 24 file, 200 test verdi.
- `check:delegato` rifatto sul secondo giro: VERDE (87 file, `tsc -b` 0 errori, eslint 0, 52 file di test).
- test:guardie (senza `--skip-audit`): VERDE in 429 s (principale 85 file / 4763 test, audit 12 / 160, isolati 3 / 14).
- Browser a 375, 767, 768 e 1440 (Playwright, dev server su 5195 riavviato dopo le modifiche perché serviva ancora il CSS vecchio, poi fermato): scheda, linguetta Incantesimi, finestra del Mago, condizioni, riposo, pannello dei dadi; impronta di posizione e misura di ogni elemento visibile, confrontata fra prima e dopo.
  - 375 e 767 (telefono) e 1440 (desktop): identiche, tranne il pannello dei dadi a 375 e 1440, dove cambia solo ciò che dipende dal risultato casuale del tiro (avviso dell'1 naturale, larghezza del totale). A quelle larghezze il passaggio da 768 a 767.98 non può cambiare quali regole valgono.
  - 768: cambiano come atteso; negli scatti il layout è desktop e pulito (condizioni su due colonne, dadi con il tiro rapido su una riga, testata allineata, «Armi» visibile sotto le linguette), nessuno scorrimento orizzontale.
  - «Builder»: a 768 e 1440 è la colonna dei livelli (nello scatto della scheda), a 375 e 767 la linguetta Creazione (scatto fatto solo dopo la modifica).
- Controlli di layout del kit a 768 (tablet touch): `layout.mjs --vp 768 --tutte-classi --senza-baseline`, 41 schermate, prima (CSS del commit precedente, rimessi per la prova e poi ripristinati) e dopo: **36 voci in entrambi, le stesse; nessuna nuova** (bersagli piccoli 23, contrasto 12, ellissi 1). Cambia solo la misura di una voce già presente (Inventore, casella «Innovazione guasta»: da 22×22 a 341×20 di riga cliccabile; la casella è 18×18, aspetto pulito).
- Primo giro, larghezze frazionarie: Browser (Playwright, Chromium con zoom 125%, dev server su 5195 poi fermato), fixture `DC2-guerriero-mago-L5.json`. «Prima» = stessa app con le soglie vecchie rimesse (media del CSS via CSSOM, `matchMedia` riscritta):

| Larghezza | Prima | Dopo |
|---|---|---|
| 767,2 | layout desktop schiacciato (testata 48 px, nome tagliato «Guerri…») | layout telefono |
| 1023,2 | colonna destra `overflow-y: hidden`, testata 101,8 px (nessuna delle due regole) | `overflow-y: auto`, testata 107,8 px (regole 768–1023) |
| 1199,2 | testata su una riga, 48 px | testata su due righe, 104,3 px |
| 375, 768, 1024, 1440 | invariati | invariati |

A 1023,2 px il browser conferma che `(max-width: 1023px)` e `(min-width: 1024px)` sono entrambe false.

## Checklist

1. Test rosso prima del fix: sì, la guardia.
2. Stringhe in entrambe le lingue: n.a., nessun testo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati salvati nell'inventario: n.a.
8. Desktop e mobile: sì, provate 375 e 1440 oltre alle frazionarie.
9. Doppia applicazione: sì, `condition-browser.css` ha ora una sola regola di altezza.
10. Il report dice quello che fa il codice: sì, controllato col diff.
11. Regola dal manuale: n.a.
12. Advisor: consultato.
13. Estensione ad altri oggetti: sì, una riga per soglia nella tabella sopra.
14. Test di tutta l'area: sì per i file che citano le soglie o i componenti toccati; non tutti i `GlobalDiceDisplay.*` (la query cambia solo nel caso schermo stretto).
15. Tutte le strade dello stesso dato: CSS, `matchMedia`/`useMediaQuery`, finto `matchMedia` dell'audit, avviso di `check:delegato`, mappa CSS.
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix

- `src/styles/soglieMedia.test.ts` › «nessuna larghezza frazionaria resta fra una max-width e una min-width».
- `src/styles/soglieMedia.test.ts` › «nessuna larghezza prende insieme la regola sotto e quella sopra la soglia».
- La riga nuova di `delegateCheck.test.ts` (767 intero = avviso) è nata insieme alla modifica dello strumento, mai vista rossa.

## Misure CSS

- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; nessuna regola nuova, cambiano solo le condizioni delle media query nei file dove già stavano (e `condition-browser.css` tiene la sua regola nello stesso file).
- Elementi toccati: scheda desktop e telefono, finestra delle condizioni.
- Il «prima» è simulato sul branch rimettendo le soglie vecchie. Per la finestra delle condizioni è uguale per costruzione: la regola unificata non viene riportata indietro (le due vecchie davano la stessa altezza a ogni larghezza intera).

| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .desktop-topbar | 1440×48 | 1440×48 | assente | assente |
| .desktop-content | 964×752 | 964×752 | assente | assente |
| .level-sidebar-new | 220×752 | 220×752 | assente | assente |
| .mobile-sheet-host | assente | assente | 375×800 | 375×800 |
| .condition-browser-modal | 1000×680 | 1000×680 | 375×800 | 375×800 |

Larghezza 768 (secondo giro, prima = codice con le `max-width: 768px`):

| elemento | 768 prima | 768 dopo |
|---|---|---|
| .character-identity | 498×50 | 510×50 |
| .topbar-right | 181×44 | 169×36 |
| .dice-box-panel | 752×675 | 728×788 |

## Da ricontrollare nel browser

Serve una larghezza frazionaria vera: Chrome con zoom 125% e finestra interna di 959 / 1279 / 1374 px fisici-equivalenti (767,2 / 1023,2 / 1099,2 px CSS), oppure Playwright come in «Lezione nuova». Ridimensionare il viewport o un iframe non basta: arrotondano a interi.

- Scheda `DC2-guerriero-mago-L5` a 767,2 px, IT: aprire la scheda. Atteso: layout del telefono (linguette Creazione, Difesa, Attacco…), non il desktop.
- Stessa scheda a 1023,2×800 px: aprire la scheda e scorrere la colonna di destra. Atteso: testata su due righe (alta 107,8 px), tutta la colonna destra scorre (`overflow-y: auto`).
- Stessa scheda a 1199,2×800 px: atteso testata su due righe (alta 104,3 px).
- Stessa scheda a 1440 e 375: invariata.
- Stessa scheda a 768×900 (viewport intero, IT): aprire la scheda, poi «+Condiz.». Atteso: layout desktop (colonna dei livelli a sinistra, tre colonne) e finestra «Condizioni» a due colonne (elenco a sinistra, dettagli a destra).
- Stessa scheda a 767×900: atteso layout del telefono (linguette Creazione, Difesa…); in Difesa «condizioni» apre la finestra a una colonna.
- Stessa scheda a 768: «Riposo» e il nome della classe → «Mago». Atteso: finestre centrate, nessuno scorrimento orizzontale.
- `/gm/monsters`, linguetta Combattimento, 1099,2 px: atteso una sola colonna (non verificato da me).

## Non verificato

- Pagine del GM e home con l'avviso di aggiornamento alle larghezze frazionarie (le copre solo la guardia).
- Un dispositivo vero con zoom di Windows; Firefox.
- A 768: le pagine del GM (non sono fra le schermate di `layout.mjs`). Usano ora le stesse regole di 769 px.

## Fuori ambito (da decidere al coordinatore)

- A 768 `layout.mjs --tutte-classi` ha 35 voci che la baseline non contiene (23 bersagli piccoli, 12 contrasti, di cui 4 «alte»: `span.badge` Chierico, `button.druid-tab.active`, `p.empty-state-hint` Magus, `button.psychic-tab.active`). Sono uguali prima e dopo questo lavoro: preesistenti.
- Suite completa, test isolati, audit (`testoIt` compreso), build: del coordinatore.

## Lezione nuova / Candidato hook / Candidato strumento

- Lezione nuova: docs/lezioni/dev-server-browser.md — larghezze frazionarie in Playwright solo con lo zoom di Chrome scritto nelle preferenze del profilo.
- Candidato strumento: il kit QA non ha un viewport frazionario (tutti interi) → un viewport «zoom 125%» in `scripts/qa/layout-schermate.mjs` vedrebbe i difetti che compaiono solo lì.

## Advisor

Tre consultazioni (l'ultima nel secondo giro, prima della PR). La prima: guardia prima delle correzioni, query del codice insieme ai CSS, strumenti che leggono solo numeri interi, prova che il viewport sia davvero frazionario. La seconda: completare il report, controllare la base, aprire la PR dopo `test:guardie`.
