# QA seguiti buff (2026-11-13) — report

- Porta: 5218 (dev server avviato da questa sessione). Branch `fix/buff-seguiti` (HEAD 6370aea3). Viewport: desktop 1440×900 impostato esplicitamente, mobile 375×812 dove indicato. Lingua IT. Un solo Chromium (profilo persistente nello scratchpad).
- Metodo: PG seminati in `localStorage` da fixture di `scripts/qa/fixtures/` (modificate via script); condizioni e buff aggiunti dall'interfaccia (+Condiz., +Bonus). Script e screenshot nello scratchpad (`qa/`); screenshot copiati in `docs/report-fix/qa-buff-seguiti-shots/`.
- Nota ambiente: il worktree non aveva `node_modules`: ho lanciato `npm install` (il postinstall ha toccato `public/assets/themes/default/{default,theme.config}.json`, già segnalato in LEZIONI-AGENTI: sono modifiche mie non volute, da `git checkout public/assets/themes` a cura del coordinatore).
- Stato: COMPLETO: Q1-Q8 tutti OK (Q8 provato in una seconda sessione, porta 5219; vedi la sezione Q8).

## Fuori lista / console
- Console: i log degli script sono in `console.log` nella cartella di lavoro del scratchpad (`qa/console.log`); non analizzati riga per riga per esaurimento budget (nessun `pageerror` notato a video).
- Selettori dei buff: dal "Bonus personalizzato" non si possono scegliere Colpi (`strike-attack`) né CD incantesimi (`spell-dc`): per provarli bisogna seminarli in `localStorage` (nota per i QA futuri).
- Chiusura: dev server 5218 da fermare/verificare (vedi riepilogo finale della sessione).

## Percorsi

### Q1 — Affascinato
- Esito: OK
- PG: `A-guerriero-rune-incorporate-L5` (Guerriero L5, condizioni/buff azzerati). Condizione "Affascinato" aggiunta da +Condiz.
- PRIMA → DOPO: Percezione +9 → +7; iniziativa (Percezione) +9 → +7; abilità −2 su tutte (Acrobazia +0 → −2, Atletica +1 → −1, Inganno +0 → −2, Intimidire +0 → −2, Furtività +0 → −2). CA 20 → 20; Tempra/Riflessi/Volontà +9/+9/+9 invariate; attacchi dei Colpi (Pugno +10/+6/+2, Colpo di Scudo +10/+5/+0, Mazza +11/+6/+1, ecc.) invariati; CD di classe 18 invariata.
- Screenshot: shots/q1-dopo.png
- File sospetto: —
- Gravità: —

### Q2 — Privo di sensi
- Esito: OK
- PG: stesso Guerriero L5.
- PRIMA → DOPO: CA 20 → 16 (−4); Percezione +9 → +5 (−4); iniziativa +9 → +5; Riflessi +9 → +5 (−4); Tempra +9 → +9 e Volontà +9 → +9 (invariate); abilità, attacchi e CD di classe invariati. Condizioni collegate: l'app NON aggiunge altre condizioni (in `conditions` resta solo "Privo di Sensi"; nessun Prono/Impreparato/Accecato), totale = solo il −4 della condizione.
- Screenshot: shots/q2-dopo.png
- File sospetto: —
- Gravità: —

### Q3 — Assordato
- Esito: OK
- PG: stesso Guerriero L5.
- PRIMA → DOPO: Percezione +9 → +9, iniziativa +9 → +9, tutte le abilità invariate, CA/salvezze/attacchi invariati: nessuna penalità sempre attiva. Nel pannello "Effetti situazionali" compare solo "Strappare i Denti" (della Mazza): **nessuna spunta per Assordato** (seguito noto, solo annotato).
- Screenshot: shots/q3-dopo.png
- File sospetto: —
- Gravità: —

### Q4 — Non cumulo con Spaventato
- Esito: OK (tre scenari)
- PG: stesso Guerriero L5, ripartendo da condizioni/buff azzerati a ogni scenario. Buff creati dalla scheda +Bonus → "Bonus personalizzato" (tipo Stato, valore −1; selettori "Percezione" e "Classe armatura (CA)"); Eroismo dalla tab Effetti (rango 3, +1 di stato ad attacco, TS, abilità, Percezione).
- (a) Affascinato + Spaventato 2: Percezione +9 → +7 (−2, non −4); iniziativa +9 → +7; abilità −2 (Acrobazia +0 → −2, Atletica +1 → −1); Pugno +10/+6/+2 → +8/+4/+0, Colpo di Scudo +10/+5/+0 → +8/+3/−2, Mazza +11/+6/+1 → +9/+4/−1; CA 20 → 18; Tempra/Riflessi/Volontà +9 → +7; CD di classe 18 → 16.
- (b) Spaventato 2 poi +buff "−1 di stato" a Percezione e a CA: PRIMA del buff Percezione +7 e CA 18; DOPO Percezione +7 e CA 18 (invariate: −2, non −3; i buff risultano in `buffs` con tipo `status`, bonus −1).
- (c) Spaventato 1 poi Eroismo (+1 di stato): Percezione +8 → +9, abilità −1 → base (Acrobazia +0), TS +8 → +9, attacco Pugno +9/+5/+1 → +10/+6/+2 (tornano al base, +1 −1 = 0); CA 19 → 19 (l'Eroismo non tocca la CA, atteso); CD di classe 17 → 17.
- Screenshot: shots/q4a.png, q4b.png, q4c.png
- File sospetto: —
- Gravità: —

### Q5 — Attacco delle armi e degli incantesimi
- Esito: OK
- Passi / numeri (il valore è quello del pulsante "Tira attacco: +N" della card e della riga ATTACCO, desktop 1440):
  - Armi, Guerriero L5, Pugno (base +10) e Mazza +1 Rosso Sangue (base +11): Spaventato 2 → +8 / +9 (−2); poi +buff personalizzato "−1 di stato" a "Tiri per colpire" → ancora +8 / +9 (−2, non −3). Riga ATTACCO Pugno +8/+4/+0.
  - Spaventato 1 (Pugno +9) poi +buff "−1 di circostanza" a "Tiri per colpire" → +8 (−2 rispetto al base +10).
  - Incantesimi, Mago L1 (fixture `B-mago-custom-pack` senza `customPack`, tab Incantesimi, intestazione "CD INCANTESIMO / ATTACCO INCANTESIMO"): base CD 14, attacco +4. Spaventato 2 → CD 12, attacco +2. + buff "−1 di stato a Tiri per colpire" → attacco +2 (non +1), CD 12.
  - CD: la UI non offre il selettore CD incantesimi nel Bonus personalizzato, quindi il buff "−1 di stato" a `spell-dc` è stato SEMINATO in `localStorage`: CD 14 → 13 (solo buff); poi Spaventato 2 → CD 12 (−2 totale, non −3).
- Non provata: l'apertura della finestra dadi per leggere il modificatore (letto dal pulsante "Tira attacco: +N" e dalla riga ATTACCO).
- Screenshot: shots/q5-arma-stato.png, q5-arma-circ.png, q5-incantesimi.png, q5-incantesimi-cd.png
- File sospetto: —
- Gravità: —

### Q6 — Negromante
- Esito: OK (desktop 1440×900 e mobile 375×812)
- PG: fixture `H-necromante-L5.json` (in realtà Necromante L16, "Necro QA"), nessuna scelta di metodo fatale. Modale della classe (desktop: clic sul nome classe nell'intestazione; mobile: tab CREAZIONE → "Privilegi e scelte di classe") → tab "Incantesimi sepolcrali". Spaventato 1 aggiunto da +Condiz. (desktop) / tab DIFESA → "Aggiungi condizione" (mobile).
- PRIMA → DOPO (desktop e mobile identici): CD degli incantesimi 32 → 31; "Mod. di attacco con incantesimo" +22 → +21; tiro salvezza degli incantesimi sepolcrali "Tempra 32 (base)" → "Tempra 31 (base)". Tab Schiavi (attacco dello schiavo "+22") non toccata dalla condizione, come da report lotto P.
- Segno: poiché a L16 l'attacco resta positivo, ho forzato un caso negativo (desktop): Spaventato 1 + buff personalizzato "−25 di stato a Tiri per colpire" → riga "Mod. di attacco con incantesimo" mostra "-3" (mai "+-3"). Il caso negativo non è stato ripetuto a 375 px (stesso componente).
- Mobile: scrollWidth 375 = innerWidth, modale leggibile, tab visibili.
- Screenshot: shots/q6-prima.png, q6-dopo.png, q6-negativo.png, q6m-prima.png, q6m-dopo.png
- File sospetto: —
- Gravità: —

### Q7 — Spirit's Wrath ("Ira dello Spirito")
- Esito: OK (solo desktop)
- PG: fixture `H-guerriero-web-walker-L16.json` trasformato in Barbaro L12 (classId Barbaro, `classSpecializationId` = `instinct_spirit`, talento `spirits-wrath`; le caratteristiche tornano a For +1 / Cos +0 perché il ricalcolo le rifà dagli aumenti, quindi il danno base ha +0). Modale Barbaro (clic sul nome classe) → tab "Soffi e spettro" → card "Ira dello Spirito". Buff creati da +Bonus → Bonus personalizzato (Stato, +1, "Tiri per colpire" e "Tiri danno"); Spaventato 1 da +Condiz.
- PRIMA → DOPO: base attacco dello spettro +19, danno 4d8+0 (critico 8d8); con i due buff: attacco +20, danno 4d8+1 (critico 8d8+2); poi Spaventato 1: attacco +19 (torna al base, +1 −1 = 0), danno 4d8+1 invariato.
- Il tiro usa il valore mostrato: con buff + Spaventato 1 (seminati) il pulsante "Tira l'attacco dello spettro (+19)" apre la finestra dadi con modificatore "+19" (titolo "Ira dello Spirito — attacco dello spettro"); "Danno a segno (4d8+1)" apre la finestra con modificatore "+1" (titolo "Ira dello Spirito — danno").
- Screenshot: shots/q7-base.png, q7-buff.png, q7-spaventato.png, q7-tiro-att.png, q7-tiro-dan.png
- File sospetto: —
- Gravità: —

### Q8 — Bardo con Dedica del Cineticista ed Esplosione
- Esito complessivo: OK su tutte e quattro le parti (provate in una seconda sessione QA, dev server 5219, desktop 1440×900 e mobile 375×812, lingua IT, un tentativo di preparazione per parte).
- Seed: Bardo "Bardo Cineta QA" L5 ricavato da `A-guerriero-rune-incorporate-L5.json` (classId Bardo `3gweRQ5gn7szIWAv`, level 5, spellcasting spontaneo occulto Car, aumenti Cos/Car, unico talento `kineticist-dedication` rawId `CbfszeYw3cf99kdv` al livello 2 con `choices: ['PfeDtJBJdUun0THS']` = Fire Gate, nessun `classSpecializationId`); Cineticista = `utente-taren-voss-kineticist-L5.json` (aria), condizioni/buff azzerati.
- **Parte 1 — Bardo + Dedica del Cineticista (fuoco): OK.** La tab "Impulsi" compare (Armi | Impulsi | Difesa | …) e mostra "Azioni base" (Cinesi di Base, Incanalare gli Elementi) e due card "Esplosione Elementale — Fuoco" (1 azione "+9 · 2d6" e 2 azioni "+9 · 2d6+2"; le due voci sono volute). Anche la scheda mostra "CD di classe (Cineticista) 19". Screenshot: shots/q8-bardo-impulsi.png, q8-bardo-scheda.png.
- **Parte 2 — Cineticista, Spaventato 2 + buff "−1 di stato ai tiri per colpire": OK.** Card Esplosione (aria): PRIMA +12 (1 az. "2d6", 2 az. "2d6+4"; include +1 oggetto del Gate Attenuator); Spaventato 2 (aggiunto da +Condiz.) → +10; poi buff personalizzato "Stato −1 / Tiri per colpire" (salvato come `status`, −1, selettore `attack`) → ancora +10 (−2 totale, non −3). I danni restano 2d6 / 2d6+4. Screenshot: shots/q8-cineta-prima.png, q8-cineta-spaventato2.png, q8-cineta-buff.png.
- **Parte 3 — buff con selettore Colpi (`strike-attack`): OK.** Seminato in `localStorage` sul Bardo (il Bonus personalizzato non offre quel selettore): "+2 di stato, strike-attack". PRIMA → DOPO: righe ATTACCO delle armi (tab Armi) Pugno +8/+4/+0 → +10/+6/+2, Colpo di Scudo +8/+3/−2 → +10/+5/+0, Mazza +9/+4/−1 → +11/+6/+1 (cambiano); card Esplosione (tab Impulsi) +9 / +9 → +9 / +9 (invariata); intestazione degli incantesimi: CD 20 e attacco +10 → CD 20 e attacco +10 (invariati). Screenshot: shots/q8-strike-{prima,dopo}-{armi,impulsi,incantesimi}.png.
- **Parte 4 — Impulsi a 375×812: OK (con una nota).** Sul mobile NON esiste una tab "Impulsi": la sezione sta dentro la tab ATTACCO, sotto le armi (il pannello `.impulse-panel` c'è sia per il Bardo sia per il Cineticista; non è un difetto, ma il brief parlava di "vista Impulsi"). Valori letti sul mobile: Bardo +9 · 2d6 / 2d6+2; Cineticista (seminato con Spaventato 2 + buff −1 di stato) +10 · 2d6 / 2d6+4, coerente con il desktop. Nessun overflow orizzontale (scrollWidth 375 = innerWidth 375, pannello da 12 a 363 px, nessun elemento fuori finestra); card e titoli leggibili. Screenshot: shots/q8m-impulsi-bardo.png, q8m-impulsi-bardo-2.png, q8m-impulsi-taren.png, q8m-impulsi-taren-2.png, q8m-attacco-bardo.png, q8m-attacco-taren.png.
- Difetto cosmetico (da 375 px): nella riga "Attacco impulso" in cima al pannello i separatori "|" si sovrappongono alle cifre ("Cos +4▏Prof +4▏Oggetto +0") e l'ultima voce arriva al bordo della card. Identico per Bardo e Cineticista. File sospetto: `src/styles/` del pannello impulsi (probabilmente il CSS di `.impulse-panel` / riga statistiche, non verificato). Gravità: cosmetica.
- Dubbio non indagato (una riga): l'intestazione "Attacco impulso" mostra "Prof +4" con i badge T ed E accesi sia per il Bardo (+9 = Cos +2 + 7) sia per il Cineticista (+12 = Cos +4 + 7 + 1 oggetto): la somma Cos+Prof+Oggetto dell'intestazione non coincide con il valore delle card (manca il livello 5 oppure la competenza è addestrata). Possibile solo scelta di visualizzazione; da verificare dal coordinatore. File: `src/components/desktop/ImpulsePanel.tsx`. Gravità: bassa.
- Console: nessun `pageerror`, nessun `[error]`; solo warning del validatore di sviluppo ("[proficiency] <Classe>: weapon:… reaches expert at level …", preesistenti) e il warning sul meta `apple-mobile-web-app-capable`.
- Stato ambiente: dev server 5219 avviato e fermato (porta libera, verificata con netstat); nessun Chromium rimasto aperto. Modifiche fuori da `docs/report-fix/`: nessuna (il worktree conteneva già `node_modules`, nessun `npm install`).
