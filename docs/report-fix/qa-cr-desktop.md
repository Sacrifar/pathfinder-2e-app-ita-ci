# QA-CR desktop — fase «Correzioni rapide»

- Sessione: QA desktop (sonnet), coordinatore Coord-A. Branch `lavoro/correzioni-rapide` (HEAD 12e109e9), nessun codice toccato.
- Dev server: porta 5181 (task in background). Chromium Playwright 1.64.1, viewport 1440x900 salvo diversa indicazione, lingua IT.
- Cartella di lavoro/screenshot: `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\d861cc97-1c4b-43e6-ada1-0c5da3283908\scratchpad\qa\shots\` (script e profilo `main` nella cartella `qa` accanto).
- PG: creati dall'interfaccia (Bardo L5, Inventore L3, Barbaro L3, Ranger L10, Runefabbro L5), fixture `E-cineta-weapon-infusion-L5` e `H-necromante-L5` dove indicato.

### D1 — Bardo con Inno armato: title Danno/Critico delle armi
- Esito: OK
- Passi: 1) Bardo L5 (Inno Coraggioso già disponibile), Armi: aggiunta «Falce» (1d10, Letale d10, FOR 10). 2) Senza spunta: «Tira attacco» → finestra dadi, letti i `title`. 3) Spunta «+1 Inno Coraggioso – danno» sulla card della Falce, riaperta la finestra. 4) Tiro del danno reale. 5) Spunta tolta (toggle x2).
- Atteso / osservato: senza spunta Danno `1d10 tagliente`, Critico `(1d10)×2 + 1d10 tagliente` / identici. Con spunta Danno `Tiro del danno: 1d10+1 tagliente`, Critico `Danno critico: (1d10+1)×2 + 1d10 tagliente` / identici. Dopo il tiro la spunta si consuma (checked=false), il title torna a `1d10`, l'etichetta del tiro riporta «(+1 Inno Coraggioso)». OK.
- Screenshot: shots/d1-dice-inno.png
- File sospetto: n.d.
- Gravità: —

### D3 — Finestra dadi: title dei dadi rapidi
- Esito: OK
- Passi: finestra dadi aperta da «Tira attacco» (Bardo), letti i `title` di `.manual-dice-btn`.
- Atteso / osservato: «Tira 1d4», 1d6, 1d8, 1d10, 1d12, 1d20 in italiano / identici.
- Screenshot: shots/d1-dice-open.png
- File sospetto: n.d.
- Gravità: —

### D2 — Cineta: riga «Attacco impulso», title Critico con Inno, «Estrarre l'Elemento»
- Esito: OK
- Passi: 1) Fixture `E-cineta-weapon-infusion-L5` portata a L7 (patch `level`), tab Impulsi. 2) Letta la riga `.stat-breakdown` e il bonus della card «Esplosione Elementale». 3) L'Inno armato sugli impulsi esiste solo per la classe Bardo (`bardComposition.isBard`): per provarlo ho clonato il PG con `classId` Bardo e aggiunto `kineticist-dedication` (sheet con tab Impulsi, ticks «+1 Inno Coraggioso – tiro per colpire/danno» nella finestra dadi). 4) Spunta «danno», lettura title, tiro reale. 5) Cineta L5: card «Estrarre l'Elemento», bottone Danno.
- Atteso / osservato: riga `Cos +5 | Prof +4 | Liv. +7 | Altri +1` = 17 = card «+17 · 2d6» (OK). Title Danno `2d6 elettricità` / Critico `(2d6 elettricità)×2`; con Inno armato `2d6+1 elettricità` / `(2d6+1 elettricità)×2`; dopo il tiro spunta consumata e title tornato a `2d6`; etichetta tiro «(+1 Inno Coraggioso)». «Estrarre l'Elemento» L5: Danno `3d4 senza tipo`, Critico `(3d4 senza tipo)×2` (atteso, non è un bug). Layout della riga a 1440 leggibile con le barre, nessuna sovrapposizione.
- Screenshot: shots/d2-impulsi.png, shots/d2-dice-inno2.png, shots/d2-estrarre-dice.png
- File sospetto: n.d.
- Gravità: —
- Nota: l'Inno come effetto «Attiva» (+Bonus → Effetti) è un bonus fisso e non produce spunte armate; le spunte armate nascono solo per un Bardo. Un Bardo con impulsi si ottiene solo con la Dedica del Cineta (provato con un PG ritoccato: non è uno scenario costruito dall'interfaccia).

### D4 — Inventore / Barbaro Istinto del Drago / Runefabbro (testi italiani)
- Esito: OK per tutti i punti della lista; 2 anomalie fuori lista (sotto)
- Passi: 1) Inventore L3 creato dall'UI; slot «Innovazione — Scelta» → Innovazione Arma, poi Costrutto; modale Inventore (clic sul nome classe): Panoramica, tab Innovazione, Sovraccarico, Talenti. 2) Talento di classe «Balzo Esplosivo» scelto dal piano, tab Talenti riletto. 3) Barbaro L3: slot Istinto → Istinto del Drago; modale Barbaro, tab Furia e Istinto. 4) Runefabbro L5: modale, tab Rune → Aggiungi «Atryl, Runa del Fuoco» → Incidi → Traccia → Invoca.
- Atteso / osservato: Arma: «Modifiche Iniziali» = Colpo Smussato, Semplicità Complessa, Pesatura Dinamica, Forma Intrappolante, Punte Ostacolanti, Composizione Robusta, Testa Modulare, Strumenti di Pacificazione, Rebbi Affilati, Telaio Segmentato (italiano). Costrutto: Mobilità Accelerata, Costruzione Anfibia, Dimensioni Maggiorate, Destrezza Manuale, **Lanciaproiettili**, Schiera Sensoriale, Ingranaggi Meravigliosi (nessun nome inglese). Tab Talenti: senza talenti `Nessun talento Inventore selezionato.` (contatore 0; i talenti `shield-block` e `inventor` salvati nel PG non compaiono), con «Balzo Esplosivo» scelto: una sola voce, nome italiano, nessun id grezzo (Parare con lo Scudo assente). Barbaro: select «Tipo di danno della Furia» = «Cenere (Fuoco)», «Palude (Acido)»… (50 draghi tutti in italiano). Runefabbro: Atryl nel repertorio «1d8 danni da fuoco, Tempra base; abbagliato per 1 round…», dopo «Invoca» «Invocata: Atryl, Runa del Fuoco — 3d8 Fuoco · base Tempra contro CD 18» (tipo «Fuoco» in italiano).
- Screenshot: shots/d4-inv-pano.png, shots/d4-inv-Talenti.png, shots/d4-inv-talenti-con-feat.png, shots/d4-barb-Furia.png, shots/d4-rune-invocata.png
- File sospetto: n.d.
- Gravità: —
- Anomalie fuori lista (non indagate): (a) Modale Inventore, Sovraccarico/Panoramica: «Danno Extra (successo / critico): half Int +1 / Int +1» — «half» in inglese (e «1 danni da fuoco» con plurale errato, «5 ft» con unità inglese); (b) Modale Runefabbro, sezione «Rune incise»: la runa incisa si chiama «Atryl, Rune of Fire» (inglese) mentre repertorio e tracciate dicono «Atryl, Runa del Fuoco». Gravità bassa. File sospetto (b): `src/components/desktop/RunesmithModal.tsx` (nome della runa incisa).

### D5 — Necromante L5 senza scelte (PARZIALE: Ranger non provato)
- Esito: OK per il Necromante; Ranger + Incredible Companion NON PROVATO (budget di sessione esaurito)
- Passi: Necromante L5 creato dall'UI (nessuna scelta), clic sul nome classe → modale, Panoramica.
- Atteso / osservato: una sola riga di rimando al piano «Scegli le opzioni concesse negli slot figli del piano del personaggio.», sotto «Metodo fatale» la guida «Scegli un metodo fatale.», sotto «Fascinazione macabra» la guida «Scegli una fascinazione macabra.»; «Non scelto» 0 occorrenze, nessuna riga «Scelta:». OK.
- Screenshot: shots/d5-necro.png
- File sospetto: n.d.
- Gravità: —

### D6, D7, D8 — NON PROVATI (budget di sessione esaurito)
- D6 (select materiale), D7 (emulazione stampa), D8 (B032 a 1280, «ACTIONS» a 1024/1440, durezza Dragon Shield): da assegnare a una sessione di continuazione.

## Stato per la ripresa
- Dev server 5181: avviato da questa sessione come task in background (id `bnd28l9wp`); lasciato acceso, da fermare a fine QA (cercare `node.exe` con `port 5181` nella riga di comando).
- Profilo Playwright `main` in `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\d861cc97-1c4b-43e6-ada1-0c5da3283908\scratchpad\qa\main` con PG già creati (Bardo L5 con Falce, Inventore L3 con Innovazione Costrutto, Barbaro L3 Istinto del Drago, Ranger L10 vuoto, Runefabbro L5 con Atryl, Necromante L5 vuoto, Cineta L5, «Bardo-Cineta QA»): id in `qa\ids.mjs`; kit copiato in `qa\kit`; Playwright 1.64.1 installato in `qa\node_modules`; lancio: `QA_PORT=5181 QA_PLAYWRIGHT_DIR="<qa>" node script.mjs`.
- Console: non ho raccolto/letto `console.log` del profilo (`qa\console.log`): da controllare per errori nuovi.
