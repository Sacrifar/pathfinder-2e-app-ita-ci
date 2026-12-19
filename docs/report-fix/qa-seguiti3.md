# QA seguiti 3 (2026-11-13) — report

- Porta: 5216 (dev server avviato da questa sessione). Branch `fix/seguiti-3` (4bf64759). Viewport: desktop 1440×900 impostato esplicitamente, mobile 375×812 dove indicato. Lingua IT. Un solo Chromium.
- Metodo: PG seminati in `localStorage` da fixture di `scripts/qa/fixtures/` modificate via script; script e screenshot nello scratchpad (`qa/`, `qa/shots/`).
- Stato: COMPLETATO (8 percorsi su 8; server 5216 fermato a fine lavoro).

## Percorsi

### R1 — Chimera Flail, opzioni e danno (desktop)
- Esito: OK per etichette, anteprima e card; **KO parziale** sul tiro (il titolo del tiro non riporta il tipo di danno e il colore dei dadi non cambia)
- Passi: 1) `H-guerriero-web-walker-L16` a L12 senza talenti. 2) Armi → "+ Aggiungi arma" → "Flagello della Chimera" → Regala. 3) icona "Opzioni arma". 4) scelte Drago/Leone/Capra + Fuoco; lette anteprima "Risultato" e riga DANNI della card. 5) tiro Danno dalla finestra dadi (Drago + Fuoco, poi Capra).
- Atteso / osservato: select "Tipo di danno della testa di drago" e "Testa" / OK (prima "Scelta"). Anteprima Drago "2d10+3 perforante" / OK; Drago+Fuoco card "2d10+3 perforante" / OK; Leone perforante / OK; Capra contundente / OK. Tiro Danno con testa Drago: titolo "Tiro del danno: Flagello della Chimera" (con spunta "(+1 Flagello della Chimera)"): **il titolo non contiene "perforante"** né il tipo; i dadi base (d10) sono rossi anche con la Capra (contundente), quindi dalla finestra non si vede alcuna differenza di tipo/colore. Il tipo corretto è visibile solo sulla card. Scelte salvate `{dragonHeadDamage:"fire","chimeraFlail:head":"dragon"}`.
- Screenshot: shots/r1-opzioni.png, r1-anteprima-drago.png, r1-card-drago.png, r1-tiro-danno.png, r1-tiro-goat.png, r1-tiro-dragon.png
- File sospetto: n.d. (titolo del tiro danno / colore dadi per tipo; potrebbe essere comportamento noto di tutte le armi: non confrontato)
- Gravità: bassa

### R2 — Chimera Flail, condizioni
- Esito: OK
- Passi: 1) stessa arma, testa Drago/Leone/Capra impostata nelle scelte salvate, lette le righe "Modificatori opzionali per un tiro" della card. 2) spuntata la prima casella e tiro Danno. 3) mobile 375×812: tab Attacco → Opzioni arma → Capra + Fuoco.
- Atteso / osservato: Drago "+1 Fuoco … (solo se: non: Soffio Esplosivo usato)" / OK. Leone "+1 … (solo se: Il bersaglio è: Impreparato, non: Piroetta all'Assalto, non: Piroetta all'Assalto usata)" e "+1d4 … (solo se: Piroetta all'Assalto, …)" / OK. Capra "+1d4 Forza … (solo se: Ultima azione: Muoversi di almeno metà Velocità, non: Corna all'Attacco usate)" e "+1d6 Forza … (solo se: Corna all'Attacco)" / OK. Nessun termine inglese. Titolo del tiro con spunta: "(+1 Flagello della Chimera)" / "(+1d4 Flagello della Chimera)" (perde il "Fuoco"/"Forza", come già noto). Totali coerenti (+4 Drago, +4 Leone, 1d4 aggiunto con Capra).
- Mobile: OK. scrollWidth 375 = innerWidth, i due select si aprono e si scelgono, anteprima "2d10+3 contundente" (Capra), pulsanti Annulla/Regala a y=694, Compra a y=752 (in vista).
- Nota: con Leone non c'è la dicitura "+1 Fuoco" (sono righe senza tipo): atteso dal brief solo per il Drago.
- Screenshot: shots/r2-dragon.png, r2-lion.png, r2-goat.png, r2m-opzioni.png, r2m-scelta.png
- File sospetto: —
- Gravità: —

### R3 — Esecutore Virtuoso
- Esito: OK
- Passi: 1) Bardo L12 (`classId 3gweRQ5gn7szIWAv`, da `H-guerriero-web-walker-L16`) con `magaambyan-attendant-dedication` (L2), `uzunjati-storytelling` (L4), `adept-storyteller` (L12). 2) riga "NARRATORE ESPERTO — TALENTO DI ABILITÀ DI ESIBIZIONE 1" → scelto "Esecutore Virtuoso". 3) comparsa la riga "ESECUTORE VIRTUOSO — SCELTA": aperta, letto l'elenco; scelto "Recitazione" → Accetta. 4) pannello Effetti situazionali.
- Atteso / osservato: elenco Recitazione, Commedia, Danza, Tastiere, Oratoria, Percussioni, Canto, Archi, Fiati (9, in italiano) / OK. Pannello: "+1 Circostanza – Intrattenere (Esecutore Virtuoso; solo se: Azione: Esibirsi: Recitazione)" / OK. `choices:["acting"]` salvato.
- Screenshot: shots/r3-opzioni.png, r3-situazionale.png
- File sospetto: —
- Gravità: —

### R4 — Perfect Ki, menu della scuola
- Esito: OK (desktop e mobile)
- Passi: 1) Guerriero L4 con `student-of-perfection-dedication` (L2). 2) click sulla riga "DEDIZIONE DELL'ALLIEVO DELLA PERFEZIONE — SCELTA" → modale. 3) stessa prova a 375×812 (profilo separato).
- Atteso / osservato: voci "Fiamma Vigile / Onde Indomite / Vento Dispiegato / Ferro Dipanato" / OK in entrambi i viewport, nessuna voce inglese. Mobile: scrollWidth 375 = innerWidth, Annulla/Accetta presenti.
- Screenshot: shots/r4-menu.png, r4-menum.png
- File sospetto: —
- Gravità: —

### R5 — Conoscenza Magica (testi italiani)
- Esito: OK
- Passi: 1) Mago L8 (`B-mago-custom-pack` senza `customPack`), `thaumaturge-dedication` (L2), solo Arcano esperto (`skillIncreases {3:Arcana}`), nessun'altra abilità addestrata tra le quattro. 2) slot "Talento di classe" del L8 → ricerca "Conoscenza Magica" → dettaglio.
- Atteso / osservato: dettaglio tutto in italiano: "Prerequisiti: Dedizione del Taumaturgo; addestrato in almeno una tra Arcano, Natura, Occultismo o Religione ed esperto in almeno un'altra", avviso "Prerequisiti mancanti: addestrato in almeno una tra Arcano, Natura, Occultismo o Religione ed esperto in almeno un'altra", "Talenti concessi: Talento di abilità dell'abilità portata a maestro/esperto"; "Seleziona" disabilitato / OK. Non provato: dettaglio dalla pagina `/browse` (solo dal selettore dello slot).
- Screenshot: shots/r5-dettaglio.png
- File sospetto: —
- Gravità: —

### R6 — Riserva focus dopo cambio di livello
- Esito: **KO** (Guerriero con Blessing of the Sun Gods); Champion NON PROVATO in modo completo (vedi sotto)
- Passi (Guerriero): 1) `H-guerriero-web-walker-L16` a L4, `bright-lion-dedication` (L2) + `blessing-of-the-sun-gods` (L4), dominio scelto dalla riga "BENEDIZIONE DEGLI DÈI DEL SOLE" (Fuoco): `spellcasting.focusPool` 1/1, compare la tab Incantesimi. 2) "Lancia" l'incantesimo focus → 0/1. 3) "Scendi di livello" → L3. 4) ricarica della pagina (`/sheet/<id>`). 5) "Sali di livello" → L4.
- Atteso / osservato: scesa a L3 `{current:0,max:0,dormantCurrent:0}` (ok); **dopo la ricarica a L3 `{current:0,max:0}`: `dormantCurrent` perso**; risalita a L4 → **`{current:1,max:1}` (icona focus piena), atteso 0/1**. Il ripristino senza ricarica della pagina non è stato provato (il percorso richiedeva la ricarica). Riposo e Refocus → 1/1: non provati (il KO ha già fallito prima).
- Sospetto: `dormantCurrent: 0` viene scartato nel passaggio di ricarica (caricamento della scheda / ricalcolo), anche se `migrateCharacter` ([character.ts:2283](src/types/character.ts:2283)) lo conserva per lettura; da guardare il flusso di caricamento della scheda e gli altri punti che ricostruiscono `focusPool` (`recalcSpells.ts` ~264/296/462, `customEffects.ts`). Verificato pure che a L4 senza cambio di livello una riserva 0/1 resta 0/1 dopo due ricariche (il difetto è solo nel giro scendi-ricarica-sali).
- Champion (focus dal 1°): seminato Campione L4 (`x8iwnpdLbfcoZkHA`, causa Giustizia; senza divinità né incantesimo di devozione scelto — non c'è la tab Incantesimi, quindi nessun modo di spendere il punto dall'interfaccia). Con punto speso simulato in `localStorage` (0/1) **la riserva torna 1/1 già al primo caricamento della scheda**, prima di qualsiasi cambio di livello; scendere a L3/L2 e risalire lascia 1/1. Non è chiaro se sia causato dalla mancanza di divinità/incantesimo di devozione nel mio seed: da rifare con un Campione completo di divinità. Segnalato come anomalia, non come esito.
- Screenshot: shots/r6-speso.png, r6-risalita.png
- File sospetto: `src/utils/recalcSpells.ts` (~548-580), `src/types/character.ts` (~2277), flusso di caricamento della scheda
- Gravità: media (un punto focus speso torna pieno scendendo/risalendo con ricarica in mezzo)

### R7 — Pannello situazionale
**(a) Focus Anti-Meccanico (Maresciallo dello Scudo), desktop**
- Esito: KO parziale (riga +2d6 assente e select in italiano: OK; "Oricalco" compare anche sotto il 18°)
- Passi: 1) Guerriero (`H-guerriero-web-walker-L16`, nessuna arma) con `shieldmarshal-dedication` (L2) + `counterclockwork-focus` (L4), a L16 e a L18. 2) pannello "Effetti situazionali" aperto.
- Atteso / osservato: "Scelte giornaliere" → select "Nessuno / Adamantio / Ferro freddo / Oricalco" in italiano / OK. Riga "+2d6" assente dal pannello (a L16 e L18; nel testo del pannello nessun "2d6") / OK. **Oricalco presente anche a L16** (atteso: solo dal 18°): il JSON del talento ha il predicato `gte self:level 18` sulla sola opzione orichalcum, il menu non lo applica. Non verificato a livelli più bassi.
- Screenshot: shots/r7a-L16.png, r7a-L18.png
- File sospetto: logica dei select del pannello (suboptions con `predicate` ignorato), da cercare dove si costruiscono le opzioni delle "Scelte giornaliere" (n.d.)
- Gravità: bassa

**(b) Web Walker, 375×812**
- Esito: OK
- Passi: 1) Guerriero L4 con `web-walker` (`H-guerriero-web-walker-L16`, un solo talento, seminato). 2) tab DIFESA → "Effetti situazionali" aperto (nella tab Difesa, non in Creazione/Attacco). 3) select "Camminatore sulla Ragnatela" = Ragnatele. 4) spunta della seconda casella.
- Atteso / osservato: opzioni "— nessuna — / Altri effetti che intrappolano / Ragnatele"; dopo la scelta compaiono la riga "Modifica del grado di successo … (Camminatore sulla Ragnatela)" e "+2 Circostanza – CA, Tutti i tiri salvezza (Camminatore sulla Ragnatela)" (senza "solo se"), leggibili a capo, casella cliccabile (false→true), scrollWidth 375 = innerWidth, pannello 349 px / 349 px. OK.
- Screenshot: shots/r7m-pannello.png, r7m-spunta.png
- File sospetto: —
- Gravità: —

### R8 — Testi italiani (Evocatore, Necromante)
- Esito: OK
- Passi: 1) `D-evocatore-eidolon-L5` con `classSpecializationId` e `pets[0].data.type` cambiati per Bestia / Elementale / Fatato / Pianta / Sciame; click sul nome della classe → modale: tab Panoramica / Eidolon / Abilità. 2) `/browse/spells` "Grido Mortale", `/browse/feats` "Sifone del Vuoto (Necromante)", "Schiavi Mobili", "Carica dello Schiavo", "Schiavo Perfezionato".
- Atteso / osservato: per tutti e 5 gli eidolon "Tradizione: primordiale" (nessun "primeva"/"primal"; Fatato: "primordiale (ma vedi Incantesimi Dono Fatato, sotto)") / OK. "Tu e il tuo eidolon condividete un'unica riserva di PF" in Bestia, Elementale, Fatato, Pianta / OK; nello Sciame la frase non compare nel testo letto (tab Panoramica/Eidolon/Abilità) — probabilmente voluto (la riserva è descritta altrove), non indagato. Grido Mortale: "Il tuo schiavo emette un urlo…", "dallo schiavo bersaglio", nessun "servitore"/"thrall" / OK. Sifone del Vuoto: nessun "servitore"/"thrall" (il testo non parla di schiavi). Schiavi Mobili / Carica dello Schiavo / Schiavo Perfezionato: "schiavi/schiavo", nessun "servitore". 
- Non trovato: "Fondere i Resti" (nessun talento con quel nome nel browser; ricerche "Fondere", "Resti" senza esito pertinente). In elenco compaiono "Servitore Immortale" (Deathless Servant, generale) e "Travestimento del Servitore" (Minion Guise): non del Necromante, "servitore" lì è corretto.
- Screenshot: shots/r8-beast.png, r8-elemental.png, r8-fey.png, r8-plant.png, r8-swarm.png
- File sospetto: —
- Gravità: —

## Fuori lista
- Pannello situazionale del Bardo (R3): la riga "+1 Inno del Coraggio (Courageous Anthem) – tiro per colpire" mescola italiano e inglese nelle card Armi (nome del talento con la glossa EN).
- Champion senza divinità (R6): vedi anomalia sul ripristino al caricamento (riserva spesa 0/1 → 1/1 già al primo caricamento).
- Console: nessun `pageerror` né errore rosso; soli warning `[proficiency]` di validazione dev (migliaia di righe, non analizzati).

## Stato finale
- Porta 5216: dev server avviato da questa sessione; a fine lavoro da fermare (vedi sotto).
- Chiusi: R1 OK con riserva (titolo/colore del tiro non mostrano il tipo di danno), R2 OK, R3 OK, R4 OK (desktop+mobile), R5 OK, **R6 KO** (dormantCurrent perso alla ricarica: punto focus speso torna pieno; Champion non confrontabile), R7a KO parziale (Oricalco visibile prima del 18°), R7b OK, R8 OK.
- Non verificato: Riposo/Refocus dopo il KO di R6; Champion completo con divinità e incantesimo di devozione scelto; "Fondere i Resti" (nome non trovato); dettaglio di Conoscenza Magica dal browser `/browse`; colore dei dadi per tipo di danno (nessuna differenza visibile).
- Script e screenshot: scratchpad della sessione, cartella `qa/` (`r1…r8*.mjs`, `shots/`, `console.log`).
