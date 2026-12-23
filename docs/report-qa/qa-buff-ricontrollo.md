# QA browser — ricontrollo fase buff e debuff (R1-R5)

- Branch/punta: `fix/buff-debuff` @ b33dbc28. Sessione QA (solo report, nessun fix al codice dell'app).
- Dev server: porta 5184 (fermato a fine lavoro). Un solo Chromium, profili persistenti `qa` (desktop 1440x900) e `qam` (375x812) nella cartella di lavoro dello scratchpad del primo giro.
- Screenshot: `.../48d8dda1-0c8b-41cc-8a74-006f3c07c0f0/scratchpad/qa/shots/` (fuori dal repo).
- PG: quelli del primo giro, seminati da `chars2.json` (dump del localStorage del profilo `qa` del primo giro: Mago, Bardo L5 con Inno Coraggioso già attivo dalla libreria, Taumaturgo, Inventore, Cinetista fixture `E-cineta-weapon-infusion-L5`).

---

### R1 — Bardo, Inno Coraggioso dalla libreria: fonte in italiano e tiro di Volontà
- Esito: OK
- Passi: 1) Bardo L5 con effetto "Inno Coraggioso" attivo (card attiva: "+1 Stato Tiri per colpire / Tiri danno / Tutti i tiri salvezza (situazionale)"). 2) Pannello situazionale: riga "+1 Stato – Tutti i tiri salvezza (Inno Coraggioso; solo se: Paura)". 3) Tiro di Volontà senza spunta: modificatore +9. 4) Spunta la riga e tiro di Volontà: titolo "Tiro salvezza: Volontà (+1 Inno Coraggioso)", modificatore +10; dopo il tiro la spunta si azzera.
- Atteso / osservato: coincidono (fonte in italiano, nessun "Courageous Anthem" a video; +1 sul tiro con la spunta).
- Screenshot: shots/r1-bardo.png, r1-ticked.png, r1-senza.png, r1-con.png
- File sospetto: n.d.
- Gravità: —

### R2 — Bardo, Colpo con arma: spunta Inno, poi Eroismo, tiro attacco e danni
- Esito: OK
- Passi: 1) Bardo L5 azzerato (nessun effetto/buff), arma "Spada Corta" aggiunta con "+ Aggiungi arma" → Regala (card "Tira attacco: +7"). 2) Controllo: dalla card si apre la finestra dadi con le spunte "+1 Inno Coraggioso – tiro per colpire" e "– danno"; spunta attacco → "Attacco: Spada Corta (+1 Inno Coraggioso)", modificatore +8. 3) Scenario: scheda ricaricata, spunte attacco+danno armate, finestra chiusa SENZA tirare, "+Bonus" → preset "Eroismo (attacco)" (card "Tira attacco: +8"), finestra riaperta: resta UNA sola spunta "+1 Inno Coraggioso" (danni) ancora armata. 4) Attacco: titolo "Attacco: Spada Corta" senza suffisso Inno, modificatore +8 (= +7 +1 di Eroismo, NON +9). 5) Danno: "Tiro del danno: Spada Corta (perforante) (+1 Inno Coraggioso)", modificatore +1.
- Atteso / osservato: coincidono (bonus di stato totale +1 all'attacco; danni con +1 dell'Inno).
- Nota: con l'Inno attivato come effetto dalla libreria (Bardo di R1) il +1 attacco/danni è sempre attivo e le spunte della finestra dadi non compaiono (voluto: stesso tipo stato, nessun cumulo); le card arma mostrano già +8 e "1d4+1".
- Screenshot: shots/r2d-ctrl-attacco.png, r2e-eroismo-open.png, r2e-eroismo-attacco.png, r2e-eroismo-danno.png
- File sospetto: n.d.
- Gravità: —

### R3 — Bardo, incantesimo con tiro per colpire (Proiettile Telecinetico), dice box
- Esito: OK
- Passi: 1) Aggiunto "Proiettile Telecinetico" dal browser incantesimi ("+ Impara incantesimo"; trucchetto, attacco +8, CD 18). 2) Dice box dall'icona azioni della riga: spunte "+1 Inno Coraggioso – tiro per colpire" e "+1 Inno Coraggioso – danno". 3) Attacco senza spunta: +8. Con la spunta: "(+1 Inno Coraggioso)", +9. 4) Danno senza spunta: nessun modificatore. Con la spunta: "(+1 Inno Coraggioso)", modificatore +1.
- Atteso / osservato: coincidono. Dopo il tiro la spunta usata si azzera (voluto, "per un tiro").
- Screenshot: shots/r3d-open.png, r3d-attacco-spunta.png, r3d-danno-spunta.png
- File sospetto: n.d.
- Gravità: —

### R4 — Bardo con Dedica del Cineticista: Esplosione Elementale a 1 e 2 azioni con le spunte dell'Inno
- Esito: OK (con un PG ottenuto da seminatura parziale, vedi sotto)
- Costruzione del PG (circa 15 minuti): Bardo L5 azzerato (nessun effetto/buff attivo, quindi le spunte nascono dall'Inno proprio del Bardo). Boost di caratteristica seminati (ascendenza Cos + 4 liberi, Cos 14 al livello 2) per il prerequisito Cos +2; "Dedizione del Cineticista" scelta dall'interfaccia nello slot di classe del livello 2, elemento Fuoco dalla scelta del piano; la tab Impulsi compare. Seminato a mano anche `classSpecializationId` = id Foundry del cancello del fuoco (`PfeDtJBJdUun0THS`): vedi anomalia 1.
- Passi: 1) Card Esplosione Elementale (Fuoco) 1 azione "+9 · 2d6": la finestra dadi offre "+1 Inno Coraggioso – tiro per colpire" e "– danno". 2) Spuntate entrambe e finestra chiusa senza tirare; aperta la card a 2 azioni "+9 · 2d6+2" (Cos +2): offerta UNA sola spunta ("+1 Inno Coraggioso", solo attacco), non armata; nessuna spunta danni. 3) Tiro senza spunte: attacco +9, danno modificatore +2 (solo Cos). 4) Ripetuto spuntando: 1 azione attacco +10 "(+1 Inno Coraggioso)", danno +1 "(+1 Inno Coraggioso)"; 2 azioni attacco +10, danno +2 (Cos assorbe l'Inno, nessun +1 in più).
- Atteso / osservato: coincidono.
- Screenshot: shots/r4j-1a-open.png, r4j-2a-open.png, r4j-2a-danno.png, r4k-1a-danno.png, r4k-2a-attacco.png, r4k-2a-danno.png
- File sospetto: n.d.
- Gravità: —

### R5 — Viewport 375 px: P3 (Esplosione Elementale con Spaventato 1) e R1 (riga situazionale)
- Esito: OK per i controlli misurati (screenshot letto solo per P3; quelli della riga situazionale NON riletti a occhio, budget finito)
- Passi P3: Cinetista fixture con Spaventato 1 (condizione copiata dal desktop), tab ATTACCO a 375x812: card Esplosione Elementale "+11 · 2d6" e "+11 · 2d6+4" (base +12 a 1440 px), senza overflow orizzontale (scrollWidth 375). Dalla card la finestra dadi: "Attacco" modificatore +11.
- Passi R1: Bardo con Inno Coraggioso attivo, tab DIFESA a 375 px: card attiva "Inno Coraggioso / +1 Stato Tiri per colpire / Tiri danno / Tutti i tiri salvezza (situazionale)"; riga situazionale presente e spuntabile (checkbox passa a true). Misure DOM: contenitore della riga x=12, larghezza 351, bordo destro 363 su 375, scrollWidth documento 375 (nessun overflow); nel testo a video "Courageous" compare 0 volte e "Inno Coraggioso" 2 volte. Il tiro di Volontà a 375 px NON è stato eseguito.
- Atteso / osservato: coincidono per le misure; leggibilità visiva della riga non confermata a occhio.
- Screenshot: shots/r5d-card1.png, r5d-dice-attacco.png (letti); shots/r5e-difesa.png, r5e-situ-row.png, r5e-ticked.png (NON riletti)
- File sospetto: n.d.
- Gravità: —

---
## Anomalie fuori lista
1. Bardo con Dedica del Cineticista (non classe Cineticista): la tab Impulsi mostra solo "Cinesi di Base" e "Incanalare gli Elementi", nessuna card "Esplosione Elementale". `ImpulsePanel.tsx` ricava `characterElements` solo da `character.classSpecializationId`, che per la dedica non contiene il cancello scelto (la scelta sta in `choiceMap` del talento). Per provare R4 ho seminato `classSpecializationId` = cancello del fuoco. Da verificare con l'utente se la card per la dedica è prevista (probabile difetto preesistente, fuori dalla fase buff); gravità media.
2. Con l'effetto "Inno Coraggioso" dalla libreria attivo su un Bardo le card arma mostrano già +1 (attacco +8, danni 1d4+1) e le spunte della finestra dadi non compaiono: coerente con il pool di stato (voluto), da non confondere con un bug.

## Non verificato
- R5: screenshot della riga situazionale a 375 px non riletti a occhio; tiro di Volontà con spunta a 375 px non eseguito; condizione Spaventato su mobile copiata da quella creata sul desktop (non applicata dall'interfaccia mobile).
- R4: Bardo seminato in parte (boost e `classSpecializationId`); Cos solo +2 (non "alta"), verificato comunque che a 2 azioni l'Inno ai danni non compare e non si somma.
- Console: nessun errore stampato dagli script nei percorsi eseguiti (i log di `launch` vanno in `console.log` della cartella di lavoro); controllo non sistematico per percorso.

## Stato ambiente
Dev server porta 5184 da fermare (vedi risposta). Nessun Chromium lasciato aperto (`done()` chiude il contesto a ogni script).
