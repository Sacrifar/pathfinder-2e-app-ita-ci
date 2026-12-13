# QA verifica 3 — DESKTOP 1366x768 e regressioni funzionali (2026-11-08)

Worktree `integrazione-fix`, branch `integrazione/fix-classi` + fix non committati. Dev server :5303, Playwright/Chromium headless, UI IT, un solo browser. Solo report, nessuna modifica al codice. 
Scratchpad script: `C:\Users\sacri\AppData\Local\Temp\claude\8d7acb160b790d36\43ec82f0-f401-4ef3-9360-bb900581b142\scratchpad\qa` (`d1..d3.mjs`, screenshot in `out/`).

## 1. Layout desktop dei modali (personaggi L11)

Dialog 760x614 per tutti. Un solo contenitore scorrevole (`modal-content`, 460 px) in tutti i modali/tab misurati; striscia tab senza overflow orizzontale e nessuna etichetta troncata (`scrollWidth<=clientWidth` su ogni bottone).

| Voce | Esito | Evidenza |
|---|---|---|
| Rogue: tab, un solo scroll, Chiudi | OK | 4 tab (Panoramica, Racket, Attacco furtivo, Talenti), 0 overflow, scroll solo `modal-content`; Chiudi dorato 84x44 nel footer |
| Fighter / Fighter WoL | OK | 4 tab non tagliati, un solo scroll |
| Guardian | OK | 4 tab da 175 px, un solo scroll |
| Swashbuckler: tab non tagliati | OK | "Stile (Schermitore)", "Talenti (2)" interi (screenshot `d_swa11_0.png`). Residuo: `.swashbuckler-tabs` 53/55 px (1 px di scroll verticale, invisibile) |
| Witch: tab non tagliati | OK | 5 tab interi ("Patrono (Tessitore di Fili)"); un solo scroll |
| Gunslinger: tab non tagliati | OK | 3 tab; `.gunslinger-tabs` 53/55 (1 px, trascurabile) |
| Chiudi coerente | OK | Footer dorato "Chiudi" identico in tutti e 6 + ✕ in testata |
| Contrasto badge Rogue/Swash/Gunslinger | OK a vista | badge rossi con testo bianco, badge arancio su tab attivo |
| Contrasto badge tab attivo Witch "(Tessitore di Fili)" | **BUG L** | testo grigio-lilla su pillola lilla (`d_wit11_1.png`): leggibile a fatica |
| Stile tab diverso fra classi | nota | Rogue = sottolineatura con badge rossi, Swash/Gunslinger = riquadri blu, Witch = contorno viola. Probabile scelta di tema, ma non uniforme |
| **Gunslinger tab "Via"**: layout | **BUG M** | vedi N-1 |

## Nuovi bug

- **N-1 (MEDIUM) Gunslinger, tab Via (Drifter L11), desktop**: `.way-details` è una griglia a 3 colonne (`repeat(auto-fit,minmax(200px,1fr))`, [gunslinger-modal.css:96](src/styles/gunslinger-modal.css:96)) che contiene anche il titolo "Dettagli Via" (h2 `.section-title`, alto 511 px), la descrizione e il box Deedi: colonne strette, titolo a metà di un vuoto di ~500 px, contenuto totale 2744 px (3 volte le altre tab) e grandi vuoti. Passi: Pistolero Drifter L11 → clic sulla classe → tab Via → scorri. Screenshot `out/d_gundrift11_1.png`, `d_gv_500.png`. Regola `.way-details` non toccata dal diff (preesistente), ma visibile a 1366.
- **N-2 (LOW)** Rogue Panoramica Avenger: chip abilità "Intimidire," con virgola finale dentro il chip.

## 2. Funzionalità di classe (L11, 1366x768, UI IT)

| Voce | Esito | Evidenza |
|---|---|---|
| Rogue Avenger: Dedizione nello slot L2 bloccato | OK | Piano LIVELLO 2: `TALENTO DI CLASSE 🔒 Dedizione del Vendicatore`; slot L4 resta "Non selezionato" |
| Rogue Avenger: Attacco furtivo | OK | Tab "Attacco furtivo (3d6)"; spunta "+3d6 Attacco Furtivo" e "Specializzazione critica (bersaglio impreparato)" nei modificatori del tiro |
| Rogue Thief: Braccio Forte | OK | Presente nel piano (L2) |
| Rogue Mastermind: Magia Minore | OK | Slot figli "MAGIA MINORE — TRADIZIONE MAGICA / TRUCCHETTO 1 / TRUCCHETTO 2" nel piano |
| Fighter: Parata del Duello (Dueling Parry) | OK | In tab Talenti ("Parata del Duello (2)") |
| Fighter: Guerriero della Leggenda | OK con dubbio | Tab Flessibilità/Panoramica: "maledetto contro tagliente", "Subito danno maledetto: Condannato 2" (vedi N-4) |
| Fighter: Gruppo di maestria con le armi | OK | "Spade" mostrato |
| Guardian: tab Egida / Sempre Pronto / Spinta Punitiva | OK | Egida: "Sempre Pronto" con spunta reazione di iniziativa, "Spinta Punitiva: riuscita 4, critico 8", Armatura del Guardiano "Resistenza 6 ai danni fisici" |
| Guardian: CA con Armatura Completa a L11 = 33 | OK | Difesa → Equipaggia armatura → Armatura Completa → Regala: CA 28 → **33** |
| Guardian: Alza lo Scudo | OK | Con Scudo d'Acciaio: CA 33 → **35** ("Scudo alzato (+2 CA)"), pulsante diventa "Abbassa lo Scudo" |
| Gunslinger Drifter: Via/Deed | OK | Deed elencati con nomi italiani ("Colpo di Ricarica", "Nella Mischia", "Finire il Lavoro") |
| Gunslinger Pistolero: scelta abilità | OK | "Scegli Inganno o Intimidire…" con due opzioni |
| Gunslinger Spellshot | OK | Via dello Spellshot presente in "Tutte le Vie"; nessuna riga errata vista |
| Witch: patroni | OK | Griglia patroni con tradizione/rarità, Tessitore di Fili evidenziato con bordo |
| Witch: lezioni evidenziate | non riprovato in questa sessione (già OK nel report qa-verifica-fix) |
| Swashbuckler: stili | OK | Tab Stile: Schermitore con abilità + azioni Bravado italiane, elenco di tutti gli stili |
| Swashbuckler: Panache toggle | OK | Toggle "Panache spento/ATTIVO" nel pannello Effetti situazionali; Velocità 35 → 45 ft con Panache |
| Swashbuckler: Simula Guadagno Panache aggiorna il modale | OK | Clic "Fintare": "✗ Non Hai Panache" → "✓ Hai Panache! / Fonte: Fintare / Usa Finalizzatore (Perdi Panache)"; tab con ✓; pannello situazionale "Panache ATTIVO (1)" e modificatore "+4d6 -4 Colpo Preciso (Finalizzatore)" sul Pugno |

## 3. Builder-mode, riposo, equipaggiamento, console

| Voce | Esito | Evidenza |
|---|---|---|
| Livello L11→1→11 Rogue Avenger | OK | Pulsanti − / + del piano: testo della scheda identico prima/dopo (nessuna riga persa/nuova), Dedizione del Vendicatore ancora 🔒 |
| Livello L11→1→11 Rogue Thief (Braccio Forte) | OK | idem |
| Livello L11→1→11 Fighter WoL | OK | Guerriero della Leggenda e gruppo armi conservati |
| Livello L11→1→11 Witch (Tessitore di Fili) | OK | Patrono, Lezione di Base, Marionetta del Patrono conservati |
| Livello L11→1→11 Guardian | OK | Spinta Punitiva conservata |
| Riposo: modale breve/lungo | OK | Breve: "Curare ferite" (Medicina) con Applica/Annulla; Lungo: "Punti ferita 129 → 129 / 129", "Esegui Riposo Lungo (8 ore)"; il modale si chiude |
| Riposo lungo azzera Panache | **BUG L** | Swashbuckler con Panache ATTIVO: dopo Riposo lungo resta "Panache ATTIVO" (vedi N-5) |
| Aggiungere arma (Spada Bastarda a Fighter) | OK | Compare con attacco +19/+14/+9 e danni 1d8+6 tagliente |
| Rimuovere arma | OK | Cestino sulla scheda arma: scompare subito, nessun modale |
| Equipaggiare armatura (Guardian) | OK | CA 28 → 33; scudo → alzabile (+2) |
| Console | OK | 0 errori (console.error / pageerror) in tutte le sessioni: layout 7 classi, funzionalità, livello su/giù, riposo, equipaggiamento |

## Nuovi bug / osservazioni (da gravità)

Nessun HIGH. Nessuna regressione funzionale rispetto ai controlli.

- **N-1 (MEDIUM)** Gunslinger tab Via, desktop: layout rotto (vedi sopra).
- **N-3 (LOW)** Fighter Guerriero della Leggenda L11: la sezione Effetti situazionali mostra "Condannato spento — Modificatore +0 Senza tipo – Polearm Weapon Group Damage, Spear Weapon Group Damage (Dedizione del Guerriero Leggendario)": identificatori Foundry in inglese e valore +0 (toggle che non produce effetto visibile). Passi: Guerriero L11 con Guerriero della Leggenda → scheda → Effetti situazionali.
- **N-4 (LOW)** Fighter WoL: testo "Guerriero della Leggenda: maledetto contro tagliente" / "Subito danno maledetto: Condannato 2" poco comprensibile (traduzione grezza di una scelta di tipo di danno / doomed).
- **N-5 (LOW)** Riposo lungo non termina Panache (Swashbuckler: resta ATTIVO e la Velocità resta +10 ft). Il testo del riposo dice che "gli effetti temporanei terminano".
- **N-6 (LOW)** Swashbuckler situazionale: "+2 Circostanza – Tutte le abilità (Stylish Combatant: Oggetto con tratto: Bravado, In un incontro di combattimento, Brio Continuo)": predicato misto (parte in inglese-grezzo "Oggetto con tratto"), poco leggibile. Etichetta "Modificatore +20 Stato – Velocità" mostrata sia quando Panache è spento (velocità reale +10) sia attivo: coerente col test ma poco chiara.
- **N-7 (LOW)** Tasto "×" per rimuovere il chip effetto (es. "Osservatore del Campo di Battaglia") è 11x16 px, piccolo da cliccare; stesso titolo "Rimuovi" del cestino armi (due `title="Rimuovi"` nella stessa scheda).
- **N-2 (LOW)** vedi sopra (virgola nel chip Rogue). Contrasto badge Witch attivo (sopra).
- Già noti e non risolti, ancora visibili: Avenger mostra "ATTACCO A SORPRESA" nel piano L1 e in "Caratteristiche della classe" nonostante il testo dica che non lo ottiene (G2-L4b/qa-verifica-fix).

## NON provato

- Witch: lezioni evidenziate e tutti i malefici (già verificato nel report qa-verifica-fix), selezione di una Lezione dal piano.
- Rogue: scelta Minor Magic dalla UI (solo presenza degli slot), Strong Arm solo presenza nel piano; Surprise Attack, Sneak Attack con tiro dadi.
- Fighter: Weapon Mastery oltre la presenza del gruppo "Spade"; effetto di Dueling Parry sulla CA.
- Gunslinger Spellshot: nessuna interazione con le munizioni; Drifter solo lettura.
- Swashbuckler: Finalizzatore eseguito (solo comparsa del bottone e del modificatore).
- Guardian: Ever Ready solo letto (spunta presente), Punishing Shove non tirato.
- Riposo breve eseguito con tiro Medicina (nessun dado/WebGL), cambio livello su altre classi, EN, mobile, export/import, scheda "9 tab": rilevate 9 voci (Armi, Difesa, Equipaggiamento, Risorse, Rituali, Dettagli, Talenti, Azioni, Note) ma solo Armi/Difesa/Equipaggiamento/Risorse aperte.
- Un baseline pre-fix per confrontare i layout.
