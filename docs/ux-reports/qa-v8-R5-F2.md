# QA v8 R5-F2 — ultima passata mobile di accettazione (build finale cddc953d) — solo report

Build: `dist-final3` (md5 `index.html` = `7955e318f27605646ce334f3115d7f4f`, verificata uguale a quella servita) con `vite preview` porta 5711 (fermata a fine lavoro, vedi in fondo).
Playwright, un solo Chromium headless a ogni run (profilo nuovo, nessuna cache), `serviceWorkers: 'block'`, mobile emulation + touch, deviceScaleFactor 2. Viewport 390x844 e 360x640 in IT, un passaggio EN a 390 (EN a 360 solo per la nav).
Personaggi: Horatio L6/L10/L20 da `horatio.json`, più un Guerriero creato da zero (UI) fino a L3.
Script e immagini: `C:\Users\sacri\AppData\Local\Temp\claude\b7a3217966ce1d19\87170bcd-a29d-4100-bffe-1aa151aae1dd\scratchpad\` (script `e5/n1/nav2/f1/rl3/br/ch/sh/tx/dd/t1/c4/fl/fl3/fl4/dice*/pf/bo2.mjs`, immagini in `...\scratchpad\out\`).

## Conteggi: HIGH 0 — MEDIUM 2 — LOW 9

Console: **0 errori** in tutte le sessioni (escluso "Service worker registration failed", dovuto al blocco SW). **Nessun overflow orizzontale di pagina** in nessuna schermata testata.

## Esito per punto

| # | Punto | Esito |
|---|---|---|
| 1 | Picker talenti (footer Rimuovi, Filtri, righe, nav 360, avviso 300, "Richiede Livello N") | **OK** (LOW-1 nav 360 persiste, LOW-2 avviso 300 solo in fondo) |
| 2 | `/browse` (10 categorie) + `/browse/inesistente`, `/characters`, `/` | **OK** (LOW-3 ×, LOW-4 redirect silenzioso) |
| 3 | Scheda mobile IT Horatio L6/L10, tutti i tab, testo IT, Tatuaggi Arcani, scuola del Mago | **OK con residui** (LOW-5, LOW-6, LOW-7) |
| 4 | Guerriero da zero a L3, riposo, dadi, livello su/giù, salva/ricarica, scatto | **MEDIUM-1 e MEDIUM-2**, resto OK (LOW-8, LOW-9) |
| 5 | Console | **OK**, 0 errori |

## Dettaglio

### 1) Picker talenti — OK
Horatio L6, IT 390x844 / 360x640 e EN 390, slot stirpe/classe/abilità (script `e5.mjs`, immagini `out\e5-*`):
- **Footer con "Rimuovi"**: Annulla / Svuota / Rimuovi / Seleziona **tutti sulla stessa riga** (y=788 a 390, y=584 a 360, h44) in stirpe e classe, IT ed EN ("Cancel/Clear/Remove/Select"). Senza Rimuovi: 3 pulsanti sulla stessa riga.
- **Pannello Filtri**: altezza 227px (slot classe/stirpe/generale), 279px (abilità), `scrollHeight == clientHeight` → **nessuno scroll interno**, "Nascondi non disponibili" (checkbox 24x24, riga 36px) interamente visibile, 390 e 360, IT ed EN.
- **Righe visibili nello scroller**: 390: 8–13 righe intere (Filtri chiusi 13, aperti 8–10; classe con 8 talenti = tutti); 360: 7–8 chiusi, 5 con Filtri aperti.
- **Avviso "Mostrati 300 di N"**: Horatio L20, ultimo slot Talento di classe: 300 righe e "Mostrati 300 di 370: affina la ricerca per vedere gli altri" a x 8–382 (390) / 8–352 (360), dentro lo schermo, non tagliato; cercando "Dedizione" → 248 righe, avviso sparito. Vedi LOW-2.
- **"Richiede Livello N"** (stato sintetico: clone di Horatio L6 con `featsCount=1` su tutte le dedizioni, come in R4; non raggiungibile nella UI senza una dedizione aperta nello slot "Archetipo gratuito"): slot "Talento di archetipo" 225 righe, righe 🔒 con etichetta "Richiede Livello 6/4/12" dentro la riga (390: nessun clipping), dettaglio con "Prerequisiti mancanti…" e "🔒 Richiede Livello 6" a larghezza piena, pulsante "Seleziona" disabilitato. Screenshot `out\rl3-row.png`, `out\rl3-detail.png`.
- **Nav in basso**: 6 voci, barra 72px; a 390 IT/EN etichette intere; "Sessione remota"/"Pannello GM" a capo per parole intere.

#### LOW-1 — Nav a 360px: "Personaggi" / "Characters" ancora troncati con ellissi (PERSISTE)
- Passi: 360x640, IT o EN, `/browse/feats` (o qualunque pagina con barra), guardare la barra.
- Atteso: etichette intere. Osservato: `text-overflow: ellipsis`, `scrollWidth` 58 in `clientWidth` 53 (IT "Personaggi", ~5px tagliati) e 56 in 53 (EN "Characters"); le altre voci entrano (Home 30/30, Nuovo 33/33, Sfoglia 35/35, Sessione remota 53/53). A 390 è intero (item 62px). Font 11px. Screenshot `out\nav2-it-360.png`, `out\nav2-en-360.png`. Stesso difetto già segnalato in R4-V6 (LOW-1), non corretto.

#### LOW-2 — Avviso "Mostrati 300 di N" solo in fondo a ~14.000px di lista (PERSISTE)
- Passi: Horatio L20, slot Talento di classe, non cercare. Osservato: lista 14.317px (390) / 15.086px (360); l'avviso è a y≈14.391 (visibile solo scorrendo tutto). Non blocca l'uso. Suggerimento già dato in R4-V6.

### 2) `/browse`, `/characters`, `/` — OK
- **/browse** (`br.mjs`): feats, spells, equipment, actions, conditions, heritages, deities, ancestries, classes, backgrounds a 390 IT, 360 IT, 390 EN: lista a tutta larghezza (358px a 390, 328px a 360), 0 righe clippate, 0 overflow di pagina; righe 56px (65/82/102px per stirpi/classi/background; a 360 background 102px, EN classi/background 65px). Striscia categorie con 10 chip (Stirpi/Classi/Background/Talenti/Incantesimi/Equipaggiamento/Condizioni/Azioni/Retaggi/Divinità; EN corrispondente).
- **Dettaglio**: si apre con un tocco sulla prima riga di ogni categoria e si chiude con × (la × dei 3 dettagli "overlay" è 16x29, vedi LOW-3), 0 overflow nell'overlay (rect dentro lo schermo: es. 350x717 a 390, 320x544 a 360).
- **/browse/inexistente**: ridirige a `/browse/ancestries` (chip "Stirpi/Ancestries" attivo, 51 righe), 0 errori console. Vedi LOW-4.
- **/characters** (3 personaggi) e **/**: 390 IT/EN e 360 IT: 0 overflow, nessun elemento fuori schermo, "Indietro" + titolo + "3 personaggi salvati" + "Accedi con Google" + "+ Nuovo personaggio" + card a gutter 16px. Screenshot `out\ch-it-360_characters.png`.

#### LOW-3 — × del dettaglio stirpi/classi/background 16x29 px (PERSISTE)
- Passi: `/browse/ancestries|classes|backgrounds`, aprire una riga, misurare la ×. Atteso ≥32px come gli altri dettagli (32x32). Osservato 16x29 (funziona al tocco). Identico a R4-V6 LOW-2.

#### LOW-4 — `/browse/<categoria inesistente>` ridirige in silenzio
- `/browse/inexistente` finisce su `/browse/ancestries` senza messaggio. Accettabile, informativo.

### 3) Scheda mobile IT, Horatio L6 e L10 (390 e 360) — OK con residui
- **Tab** (10: Creazione, Difesa, Attacco, Equipaggiamento, Abilità, Incantesimi, Talenti, Azioni, Iniziativa, Profilo; EN Build…About): tutti navigabili, **0 overflow di pagina** a 390 e 360, L6 e L10, nessun elemento fuori schermo (`sh.mjs`, immagini `out\sh-*`). EN 390 (L10) idem.
- **Testo inglese**: scansione di tutto il testo dei 10 tab (con pannelli espansi) con euristica su parole inglesi: 0 righe di descrizione/regola in inglese. Residui puntuali (vedi LOW-5/6/7).
- **Tatuaggi Arcani IT (390, Horatio L20 clonato)**: opzioni con nomi italiani (Scudo, Liana Aggrovigliante, Stordimento, Arco Elettrico, Suono Spettrale, Distorsione del Vuoto, Sigillo). Idem Scoperta Parallela, Magia Celeste/Infernale/Metodica (nomi IT). **Residuo noto**: Sputo di Drago → "Produce Flame" resta in inglese (LOW-6).
- **Scuola del Mago (Dedizione del Mago, IT 390)**: modale a tutta schermata 390x844, 22 scuole con nomi italiani ("Scuola di Magia Civica", "Scuola del Controllo Quantico"…), descrizione IT, 0 overflow; "Scuola di Ars Grammatica" è il nome originale latino (ok). Talenti di Dedizione (Mago, Arciere Arcano, Detective Palatino, Maestro di Pergamene, Agente Pathfinder) aprono il picker con nomi/descrizioni IT, 0 overflow.

#### LOW-5 — Titolo header troncato con ellissi
- Passi: scheda Horatio (390 e 360), guardare l'header. Osservato: "Horatio L10 – Investigator…" / "Avventuriero sconosciuto…" (nome + classe + "(Esoterica)" non entrano); cosmetico. Screenshot `out\sh-it-390-horatio-10-t5.png`.

#### LOW-6 — Testi in inglese residui
- Tab **Incantesimi** (L10): intestazione "**Eldritch Archer** Incantesimi di archetipo" (nome archetipo in inglese, atteso "Arciere Arcano") e rango di competenza "**trained**" (minuscolo, inglese) accanto al CD (H4 e SPAN, verificati nel DOM). Stesso tab: gittata "10 ft/30 ft" (unità ft ovunque, anche Velocità "30 ft", forse voluto).
- Tab **Profilo**: divinità "Esoteric Order of the Palatine Eye" (nome non tradotto) — è una divinità scelta.
- Tab **Talenti**: "Conoscenza Aggiuntiva (Politics)" — scelta in inglese (testo libero/lore della scheda di Horatio, probabilmente dati, non UI).
- Modale Sputo di Drago: "Produce Flame" (già noto da R3/R4, non corretto).
- Modale HP: "PF massimi prima delle condizioni (**override**)".

#### LOW-7 — Tab Incantesimi: valori dei trucchetti senza etichetta
- Nella card di un trucchetto (es. Prestidigitazione) compaiono "— / 10 ft / — / —" senza etichette (azioni/gittata/bersaglio/durata). Poco leggibile, non bloccante. Screenshot `out\sh-it-390-horatio-10-t5.png`.

### 4) Guerriero da zero a L3 (IT 390x844 e 360x640) — con 2 MEDIUM
Creazione guidata da `c4.mjs` (stirpe Umano/Umano Versatile, background Accolito, classe Guerriero, poi compilazione di tutte le scelte fino a L3): completata a 390 e a 360, 35 talenti, livello 3, **0 errori console**, 0 overflow su tutti i 9 tab (360). Screenshot `out\c4-it-390-fighter-L1/L2/L3.png`, `c4-it-360-fighter-*`.
- **Livello su/giù senza perdite** (`fl.mjs`, 390): L3→L5 (+, +) →L2 (−,−,−) →L5 (+,+,+): feat 35, scelte 21, abilità 17 **invariati** a ogni passo; PF 41/52/63/52/41/30 → 63 coerenti col livello.
- **Salva/ricarica**: nome "Gimli QA" (campo inline), danno −10 (PF 31/41), riposo lungo (PF 31→34, = mod COS +1 × livello 3, corretto), **ricarica pagina**: nome, PF 34, livello 3, 35 talenti identici. "Riposo e recupero": riposo breve/lungo/curare ferite con anteprima ("Verrà ripristinato: Punti ferita 31 → 34 / 41").
- **Incrementi di livello** (L5 aperto a L3, modalità costruttore): 4 caratteristiche selezionabili (Applica abilitato a 4/4) e applicazione OK (slot "4 / 4"), 360x640.
- **Dadi**: il tiro rapido d20 funziona (overlay 3D, ×, "Cancella tutti i tiri"); vedi MEDIUM-2 sul totale.
- **Scatto dopo livello+/toggle** (`pf.mjs`, Horatio L10/L20, click→secondo frame, 390x844): senza throttling **56–87 ms** (livello+/−, toggle situazionale, 22–58 ms per cambio tab) → ok. Con CPU 4× più lenta (telefono medio): livello+/− **270–630 ms** (L10) e 310–740 ms (L20), toggle situazionale **630–690 ms** (long task da 250–380 ms), cambio tab 76–420 ms → superiore a 300 ms. Vedi LOW-8.

#### MEDIUM-1 — Addestramento Armi Avanzate: la scelta del gruppo d'armi non ha opzioni
- Passi: Guerriero creato da zero (script `c4.mjs`), prendere il talento di classe "Addestramento Armi Avanzate" (Guerriero L6), aprire lo slot figlio "ADDESTRAMENTO ARMI AVANZATE — SCELTA".
- Atteso: scelta di un gruppo d'armi (il JSON ha `ChoiceSet config: weaponGroups`) e conseguente `MartialProficiency` per le armi avanzate di quel gruppo.
- Osservato: modale "Addestramento Armi Avanzate" con "**Nessuna opzione disponibile.**" (solo Annulla/Accetta): la scelta non si può completare e la competenza non viene mai concessa. Riprodotto a 390 e a 360 (`awt.mjs`, immagine `out\awt-modal.png`). Non indagata la causa (dati o config `weaponGroups` non mappata); probabilmente non solo mobile.

#### MEDIUM-2 — Dadi: il "TOTALE" di un singolo d20 cambia dopo qualche secondo
- Passi: scheda Guerriero, toggle dadi (icona in header) → d20; osservare "TOTALE" nell'overlay ogni 500 ms (`dice3.mjs`).
- Atteso: un solo valore finale, coerente con la faccia del dado.
- Osservato: un d20 mostra TOTALE 5 per ~3 s e poi 8 (e in un'altra prova 9 poi 12), con timestamp invariato; il valore cambia dopo che era già stato mostrato. Da confermare su un dispositivo reale: il Chromium headless usa WebGL software e potrebbe ritardare l'atterraggio del dado fisico, ma un totale che cambia può trarre in inganno al tavolo. Screenshot `out\dice-390-2.png`, `out\dice2-390-6s.png`.

#### LOW-8 — Scatto con CPU limitata (vedi sopra)
- Con CPU 4× più lenta il livello+/− costa 270–740 ms, il toggle situazionale ~650 ms e ci sono long task da 250–460 ms. Su desktop-class CPU 56–87 ms. Dipende dall'hardware; riferisco i numeri senza giudizio.

#### LOW-9 — Dettagli cosmetici modali
- Titolo modale incrementi: "Incrementi di livello - Livello 5**(**0/4)" (manca lo spazio prima della parentesi).
- Modale "Gestisci punti ferita": la linea gialla del righello attraversa il pulsante "Applica" sottostante; placeholder "Inserisci valore" troncato ("Inserisci val…"). Screenshot `out\fl3-390-hp.png`.
- Campo "Nome" della scheda vuoto senza segnaposto ("Avventuriero sconosciuto" solo nell'header). Screenshot `out\c4-it-390-fighter-L3.png`.
- Titolo del picker a 360: "Talento di classe/stirpe" su 2 righe (h75 vs 38 a 390), a 390 "Talento di archetipo" su 2 righe.

## NON verificato
- "Richiede Livello N" solo con stato sintetico (clone con `featsCount` modificato), solo slot "Talento di archetipo", solo IT 390 (a 360 non rimisurato in R5; verificato in R4-V6).
- EN a 360 (solo la nav), EN per il Guerriero da zero e per i flussi dadi/riposo; flussi 4) solo IT.
- Tatuaggi Arcani solo a 390 IT; scuola del Mago solo a 390 IT.
- Il Guerriero "da zero" è stato compilato con uno script che sceglie le prime opzioni disponibili (non scelte ragionate) e ha riempito anche gli slot di livelli futuri (comportamento del costruttore); non verificato che ogni scelta producesse l'effetto di regole atteso. Le scelte "Conoscenza Aggiuntiva" (testo libero) e "Addestramento Armi Avanzate" (MEDIUM-1) sono rimaste vuote.
- Toggle di livello su dispositivo reale (misure solo in Chromium headless con CPU throttling emulato).
- Chiusura dettagli con gesto swipe/tasto indietro Android (testati ×, Escape/backdrop non ripetuti in R5).
- Desktop: non testato.

## Ambiente
- Preview su porta 5711: avviata da me (`vite preview --outDir ...\dist-final3 --port 5711`), PID 46296, **fermata a fine lavoro** (processo terminato, porta 5711 non risponde più). Nessun commit/stash/reset; unico file scritto nel repo: questo report.
