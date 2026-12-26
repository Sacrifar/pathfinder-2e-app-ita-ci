# QA desktop, fase "Controlli L1-L9" (sessione riserva, sola analisi)

- Branch `test/controlli-audit` (worktree `coordinamento-progetto-0e2de3`), dev server proprio su porta **5193**, un solo Chromium Playwright 1.64.1, viewport 1440×900 (P8 anche 768 e 1024), lingua IT.
- PG: fixture `A-guerriero-hardlight-buckler-L6.json` (P1, P2, P5) e PG derivati/seminati per gli altri percorsi (indicati in ogni voce). Script in scratchpad della sessione (`scratchpad/qa/*.mjs`), screenshot in `scratchpad/qa/shots/`.
- Stato: IN CORSO (report scritto percorso per percorso).

### P1 — Card "Morto"
- Esito: OK
- Passi: 1) Guerriero L6 seminato, +Condiz. → Morente valore 1 → "+" tre volte fino a 4. 2) Reset condizioni, Condannato 4 da solo. 3) Reset, Condannato 1 poi Morente 3. 4) Reset, Morente 3 da solo.
- Atteso / osservato: Morente 4 → card rossa "MORTO" in testa con nota ("Morente ha raggiunto il valore a cui si muore (o Condannato lo raggiunge)…") / osservato uguale. Condannato 4 da solo → compare / compare. Condannato 1 + Morente 3 → compare (la nota sul Morente dice "muori a morente 3") / compare. Morente 3 da solo → non compare ("muori a morente 4") / non compare. Nessun testo tagliato nella card.
- Screenshot: shots/p1-a-morente4.png, p1-b-condannato4.png, p1-c-cond1-mor3.png, p1-d-morente3.png
- File sospetto: n.d.
- Gravità: –

### P2 — Risveglio da Privo di sensi
- Esito: OK
- Passi: 1) Guerriero L6 (PF max 68, non 20: il massimo si ricalcola al caricamento) seminato a PF 12/68 con 5 temporanei; +Condiz. → Privo di Sensi; gestore PF (clic sulla barra PF) → "PF personalizzati" −3 → Applica. 2) Reset, PF 12/68, Privo di Sensi, cura +56 (PF massimi). 3) Reset, PF 12/68, Privo di Sensi, Riposo → Riposo lungo → "Esegui Riposo Lungo (8 ore)".
- Atteso / osservato: 1) Privo di sensi sparisce, PF 12 e temporanei 2 / "12 (+2) / 68 PF", restano solo "Prono" e "Impreparato (da Prono)" (Prono resta, come da fix). 2) sparisce / PF 68/68, restano Prono + Impreparato (da Prono). 3) il riposo lungo da 12 porta a 18/68 (anteprima "12 → 18 / 68") e Privo di Sensi (con Accecato/Impreparato/Prono concessi) resta / resta.
- Screenshot: shots/p2-1-prima.png, p2-1-dopo.png, p2-2-dopo.png, p2-3-dopo.png
- File sospetto: n.d.
- Gravità: –

### P3 — Nomi rinominati (armi, talenti, incantesimi)
- Esito: **KO parziale** (armi e incantesimi OK; talenti: nome duplicato nuovo, vedi sotto)
- Passi: 1) Guerriero L6, "+ Aggiungi arma", ricerca di «Spada Lunga», «Spadone», «Lancia da Cavaliere», «Lancia» (selettore armi vero). 2) Pagina `/browse/feats` (non i picker di slot della scheda) con ricerca di «Scossone», «Sferzata», «Protezione Duratura», «Sicurezza»; apertura del dettaglio di «Sferzata Collaterale». 3) `/browse/spells` con ricerca di «Lenire», «Calmare», «Turbine di Vento», «Raffica di Vento».
- Atteso / osservato:
  - Armi: «Spada Lunga» Marziale 1d8 / ok; «Spadone» Marziale 1d12 / ok; «Lancia da Cavaliere» Marziale 1d8 / ok; «Lancia» Semplice 1d6 / ok (ricerca "Lancia" restituisce anche le altre lance, tra cui «Lancia da Cavaliere» e «Lancia», nomi distinti).
  - Talenti: «Scossone» (Thrash, liv. 8 Barbaro) / ok; «Sferzata» (Swipe, liv. 4) / ok; «Sicurezza» (Assurance, liv. 1 abilità) / ok. **«Protezione Duratura»: 2 risultati, entrambi con lo stesso nome**: «Protezione Duratura» = Lasting Protection (liv. 10, classe) e «Protezione Duratura» = Security (liv. 4, Campione). Atteso: un nome solo per voce. **BUG**: la rinomina Security→«Protezione Duratura» crea un duplicato nuovo con Lasting Protection (`'Lasting Protection': { nameIt: 'Protezione Duratura' }` in `src/data/translations.ts:2707`, mai citato nella proposta di rinomina; `feats.it.json:2989` ha la nuova voce Security).
  - Incantesimi: «Lenire» Soothe rango 1 / ok; «Calmare» Calm rango 2 / ok; «Turbine di Vento» Gale Blast trucchetto / ok; «Raffica di Vento» Gust of Wind rango 1 / ok.
- Screenshot: shots/x4-Spadone.png, x5-feats-Protezione_Duratura.png, x5-spells-Lenire.png
- File sospetto: `src/data/translations.ts:2707` (Lasting Protection) e `src/data/i18n/feats.it.json:2989` (Security); il test `nomiDuplicati.test.ts` non lo vede (probabilmente perché confronta solo i `*.it.json`, non la tabella a mano `translations.ts`).
- Gravità: media (due talenti indistinguibili per nome nel selettore/browser).

Non verificato in P3: i picker di slot talento della scheda (Barbaro L8 / Campione L4) con le stesse voci; «Spada Lunga» a una mano e «Spadone» a due mani (visti solo il dado e la categoria); il dettaglio del talento di Barbaro con «Scossone» nel testo. Il dettaglio di «Sferzata Collaterale» (prerequisito «Scossone») dice «quando usi Percuotere»: il verbo d'azione di Thrash nel testo italiano è «Percuotere» mentre il talento si chiama «Scossone» (incoerenza di terminologia, cosmetica, non indagata).

### P4 — Slot spesi (lancio + F5, L6→L3→L6)
- Esito: OK
- Passi: 1) PG "QA Mago" = fixture A con `classId` Mago, L6, INT 14, `spellcasting` seminato con 4 incantesimi preparati (Sbarramento di Forza rango 1; Palla di Fuoco, Fulmine, Velocità rango 3). 2) Tab Incantesimi → "Lancia" su Sbarramento di Forza → ricarica pagina (F5). 3) Dopo F5 "Lancia" sui tre incantesimi di rango 3. 4) Livello 6 → 3 (pulsante "−" del piano) → 6. 5) F5 finale.
- Atteso / osservato: dopo il lancio rango 1 `used:1`, dopo F5 resta `used:1` / ok. Con 3 slot di rango 3 spesi: a L3 il rango 3 sparisce (max solo 1 e 2), tornando a L6 `3: {max:3, used:3}` e dopo un altro F5 ancora `used:3`; a schermo le righe dei tre incantesimi sono barrate/"Lancia" disattivato e i segnaposto del rango 3 attenuati / ok. Rango 1 resta `used:1` per tutto il giro.
- Screenshot: shots/p4-a-dopo-F5.png, p4-b-rango3-spesi.png, p4-b-ritorno-L6.png
- File sospetto: n.d.
- Gravità: –
- Nota: il PG è seminato (preparati inclusi), non costruito dall'interfaccia; gli slot si sono spesi dal pulsante "Lancia" vero.

### P5 — PF al cambio livello (23/68 → L1 → L6)
- Esito: OK (con una osservazione sul caso "curato al massimo")
- Passi: 1) Guerriero L6 seminato a PF 23/68 (fixture A). 2) Livello 6 → 1 → 6 col "−"/"+" del piano. 3) Di nuovo a L1, danno dal gestore PF fino a 5 PF, poi L1 → 6. 4) Di nuovo a L1, cura fino al massimo (18/18), poi L1 → 6 e F5.
- Atteso / osservato: 1) a L1 la barra dice "18 / 18 PF" (salvato `hitPoints.dormantCurrent: 23`), tornando a L6 "23 / 68 PF" / ok. 2) PF portati a 5 a L1 (dormiente scartato) → a L6 "5 / 68" / ok (vale il valore scelto). 3) Curato al massimo a L1 (18/18) → a L6 "68 / 68", invariato dopo F5.
- Osservazione (non la conto come KO): nel caso "curato al massimo a L1" la risalita porta a PF pieni 68/68, non 18/68; è coerente con "PF pieni restano pieni", ma se la regola voluta è "vale il valore scelto" come numero (18) il coordinatore deve confermare quale delle due.
- Screenshot: shots/p5-L1.png, p5-ritorno.png, p5-5-risalito.png, p5-7-risalito.png
- File sospetto: n.d.
- Gravità: –

### P6 — Riposo con dedica (SOLO la prima metà provata: Mago L4 con Dedica del Chierico)
- Esito: OK per il Mago con dedica; **non provato** il Chierico L5 / Fonte Divina 5/5
- Passi: 1) PG "QA Mago Dedica" = fixture A con `classId` Mago, L4, `feats` seminati `cleric-dedication` (L2) e `basic-cleric-spellcasting` (L4) con `source/slotType:'class'` (il ricalcolo crea da solo `archetypeEntry` Chierico con slot rango 1 max 1). 2) Tab Incantesimi → "+ Aggiungi incantesimo" (la seconda, sezione "Incantesimi di archetipo") → Guarigione → "+ Impara incantesimo". 3) Slot della dedica speso cliccando le icone slot (`.slot-icons`) del rango 1 della sezione. 4) F5. 5) Livello 4 → 1 (`dormantArchetypeEntries` compare in `spellcasting`) → Riposo → Riposo lungo → "Esegui Riposo Lungo (8 ore)". 6) Livello 1 → 4. 7) F5.
- Atteso / osservato: dopo lo spendio `archetypeEntry.spellSlots[1] = {max:1, used:1}`, invariato dopo F5; a L1 l'entry è dormiente (nessun `archetypeEntry` in `spellcasting`); dopo il riposo lungo a L1 e il ritorno a L4 → `{max:1, used:0}`, libero anche dopo F5 / ok.
- Screenshot: shots/p6a-1b.png (sezione dedica), p6a-2.png, p6a-6.png
- File sospetto: n.d.
- Gravità: –
- Nota: gli slot della dedica si spendono dalle icone slot del rango (non c'è un pulsante "Lancia" sulla riga dell'incantesimo di dedica: è il comportamento del pannello, non l'ho giudicato un difetto).

### P6b — Chierico L5: Fonte Divina (giro 2, sessione "QA L1-L9 desktop giro 2")
- Esito: OK
- Passi: 1) PG "QA Chierico" = fixture A con `classId` Chierico (`EizrWvUPMS67Pahd`), L5, SAG/CAR alte, senza talenti (il ricalcolo crea da solo `restrictedSlots` divine-font rango 3, max 5, `allowed:['heal']`). 2) Tab Incantesimi, gruppo "Fonte Divina": clic sulle 5 icone slot disponibili. 3) Livello 5 → 4 → 5. 4) F5. 5) Livello 5 → 4, Riposo → Riposo lungo → "Esegui Riposo Lungo (8 ore)", poi 4 → 5. 6) F5.
- Atteso / osservato: slot spesi 5/5 → a L4 il rango diventa 2, max 4, `used:4` con `dormantRestrictedUsed {"divine-font":5}` → tornando a L5 `used:5` di 5 (anche dopo F5) / osservato uguale. Riposo a L4 → `used:0` (dormiente svuotato) → a L5 `used:0` di 5, libero anche dopo F5 / osservato uguale.
- Screenshot: shots/p6b-0.png, p6b-1-spesi.png, p6b-3-L5.png, p6b-6-L5-libero.png
- File sospetto: n.d.
- Gravità: –
- Nota: subito dopo i 5 clic la lettura di `localStorage` mostrava ancora `used:0` (salvataggio asincrono, solo timing della lettura): il valore corretto (5 spesi, dormiente 5) si vede alla lettura dopo il cambio di livello.

### P7 — Lingua ("Liv." e modale Oracolo) (giro 2)
- Esito: OK
- Passi: 1) Guerriero L6 (fixture A, 1440×900): scansione del testo di tutte le tab della scheda (Armi, Difesa, Equipaggiamento, Risorse, Dettagli, Talenti, Azioni, Note), del selettore "+ Aggiungi arma", del selettore dello slot talento del piano e delle pagine `/browse/feats`, `/browse/spells`, `/browse/equipment` (regex: `Lv`, `Lv.`, `Feast`, `Cursebound`, `Major/Extreme/Greater Curse`). 2) Oracolo (fixture A con `classId` Oracolo `pWHx4SXcft9O2udP`, mistero Fiamme `mystery_flames`) a L5, L12 e L17: apertura del modale dal nome classe, scansione delle 5 tab (Panoramica, Mistero, Maledizione, Incantesimi, Talenti).
- Atteso / osservato: nessun "Lv" né "Lv." ovunque; "Liv. 1" nella tab Talenti; nel modale Oracolo "Valore Vincolato dalla Maledizione 0 / 2", "Talenti Vincolati dalla Maledizione", "Sblocca: Liv. 11 (Maledizione Maggiore)" e "Sblocca: Liv. 17 (Maledizione Estrema)" a L5 (solo la seconda a L12, nessuna a L17), "(Disponibile Liv. 11/17)", "Iniziale (Liv. 1)", "Avanzato (Liv. 6)", "Maggiore (Liv. 12)", "Rivelazione Avanzata/Maggiore (Liv. 6/12)"; nessuna occorrenza di "Feast", "Cursebound", "Major/Extreme Curse" / osservato uguale a quanto atteso.
- Screenshot: shots/p7-oracolo-maledizione.png, p7-browse-feats.png, p7-picker-armi.png, p7-picker-talento.png
- File sospetto: n.d.
- Gravità: –
- Osservazione (cosmetica, non la conto come KO): i tag di livello nelle pagine `/browse/*` si leggono "LIV 4" (senza punto; chiave `ui.levelShort: 'Liv'` in `src/i18n/it.ts:2360`, il maiuscolo è CSS), mentre scheda e modali usano "Liv. N" (`ui.levelAbbr`). Il coordinatore decide se uniformare.
### P8 — Layout 768/1024/1440 (giro 2)
- Esito: OK (con due osservazioni cosmetiche a 768, fuori dai criteri)
- Passi: 1) Guerriero L6 (fixture A) aperto a 1440, 1280, 1024 e 768 px (altezza 900). 2) Per ogni larghezza: `.desktop-layout` visibile, assenza di overflow orizzontale del documento, larghezza e `scrollWidth`/`clientWidth` di ciascun `.character-tab`, clic sulle tab Difesa, Talenti, Equipaggiamento.
- Atteso / osservato: a 768 la scheda è visibile (non vuota): `.desktop-layout` `display:flex` 768×900, nessun `.mobile-sheet-host`, testo del body 3439 caratteri, piano livelli, abilità, CA/PF e armi a schermo; tab navigabili (Difesa/Talenti/Equipaggiamento rispondono). Le 8 etichette (Armi, Difesa, Equipaggiamento, Risorse, Dettagli, Talenti, Azioni, Note) sono intere a tutte le larghezze: nessuna con `scrollWidth > clientWidth`, la strip va a capo (`flex-wrap: wrap`; a 1024 e 768 su due/tre righe, a 1440/1280 su una) e nessun overflow del documento (0 px) / osservato uguale.
- Screenshot: shots/p8-1440.png, p8-1280.png, p8-1024.png, p8-768.png (+ `-equip` per la tab Equipaggiamento)
- File sospetto: n.d.
- Gravità: –
- Osservazioni a 768 px (cosmetiche, non fanno KO): nell'intestazione il nome "Avvent…" è troncato con ellissi e "VELOC 30 f" è tagliato ("30 ft" non entra); nel menu "Contesto dell'iniziativa" il testo "Esplorazione / combattimer" è tagliato nel select.

## Giro 2 (sessione "QA L1-L9 desktop giro 2"): P6b OK, P7 OK, P8 OK. Porta 5193, un solo Chromium, profilo sempre `fresh:true`, 1440×900 (P8 anche 1280, 1024, 768), lingua IT; PG seminati dalla fixture A (Chierico L5, Oracolo L5/L12/L17 e Guerriero L6 derivati); stato: dev server 5193 fermato a fine giro.

## Anomalie fuori lista (una riga l'una)
- (giro 2) A 768 px l'intestazione tronca il nome ("Avvent…") e la velocità ("30 f"), e il select del contesto d'iniziativa taglia "Esplorazione / combattimer" (cosmetica).
- (giro 2) Tag di livello di `/browse/*`: "LIV N" senza punto (`ui.levelShort`), mentre scheda e modali dicono "Liv. N" (cosmetica).
- **"Cleric Incantesimi di archetipo"**: l'intestazione della sezione incantesimi di una dedica mostra il nome inglese dell'archetipo ("Cleric", `src/components/desktop/SpellsPanel.tsx:1683`: `${archetypeEntry.archetype} ${t('spells.archetypeSpellcasting')}`; `archetype` è il nome inglese). Testo inglese in UI italiana (bassa).
- `/browse/feats`: il tag di livello nel browser è "LIV 8" (senza punto), mentre il fix lingua parla di "Liv. N" altrove (da guardare in P7).

## Cosa non è stato verificato
- P6 seconda metà (Chierico L5, Fonte Divina 5/5 spesi → L4 → L5 → riposo a L4 e risalita).
- P7 e P8 per intero; P3: picker di slot talento nella scheda (solo la pagina `/browse`), una/due mani delle armi.
- Mobile (non richiesto in questa lista).

## Chiusura (stato della sessione)
- Dev server 5193 da fermare/fermato a fine sessione; script e screenshot in `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\8199260c-b8b2-4c63-aedf-9b1a4082b24d\scratchpad\qa` (`p1.mjs`…`p6a.mjs`, `c.mjs` ponte verso `scripts/qa/lib.mjs`; profili Chromium NON riutilizzabili: usare sempre `fresh:true`, altrimenti "Target page, context or browser has been closed").
- Sintesi: P1 OK, P2 OK, P3 KO parziale (bug nome duplicato «Protezione Duratura»), P4 OK, P5 OK, P6 OK solo Mago, P7/P8 non provati.
