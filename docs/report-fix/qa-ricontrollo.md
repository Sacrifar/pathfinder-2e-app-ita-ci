# QA ricontrollo dopo i fix

Porta 5213, lingua IT, 1440x900 (mobile 375x812 dove indicato). Cartella di lavoro e screenshot: `C:/Users/sacri/AppData/Local/Temp/claude/0a40d0c885f121c4/7ecdc009-90ce-4ab6-a31d-827d1afe0832/scratchpad/qa/shots/`. Solo report, nessun fix.

### P1 — Chimera's Claw
- Esito: OK
- Passi: 1) fixture `A-guerriero-hardlight-buckler-L6` 2) Armi → "+ Aggiungi arma" → "Artiglio della Chimera" → Regala 3) "Opzioni arma" → sezione "OPZIONI OGGETTO" con select "Scelta" (— seleziona — / Testa di gatto / Testa di drago / Testa di capra) 4) Testa di drago + Regala; poi Testa di gatto + Regala; lettura della card arma. Ripetuto a 375 px.
- Atteso / osservato: con Testa di drago compare "+2 Veleno Artiglio della Chimera [Solo se non è critico]" senza "solo se: Dragon Head"; con Testa di gatto la voce scompare / OK identico a 1440 e 375, nessun overflow orizzontale.
- Screenshot: shots/p1-Testadidrago-m.png, shots/p1-Testadigatto-m.png (desktop: p1-Testadidrago.png, p1-Testadigatto.png)
- File sospetto: n.d.
- Gravità: n.d.

### P2 — Spell Trickster
- Esito: OK
- Passi: 1) fixture `H-guerriero-spell-trickster-L16` 2) lettura del piano livelli (L2, talento di classe "Dedizione del Truffatore Magico") a 1440 e a 375 (tab Creazione)
- Atteso / osservato: la riga "…SPELL TRICKSTER 1" è seguita da "Scelta richiesta"; la riga "…SPELL TRICKSTER 2" è seguita da "Non selezionato" (desktop) / dalla riga successiva senza avviso (mobile, la riga 2 non ha "Scelta richiesta" nel testo dell'elemento) / come atteso.
- Screenshot: shots/p2.png, shots/p2-m.png
- File sospetto: n.d.
- Gravità: n.d.

### P3 — Sai Chi Sono Io? + Camminatore sulla Ragnatela
- Esito: OK (con una nota bassa)
- Passi: 1) fixture costruita nello scratchpad (`g-dandy.json`: da `F-guerriero-monk-dedication-L16`, feats = Dedizione del Damerino L2 + `do-you-know-who-i-am` con `featId` = rawId `1Z4ps6u7RtA57ksK`, Intimidire maestro; con lo slug il talento non si risolve e resta "do-you-know-who-i-am" a schermo) 2) pannello Effetti situazionali → "Opzioni dei talenti" → select "Sai Chi Sono Io?" 3) `H-guerriero-web-walker-L16`, stesso select "Camminatore sulla Ragnatela" (— nessuna — / Altri effetti che intrappolano / Ragnatele).
- Atteso / osservato: "— nessuna —": nessun "+1 Intimidire"; Città: "+1 Circostanza – Intimidire"; Metropoli: "+2 Circostanza – Intimidire"; ritorno a nessuna: sparisce / OK. Web Walker senza scelta: nessun +2; con "Ragnatele": "+2 Circostanza – CA, Tutti i tiri salvezza (Camminatore sulla Ragnatela)" e riga "Modifica del grado di successo … Successo → successo critico – Tiri salvezza" / OK. Etichette in italiano ("Ragnatele", "Camminatore sulla Ragnatela"). Nota: senza scelta la riga "Modifica del grado di successo (…; solo se: Ragnatele)" resta elencata nel pannello (è un'informazione condizionata alla scelta, non un modificatore numerico): se si voleva nasconderla del tutto, non lo è.
- Screenshot: shots/p3-web-none.png, shots/p3-web-ragn.png, shots/p3-dandy-final.png
- File sospetto: src/utils/situationalEffects.ts (solo per la nota)
- Gravità: bassa (solo la nota)

### P4 — Punto focus (Blessing of the Sun Gods)
- Esito: OK
- Passi: 1) fixture nello scratchpad (`g-sun.json`, da `F-guerriero-monk-dedication-L16` con solo Dedizione del Leone Splendente al L2, rawId `rJ1XxUEACaQA9Lyo`) 2) slot "Talento di classe" L4 → "Benedizione degli Dèi del Sole" → riga figlia "Dominio della divinità" → Fuoco 3) tab Incantesimi → Incantesimi di focalizzazione 4) "Lancia" su Raggio di Fuoco (spesa) 5) livello −1, +1, +1, −1 con i pulsanti del piano.
- Atteso / osservato: appena nata la riserva ha 1 icona `focus-icon available` (non "used"); dopo "Lancia" `focus-icon used`; a ogni cambio di livello (15, 16, 17, 16) resta `used`, non si ricarica / OK.
- Screenshot: shots/p4-focus1.png, shots/p4-cast.png, shots/p4-focus2.png
- File sospetto: n.d.
- Gravità: n.d.

### P5 — Oggetti con modalità
- Esito: OK (1 anomalia di lingua bassa)
- Passi: 1) fixture `H-guerriero-oggetti-con-modalita-L16` 2) tab Equipaggiamento → clic sul nome "Scialle delle Stagioni" → "Opzioni oggetto" → select "Scelta" 3) idem "Visiera Pharasmina" 4) pannello Effetti situazionali (aperto di default, desktop). Selezione e dettaglio ripetuti a 375 px (non letta la velocità né il pannello situazionale su mobile).
- Atteso / osservato: Scialle: opzioni "Primavera / Estate / Autunno / Inverno"; Primavera → velocità 30 → 35 ft (desktop) / OK. Visiera: "Penetrare la notte / Rivelare l'invisibile / Vedere oltre la morte", descrizione "12d6 spirituale" / OK. Pannello: "+1 Oggetto – Tempra (…solo se: Stagione corrente (Scialle delle Stagioni))", "+5 Oggetto – Velocità (…solo se: Primavera)", "+2 Oggetto – Diplomazia (…solo se: Azione: Fare Buona Impressione)" (nessun "Solo con azione: Solo con azione") / OK. Nessun overflow orizzontale a 375.
- Anomalia: nel blocco "Dipendono dal bersaglio o dal tiro" la voce si chiama "Senso: See Invisibility" (inglese; "Scurovisione" è tradotta). Probabile `senseLabel`/tabella sensi senza "see-invisibility" (es. src/utils/choiceLabel.ts o dove si generano le etichette "Senso: …").
- Screenshot: shots/p5-Scialle.png, shots/p5-d-Scialle.png, shots/p5-d-Visiera.png, shots/p5-d-Scialle-m.png
- Gravità: bassa (solo See Invisibility)

### P6 — Devout Magic e divinità
- Esito: OK
- Passi: 1) `H-guerriero-devout-magic-L16`: riga "MAGIA DEVOTA — INCANTESIMO FOCUS" (non c'è tab Incantesimi: la scelta è nel piano livelli) → modale con "Scudi dello Spirito / Imposizione delle Mani / Tocco del Vuoto" → Imposizione delle Mani → Accetta 2) Dettagli → Biografia → "Seleziona divinità: + Seleziona" → lista senza ricerca poi Abadar 3) `/browse` → Divinità, Calistria e Gozreh.
- Atteso / osservato: riga e modale mostrano "Imposizione delle Mani" (nessun "Lay on Hands"); Abadar: "Incantesimi del chierico: 1: Oggetto Illusorio, 4: Creazione, 7: Palazzo Planare", nessuna descrizione lunga inglese, la lista contiene "Atei e Agenti Liberi" / OK. `/browse` Divinità: tab "Divinità" intera (x 304–401, non tagliata) a 1440 px / OK. Calistria: "Arma preferita: Frusta · Fonte divina: Entrambi"; Gozreh: "Arma preferita: Tridente · Fonte divina: Guarigione" (italiano; nessuna delle due mostra più armi nel dato, quindi il caso "più armi" non è stato provato).
- Screenshot: shots/p6-devout-row.png, shots/p6-abadar.png, shots/p6-browse-tab.png, shots/p6-browse-Calistria.png, shots/p6-browse-Gozreh.png
- File sospetto: n.d.
- Gravità: n.d.

### P7 — Modali di classe
- Esito: OK (con anomalie di lingua residue, vedi sotto)
- Passi: 1) `D-evocatore-eidolon-L5`: clic sul nome della classe nella barra in alto → "Gestione Evocatore" → tab Panoramica/Eidolon/Abilità/Talenti; etichetta CD nella colonna centrale 2) `D-strega-famiglio-L5`: etichetta CD 3) `H-necromante-L5`: modale "Necromante", tutte le tab.
- Atteso / osservato: "CD DI CLASSE (EVOCATORE)" e "CD DI CLASSE (STREGA)" / OK. Panoramica Evocatore: descrizione dell'eidolon tutta in italiano ("Eidolon Bestia … Tradizione: primeva. Tratti: bestia, eidolon …") / OK. Necromante: tab "Panoramica / Incantesimi sepolcrali / Schiavi / Talenti", "Bomba Necrotica", nessun "della Tomba" / OK.
- Anomalie (fuori dai punti del brief, solo elencate): tab Evocatore "Abilità": "Link Spells", "HP: 58", "Boost Eidolon" nel testo; modale Necromante: "8d12 void (~52)", "danni vitality", "il thrall", "Grave Focus" nella tab Incantesimi sepolcrali/Schiavi, "Scelta: Non scelto" ripetuto due volte in testa ai tab (stato PG senza scelte).
- Screenshot: shots/p7-D-evocatore-eidolon-L5-1.png, shots/p7-H-necromante-L5-1.png
- File sospetto: src/components/desktop/NecromancerModal.tsx (stringhe EN), src/components/desktop/SummonerModal.tsx
- Gravità: cosmetica/bassa

### P8 — Vuoto nel selettore talenti a 375 px (MISURA, non fix)
- Esito: misurato (il vuoto c'è ancora)
- Passi: 1) `F-guerriero-monk-dedication-L16` a 375x812, tab Creazione 2) ultimo slot "Talento di classe" (11° di 11) 3) ricerca "Avanzat" (1 risultato: "Addestramento Armi Avanzate", Liv 6) 4) `getBoundingClientRect` + `getComputedStyle` + scansione dei CSS che matchano `.feat-kind-hint`.
- Misure: `.feat-kind-hint` top 265.4, bottom 503.2, **altezza 237.8 px** (il testo "Altri risultati per questa ricerca in un'altra scheda: Talenti di archetipo (1)" ne occupa ~20); primo `.browser-item` top 519.2 → distanza hint→item 16 px (8 di `margin-bottom` dell'hint + 8 di `padding` di `.browser-list`). Il vuoto visibile (~218 px) è quindi interno all'hint, che si è esteso. Fratelli nel `.selection-modal.feat-browser-modal` (flex column, 812 px): modal-header 73, browser-filters 131, type-tabs `.feat-kind-tabs` 61.4, **`.feat-kind-hint` 237.8**, `.browser-content` 231.8, modal-footer 69. `.browser-list` (parent del primo item) 57.5 px, `block`, padding 8, nessun min-height.
- Regola CSS responsabile (computed `flex: 1 1 auto; min-height: 0; overflow-y: auto` sull'hint, mentre `desktop.css:11070` gli dà solo `margin: 0 16px 8px; font-size: 13px`): `src/styles/mobile-character-sheet.css:334` → `body:has(.mobile-sheet-host) .modal-overlay > .selection-modal > :not(.modal-header, .modal-footer, .browser-filters, .type-tabs) { flex: 1 1 auto; min-height: 0; max-height: none; overflow-y: auto; overflow-x: hidden; }`. Siccome `.feat-kind-hint` non è nell'elenco delle esclusioni del `:not(...)`, riceve `flex: 1 1 auto` e si divide lo spazio libero con `.browser-content` (anch'esso 1 1 auto): 237.8 contro 231.8 px. Fix naturale: aggiungere `.feat-kind-hint` (o `.feat-kind-tabs`, già escluso come `.type-tabs`) al `:not(...)` o dare all'hint `flex: 0 0 auto`.
- Screenshot: shots/p8-search.png
- File sospetto: src/styles/mobile-character-sheet.css:334
- Gravità: media (layout)

---

## Console
Solo warning `[proficiency]` e meta apple-mobile-web-app-capable (rumore); verificato dal file `console.log` della cartella di lavoro: nessun errore reale dell'app (nessun `[pageerror]`).

## Anomalie fuori lista (solo elencate)
- P5: "Senso: See Invisibility" non tradotto nel blocco "Dipendono dal bersaglio o dal tiro" (Visiera Pharasmina).
- P7: stringhe inglesi residue nelle modali Evocatore ("Link Spells", "HP", "Boost Eidolon") e Necromante ("8d12 void", "vitality", "thrall", "Grave Focus"); "Scelta: Non scelto" duplicato in testa alla modale Necromante.
- P3: senza scelta, il Camminatore sulla Ragnatela elenca comunque la riga "Modifica del grado di successo (… solo se: Ragnatele)".
- Le fixture `H-guerriero-spell-trickster-L16` ecc. con `featId` slug: un talento con slug al posto del rawId non si risolve a schermo (vedi P3; non un bug segnalato, è la convenzione nota di AGENTS.md).

## NON verificato
- P3: il valore applicato nel tiro (finestra dadi 3D) e Lethal Finisher/Death from Above; il totale di Intimidire non è stato riletto (solo i modificatori elencati).
- P5: su 375 px non letti la Velocità né il pannello situazionale; la rimozione dello Scialle dall'inventario.
- P6: Calistria e Gozreh mostrano un'unica arma preferita nel dato, quindi il caso "più armi" non è stato esercitato (ne resta da provare una con più armi, es. una divinità con due armi); non cambiata la divinità del PG fino alla scheda (solo la lista/dettaglio).
- P7: la modale Strega (solo l'etichetta CD letta), Evocatore tab Eidolon/Talenti non lette per intero.
- Fixture nuove usate solo nello scratchpad (`g-dandy.json`, `g-sun.json`): non aggiunte al repo.

## Stato
Porta 5213 usata; dev server fermato a fine lavoro (vedi messaggio al coordinatore).
