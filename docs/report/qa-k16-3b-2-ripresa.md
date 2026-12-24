# QA browser k16-3b-2, RIPRESA (P4-P8) — da accodare a `qa-k16-3b-2.md`

Porta 5183 (dev server dal worktree del coordinatore, branch lavoro/k16-3b; riavviato a metà lavoro per seguire i merge: P4-P5 provati su 54e935a98, P6 provato su entrambe le versioni, P7-P8 e ripetizione P6 su 5e72fbebf). Desktop 1440x900, IT, Playwright 1.64.1, un solo Chromium. PG seminati in localStorage da `A-guerriero-hardlight-buckler-L6.json` modificato (Strix L9: stirpe Strix, retaggio Strix Planatore Notturno, talenti Fledgling Flight L1 + Juvenile Flight L5; Guerriero L14 con Ascended Celestial Dedication L12 + Ascend L14; Guerriero L10 senza talenti; Psichico L16 «the-distant-grasp» senza talenti). Screenshot in `docs/report/qa-k16-3b-2/shots/` del worktree del coordinatore (copiati con cp: p4-*, p5-*, p6-*, p7-*, p8-*). Il report non è stato scritto dentro il worktree del coordinatore (hook di isolamento): accodare questo testo a `qa-k16-3b-2.md` al posto di «P5-P8 NON PROVATI» e della voce P4 parziale.

### P4 (ripresa) — Colpo Disperato: attivazione e carta attiva
- Esito: OK
- Passi: +Bonus → Effetti → «Desperate» → «Colpo Disperato» → «Attiva»; lettura di `.active-effect-card`.
- Atteso / osservato: carta «Colpo Disperato» con la sola nota «Vale per un solo Colpo: spegni l'effetto dopo quel Colpo»; nessuna frase sul MAP. Conforme.
- Screenshot: shots/p4-after-activate.png
- File sospetto: n.d.; Gravità: —

### P5 — Condizione Assordato su Percezione (due spunte esclusive)
- Esito: OK
- Passi: 1) +Condiz. → Assordato → «Aggiungi condizione»; 2) pannello «Effetti situazionali»: «qualsiasi esito → fallimento critico – Percezione (Assordato; solo se: la prova richiede solo l'udito)» e «-2 Stato – Percezione (Assordato; solo se: la prova coinvolge il suono ma si affida anche ad altri sensi)» (più «-2 Stato – Iniziativa (Percezione)» e «-2 Stato – Tutte le abilità (solo se: Effetto con tratto: Uditivo)»); 3) stato [FC, −2]: iniziale [no,no]; spunta FC → [sì,no]; spunta −2 → [no,sì]; di nuovo FC → [sì,no]; 4) tiro Percezione (+10): con −2 etichetta «Prova di Percezione (-2 Assordato)», modificatore +8; con FC «Prova di Percezione (Assordato: qualsiasi esito → fallimento critico)», modificatore +10; senza spunte «Prova di Percezione», +10.
- Atteso / osservato: conforme; etichette in italiano, il tiro applica solo la scelta fatta. Con FC la finestra dadi mostra solo l'etichetta (nessuna CD, nessun banner): non è un difetto.
- Screenshot: shots/p5-exclusive-m2.png, p5-exclusive-fc.png, p5b-m2-1.png, p5b-fc-1.png
- File sospetto: n.d.; Gravità: —

### P6 — Volo Giovanile (Strix L9) e Ascendere (L14)
- Esito: OK (con 2 note sotto)
- Passi: 1) Strix L9 con i due talenti: +Bonus → Effetti → «Suggeriti per questo personaggio» elenca «Volo Giovanile · Talenti · Dal talento Volo Giovanile» (livello mostrato 9 sulla versione 54e935a98 prima del merge del ritocco, **5** su 5e72fbebf); 2) prima dell'attivazione intestazione «VELOCITÀ 7,5 m» e nel pannello situazionale «Volo Incerto spento» (Fledgling Flight: Velocità Volo 15 ft + «Modificatore +10 … (Volo Giovanile)»); 3) «Attiva» → intestazione «7,5 m, Volo 10,5 m · Situazionale: Volo 7,5 m (Fledgling Flight)»; carta «Volo Giovanile: Velocità volo: 7,5 m / +3 m Stato Velocità di volo» → volo 10,5 m come atteso; 4) PG L14 con Ascend: suggeriti «Ascendere (Dal talento Ascendere)» e «Nimbo Celestiale Asceso»; attivato «Ascendere» → intestazione «9 m, Volo 18 m» (prima dell'attivazione «9 m, volare 9 m»): doppio della terra; carta «Ascendere · Velocità volo: 18 m».
- Atteso / osservato: volo 10,5 m e 18 m conformi. **Durata di Ascendere NON visibile**: né la carta attiva (`effect-lines` con la sola riga della velocità, nessun contatore) né il dettaglio nel picker («Cosa fa: Velocità volo: 18 m») mostrano i «5 round / 1 volta al giorno» (nei dati l'effetto ha `duration: 5 rounds`; `EffectLibraryPicker.tsx` non ha alcun riferimento a duration e `ActiveConditions.tsx` mostra i round solo per effect.duration definito sui buff/condizioni). Gravità: bassa (informativa), da valutare se «durata visibile» era un requisito.
- Nota 2: con l'effetto attivo l'intestazione mostra «(Fledgling Flight)» in inglese nella UI italiana (riga «Situazionale: Volo 7,5 m (Fledgling Flight)») mentre il pannello situazionale lo chiama «Volo Incerto». Gravità: cosmetica/lingua.
- Screenshot: shots/p6-strix-suggeriti.png, p6-strix-sheet.png, p6-strix-on.png, p6-strix-attivo.png, p6-ascend-suggeriti.png, p6-ascend-attivo.png
- File sospetto: nota 2 → la stringa di intestazione «Situazionale: …» (n.d. il file preciso; cercare dove si compone «Situazionale:» nel Profilo/testata).

### P7 — Libreria: «Gareggiare» e «Evasione»
- Esito: OK
- Passi: PG Guerriero L10, terra 9 m. +Bonus → Effetti → ricerca «Gareggiare» → 1 risultato «Gareggiare con i Cieli · Talenti · Livello 1» (Race the Skies) → «Attiva» → «9 m, Volo 9 m» (= max(6 m, 9 m)); carta «Velocità volo: 9 m». Ricerca «Evasione» → «Evasione dalla Bufera» (Blizzard Evasion) → «Attiva» → «9 m, Volo 12 m»; carta «Resistenza: Fisico 10 · Debolezza: Forza 10 · Velocità volo: 12 m»; tab Difesa → «RESISTENZE E IMMUNITÀ»: «Fisico 10 (Evasione dalla Bufera)» e «Debolezza Forza 10 (Evasione dalla Bufera)».
- Atteso / osservato: conforme. Non verificato nel browser il pavimento 6 m con terra più bassa (coperto dal test `flightEffectsL3.test.ts`, Nano → 20 ft).
- Screenshot: shots/p7-Gareggiare-attivo.png, p7-Evasione-attivo.png, p7-Evasione-difesa.png
- File sospetto: n.d.; Gravità: —

### P8 — Psichico L16 con Levitazione Costante dal selettore
- Esito: OK
- Passi: Psichico L16 (mente cosciente «the-distant-grasp»), terra 9 m, senza talenti: intestazione «VELOCITÀ 9 m»; sezione Livello 16 → riga «Talento di classe» → picker (ricerca «Levit») → «Levitazione Costante · Liv. 16» → Seleziona → «9 m, Volo 9 m» (= max(terra, 6 m)); livello abbassato a 15 → «9 m», nessun volo; di nuovo 16 → «9 m, Volo 9 m» (il talento resta, invariante builder).
- Atteso / osservato: conforme. Pavimento 6 m non verificabile con terra 9 m (coperto dai test `flySpeedEngine.test.ts` / `psychicAmps.test.ts`).
- Screenshot: shots/p8-picker.png, p8-l16.png, p8-l15.png
- File sospetto: n.d.; Gravità: —

## Anomalie fuori lista (non indagate)
- Brief/atteso P6: «volo 10,5 m» corrisponde all'effetto in libreria (terra + 10 ft di stato con Fledgling Flight); il solo talento Fledgling+Juvenile (senza attivare nulla) dà 7,5 m con la spunta «Volo Incerto» (15 + 10 ft): è coerente con le regole (Juvenile porta a 25 ft), ma i due modi di avere il volo (spunta situazionale e effetto Volo Giovanile) danno numeri diversi per lo stesso talento: da chiarire se è voluto.

## Chiusura
Dev server 5183 fermato (PID terminato, nessun LISTEN rimasto); nessun Chromium residuo. Scratchpad degli script: `…/scratchpad/qa` (p4.mjs, p5b.mjs, p6b.mjs, p7.mjs, p8.mjs).
