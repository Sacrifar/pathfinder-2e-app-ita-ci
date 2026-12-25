# Ricontrollo QA dei fix B406-B412

- Sessione: QA ricontrollo (riserva), coordinatore Coord-A.
- Branch/punta: lavoro/fase5 `22169883`. Dev server: porta **5231** (la 5183 indicata nel brief era già occupata da un Vite del repo principale, non di questo worktree: ne ho avviato uno mio sul worktree giusto).
- Viewport: 1440x900 (desktop) e 375x812 (mobile touch), un solo Chromium (Playwright 1.64.1), lingua IT.
- PG: seminati in `localStorage` da JSON derivati da `scripts/qa/fixtures/F-guerriero-monk-dedication-L16.json` (classId/livello/talenti/ikon cambiati, equipaggiamento vuoto): `QA6 p1-stregone-l10`, `p3-alchimista-l12` (talento `expanded-splash`), `p4-alchimista-l5`, `p6-esemplare-l4`, `p7-esemplare-l12` (`warped-by-rage` impresso nella Cicatrice con la scintilla). Le Fiale di Acido sono aggiunte dall'interfaccia (Regala).
- Script e screenshot: scratchpad della sessione `.../3c2f0289-6c9a-44c2-b7fa-c0c634070467/scratchpad/qa/` (`shots/`, `gen.mjs`, `p1..p8.mjs`).

### P1 — B406, 375x812: contatore firma dello Stregone L10
- Esito: OK
- Passi: 1) Stregone L10 seminato; 2) viewport mobile, tab INCANTESIMI; 3) misura di `.signature-spells-badge` e delle righe di ogni nodo di testo.
- Atteso / osservato: le cifre non si spezzano / badge «★ 0/5» con «(5 + 0)» a capo come blocco intero sotto (box 108x66 px, `white-space: nowrap`, ogni nodo di testo su una sola riga); nessun overflow orizzontale (`scrollWidth` = 375).
- Screenshot: shots/p1-375.png
- File sospetto: —
- Gravità: —

### P2 — B406, 1440x900: stesso contatore
- Esito: OK
- Passi: 1) stesso PG, desktop, tab Incantesimi; 2) misura del badge.
- Atteso / osservato: tutto il contatore su una sola riga / «★ 0/5 (5 + 0)» in un box 112x36 px (una sola riga), nodi di testo ognuno su una riga.
- Screenshot: shots/p1-1440.png
- File sospetto: —
- Gravità: —

### P3 — B407, 375: modale Alchimista → Bombe alchemiche
- Esito: OK
- Passi: 1) Alchimista L12; 2) tab CREAZIONE → «Privilegi e scelte di classe» → tab «Bombe alchemiche (3d6)»; 3) misura dei contenitori con scroll e screenshot a inizio e a fondo scroll.
- Atteso / osservato: nessun vuoto sotto la card e nessuno scroll annidato / `.modal-content` 670 px alto con `scrollHeight` 670 (nessuno scroll), `.alchemist-modal-content` `max-height: none`, `overflow-y: visible`, altezza 633 = contenuto; nessun elemento scrollabile annidato nell'overlay; la card «Bombe alchemiche» e «Bomba Alchemica» è intera, il footer «Chiudi» (top 743, 69 px) è in vista; `scrollWidth` 375.
- Screenshot: shots/p3-375-top.png
- File sospetto: —
- Gravità: —
- Nota (cosmetica, fuori lista): la barra dei tab del modale occupa 5 righe a 375 (non è la voce B407).

### P4 — B408, 1440 e 375: Fiala di Acido in mano, riga Danni
- Esito: OK
- Passi: 1) Alchimista L5, tab Armi / ATTACCO; 2) «+ Aggiungi arma» → Fiala di Acido (Inferiore) e (Maggiore) → Regala (impugnate, `wielded.hands:1`); 3) lettura della riga «DANNI».
- Atteso / osservato: «1 acido», non «0d0 fisico» / desktop e mobile: «DANNI: 1 acido» su entrambe le card (bonus d'attacco +7 e +10 come nel QA precedente); «0d0» assente in tutta la pagina (verificato con una ricerca sul testo del body). Il tratto della card è «Schizzo».
- Screenshot: shots/p4-1440.png, shots/p4-375.png
- File sospetto: —
- Gravità: —

### P5 — B409, 1440: Expanded Splash = «Schizzo Esteso» / tratto «Schizzo»
- Esito: OK (con un residuo cosmetico nei testi discorsivi, vedi anomalie)
- Passi: 1) Alchimista L12 con `expanded-splash` nello slot di classe del 12; 2) tab Talenti e piano livelli; 3) modale Alchimista, tutte le tab (Panoramica, Oggetti giornalieri, Bombe, Elisir, Mutageni, Veleni); 4) selettore talenti dello slot: ricerca «Schizzo», «Expanded», «Spruzzo»; 5) conteggio di «Schizzo Esteso», «Spruzzo», «Spargimento», «Expanded Splash» nel testo.
- Atteso / osservato: un solo nome ovunque / scheda: «Schizzo Esteso» (4 occorrenze), 0 «Spruzzo», 0 «Spargimento», 0 «Expanded Splash»; tab Bombe: «Schizzo: 3 (5 ft)» e toggle «Schizzo Esteso (10 ft, +Int allo schizzo)»; selettore: «Schizzo» → [«Schizzo Esteso»], «Expanded» → [«Schizzo Esteso»] (ricerca anche per nome inglese), «Spruzzo» → nessun risultato; tratto «Schizzo» sulle card delle Fiale (P4).
- Screenshot: shots/p5-modale-bombe.png, shots/p5-picker.png
- File sospetto: —
- Gravità: —

### P6 — B410/B411, 1440: Esemplare L4, ikon Fasce/Cicatrice/Lama, scintilla nelle Fasce
- Esito: OK
- Passi: 1) Esemplare L4 con `selectedIkons=[Fasce di Prigionia, Cicatrice, Lama Scintillante]`, `activeIkon` = Fasce; 2) tab Difesa: buff attivo e «Resistenze e immunità»; 3) modale Esemplare: tab Panoramica, Ikons, Scintilla Divina (riquadro dell'ikon attivo), Talenti: ricerca di chiavi grezze (`anklets-bracers-circlet`, `sword-knife…`, `belt`), «Bands of Imprisonment», «Bande della», «(immanence)».
- Atteso / osservato: buff «Fasce di Prigionia (immanenza)», resistenza «Mentale 2 · Fasce di Prigionia (immanenza)», nessuna chiave grezza, nome «Fasce di Prigionia» / buff «Fasce di Prigionia (immanenza) +1 STATO · Immanenza dell'ikon» in cima alla scheda; Difesa: «Mentale 2 — Fasce di Prigionia (immanenza)»; nel modale 0 chiavi grezze e 0 inglesi in tutte e 4 le tab, «Fasce di Prigionia» 3/2/5/1 volte (Panoramica/Ikons/Scintilla Divina/Talenti), «Bande della» mai; piano livelli «IKON — SCELTA 1 · Fasce di Prigionia». Nessun overflow orizzontale.
- Screenshot: shots/p6-difesa-1440.png, shots/p6-modale-ikons-1440.png
- File sospetto: —
- Gravità: —

### P7 — B412, 1440: Esemplare L12, Distorto dalla Furia impresso nella Cicatrice
- Esito: OK
- Passi: 1) Esemplare L12 con `warped-by-rage` e `imbues['warped-by-rage']` = Cicatrice (ikon con la scintilla); 2) lettura delle penalità a scheda e in Difesa; 3) modale Esemplare → tab Scintilla Divina: etichetta del checkbox; 4) spunta del checkbox; 5) rilettura di buff e penalità (anche dopo aver chiuso il modale).
- Atteso / osservato: penalità «Distorto dalla Furia (Ingrandire: Maldestro 1)», checkbox localizzato, spuntandolo la penalità sparisce / prima: 6 card di penalità −1 (CA, Riflessi, attacco DES, Acrobazia, Furtività, Ladrocinio), tutte «Distorto dalla Furia (Ingrandire: Maldestro 1) −1 PENALITÀ · Immanenza dell'ikon», nome salvato ancora in inglese («Warped by Rage (Enlarge: Clumsy 1)»); checkbox «Distorto dalla Furia: rinuncio all'effetto di Ingrandire (ikon del corpo potenziato)» (visibile solo nella tab Scintilla Divina); dopo la spunta `warpedForgone: true`, restano solo il buff «Cicatrice del Sopravvissuto (immanenza) +1 STATO» e nessuna card di penalità in Difesa.
- Screenshot: shots/p7-difesa.png, shots/p7-modale-checkbox.png, shots/p7-difesa-dopo.png
- File sospetto: —
- Gravità: —

### P8 — 375x812: P6 a mobile
- Esito: OK
- Passi: 1) stesso PG di P6 con `launch({mobile:true})`; 2) tab DIFESA: buff e resistenze (scroll fino a «Resistenze e immunità»); 3) CREAZIONE → «Privilegi e scelte di classe» → modale Esemplare, tutte le tab; 4) controllo di `scrollWidth` e delle chiavi grezze/inglesi.
- Atteso / osservato: resistenza e modale leggibili, niente overflow orizzontale / buff «Fasce di Prigionia (immanenza) +1» con spunta e X; resistenza «Mentale 2 Fasce di Prigionia (immanenza)» su una riga di 256 px (left 55, right 311, non tagliata); modale a tutto schermo con tab su due righe, «Chiudi» in vista; `scrollWidth` = 375 in Difesa e in ogni tab del modale; 0 chiavi grezze/inglesi.
- Screenshot: shots/p8-resistenza-375.png, shots/p6-difesa-375.png, shots/p6-modale-ikons-375.png
- File sospetto: —
- Gravità: —

## Console
`console.log` del kit: nessun `pageerror` né errore dell'app in tutte le esecuzioni. Solo i warning `[proficiency]` noti dei validatori in sviluppo e il meta `apple-mobile-web-app-capable` deprecato (13 volte).

## Anomalie fuori lista (non indagate)
1. Italiano nei testi discorsivi: «spargimento» minuscolo sopravvive nel testo della card «Bomba Alchemica» («danni da acido anche da spargimento…», `alchemistBombs.ts`) e nelle descrizioni dei privilegi dei campi di ricerca (`it.ts` righe 4274, 4282, 4289, 4290: «tratto spargimento», «danni da spargimento», «area di spargimento»), mentre etichette e tratto dicono «Schizzo». Il test di B409 cerca solo `Spruzzo Esteso|Spargimento` con la maiuscola, quindi non lo vede (cosmetica, bassa).
2. A 375 la barra dei tab del modale Alchimista occupa 5 righe (cosmetica).

## Non verificato
- Stregone a livelli diversi da 10 e con «Esteso» di firma > 0: il badge è stato visto solo con «(5 + 0)».
- Fiale Moderata/Maggiore con danno piatto > 1 (i dati Foundry hanno solo `dice:1, die:""`; le Fiale hanno danno diretto 1 e spargimento 1-4): la card mostra «1 acido» per tutte.
- Il comportamento dopo un ricaricamento a freddo del PG con `warpedForgone` già vero.

## Stato di chiusura
- Dev server porta 5231: avviato da questa sessione, fermato a fine report. Chromium chiuso da `done()` in ogni script.
- Script/screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\3c2f0289-6c9a-44c2-b7fa-c0c634070467\scratchpad\qa\` (`shots/`, `gen.mjs`, `p1..p7.mjs`).
