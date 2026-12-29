# QA di verifica dei fix (2026-11-08)

Base: worktree `integrazione-fix`, branch `integrazione/fix-classi` @ e6020ae7 + fix non committati. Dev server su :5201, Playwright + Chromium, UI IT, un solo browser alla volta, nessun dado/WebGL. Nessuna modifica al codice. **Console: 0 errori** in tutte le sessioni (desktop 1366x768 e mobile 375x812 touch/UA Android).
Scratchpad con gli script: `C:\Users\sacri\AppData\Local\Temp\claude\8d7acb160b790d36\ab09e09b-259c-497e-b7dc-fb723daf0d15\scratchpad\qa` (`v1..v10.mjs` desktop, `m1.mjs`/`m2.mjs` mobile, screenshot in `out/`).

## Esito per bug

| # | Bug (report giri 2/3) | Esito | Evidenza |
|---|---|---|---|
| G2-M1 | Rogue Avenger: Dedizione nello slot di classe L2 | **RISOLTO** | Ladro L5 → Specializzazione → Vendicatore → Accetta. Piano LIVELLO 2: `TALENTO DI CLASSE 🔒 Dedizione del Vendicatore`, nessun "talento libero" extra; slot di classe L4 resta libero (Non selezionato). |
| G2-M2 | Slug grezzi nei talenti Gunslinger/Swashbuckler | **RISOLTO** | Tab Talenti Gunslinger: "A Terra!", "Ricarica Azzardata"; Swashbuckler: "Estro Disarmante", "Provocare". |
| G2-M3 | Azioni Bravado come slug (Swashbuckler) | **RISOLTO** | Panoramica/Stile/Panache: "Creare un Diversivo", "Fintare", "Rotolare Attraverso", "Colpo Preciso". |
| G3-M1 | Tab modali in colonna (230-260 px) | **RISOLTO** | Mobile: striscia unica scorrevole di 45-54 px in tutti e 6 i modali (Rogue 45, Fighter 45, Witch 46, Guardian 46, Gunslinger 54, Swashbuckler 54), stesso stile. |
| G3-M2 | Doppio scroll / contenuto tagliato / vuoto | **RISOLTO** | Mobile: un solo contenitore scorrevole (`modal-content`, top 73, h 670 = fino al footer) in Rogue, Fighter, Witch, Guardian, Gunslinger, Swashbuckler; nessun `max-height` fisso interno. Unica eccezione: Witch tab Patrono ha `patrons-grid` scorrevole (h 500, contenuto 5005) al posto di `modal-content` (resta un solo scroll, ~60 px sotto la griglia). Gunslinger/Swashbuckler: la striscia tab ha 1 px di overflow verticale (53/52), trascurabile. |
| G3-M3 | Panache "Simula guadagno": stato non aggiornato; slug; contrasto | **RISOLTO** | Tap "Fintare": "✗ Non Hai Panache" → "✓ Hai Panache!" + pulsante "Usa Finalizzatore (Perdi Panache)" nel modale. Pulsanti: testo bianco su #34495e (azioni) / #3498db, 44 px di altezza. |
| G3-L1 | Caselle di spunta schiacciate | **RISOLTO** | Toggle situazionali Panache: input 22x22, riga 44 px (prima 24 px); Ever Ready Guardian 22x22. |
| G3-L2 | Pulsante Chiudi incoerente | **RISOLTO** | Tutti i 6 modali: 90x44, stesso stile dorato (come Guardian). |
| G3-L3 | Etichette tab tagliate / maiuscole / contrasto | **PARZIALE** | "(Via del Vagabondo)" e "Tessitore di Fili" ora con maiuscole corrette. Le etichette restano troncate nella striscia scorrevole sia a mobile sia a **desktop** (vedi nuovo L-N1). Contrasto tab Witch attivo non rimisurato. |
| G3-L4 | "Fencer" in testata/piano | **NON RISOLTO** | Card piano "STILE — SCELTA: Fencer" ancora in inglese (Swa11, desktop). Il modale dice "Schermitore". |
| G3-L5/L6 | Provoca Bersaglio fuori allineamento; Egida tagliata | non riverificato | (L5 non misurato; L6 solo scroll normale.) |
| G3-Witch | Lezione scelta evidenziata | **RISOLTO** | Modale Lezioni dopo aver scelto "Lezione dei Sogni" dal piano: `lesson-item--learned` con sfondo oro rgba(212,175,55,.14) e bordo oro; le altre lezioni sfondo viola chiaro. Tab Lezioni "(1)", Malefici "(3)". Lista del piano ora in italiano ("Lezione della Calamità", "…dei Sogni"…). |
| G3-Witch i18n | Nomi lezione/maleficio coerenti | **RISOLTO (da codice+UI)** | Descrizioni lezione usano ora gli stessi nomi dei malefici (diff `witchLessons.ts`: Maledizione Vacillante, Protezione del Sangue, Ombra Malvagia, Impulso Vitale, Soffiare Fuoco, Macerie Martellanti…). In UI verificata solo Lezione dei Sogni ↔ "Velo dei Sogni". |
| G3-Guardian CA | CA L11 Armatura Completa = 33 | **RISOLTO** | Guardiano L11 FOR 18 DES 16, Armatura Completa aggiunta ("Regala") e equipaggiata dalla UI: CA **33** (senza armatura 28 = 10+11+4+3). Nota: un PG creato da codice con solo `equippedArmor` (senza `armorClass.acBonus/dexCap`) mostra 30: artefatto del mio metodo di creazione, non della UI. |
| G2-L4 (Rogue slug abilità) | "thievery/intimidation" | **RISOLTO** | Avenger: "Abilità: Intimidire, Religione". |
| G2-L4b | Rogue: riga "Sneak Attack [2d6 precision damage]…" e "Caratteristiche della classe" (Sneak Attack, Surprise Attack, Rogue's Racket, Deny Advantage, Weapon Tricks) | **NON RISOLTO** | Ancora in inglese nel modale Avenger L5 (Panoramica e tab Talenti; "Tutti i Feat Rogue" ancora misto). |
| G2-L5 | Fighter chip Battlefield Surveyor | **PARZIALE** | Il titolo del chip ora è "Osservatore del Campo di Battaglia", ma la riga sorgente sotto mostra ancora `classFeature:Battlefield Surveyor` (div `.effect-source`, visibile). |
| G2-L5b | Fighter "adoptare" | **RISOLTO** | Mobile Fighter L11: "adottare". |
| G2-L5c | "Double Slice Second" (effetto situazionale) | **NON RISOLTO** | Visibile nella sezione effetti del Fighter L11. |
| G2-L6 | "Precisione del Sperone" | **NON RISOLTO** | Modale Gunslinger (Drifter L5) tab Panoramica: "Precisione del Sperone". |
| G2-L7 | Swashbuckler "Finalere/Finalizatore" | **RISOLTO** | Solo "Finalizzatore", "Finalizzatore Sicuro/Esemplare". |
| G2-L7b | Effetto Panache "+2 Circostanza – *" | **NON RISOLTO** | Ancora "+2 Circostanza – *  (Stylish Combatant: Oggetto con tratto: Bravado, Encounter, Continuous Flair)" nei modificatori. |
| G2-L8 | Guardian "Spintone/Spinta Punitiva" | **RISOLTO** | Modale e piano: "Spinta Punitiva". |

## Nuovi bug / regressioni

Nessun HIGH. Nessuna regressione funzionale.

- **L-N1 (LOW, da confermare se regressione)**: a desktop 1366x768 il modale Swashbuckler (500 px di larghezza) mostra la striscia tab con etichette tagliate ("Panoramic", "(Schermi", "Talenti (2"): la striscia è ora scorrevole (stile mobile applicato anche a desktop). Non ho un baseline pre-fix per confrontare; il modale Witch/Guardian desktop non screenshottati. Passi: Spadaccino Fencer L11 → clic sulla classe → 1366x768.
- **L-N2 (LOW)**: `patrons-grid` del Witch (mobile) usa uno scroll proprio (h 500) invece di `modal-content`; ~60 px non usati sotto la griglia.

## Regressioni controllate

- **Console**: 0 errori (desktop + mobile, tutte le classi).
- **Scroll orizzontale mobile 375x812**: `scrollWidth == clientWidth == 375` per Rogue, Fighter, Witch, Guardian, Gunslinger, Swashbuckler (scheda con modale aperto).
- **Rogue a mobile (mai aperto a mano prima)**: Avenger L5, tab Panoramica/Racket/Talenti/(4º): striscia tab 52 px scorrevole, un solo scroll (modal-content 670, contenuto 766-1590), Chiudi dorato 90x44, "×" 44x44, niente overflow. Screenshot `out/m1_rogav5_0.png`.
- **Desktop 1366x768**: modali aperti per Gunslinger, Swashbuckler, Witch, Guardian, Fighter, Rogue senza errori; layout modale 500x614, un solo scroll (`modal-content`). Pulsante Chiudi dorato.
- **Builder-mode (livello giù/su)**: Rogue Avenger L11→5→11 e Witch L5→1→5: talenti (incl. `avenger-dedication@2:class`, `basic-lesson`), specializzazione e scelte identici prima/dopo; PF 107→53→107 e 43→15→43.

## NON provato

- Tab Guardian/Gunslinger/Swashbuckler/Fighter/Witch mobile: solo prime/ultime schermate viste; contrasto del tab Patrono Witch attivo, "Provoca Bersaglio" allineamento (G3-L5) e tutte le altre lezioni/malefici in UI.
- UI in inglese, landscape/tablet, orientamento, gesti su dispositivo reale, export/import, dadi/WebGL.
- Baseline pre-fix per confronto desktop (L-N1) e per le altre classi non toccate.
- Altre voci LOW dei report non riverificate: Gunslinger deed non tradotti, "Tessitore Di Fili" altrove, filtri arma "simple/martial", "Mente"/"Mente Criminale", Surprise Attack nell'elenco Avenger (compare ancora in "Caratteristiche della classe").
