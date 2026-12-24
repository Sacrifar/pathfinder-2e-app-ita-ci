# QA fase 5 — mobile 375x812

- Eseguito da: sessione "QA fase5 mobile (ex riserva-01)"; destinatario: Coord-A.
- Codice: `lavoro/fase5` punta 22bcea6e (merge fast-forward nel worktree).
- Porta dev server: 5182 (Vite); un solo Chromium (Playwright 1.64.1, profilo persistente `mob`, viewport 375x812, touch, lingua IT).
- PG: creati dall'interfaccia desktop (createChar: Umano/Accolito + classe + livello) e poi seminati in `localStorage` del profilo mobile (JSON in scratchpad, non nel repo). Per il Mago sono stati aggiunti a mano nel JSON: talento `champion-dedication` (archetipo), Cotta di Maglia (`Kf4eJEXnFPuAsseP`) equipaggiata con `armorClass.acBonus=4`/`dexCap=1` (come fa `equipArmorFromInventory`), Animal Form (`wp09USMB3GIW1qbp`) preparato (fonte di forma da battaglia). Evocatore: fixture `D-evocatore-eidolon-L5` con `classSpecializationId='hippAZGFRtFd26dd'` (Angel Eidolon) e `pets[0].data.type='angel'`.
- Nota di metodo: una prima seminatura senza `acBonus`/`dexCap` dava CA 14 (errore del seme, non dell'app); corretta prima del P1.

## Esito sintetico
(aggiornato a fine QA)

## Percorsi

### P1 — B385: Mago + Dedica Campione, cotta di maglia, tab Difesa a 375
- Esito: OK
- Passi: 1) seminato Mago L2 con Dedica Campione e Cotta di Maglia equipaggiata (Des +0, Int +1); 2) aperta `/sheet/<id>` a 375; 3) tab DIFESA; 4) scorso fino al riquadro "Difesa" e all'armatura; 5) letto `scrollWidth`/`innerWidth`.
- Atteso / osservato: CA = 10 + 0 (Des, limite DES 1) + 4 (cotta) + 4 (competenza addestrata L2) = 18 / CA 18. Il riquadro Difesa mostra Senza armatura/Leggera/Media addestrate (+4 ciascuna), Pesante +0; la card Armatura mostra "+4 CA", "Cotta di Maglia", "Media • Limite DES: 1", "Penalità -2 • Velocità -5 ft • For +3". Nessun overflow orizzontale (`innerWidth`=`scrollWidth`=375); gli unici elementi oltre 375 sono i bottoni della barra delle tab, che scorre in orizzontale (voluto). Nel PG salvato `armorProficiencies` = unarmored/light/medium trained (da Dedica Campione).
- Screenshot: shots/p1-difesa.png, shots/p1-armatura-box.png (nello scratchpad `qa/shots/`)
- File sospetto: n.d.
- Gravità: —

### P2 — Interruttore «Forma da battaglia attiva» nel pannello situazionale a 375
- Esito: OK (con una precisazione sull'atteso)
- Passi: 1) stesso Mago con Animal Form preparato; 2) tab DIFESA; 3) pannello "Effetti situazionali" già aperto, riga "Forma da battaglia attiva" (spento) di 329x44 px; 4) spunta; 5) rilettura di CA, card Armatura e tab Abilità; 6) spunta tolta e rilettura.
- Atteso / osservato: la riga è raggiungibile e si attiva (stato "ATTIVO", badge "1" sull'intestazione del pannello). Cambia la card Armatura ("Penalità -2 • Velocità -5 ft" → "Penalità 0 • Velocità 0 ft") e le abilità: Furtività e Furto passano da -2 (Arm -2) a +0. **La CA NON cambia (resta 18)** e l'attacco non è coinvolto: l'implementazione ignora solo penalità alle prove e riduzione di velocità, in linea con il testo `situational.battleFormHint` e con B373. Se il coordinatore si aspettava CA/attacco diversi, l'atteso del brief non corrisponde alla regola implementata (non è un difetto).
- Screenshot: shots/p2-situ-dopo.png (e p1-armatura-box.png per lo stato spento)
- File sospetto: n.d.
- Gravità: —

### P3 — Ranger L1: Natura addestrata in scheda
- Esito: OK
- Passi: 1) Ranger L1 (Umano/Accolito, creato da UI) seminato; 2) tab ABILITÀ; 3) tab CREAZIONE (contatore addestramento abilità).
- Atteso / osservato: Natura +3 con "Comp +3" (addestrata, Sag +0), Sopravvivenza +3; Religione e Conoscenza (Scrittura) +3 sono dal background Accolito. Creazione: "ADDESTRAMENTO ABILITÀ 0 / 4" (4 + Int +0: Natura/Sopravvivenza sono già concesse dalla classe, non consumano slot). Nessun overflow (sw 375).
- Screenshot: shots/p3-Abilità.png, shots/p3-Creazione.png
- File sospetto: n.d.
- Gravità: —

### P4 — Bardo: slot incantesimi cambiando livello 5 → 10 → 5
- Esito: OK
- Passi: 1) Bardo L5 (Car +1); 2) tab CREAZIONE, "+" ×5 fino a L10, "−" ×5 fino a L5; a ogni tappa lettura di `spellcasting.spellSlots` dal `localStorage` e della tab INCANTESIMI.
- Atteso / osservato: L5 {1:3, 2:3, 3:2}; L10 {1..5: 3 ciascuno}; ritorno a L5 {1:3, 2:3, 3:2} = identico alla prima lettura (B378 chiuso). Tab Incantesimi: righe del repertorio coerenti (L5: 5 trucchetti, rango 1: 3, rango 2: 3, rango 3: 2; L10 fino al rango 5), CD 18/+8 a L5 e CD 25/+15 a L10. Nessun overflow del documento (solo la barra sottotab scorre in orizzontale, voluto).
- Screenshot: shots/p4-bardo-L5.png, p4-bardo-L10.png, p4-bardo-L5-ritorno.png
- File sospetto: n.d.
- Gravità: —

### P5 — Repertorio di Oracolo (L1), Stregone e Psichico (L10) a 375
- Esito: OK (con una nota cosmetica)
- Passi: 1) per ciascun PG tab INCANTESIMI; 2) lettura di `spellSlots` dal `localStorage` e conteggio delle righe "Non selezionato" per sezione (Trucchetti, Rango n); 3) screenshot in cima e a fine pagina; 4) overflow.
- Atteso / osservato: Oracolo L1 slot {1:3}, repertorio: 5 trucchetti + rango 1 con 3 righe (3 slot di 1° al 1° ✓). Stregone L10 slot {1..5: 4}, repertorio 5 trucchetti + 4 righe per rango 1-5. Psichico L10 slot {1..5: 2}, 3 trucchetti + 2 righe per rango 1-5 ("uno per slot", B383). Intestazioni e righe leggibili, nessun overflow (sw 375) in nessuno dei tre.
- Screenshot: shots/p5-oracolo.png, p5-stregone.png, p5-psichico.png (+ `-fine`)
- File sospetto: `src/components/desktop/SpellsPanel.tsx:1792` (contatore degli incantesimi firma, icona stella)
- Gravità: cosmetica — il pulsante del contatore firma ("★ 0/10 (5 + 5)" dello Psichico, "0/5 (5 + 0)" di Bardo L10 e Stregone L10) è stretto: "0/10" va a capo spezzando il numero ("0/1" sopra e "0" sotto) e "0/5" diventa "0/" + "5". Leggibile ma poco elegante.

### P6 — Monaco e Campione senza incantesimi: nessuna riga incantesimi vuota/finta (B376)
- Esito: OK
- Passi: 1) Monaco L1 e Campione L1 (senza divinità né causa scelta) seminati; 2) lettura dell'elenco delle tab; 3) tab CREAZIONE, TALENTI, AZIONI: ricerca nel testo di righe con "incantesim", "CD incant", "attacco incant", "rango", "slot", "focus"; 4) overflow.
- Atteso / osservato: nessuna delle due schede ha la tab INCANTESIMI (tab Monaco: Creazione/Difesa/Attacco/Abilità/Talenti/Azioni/Iniziativa/Profilo + Pugno Possente/Colpi Mistici/Colpi Esperti/Colpi Maestri; tab Campione: le prime otto + Causa/Corpo Sacro/Volontà Divina). Monaco: nessuna riga su incantesimi, CD, attacco, grado, slot o focus in nessuna tab provata. Campione: compaiono solo "INCANTESIMO DI DEVOZIONE — SCELTA: Scelta richiesta" (riga di scelta del piano, legittima: dipende dalla causa non ancora scelta) e la voce di privilegio "INCANTESIMI DI DEVOZIONE" in Creazione/Talenti; nessun grado né CD/attacco incantesimo a schermo. Nessun overflow (sw 375).
- Nota (non a schermo): nel `localStorage` entrambi i PG hanno ancora un blocco `spellcasting` (`tradition: divine`, `keyAbility` wis/cha, `proficiency: trained`, `spellSlots: {}`, `knownSpells: []`; il Campione ha `focusPool` 1/1). Non produce righe visibili; se B376 voleva toglierlo anche dallo stato salvato, resta da verificare lato codice.
- Screenshot: shots/p6-monaco-Creazione.png, p6-campione-Creazione.png, p6c-Talenti.png
- File sospetto: n.d.
- Gravità: —

### P7 — Alchimista L12, modale «Gestione Alchimista» → Bombe alchemiche a 375
- Esito: OK per i valori; KO cosmetico per il layout del modale
- Passi: 1) Alchimista L12 (Int 12 = +1, nessun campo di ricerca scelto) seminato; 2) tab CREAZIONE → pulsante "Privilegi e scelte di classe" (su mobile è l'ingresso al modale di classe); 3) tab "Bombe alchemiche (3d6)"; 4) misura dei contenitori con scroll e screenshot a inizio e a fondo scroll.
- Atteso / osservato: "Danni: 3d6 | Spargimento: 3 (5 ft) | Gittata: 20 ft" (nessun +Int sul danno, Int +1 presente; schizzo 3) ✓. Il modale è a tutta larghezza (375x812), nessun elemento oltre i 375 px (sw 375), il pulsante "Chiudi" in basso (44 px) e la X in alto sono in vista, il testo non è tagliato in orizzontale. **Difetto di layout:** `.alchemist-modal-content` ha `max-height: 60vh` (487 px) con scroll interno mentre `.modal-content` è alto 670 px: la card "Bomba Alchemica" è tagliata a metà a ~575 px e sotto restano ~170 px vuoti fino al footer; per leggere la descrizione bisogna scorrere un'area che avrebbe spazio per mostrarla tutta (doppio contenitore, scroll annidato). Tab non selezionati nascosti dallo scroll quando si scorre.
- Screenshot: shots/p7-modale-bombe.png (card tagliata), shots/p7-modale-bombe-fondo.png
- File sospetto: `src/styles/alchemist-modal.css:442-443` (`max-height: 60vh` nel media query mobile)
- Gravità: bassa (cosmetica/usabilità: contenuto raggiungibile con lo scroll)

### P8 — Evocatore L5 con eidolon Angelo: scheda dell'eidolon a 375
- Esito: OK
- Passi: 1) fixture `D-evocatore-eidolon-L5` con `classSpecializationId` = Angel Eidolon (`hippAZGFRtFd26dd`); titolo scheda "Evocatore (Eidolon Angelo)"; 2) tab COMPAGNI; 3) lettura di tutta la card di Zephyr e screenshot; 4) prova di ricalcolo: `pets[0].data.armorClass` forzato a 99 e salvezze a "untrained" nel `localStorage`, ricarica e rilettura.
- Atteso / osservato: card leggibile a 375: Livello 5, PF 58/58 (condivisi), CA 21, Tradizione Divino · abilità Diplomazia, Religione; Tempra +10 (Esperto), Riflessi +9 (Addestrato), Volontà +10 (Esperto), Percezione +10, Velocità 25 ft, FOR +4 DES +2 COS +1 INT −1 SAG +1 CAR +2, Scurovisione; Attacchi **Pugno** (+13, 1d8+4 contundente, Spinta) e **Ala** (+13, 1d6+4 contundente, Agile/Accurata); capacità "Colpi Consacrati" (tratto sacro, +1 spirituale vs empi). La prova di ricalcolo conferma che l'app non legge i valori salvati del Bestia (CA resta 21 con 99 salvato, Tempra/Riflessi invariati, attacchi Angelo e non Artiglio/Fauci): i dati sono derivati da `classSpecializationId`. Nessun overflow (sw 375). Non verificati i numeri di CA/TS contro il manuale (solo coerenza e leggibilità).
- Screenshot: shots/p8-Compagni.png
- File sospetto: n.d.
- Gravità: —

## Esito sintetico
- P1 OK, P2 OK (CA/attacco non cambiano per regola: la forma da battaglia toglie penalità prove e riduzione velocità), P3 OK, P4 OK, P5 OK (nota cosmetica), P6 OK, P7 OK sui valori + difetto di layout basso, P8 OK.
- Difetti trovati: 2, entrambi cosmetici/bassi: contatore incantesimi firma che spezza "0/10" a capo (P5); modale Alchimista con `max-height: 60vh` che lascia ~170 px vuoti e taglia la card Bombe finché non si scorre (P7).
- Console: nessun `error`/`pageerror` in tutti i percorsi; solo i warning `[proficiency]` dei validatori di sviluppo (noti) e il meta `apple-mobile-web-app-capable` deprecato.

## Anomalie fuori lista (non indagate)
- Contatore firma a capo (P5) e modale Alchimista (P7) sono già i due difetti riportati; nessun'altra anomalia fuori lista.
- Barra delle tab della scheda e barra dei sottotab incantesimi scorrono in orizzontale (voluto, non sono overflow del documento).

## Non verificato
- Velocità effettiva in scheda con la forma da battaglia attiva (verificata solo la card Armatura "Velocità 0 ft" di penalità).
- Altri modali di classe a 375 oltre all'Alchimista (se il `max-height: 60vh` è un pattern ripetuto non è stato controllato).
- Numeri di CA/TS dell'eidolon Angelo e degli slot contro i manuali: verificata la coerenza interna e i valori del brief.
- Equipaggiamento della cotta di maglia dal picker "Equipaggia armatura" su mobile (l'armatura è stata seminata nel JSON con `acBonus`/`dexCap` come fa `equipArmorFromInventory`).
- Livello del Mago: seminato a L2 con Dedica Campione già presente nel JSON (non scelto dal picker dei talenti).

## Stato finale
- Porta 5182: dev server fermato a fine lavoro; Chromium chiuso da `done()` a ogni script. Scratchpad (`qa/`, profili, screenshot in `qa/shots/`) fuori dal repo.
