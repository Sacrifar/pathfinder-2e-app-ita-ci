# QA residui (2026-11-08)

Base: worktree `integrazione-fix`, branch `integrazione/fix-classi` @ e6020ae7 + 49 file di fix non committati. Dev server dedicato su :5301, Playwright + Chromium, UI IT, un solo browser alla volta, nessun dado/WebGL. Nessuna modifica al codice. Viewport: 375x812 e 360x740 (touch, UA Android), desktop 1366x768.
Scratchpad con gli script: `C:\Users\sacri\AppData\Local\Temp\claude\8d7acb160b790d36\4d587a1a-7c1c-4a59-9c08-4209bc717978\scratchpad\qa` (`s1/s3/s4/s5` testi, `m1` audit mobile, `m3` misure modale, `m5-m9` verifiche mirate; output in `out/`).
Fonti dei bug: `qa-verifica-fix.md`, `qa-mobile-mirato.md`, `qa-browser-classi-2.md`, `qa-browser-classi-3.md`.

## Regressioni controllate
- **Console: 0 errori** in tutte le sessioni (desktop, 375, 360).
- **Overflow orizzontale**: nessuno (scrollWidth == clientWidth) in nessun tab scheda e nessun tab modale, 375 e 360, sei classi.
- **Builder-mode via UI (− / + livello)**: Rogue Avenger L11→1→11 (`assurance`, `avenger-dedication@2:class`, spec `racket_avenger` identici; PF 107→17→107) e Witch L5→1→5 (`basic-lesson`, `cackle`, spec Spinner of Threads identici; PF 43→15→43). Nessuna regressione.
- Modali: un solo scroll (`modal-content`), Chiudi 90x44 su tutte le classi, tab 44 px (Gunslinger/Swashbuckler 54), nessun modale bloccato.
- Nessuna regressione funzionale trovata. Limite: il test "Dedizione nello slot di classe L2" è verificato dallo stato salvato (`avenger-dedication@2:class`), non rileggendo il piano a schermo (già visto nel giro precedente).

## Tabella bug → esito

| Fonte / bug | Esito | Evidenza |
|---|---|---|
| G2-M1 Avenger Dedication slot L2 | RISOLTO (da stato) | `avenger-dedication@2:class`, nessun talento libero extra; invariante builder ok |
| G2-M2 slug talenti Gunslinger/Swashbuckler | RISOLTO | tab Talenti dei modali senza slug (audit slug mobile vuoto) |
| G2-M3 / G3 slug azioni Bravado | RISOLTO | "Rotolare Attraverso", "Creare un Diversivo", "Fintare" (screenshot 375) |
| G3-M1 tab in colonna | RISOLTO | striscia 44-54 px, tutti e 6 i modali, 375 e 360 |
| G3-M2 doppio scroll/tagli | RISOLTO | unico scroller `modal-content` 670; Witch Patrono non ha più `patrons-grid` scorrevole (era L-N2: RISOLTO) |
| G3-M3 Panache stato/slug/contrasto | RISOLTO | stato modale + pulsanti IT con testo bianco (screenshot) |
| G3-L1 caselle schiacciate | RISOLTO | input 22x22, label 44 px (toggle Attacco furtivo: 141x44; mobile-M2: RISOLTO) |
| G3-L2 Chiudi incoerente | RISOLTO | 90x44 su tutte, dorato |
| G3-L3 etichette tab tagliate | NON RISOLTO (preesistente) | desktop 1366: Swashbuckler 4 tab = 574 px in modale 500 → striscia scorrevole, "Panoramic/(Schermi" tagliati al bordo; a mobile scorre (ok). Maiuscole "Via del Vagabondo", "Tessitore di Fili" RISOLTE |
| G3-L4 "Fencer" in testata/piano | RISOLTO | piano "STILE — SCELTA: Schermitore"; testata "Spadaccino (Schermitore)"; selettore Stile in IT (Ballerino di Battaglia, Fanfarone, Schermitore, Ginnasta, Furfante, Arguzia) |
| G3-L5 Provoca Bersaglio | RISOLTO | pulsante a tutta larghezza sotto i campi (screenshot 375) |
| G3-L6 Egida tagliata | RISOLTO | card "Richiede armatura media o pesante" una sola volta, nessun taglio |
| G3-Witch lezione evidenziata / nomi | RISOLTO | selettore lezione in IT (Calamità, Sogni, Elementi, Vita, Protezione, Vendetta); nomi lezione = malefici |
| G3-Guardian CA 33 | RISOLTO | già verificato; qui CA 30 solo per PG creato da codice (artefatto metodo) |
| G2-L4/L4b Rogue EN/slug | RISOLTO | modale: "Attacco Furtivo [2d6 danni di precisione]…", "Racket del Ladro", "Negare il Vantaggio", "Trucchi con le Armi", "Tutti i talenti del Ladro"; Surprise Attack assente per Avenger; "Mente Criminale" coerente tra titolo e lista |
| G2-L5 Fighter chip classFeature | RISOLTO | "Osservatore del Campo di Battaglia", nessun `classFeature:` |
| G2-L5b/c "adoptare", "Double Slice Second" | RISOLTO | "Secondo attacco di Doppio Taglio"; "adottare" |
| G2-L5 "Ultimate Flexibility" in testo IT | RISOLTO | "Flessibilità Suprema" (tab Flessibilità, IT) |
| G2-L5 "Bomb" in Weapon Mastery | NON VERIFICATO | selettore non aperto |
| G2-L6 "Precisione del Sperone" | RISOLTO | assente in UI e nel codice |
| G2-L6 deed non tradotti | PARZIALE | nomi IT quasi tutti ok (Nella Mischia, Dieci Passi, Far Scattare la Trappola…); resta "Finish the Job" (deed avanzato Drifter, modale Gunslinger). Prefisso "Deed" volutamente lasciato |
| G2-L6 Spellshot Dedication "TRAINED SKILL (ARCANA IS ALREADY…)" | NON RISOLTO (da codice) | `src/utils/featChoiceParsing.ts:396` prompt ancora inglese; non riaperto in UI |
| G2-L7 refusi Finalizzatore, "prowess", descrizione Panache EN | RISOLTO | solo "Finalizzatore"; Ginnasta senza "prowess"; descrizioni Panache in IT |
| G2-L7 "+2 Circostanza – *" | RISOLTO | "+2 Circostanza – Tutte le abilità" |
| G2-L7 "+5 Stato – Velocità" vs delta reale | NON RISOLTO | Swashbuckler Fencer L11, Panache attivo: Velocità 35→45 ft (+10), etichetta "Modificatore +5 Stato – Velocità (Stylish Combatant)" |
| G2-L8 Guardian Spintone/Spinta Punitiva | RISOLTO | solo "Spinta Punitiva" |
| G2-L8 Intercept "vedi il testo dell'azione" | NON RISOLTO | modale Egida: "…subisci tu il danno al suo posto (vedi il testo dell'azione)" (`i18n/it.ts:2365`) |
| G2-L8 riposo lungo "Slot incantesimo: Tutti…" | RISOLTO | Rogue L5: la tab Riposo lungo non elenca più slot/PC |
| G2-L9 Witch "Tessitore Di" / lezioni EN | RISOLTO | "Tessitore di Fili"; lista lezioni IT |
| G2-L10 filtri/categorie arma EN | PARZIALE | elenco armi: Semplice/Marziale/Avanzata (IT). Dettaglio arma "Categoria simple / Gruppo knife": non riaperto |
| Mobile 1 Witch tab Talenti sovrapposto | RISOLTO | card con titolo sopra, descrizione sotto (screenshot 375) |
| Mobile 2 toggle arma 17 px | RISOLTO | label 141x44, input 22x22 |
| Mobile 3 Witch sotto-tab Incantesimi | RISOLTO | "Incantesimi di focalizzazione" 252x44 su una riga, striscia ok |
| Mobile 4 etichette Malefici oltre la card | RISOLTO | "(Nessun costo in Punti Concentrazione)" va a capo dentro la card |
| Mobile 5 contrasto | PARZIALE | sottotitoli modale ok; restano valori bassi (vedi lista B) |
| Mobile 6 target <44 px | PARZIALE | pulsanti abilità e `summary` ora ≥44; restano `quantity-btn` − / + 40x40 (Equipaggiamento) |
| Mobile 7 EN: Swashbuckler stile, Rogue, Fighter, Profilo "Common" | RISOLTO | "Comune"; categorie arma IT |
| Mobile 7 "Fisico3 Guardian's Armor" | PARZIALE | ora "Fisico 6 – Armatura del Guardiano" (IT) ma `resistance-type` e `resistance-value` a contatto (0 px di gap: "Fisico6") |
| Mobile 7 nomi talenti Guardian incoerenti | NON RISOLTO | piano: "Provocazione Schermante", "Soccorso di Rappresaglia"; modale Talenti: "Provocazione con Scudo", "Salvataggio Reattivo" (`guardianSimpleFeats.ts:520,536`) |
| Mobile 8 header troncato "…" | NON RISOLTO (accettato) | `H1` "Gun5 – Pistolero (Via del Vagabondo)" in clip, 375; nome lungo |
| Mobile 9 card Armatura Guardiano duplicata | RISOLTO | una sola riga |
| Mobile 9 Swashbuckler info Panache senza elenco | RISOLTO | elenco puntato |
| Mobile 9 Profilo "+ Seleziona" sporge / "Seleziona divinità" senza padding | NON RISOLTO | 375: pulsante 21-370 px, card 13-362 → sporge di 8 px a destra; etichetta "Seleziona divinità" fuori dal padding della card (screenshot) |
| Mobile 9 Riposo breve "Ricentrarsi / Punti concentrazione 0/0" per classi senza focus | NON RISOLTO (LOW) | Rogue Thief L5, Riposo → tab Riposo breve |
| Mobile 9 righe competenza centrate/ragged | NON VERIFICATO | |
| Mobile 10 Witch palette chiara | RISOLTO | modale scuro come gli altri |
| Desktop 3: "+0 Specializzazione critica … (Off Guard)" | PARZIALE | "+0" rimosso; resta "(Off Guard)" in inglese |
| Desktop 3: "Tratto oggetto: Divino" | PARZIALE | ora "Oggetto con tratto: Divino"; Swashbuckler: "Oggetto con tratto: Bravado, Encounter, Continuous Flair" (tratti EN) |
| Rogue L4b "Hai 1 talenti" | NON RISOLTO (LOW) | modale Rogue tab Talenti: "Hai 1 talenti del Ladro" (`RogueModal.tsx:531`, manca il singolare) |
| Esc non chiude il modale | NON VERIFICATO | |
| Gunslinger "Concealable" (tratto arma) | NON VERIFICATO | |

## Lista A — stringhe / i18n ancora da correggere (blocchi da max 8)

**A1 — Gunslinger / Rogue / Swashbuckler (testi)**
1. Deed avanzato Drifter "Finish the Job" → nome IT (es. "Finire il Lavoro", coerente con gli altri deed) — `src/utils/gunslingerWay.ts` (+ `translations.ts` se serve).
2. Prompt Spellshot Dedication "Trained skill (Arcana is already trained by your way)" → IT — `src/utils/featChoiceParsing.ts:396` (usare `t()`/stringa IT come le altre scelte; controllare anche la card del piano "DEDIZIONE DEL COLPO MAGICO").
3. Rogue "Specializzazione critica (bersaglio impreparato) [Solo sul colpo critico] (Off Guard)" → "(Impreparato)" — `src/utils/rogueSneakAttack.ts` (~291-310) / `rogueSimpleFeats.ts`.
4. Rogue modale tab Talenti: "Hai 1 talenti del Ladro" → singolare/plurale ("Hai 1 talento del Ladro") — `src/components/desktop/RogueModal.tsx:531`.
5. Swashbuckler sorgente effetto "(Stylish Combatant: Oggetto con tratto: Bravado, Encounter, Continuous Flair)" → tratti e nome in IT (Bravado, Incontro, Eleganza Continua o simile coerente con `translations.ts`) — `src/utils/selectorLabel.ts` / `buffDisplayName.ts`.
6. Etichetta "+5 Stato – Velocità (Stylish Combatant)" non corrisponde al delta reale (+10, 35→45 ft a L11): allineare etichetta e valore — `src/utils/swashbucklerSimpleFeats.ts` / `swashbucklerPanache.ts`.

**A2 — Guardian / Fighter / Profilo**
1. Nomi talenti Guardian incoerenti: scegliere un solo nome per Shielding Taunt e Retaliating Rescue e usarlo in modale e piano. Attuale: modale "Provocazione con Scudo" / "Salvataggio Reattivo"; piano "Provocazione Schermante" / "Soccorso di Rappresaglia". File: `src/utils/guardianSimpleFeats.ts:520,536` (o la mappa del piano in `src/data/translations.ts`).
2. Modale Egida: "…subisci tu il danno al suo posto (vedi il testo dell'azione)" → togliere il rimando oppure "vedi l'azione Intercetta l'Attacco" — `src/i18n/it.ts:2365`.
3. Riposo breve per classi senza riserva di concentrazione: nascondere "Ricentrarsi / Punti concentrazione 0/0" — `src/components/desktop/RestModal.tsx`.
4. Da verificare ancora (non provato): opzione "Bomb" nel selettore Weapon Mastery (Fighter); dettaglio arma "Categoria simple / Gruppo knife"; tratto "Concealable".

## Lista B — layout / CSS ancora da correggere (blocchi da max 8)

**B1 — Mobile sheet**
1. Profilo (375, anche 360): bottone "+ Seleziona" della divinità 21-370 px dentro card 13-362 (sporge di 8 px a destra, spostato a sinistra) e etichetta "Seleziona divinità" fuori dal padding della card. Atteso: bottone `width:100%` dentro il padding della card (entro 13-362), etichetta con lo stesso padding laterale. File: `src/styles/mobile-character-sheet.css` (blocco Profilo/biografia) o il componente profilo in `MobileCharacterSheet.tsx`.
2. Equipaggiamento: `.quantity-btn` − / + 40x40 → ≥44x44 (touch) — `src/styles/mobile-character-sheet.css` / `desktop.css`.
3. Difesa → Resistenze: `.resistance-type` e `.resistance-value` a contatto (0 px) → margine/gap ~4-6 px ("Fisico 6") — `src/styles/desktop.css` (`.resistance-item`).
4. Header scheda: H1 "Gun5 – Pistolero (Via del Vagabondo)" troncato con "…" a 375: accettato; opzionale ridurre il font o andare a capo.

**B2 — Contrasto (modali di classe, 375; valori misurati)**
1. Badge nei tab attivi arancioni Gunslinger: "(Via del Vagabondo)" 1.8:1, "(0)" 1.8:1 (13.6 px); tab non attivo Gunslinger "📊 Panoramica" 3.6:1 — `src/styles/gunslinger-modal.css` (`.gunslinger-tab .badge`, `.gunslinger-tab.active`). Atteso ≥4.5:1 (testo scuro sul badge o sfondo più scuro).
2. Gunslinger "Via del Pistolero" titolo 2.2:1 (20 px), "Dettagli Via" 4.2:1, "Acrobazia" 4.2:1, "Deed: Dieci Passi" 2.7:1 (10 px) — stesso file, colori testo/sfondo della card Deedi.
3. Fighter: badge "(0/1)" e "(+2)" 2.8:1 (11 px) e emoji ⚔️ 3.7:1 — `src/styles/fighter-modal.css` (`.fighter-tab .badge`).
4. Swashbuckler: badge "(Schermitore)" e "(0)" 4.0:1 (13.6 px) — `src/styles/swashbuckler-modal.css`.

**B3 — Desktop (basso, preesistente)**
1. Swashbuckler modale 500 px: striscia tab = 574 px, etichette tagliate al bordo ("Panoramic", "(Schermi"); Witch ha 5 tab (467 px) e va a capo/scorre. Atteso: etichette brevi o tab che vanno a capo (flex-wrap) a desktop — `src/styles/swashbuckler-modal.css`, `witch-modal.css`.
2. Modale desktop 1366x768: area di scroll 460 px di altezza utile; nessuna anomalia, solo nota.

## NON provato
- Gesti su dispositivo reale, landscape/tablet (non esiste layout tablet), UI in inglese, export/import, dadi/WebGL.
- Tasto Esc sui modali; righe di competenza (Semplice/Marziale…) allineamento a mobile; selettore "Bomb"; dettaglio arma; "Concealable".
- Effetto reale della Spellshot Dedication scelta via UI (solo lettura del codice).
- Plan UI di Avenger L2 riletto a schermo in questo giro (verificato solo da stato salvato).
