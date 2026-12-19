# QA browser — fase buff e debuff (lotti A-D)

- Branch/punta: `fix/buff-debuff` @ 6b09d6dd. Sessione QA (solo report, nessun fix).
- Dev server: porta 5183 (da fermare a fine lavoro). Un solo Chromium, profilo persistente `qa` (desktop 1440x900) e `qam` (375x812).
- Screenshot: cartella di lavoro nello scratchpad della sessione (`.../scratchpad/qa/shots/`), non nel repo.
- PG: Mago, Bardo, Taumaturgo, Inventore creati dall'interfaccia (Umano/Accolito, livello 5, tutto il resto di default); Cinetista = fixture `E-cineta-weapon-infusion-L5.json`. Condizioni e buff applicati dall'interfaccia (+Condiz., +Bonus); tra uno scenario e l'altro il reset di condizioni/buff/effetti si fa nel `localStorage` e si ricarica la scheda.
- Mago: incantesimi imparati dall'interfaccia: Spruzzo Acido (danno 2d6 acido al grado 3) e Luce (senza danno). CD base 18, attacco +8.

---

### P1 — Mago, striscia Attacco/CD con condizioni ed Eroismo/Benedizione
- Esito: OK
- Passi: 1) Mago L5, tab Incantesimi, base CD 18 / att +8. 2) Spaventato 2 → CD 16 / att +6. 3) Instupidito (nome IT "Stupefatto") 1 → CD 17 / att +7; poi + Spaventato 2 → CD 16 / att +6 (resta −2). 4) Maldestro 2 (reset) → CD 18 / att +8 (invariato). 5) Preset "Eroismo (attacco)" → att +9; poi + "Benedizione" → att +9 (resta +1, stesso tipo stato).
- Atteso / osservato: coincidono.
- Screenshot: shots/p1-stup1-spav2.png, p1-eroismo.png, p1-eroismo-bened.png
- File sospetto: n.d.
- Gravità: —

### P2 — Mago, buff personalizzato "+2 di stato ai danni" (desktop)
- Esito: OK (1440 px e 375 px). A 375 px stessi risultati: elenco "2d6+2 acido + 1 acido" (Luce "—"), dettaglio con "2d6+2 acido + 1 acido", dice box Totale 9 = 4+3 +2; layout senza overflow o troncamenti visibili (shots/m2-spells-list.png, m2-detail.png, m2-dice.png).
- Passi: 1) +Bonus → Bonus personalizzato "Danni +2 QA", valore 2, tipo Stato, si applica a "Tiri danno". 2) Elenco incantesimi: riga Spruzzo Acido, colonna Danni "2d6+2 acido …"; Luce "—". 3) Dettaglio Spruzzo Acido: "DANNI 2d6+2 acido + 1 acido". 4) Dice box (icona azioni della riga) → Danno: Totale = dadi + modificatore "+2". Luce non ha danni.
- Atteso / osservato: coincidono.
- Screenshot: shots/p2-list.png, p2-detail.png, p2-danno.png
- File sospetto: n.d.
- Gravità: —

### P3 — Cinetista, card Esplosione Elementale con Spaventato / Maldestro / Infiacchito (desktop)
- Esito: OK a 1440 px (375 px: vedi sotto, se presente)
- Passi: 1) Fixture E-cineta-weapon-infusion-L5, tab Impulsi: base card 1 azione "+12 · 2d6", card 2 azioni "+12 · 2d6+4". 2) Spaventato 1 → entrambe "+11"; tiro Attacco dal dice box: modificatore +11. 3) Maldestro 2 → invariate (+12). 4) Infiacchito 1 (nome IT di "enfeebled"; "Indebolito" non esiste nell'UI) con "Corpo a corpo" sulla card 1: base mischia "2d6+2", con Infiacchito 1 "2d6+1", tiro danno modificatore +1; a distanza resta "2d6".
- Atteso / osservato: coincidono.
- Screenshot: shots/c1-impulsi.png, c3-spaventato1.png, c3b-mischia.png
- File sospetto: n.d.
- Gravità: —

### P4 — Cinetista con buff +1 di stato ai danni
- Esito: OK
- Passi: +Bonus → personalizzato "Danni +1 QA" (stato, tiri danno). Card 1 azione "+12 · 2d6+1" (tiro danno: modificatore +1); card 2 azioni "+12 · 2d6+4" (tiro: modificatore +4, solo Cos).
- Atteso / osservato: coincidono.
- Screenshot: shots/c4-bars.png, c4-card1.png, c4-card2.png
- File sospetto: n.d.
- Gravità: —

### P5 — CD di classe con Spaventato (Cinetista) e Instupidito (Taumaturgo)
- Esito: OK
- Passi: 1) Cinetista: riquadro scheda base 21; con Spaventato 1 → 20. Modale "Gestione Cineticista" (aperto dal nome classe nell'intestazione): "CD di classe: 21" base, "CD di classe: 20" con Spaventato 1. 2) Taumaturgo L5 (seminati a mano i talenti scroll-thaumaturgy e intensify-investiture): modale Taumaturgo → Talenti, righe "Taumaturgia Pergamena" e "Intensificare Investitura": "CD di classe 18" base, "CD di classe 17" con Stupefatto 1 (il brief dice "Instupidito"; nell'UI è "Stupefatto"); riquadro scheda 18→17.
- Atteso / osservato: coincidono.
- Screenshot: shots/c5-modal-base.png, c5-modal-spav.png, c5b-stup1.png
- File sospetto: n.d.
- Gravità: —

### P6 — Inventore con Mortaio Leggero e Spaventato 1
- Esito: OK
- Passi: PG Inventore L5 con innovazione Mortaio Leggero (classSpecializationId seminato = id Foundry `YbYrSnBL5VLGosxO`). Modale Inventore → Innovazione: base "CA (la tua CD di classe) 18", Lancio "(CD 18)". Con Spaventato 1: CA resta 18, Lancio "(CD 17)".
- Atteso / osservato: coincidono (CA del mortaio invariata voluta).
- Screenshot: shots/p6-base.png, p6-spav1.png
- File sospetto: n.d.
- Gravità: —

### P7 — Inno Coraggioso dalla libreria effetti (Bardo L5) — PARZIALE (budget finito)
- Esito: parziale. Verificato: tab Preimpostazioni senza "Ispirare coraggio" (solo Benedizione, Armatura mistica, Eroismo TS, Eroismo attacco) e senza "Inno Coraggioso"; tab Effetti, ricerca "Inno Coraggioso" → effetto "Dall'incantesimo Inno Coraggioso" (suggerito per il PG), dettaglio "+1 Stato Tiri per colpire / +1 Stato Tiri danno / +1 Stato Tutti i tiri salvezza (situazionale)", "Attiva" → card attiva; pannello situazionale con riga opzionale da spuntare. NON verificato: tiro di Volontà con la spunta (+1) e a 375 px.
- Osservato: la riga situazionale legge "+1 Stato – Tutti i tiri salvezza (Courageous Anthem; solo se: Paura)": il nome della fonte è in inglese ("Courageous Anthem") invece di "Inno Coraggioso" e il formato non è "+1 Inno Coraggioso (solo se: paura)" come nel brief.
- Screenshot: shots/p7-presets.png, p7-effects.png, p7-detail.png, p7-activated.png
- File sospetto: etichetta della fonte della riga situazionale (probabile `src/utils/choiceLabel.ts` o il punto che compone "Fonte; solo se" nel pannello situazionale).
- Gravità: bassa (testo inglese nella UI italiana, simile a D3)

### P8 — Bardo: spunte Inno Coraggioso nel dice box / Esplosione — NON PROVATO (budget finito)

### P3 a 375 px, P7 a 375 px — NON PROVATI (budget finito)

---
## Anomalie fuori lista
- Nel brief i nomi condizione "Instupidito"/"Indebolito" non esistono nell'UI: sono "Stupefatto" e "Infiacchito". Il bottone "Aggiungi buff" è "+Bonus" ("Aggiungi bonus").
- Primo "Lancia" in tab Incantesimi del Mago (dopo aver imparato i trucchetti) = riga di "Lanciare un incantesimo" nel piano a sinistra; il dice box si apre dall'icona delle azioni della riga dell'incantesimo.

## Non verificato
P7 (tiro di Volontà con spunta, 375 px), P8 intero, P3 a 375 px; console non controllata sistematicamente (nessun errore notato nei log di `launch`, file `console.log` nella cartella di lavoro).

## Stato ambiente
Dev server Vite ancora attivo su porta 5183 (task in background della sessione QA; da fermare). Nessun Chromium lasciato aperto (`done()` chiude il contesto).
