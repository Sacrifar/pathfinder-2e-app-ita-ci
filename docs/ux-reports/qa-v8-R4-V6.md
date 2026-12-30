# QA v8 R4-V6 — verifica fix mobile R7b (MEDIUM-3/4, LOW-5, FeatBrowser) — solo report

Build: `dist-v8c` (produzione) con `vite preview` porta 5671 (fermato a fine lavoro). Playwright, un solo Chromium headless, `serviceWorkers: 'block'`, touch + mobile emulation, deviceScaleFactor 2 (desktop 1366x768 senza emulazione solo per il confronto /characters).
Viewport: 390x844 e 360x640 in IT, un passaggio EN a 390 (EN a 360 solo per la nav). Personaggi: Horatio L6/L10/L20 da `horatio.json` e cloni di Horatio per gli scenari speciali.
Script e immagini: `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\79702325-49a5-4517-86c8-f88a900c1236\scratchpad\` (script `b1/d1/d2/c1/c2/dk/x2/f1/f2/f3/f5/f6/t1/m1/n1/n3.mjs`, immagini in `...\scratchpad\out\`).

## Conteggi: HIGH 0 — MEDIUM 0 — LOW 6 (+ addendum: MEDIUM-1/2 del picker risolti)

Console: 0 errori in tutte le sessioni (escluso "Service worker registration failed", dovuto al blocco SW). Nessun overflow orizzontale di pagina in nessuna schermata testata.

## Esito per punto

| # | Punto | Esito |
|---|---|---|
| 1 | MEDIUM-3 `/browse` stirpi/classi/background | **OK** (LOW-2 sul bersaglio di tap della ×) |
| 2 | MEDIUM-4 `/characters` | **OK** (LOW-3 sui pulsanti card, LOW-4 desktop) |
| 3 | LOW-5 `/browse/traits` | **OK** |
| 4 | FeatBrowser: avviso 300 e "Richiede Livello N" | **OK** (LOW-6 posizione avviso) |
| 5 | Tatuaggi Arcani IT, nav in basso, Maestria Investigatore IT | Tatuaggi **OK**, Maestria **OK**, nav **difetto a 360** (LOW-1) |
| 6 | Console | **OK**, 0 errori |

## Dettaglio

### 1) MEDIUM-3 — `/browse/classes`, `/browse/ancestries`, `/browse/backgrounds`: RISOLTO
- 390x844 e 360x640 IT, 390 EN: lista a tutta larghezza (righe 358/328px), nessun pannello destro vuoto. Righe: stirpi 65px, classi 82px (EN 65px), background 82px (a 360: 102px, titoli lunghi su 2 righe). Badge 'HP 8', 'ARCANO', 'RELIGIONE' interi e non tagliati (controllo `scrollWidth`/bounding box su 15 righe per categoria + screenshot `out\b1-it-390-classes.png`, `b1-it-390-backgrounds.png`, `b1-it-360-ancestries.png`). 0 overflow di pagina.
- Dettaglio come overlay (`.modal-overlay` fixed + `.browser-detail`, 350x717 a 390; 320x544 a 360): si apre con un tocco sulla riga, scorre internamente (classi: scroll 2220px) e si chiude con × , con tocco sul backdrop e con Escape, per tutte e tre le categorie (390 IT, 360 IT, 390 EN). Dopo la chiusura si può riaprire un'altra riga. Scroll del body bloccato mentre è aperto. 0 overflow nell'overlay.
- Non-regressione: feats, spells, equipment, actions, conditions, heritages, deities: righe 56px, 0 righe clippate, max 3 tag, dettaglio `detail-modal` che si apre/chiude (× ed Escape) a 390 e 360. Striscia categorie: scroll orizzontale (1184px in 358/328), chip 46px, nessun a capo, chip attivo portato verso il centro (scarto 0–31px, per i chip iniziali/finali limitato dal fine corsa).

#### LOW-2 — × del dettaglio stirpi/classi/background di soli 16x29 px
- Passi: `/browse/classes` (idem ancestries/backgrounds), aprire una riga, misurare il pulsante ×.
- Atteso: bersaglio di tap ≥ 32-44px come negli altri dettagli.
- Osservato: 16x29 px (gli altri dettagli: 24–32x32). Funziona al tocco, ma è piccolo. Screenshot `out\d1-it-390-ancestries-open.png`.

### 2) MEDIUM-4 — `/characters` (3 personaggi): RISOLTO
- 390x844 e 360x640: "Indietro" a x=16,y=16 (126x44), titolo "I miei personaggi" a x=16,y=72 su una riga sotto il pulsante, "3 personaggi salvati", pulsanti "Accedi con Google" e "+ Nuovo personaggio" a x=16, card a gutter 16px per lato (358px a 390, 328px a 360). 0 overflow. Screenshot `out\c1-it-390-_characters.png`, `c1-it-360-_characters.png`.
- `/` invariata (gutter 32px, titolo "Pathfinder 2e", 4 pulsanti).
- "+ Nuovo personaggio" apre `/sheet` (scheda vuota "Avventuriero sconosciuto – Nessuna classe", IT ed EN); tocco su una card apre `/sheet/horatio-6`; "Indietro" porta a `/`. IT e EN.
- Cestino 36x36 e duplica: non a filo schermo (25px dal bordo schermo, 9px dal bordo card).

#### LOW-3 — Pulsanti duplica/cestino sporgono oltre il padding della card
- Passi: `/characters` mobile (390 o 360), guardare il piede delle card.
- Osservato: il piede della card (testo "Modificato…") e il badge livello finiscono a x=353 (390) mentre il cestino arriva a x=365: sporge di ~12px oltre il padding interno (21px), quindi è disallineato rispetto al badge "LV n" e più vicino al bordo della card (9px) che gli altri elementi (21px). Cosmetico. Screenshot `out\c1-it-360-_characters.png`.

#### LOW-4 — `/characters` desktop 1366x768 senza margine laterale (informativo, "invariato")
- Osservato: card, "Indietro" e pulsanti partono da x=0, il titolo è a y≈0 accanto a "Indietro" (non sotto), 3 card da 445px a x=0/461/921. Layout identico a quello descritto in R3 per mobile prima del fix; il coordinatore ha chiesto che resti invariato, quindi lo segnalo solo come informazione. Screenshot `out\dk-characters.png`.

### 3) LOW-5 — `/browse/traits`: RISOLTO
- IT ed EN: URL finale `/browse/ancestries`, chip attivo "Stirpi"/"Ancestries", 51 righe, **0 errori console** (prima 2 TypeError). Screenshot `out\x2-traits.png`.

### 4) FeatBrowser mobile
- **Avviso 300**: scheda Horatio L20, slot "Talento di classe" (ultimo): 300 righe e avviso "Mostrati 300 di 370: affina la ricerca per vedere gli altri" (`.feat-list-truncated`) in fondo alla lista, a x 8–382 (dentro lo schermo da 390), su 2 righe centrate, non tagliato e sopra il footer (screenshot `out\f2-it-390-notice.png`). Cercando "Dedizione" l'avviso scompare (248 righe). Gli altri slot (stirpe 42, archetipo 296, abilità 238, generale 258, libero 238) non mostrano l'avviso. 0 overflow.
- **"Richiede Livello N"**: raggiungibile solo con una dedizione aperta nello slot archetipo gratuito (`activeDedicationConstraint`), quindi usato un clone di Horatio L6 con `archetypeDedications[*].featsCount = 1` (non dall'interfaccia). Slot archetipo L4: 14 righe bloccate, riga "🔒 Archivio Wayfinder di Westyr | Liv 6 | Classe | Richiede Livello 6" (etichetta 97px, dentro la riga, riga 60px a 390 / 80px a 360, nessun clipping); dettaglio con riga "🔒 Richiede Livello 6" a larghezza intera (x 12–378 a 390, 12–348 a 360), non tagliata e sopra il footer, e pulsante "Seleziona" disabilitato. EN: "Requires Level 8", "Select" disabilitato. Avviso della regola delle dedizioni ("Regola dei due talenti: l'Agente Pathfinder richiede ancora 1 talento…") presente in cima alla lista. Screenshot `out\f5-it-360-row.png`, `f5-it-360-detail.png`.
- Nessun regresso nel picker: footer Annulla / Svuota / Seleziona su una riga, 0 overflow, titoli per slot.

#### LOW-6 — Avviso "Mostrati 300 di N" solo in fondo a ~14.000px di lista
- Passi: slot "Talento di classe" di Horatio L20 (390x844), non cercare né filtrare.
- Osservato: la lista ha 300 righe lunghe 14.317px nello scroller interno; l'avviso compare solo dopo averle scorse tutte (y≈14.391). Chi non arriva in fondo non sa che mancano 70 talenti. Inoltre le righe tagliate sono quelle in fondo all'ordinamento (talenti non disponibili ⚠️, in ordine alfabetico: l'ultimo visibile è "Dedizione del Capitano"). Suggerimento: indicare il totale vicino alla ricerca; non blocca l'uso.

### 5) Riverifiche rapide
- **Tatuaggi Arcani IT (390)**: opzioni con nomi italiani (Scudo, Liana Aggrovigliante, Stordimento, Arco Elettrico, Suono Spettrale, Distorsione del Vuoto, Sigillo). Idem Scoperta Parallela, Magia Celeste/Infernale/Metodica. OK. **Residuo (già LOW-2 di R3)**: in Sputo di Drago l'incantesimo "Produce Flame" resta in inglese (non risolto, nessuna voce nelle traduzioni).
- **Maestria con le Armi (Investigatore L20, IT 390)**: titolo + una riga con le classi ("Campione, Investigatore, Magus, Ranger, Runefabbro, Spadaccino, Taumaturgo") + un solo paragrafo ("Comprendi appieno le tue armi…"); nessun paragrafo di altre classi, 0 overflow. OK.
- **Nav in basso**: 6 voci, altezza barra 72px, "Sessione remota"/"Pannello GM" a capo per parole intere. A 390 IT/EN tutti i label interi su una riga.

#### LOW-1 — Nav in basso a 360px: "Personaggi" / "Characters" troncati con ellissi
- Passi: 360x640, IT o EN, `/browse/feats` (o qualunque pagina con la barra), guardare la barra.
- Atteso: label interi su una riga (come verificato in R3 a 360).
- Osservato: a 360 il label è `text-overflow: ellipsis` e non entra (testo 58px in 53px IT, 56px in 53px EN): appare "Persona…" / "Charact…". A 390 è intero. Le altre voci entrano. Possibile regressione rispetto a R3 (che riportava una riga a 360). Screenshot `out\b1-it-360-ancestries.png`.

## ADDENDUM — arbitraggio MEDIUM-1/2 del picker (richiesto dal Coordinatore 12)

**Verdetto: MEDIUM-1 e MEDIUM-2 RISOLTI su dist-v8c.** Conferma R7b, non il QA-V2 (R4-V2).
Script: `v1.mjs` (scratchpad), immagini `out\v1-it-{390,360}-{stirpe,classe,abilita,generale}-{filters,owned}.png`.

Controllo CSS (preview `vite preview --outDir ...\dist-v8c` porta 5671, `index.html` con md5 identico a `dist-v8c\index.html`; senza service worker, nessuna cache): `document.styleSheets` = `bootstrap-Bw0vHovS.css`, `CustomItemModal-C1JbZmu0.css`, **`CharacterSheetPage-C_JV2D1M.css`** (giusto). Computed del footer `.feat-browser-modal > .modal-footer`: **gap 6px, padding-inline 12px/12px; `.modal-btn` padding-inline 8px/8px** (valori nuovi, non 8px/14px).
Probabile causa della discrepanza con V2: bundle/CSS vecchio o cache del browser (SW/precache) nel loro Chromium; la build servita qui è corretta.

Horatio L6, IT, Filtri aperti, slot con talento già scelto (stirpe "Abilità Naturale", classe "Debolezze Note", generale "Robustezza"), tocco sulla riga "✓ Già selezionato":

| | 390x844 | 360x640 |
|---|---|---|
| (1) Footer con Rimuovi | Annulla w83 / Svuota w79 / **Rimuovi** w86 / Seleziona w100, **tutti a y=788**, h44, footer 69px | Annulla w75 / Svuota w72 / Rimuovi w79 / Seleziona w92, **tutti a y=584**, h44, footer 69px |
| Footer senza Rimuovi | 3 pulsanti a y=788 (w113/110/131) | 3 pulsanti a y=584 (w103/100/121) |
| (2) Pannello Filtri, classe/stirpe/generale | h 227px, `scrollHeight 226 / clientHeight 226`: **nessuno scroll interno**; "Nascondi non disponibili" y 247–283, interamente nel pannello e nel viewport | h 227px, 226/226; checkbox y 278–314 (generale 247–283), visibile |
| Pannello Filtri, abilità | h 279px, 278/278, checkbox y 299–335 | h 279px, 278/278, checkbox y 299–335 |
| Righe intere visibili nello scroller (Filtri aperti, nessun talento selezionato) | stirpe 10, classe 8 (di 8), abilità 10, generale 11 (scroller y 300–775 / 352–775) | stirpe 5, classe 5, abilità 5, generale 6 (scroller y 331–571) |
| Overflow orizzontale pagina | 0 | 0 |

EN 390 (stesso Horatio): Annulla/Cancel, Svuota/Clear, Remove, Select tutti a y=788 (w89/77/98/84); filtri 227/279px senza scroll, "Hide unavailable" visibile; 8–11 righe intere.

Osservazioni (LOW, non bloccanti):
- Con Filtri aperti, dopo aver toccato una riga compare il pannello dettaglio fisso in basso (152px a 390, 115px a 360): a 360 restano visibili circa 2 righe nella lista sopra il dettaglio (screenshot `out\v1-it-360-stirpe-owned.png`). Il valore "5 righe" vale solo prima di selezionare.
- Nello slot abilità il primo "Già selezionato" toccato non portava "Rimuovi" (il talento non appartiene allo slot): comportamento coerente, footer a 3 pulsanti.
- Preview 5671 fermata anche dopo l'addendum.

## NON verificato
- "Richiede Livello N" raggiunto solo con uno stato sintetico (clone di Horatio con `featsCount` modificato), non costruendo il personaggio dalla UI; non verificato in altri slot (solo archetipo gratuito).
- 360 EN per browse/characters/picker (solo la nav a 360 EN); EN a 390 per i punti 1 e 4 ma non il punto 2 (EN /characters verificato solo per flussi aprire/nuovo/indietro, non per le misure).
- Maestria con le Armi e Tatuaggi solo a 390 IT (Tatuaggi anche con script esteso, non a 360); Maestria non in EN.
- Footer "Rimuovi" e pannello Filtri: verificati nell addendum (solo Horatio L6, IT 390/360 e EN 390; EN 360 no).
- Chiusura del dettaglio con gesto di swipe o tasto indietro del browser/Android (testati × , backdrop, Escape).
- Desktop: solo `/characters` e `/browse/classes` a 1366x768 (nessuna analisi del confronto con prima del fix).
