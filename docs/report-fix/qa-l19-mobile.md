# QA mobile fase Controlli L1-L9

- Sessione: qa-l19-mobile (analisi, nessun fix). Branch `test/controlli-audit` (HEAD all'avvio `f0d4e2c5`).
- Dev server: porta **5194** (`vite --strictPort`, fermato a fine lavoro: vedi in fondo).
- Viewport: 375×812 touch (Chromium Playwright 1.64.1, profilo persistente `m1`), lingua IT.
- Fixture: `A-guerriero-hardlight-buckler-L6.json` (Guerriero L6, PF 68/68) per P1, P2, P5; altri PG indicati per percorso.
- Screenshot in `<scratchpad>/work/shots/` (fuori dal repo): `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\abe0d836-1a51-49ab-9368-6309dacdc421\scratchpad\work\shots\`.

### P1 — Card "Morto" (tab Difesa)
- Esito: OK
- Passi: 1) seminato il Guerriero A, tab DIFESA, "Aggiungi condizione" → Morente 1; 2) "+" tre volte (1→2→3→4); 3) azzerate le condizioni, Condannato 4 da solo; 4) azzerate, Morente 3 da solo.
- Atteso / osservato: Morente 1-3: nessuna card Morto (confermato a 1, 2, 3) / a Morente 4 compare in testa la card `death-signal` rossa "MORTO" con nota "Morente ha raggiunto il valore a cui si muore (o Condannato lo raggiunge). Non viene cancellato nulla: puoi ancora curare o modificare il personaggio a mano." su 3 righe, interamente leggibile (scrollWidth = clientWidth = 347, nessun overflow). Condannato 4 da solo: compare la stessa card, sopra la scheda "Condannato 4". Morente 3 da solo: assente (la scheda Morente mostra "muori a morente 4"; Privo di Sensi/Accecato/Impreparato/Prono concessi come da regole).
- Screenshot: shots/p1-morto-morente4.png, shots/p1-morto-condannato4.png, shots/p1-morente3.png
- File sospetto: n.d.
- Gravità: —

### P2 — Risveglio da Privo di sensi
- Esito: OK (con una nota sui PF massimi)
- Passi: 1) Guerriero A seminato con PF 12 e 5 PF temporanei, "Aggiungi condizione" → Privo di Sensi (compaiono Accecato/Impreparato/Prono concessi); 2) PF → gestore PF → "PF personalizzati" -3 → Applica; 3) caso a parte: PF 12, cura +56 fino a 68/68; 4) caso a parte: PF già 68/68 con Privo di Sensi, cura +5; 5) PF 30/68 con Privo di Sensi, Riposo e recupero → Riposo lungo → "Esegui Riposo Lungo (8 ore)".
- Atteso / osservato: danno 3: Privo di Sensi sparisce e restano solo Prono (+ Impreparato da Prono) come da regola; PF 12, temporanei 5→2 (OK). Cura a PF massimi: 12→68, Privo di Sensi sparisce. Cura +5 a PF già al massimo: sparisce comunque (l'evento "guarigione" basta). Riposo lungo da 30/68: PF 36/68 e **Privo di Sensi resta** con le sue condizioni concesse (OK).
- Nota: il brief indicava PF 12/20, ma il massimo del Guerriero L6 è 68 e viene ricalcolato (un `max` seminato a 20 torna a 68): ho provato 12/68, equivalente per la regola.
- Screenshot: shots/p2a-after-damage.png, shots/p2b-after-heal.png, shots/p2d-after-rest.png
- File sospetto: n.d.
- Gravità: —
- Osservazione di layout (da P8): nel gestore PF il pulsante accanto a "PF TEMPORANEI" mostra "Cancell / a" spezzato su due righe (shots/p2a-hp.png).

### P3 — Nomi rinominati (armi, talenti, incantesimi)
- Esito: KO parziale (4 su 5 coppie corrette; «Protezione Duratura» è di nuovo un duplicato)
- Passi: 1) tab ATTACCO → "+ Aggiungi arma" → ricerca di «Spada Lunga», «Spadone», «Lancia da Cavaliere», «Lancia»; 2) `/browse/feats` (mobile) e ricerca di «Scossone», «Sferzata», «Protezione Duratura», «Sicurezza»; 3) `/browse/spells`: «Lenire», «Calmare», «Turbine di Vento», «Raffica di Vento». I talenti e gli incantesimi sono stati provati nel browser contenuti (stessi nomi della lista del selettore), non dal selettore di slot della scheda.
- Atteso / osservato:
  - Armi OK: «Spada Lunga» Marziale 1d8; «Spadone» Marziale 1d12; «Lancia da Cavaliere» Marziale 1d8; «Lancia» Semplice 1d6 (voce distinta).
  - Talenti OK: «Scossone» LIV 8 Classe, «Sferzata» LIV 4 Classe (poi anche «Sferzata Collaterale» LIV 16); «Sicurezza» LIV 1 Abilità (Assurance).
  - Incantesimi OK: «Lenire» Rango 1 Occulto, «Calmare» Rango 2 Divino, «Turbine di Vento» Trucchetto Arcano, «Raffica di Vento» Rango 1 Arcano.
  - **KO**: cercando «Protezione Duratura» escono **due** voci, LIV 4 Classe (Champion, Security) e LIV 10 Classe (Lasting Protection, archetipo Golden Legionnaire). La seconda ha già quel nome nella tabella a mano `src/data/translations.ts:2707` (`'Lasting Protection': { nameIt: 'Protezione Duratura' }`), quindi la rinomina di Security in `src/data/i18n/feats.it.json:2989` ricrea un duplicato che il controllo `nomiDuplicati` (che guarda i `*.it.json`) non vede.
- Screenshot: shots/p3-feats-Protezione-Duratura.png
- File sospetto: src/data/translations.ts:2707 (e src/data/i18n/feats.it.json:2989)
- Gravità: media (due talenti con lo stesso nome nel selettore; serve un nome nuovo per Lasting Protection → terminologia da decidere all'utente)

### P4 — Slot spesi: ricarica e cambio livello
- Esito: OK
- Passi: 1) Mago L6 seminato da `B-mago-custom-pack.json` (livello 6, Sbarramento di Forza ×2 al rango 1 e Palla di Fuoco ×3 al rango 3 preparati, grimorio con i due incantesimi; PG `mago-qa-0001`); 2) tab INCANTESIMI → "Lancia" su Sbarramento di Forza; 3) riapertura della scheda (nuovo caricamento da `/characters`); 4) con rango 1 = 1 speso lancio due Palla di Fuoco (rango 3 = 2 spesi); 5) tab CREAZIONE, "Diminuisci: Livello" ×3 (L3) e "Aumenta: Livello" ×3 (L6); 6) riapertura finale.
- Atteso / osservato: dopo il lancio e la riapertura rango 1 resta `used 1` e la riga mostra "Ripristina questo incantesimo preparato". A L3 il rango 3 sparisce (slot `{1:3,2:2}`) e i 2 spesi sono parcheggiati (`dormantSlotsUsed {3:2}`); tornati a L6 `{1:{3,used 1}, 2:{3,0}, 3:{3, used 2}}` e parcheggio vuoto; le righe di Sbarramento (1) e Palla di Fuoco (2) risultano ancora spese; dopo un'altra riapertura immutato.
- Nota di metodo: nella riga di un incantesimo già lanciato il pulsante "Lancia" resta nel DOM come "Nessuno slot incantesimo disponibile": per lanciare il secondo esemplare serve la riga successiva (non un difetto).
- Screenshot: shots/p4-L6-back.png
- File sospetto: n.d.
- Gravità: —

### P5 — PF al cambio livello
- Esito: OK
- Passi: 1) Guerriero A seminato con PF 23 (max ricalcolato 68, L6); 2) tab CREAZIONE, "Diminuisci: Livello" ×5 fino a L1; 3) "Aumenta: Livello" ×5 fino a L6; lettura dei PF dal pulsante "PF n/m" della tab DIFESA e da `localStorage`.
- Atteso / osservato: a L1 PF 18/18 (23 tagliato al massimo, `dormantCurrent: 23` parcheggiato); di nuovo a L6 **PF 23/68**, parcheggio svuotato.
- Screenshot: shots/p5-L1.png, shots/p5-L6-back.png
- File sospetto: n.d.
- Gravità: —

### P6 — Riposo con dedica (Mago L4, Dedica del Chierico + Incantesimi Base)
- Esito: OK (con un caso limite)
- Passi: 1) Mago L4 seminato da `B-mago-custom-pack.json` con i talenti `cleric-dedication` (L2) e `basic-cleric-spellcasting` (L4): compare la sezione "Cleric Incantesimi di archetipo" con 1 slot di rango 1; 2) dall'interfaccia "+ Aggiungi incantesimo" (sezione archetipo) → Guarigione → "+ Impara incantesimo"; 3) clic sull'icona dello slot di rango 1 della dedica (speso); 4) quattro varianti: C1 solo livello (L4→L1→L4, senza riposo); C2 L1 + "Ripristina tutti gli slot incantesimo" (tab INCANTESIMI) → L4; C3 L1 + Riposo e recupero → Riposo lungo → "Esegui Riposo Lungo (8 ore)" → L4; C4 slot speso a L4 + Riposo lungo a L4.
- Atteso / osservato: C1 a L1 la voce passa in `dormantArchetypeEntries` con `dormantSlotsUsed {1:1}` e tornati a L4 il slot è **ancora speso** (cambiare livello non ridà slot); C2 il ripristino a L1 azzera il parcheggio e a L4 lo slot è libero; C3 idem col riposo lungo; C4 il riposo a L4 con la dedica attiva libera lo slot (tutto OK).
- Caso limite (non un'anomalia sicura): se la voce della dedica non ha incantesimi conosciuti (`knownSpells: []`) a L1 non viene creata nessuna voce parcheggiata e lo slot speso non torna a L4 (usato 0). Realisticamente raro (per lanciare serve un incantesimo), ma l'icona dello slot si può spendere anche senza.
- Screenshot: shots/p6-C3-L4.png
- File sospetto: n.d. (`src/utils/dormantSlots.ts` / `recalcSpells.ts` se si vuole coprire il caso limite)
- Gravità: bassa (solo il caso limite)

### P7 — Lingua: "Liv.", modale Oracolo
- Esito: OK
- Passi: 1) Oracolo QA (`classId pWHx4SXcft9O2udP`, mistero `mystery_flames`) seminato da `A-guerriero…` a L11 e L6; 2) `/characters`; 3) scheda, tab TALENTI; 4) "Privilegi e scelte di classe" → modale Gestione Oracolo, tab Panoramica / Mistero / Maledizione / Incantesimi / Talenti (a L6 e a L11); 5) cercato `\bLv\b` nel testo della scheda.
- Atteso / osservato: `/characters` card "LIV. 6"; tab Talenti "Liv. 1" accanto a ogni talento; nel modale: "Valore Vincolato dalla Maledizione", "Usa Abilità Vincolata dalla Maledizione", "Talenti Vincolati dalla Maledizione", "Sblocca: Liv. 11 (Maledizione Maggiore)" e "Sblocca: Liv. 17 (Maledizione Estrema)" (a L6), "(Disponibile Liv. 11)/(Disponibile Liv. 17)" nel tab Mistero, "Iniziale (Liv. 1)", "Avanzato (Liv. 6)", "Maggiore (Liv. 12)", "Rivelazione Avanzata (Liv. 6)". Nessun "Lv", "Feast", "Cursebound", "Major/Extreme Curse" visibile; a L11 il tooltip di Maledizione Maggiore sparisce e resta quello di Estrema (corretto). Nessun overflow orizzontale (scrollWidth = 375).
- Screenshot: shots/p7d-oracle-Maledizione.png, shots/p7e-characters.png
- File sospetto: n.d.
- Gravità: —
- Fuori lista, solo annotato: nel tab Talenti dell'Oracolo l'elenco di Accesso Divino mostra nomi di divinità in inglese (Black Butterfly, Breath of the Endless Sky, Light of the Everlasting Flame, Green Faith, ...); nella tab INCANTESIMI del Mago la sezione dedica è intitolata "Cleric Incantesimi di archetipo" (nome dell'archetipo in inglese). Nei quattro riquadri di Maledizione le colonne sono strette (~70 px) e il testo va a capo a ogni 1-2 parole ("e / resistenze / al fuoco"), leggibile ma sgradevole (cosmetica).

### P8 — Layout mobile e console (schermate dei percorsi 1-7)
- Esito: KO parziale (2 difetti di layout bassi/cosmetici; console pulita salvo un crash da seed non valido)
- Passi: scansione DOM (testo che esce dal box o dalla finestra, overflow del documento) su DIFESA con Morente 4, gestore PF, dialogo Riposo (breve e lungo), ATTACCO e picker armi, tab INCANTESIMI Mago e sezione dedica, modale Oracolo (5 tab), `/characters`; lettura di tutti gli screenshot chiave; lettura di `console.log` dell'intera sessione.
- Atteso / osservato: overflow orizzontale del documento = 0 ovunque (375 = 375). La striscia delle tab in alto scorre in orizzontale (EQUIPAGGIAMENTO tagliato sul bordo: comportamento voluto). Card "Morto" integra. **Difetti:** (1) nel gestore PF il pulsante accanto a "PF TEMPORANEI" mostra "Cancell / a" spezzato in due righe (`shots/p2a-hp.png`); (2) nella tab INCANTESIMI, intestazione della sezione dedica ("Cleric Incantesimi di archetipo"), la riga `.stat-breakdown` ("Divino | Sag +0 | Attacco incantesimo +6 | CD incantesimo 16 | Addestrato") è schiacciata: ogni voce ha scrollWidth > clientWidth (es. "Attacco incantesimo +6" 134 > 109) e i testi si sovrappongono ai separatori (`shots/p6e-archetype.png`, `shots/p8a-archetype-header.png`). Console: in tutta la sessione solo il warning noto `apple-mobile-web-app-capable` e i `[proficiency]` del validatore; **un** `pageerror` ("Cannot read properties of undefined (reading 'toLowerCase')", SpellsPanel) causato da un mio seed non valido (`wizardSpellbook.spells` come stringhe invece di oggetti): la scheda resta tutta nera, senza degradare (nessun error boundary); con il formato corretto nessun errore.
- Screenshot: shots/p2a-hp.png, shots/p6e-archetype.png, shots/p8a-archetype-header.png
- File sospetto: stile del gestore PF (`HPManageModal` / CSS mobile) e `stat-breakdown` in `src/styles/mobile-character-sheet.css` (accanto a `.innate-stats-strip`, vedi LEZIONI-AGENTI "Impulsi")
- Gravità: bassa (cosmetica)

## Riepilogo
P1 OK · P2 OK · P3 KO parziale (Protezione Duratura duplicato) · P4 OK · P5 OK · P6 OK (caso limite) · P7 OK · P8 KO parziale (layout cosmetico).

## Anomalie fuori lista (una riga l'una)
- «Protezione Duratura» è anche Lasting Protection (Golden Legionnaire, L10): vedi P3.
- Divinità in inglese nell'elenco "Accesso Divino" dell'Oracolo e intestazione "Cleric Incantesimi di archetipo": vedi P7.
- Una scheda con dati non validi (spellbook come stringhe) manda in crash SpellsPanel con schermata nera, senza error boundary.

## Non verificato
- Selettore di slot della scheda per talenti e incantesimi (provati nel browser contenuti `/browse`); Cura ferite e Negromante (nota del fix condizioni: senza evento); desktop (solo mobile 375×812); PG "PF 12/20" del brief (usato 12/68); casi Chierico L5 Fonte Divina e Animista del giro 3 di fix-stato-l9 (non in lista).

## Chiusura
Dev server porta 5194 fermato a fine lavoro; Chromium chiuso da `done()`. Sessione chiusa per budget dopo P8 (tutti i percorsi eseguiti).
