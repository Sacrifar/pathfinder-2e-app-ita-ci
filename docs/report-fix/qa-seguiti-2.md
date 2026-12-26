# QA seguiti, secondo giro (2026-11-13) — report

- Porta: 5215 (dev server avviato da questa sessione). Viewport: desktop 1440×900 impostato esplicitamente (`setViewportSize` dopo `launch`), mobile 375×812 dove indicato. Lingua IT. Un solo Chromium.
- Metodo: PG seminati in `localStorage` da fixture di `scripts/qa/fixtures/` modificate via script (campi `feats`, `level`, `classId`…); script e screenshot nello scratchpad della sessione (`qa/`, `qa/shots/`).
- Stato: IN CORSO (aggiornato percorso per percorso).

## Percorsi

### Q1 — Awakened Jewel
- Esito: OK
- Passi: 1) PG seminato da `H-guerriero-web-walker-L16` ridotto a L1, `ancestryId` Sarangay (`7mpMGhVoaPANJnZ8`), `feats` = `awakened-jewel` (stirpe). 2) senza scelta: tab della scheda = Armi / Difesa / Equipaggiamento / Risorse / Dettagli / Talenti / Azioni / Note (nessuna tab Incantesimi, nessun innato); il piano livelli mostra "GIOIELLO RISVEGLIATO — SCEGLI UN INCANTESIMO · Scelta richiesta". 3) cliccata la riga: il modale elenca 41 trucchetti (occulti: Luce, Messaggio, Scudo, Prestidigitazione, Guida, Individuazione del Magico, …) + Annulla/Accetta. 4) scelto "Individuazione del Magico" → Accetta. 5) la tab Incantesimi compare, sottotab "Incantesimi innati": riga "Individuazione del Magico", utilizzi "∞" (a volontà), CD 14, attacco +4.
- Atteso / osservato: come da brief / uguale.
- Screenshot: shots/q1-senza-scelta-inc.png (senza scelta), shots/q1-modal.png, shots/q1-con-scelta-inc.png
- File sospetto: —
- Gravità: —

### Q2 — Perfect Ki
- Esito: OK (con una precisazione sul brief: riserva 3, non 2)
- Passi: 1) `H-guerriero-web-walker-L16` portato a L10 con `feats` = `student-of-perfection-dedication` (L2), `perfect-ki-adept` (L6), `perfect-ki-expert` (L10). 2) senza scuola scelta: tab = Armi / Difesa / Equipaggiamento / Risorse / Dettagli / Talenti / Azioni / Note → nessuna tab Incantesimi, nessun incantesimo focus; il piano mostra le due righe "DEDIZIONE DELL'ALLIEVO DELLA PERFEZIONE — SCELTA · Scelta richiesta" (scuola e Acrobazia/Atletica). 3) scelti "Unblinking Flame" e "Acrobazia" (Accetta). 4) tab Incantesimi → Incantesimi di focalizzazione.
- Atteso / osservato: incantesimi focus della scuola / OK: "Rivelazione della Fiamma Vigile" (Adept) e "Aura della Fiamma Vigile" (Expert), entrambi "Lancia" e con casella di Ricalibrare. Tradizione occulta e competenza esperto / OK: `spellcasting.tradition="occult"`, `proficiency="expert"`, `keyAbility="cha"`, `spellcastingFromFeats=["Perfect Ki Expert"]`. Riserva focus / **3 punti** (`focusPool` 3/3, tre icone), non 2: 1 da Incantesimi del Qi (Dedication) + 1 Adept + 1 Expert, coerente con il testo dei talenti ("aumenta di 1" ciascuno); il "2" del brief contava solo i due Perfect Ki. Non è un difetto.
- Screenshot: shots/q2-sheet.png (senza scelta), shots/q2-choice0.png, shots/q2-choice1.png, shots/q2-incantesimi.png, shots/q2-dettaglio.png
- File sospetto: —
- Gravità: —
- Osservazione marginale (fuori percorso): il modale di scelta della scuola mostra le quattro scuole in inglese ("Unblinking Flame", "Unbreaking Waves", "Unfolding Wind", "Untwisting Iron") mentre gli incantesimi concessi sono tradotti ("…della Fiamma Vigile"); vedi "Fuori lista".

### Q3 — Holy Bloom ed Elemental Overlap
**(a) Rose Warden / Holy Bloom / Holy Flower** (Guerriero L10)
- Esito: OK
- Passi: 1) `H-guerriero-web-walker-L16` a L10 con `feats` = `rose-warden-dedication` (L2), `holy-bloom` (L4), `holy-flower` (L10). 2) senza scelte: nessuna tab Incantesimi; righe "FIORITURA SACRA — DOMINIO DELLA DIVINITÀ · Scelta richiesta" e "FIORE SACRO — DOMINIO (INCANTESIMO DI DOMINIO AVANZATO) · Non selezionato". 3) aperto Fiore Sacro prima di Bloom: solo Annulla/Accetta, nessuna opzione. 4) Fioritura Sacra: opzioni Libertà / Zelo; scelta Libertà. 5) Fiore Sacro: offre solo "Libertà" (il dominio preso con Bloom); scelta. 6) tab Incantesimi → focalizzazione.
- Atteso / osservato: incantesimo iniziale tra i focus, riserva 1, Saggezza, Holy Flower con l'avanzato / OK: "Passo Senza Ostacoli" (iniziale) e "Parola di Libertà" (avanzato); `focusPool` 1/1; `spellcasting.keyAbility="wis"`, tradizione divina, competenza addestrato. `choices` salvate: `["freedom"]` su entrambi.
- Screenshot: shots/q3a-sheet.png, q3a-flower-senza.png, q3a-bloom.png, q3a-flower.png, q3a-incantesimi.png
- File sospetto: —
- Gravità: —

**(b) Cineta fuoco a porta singola, Elemental Overlap preso all'8° (L12)**
- Esito: OK
- Passi: 1) `E-cineta-senza-weapon-infusion-L5` portata a L12, `classSpecializationId` = Fire Gate (`PfeDtJBJdUun0THS`), `kineticistJunctions` vuoto, `feats` = `elemental-overlap` (L8). 2) riga "SOVRAPPOSIZIONE ELEMENTALE — SCEGLI UN TALENTO DI IMPULSO COMPOSITO CHE INCLUDE IL TUO ELEMENTO · Scelta richiesta"; aperta. 3) scelto "Balzo di Lava" → Accetta; tab Talenti.
- Atteso / osservato: solo composti con fuoco di livello < 8 / OK: le 5 opzioni sono Balzo di Lava (4°), Falò Vivente (4°), Camminatore di Cenere (6°), Filo Fuso (6°), Cavaliere a Vapore (6°), cioè tutti i talenti Cineta con tratti composite+fuoco nei dati (verificato sui JSON: non ne esistono altri; l'esclusione per livello ≥ 8 non è quindi esercitata da questo set). Il talento scelto compare tra i talenti ("Balzo di Lava" e "Sovrapposizione Elementale"), salvato come `lava-leap` `source:"bonus"` `grantedBy:"elemental-overlap"`.
- Screenshot: shots/q3d-sheet.png, q3d-opzioni.png, q3d-talenti.png
- File sospetto: —
- Gravità: —

### Q4 — Chimera Flail
- Esito: KO parziale (funzione OK; restano etichette inglesi, e il tipo di danno resta "contundente" con la testa del Drago)
- Passi: 1) `H-guerriero-web-walker-L16` a L12, senza talenti né equipaggiamento. 2) "+ Aggiungi arma" → "Flagello della Chimera" (EN "Chimera Flail", L9) → Regala (nasce "+1 Colpitore Flagello della Chimera", 2d10+3). 3) senza scelta: card Armi; poi icona "Opzioni arma". 4) nel modale: due select entrambi etichettati "Scelta": uno con Forza/Spirituale/Mentale/Acido/Gelo/Elettricità/Fuoco/Sonoro/Veleno (tipo di danno del drago), l'altro con Drago/Leone/Capra (testa). Scelti Drago + Fuoco → Regala. 5) tiro Danno dalla finestra dadi, con e senza la casella "+1 Fuoco" spuntata. 6) mobile 375×812 (profilo separato, stesso PG senza `ruleChoices`): tab ATTACCO → icona Opzioni arma → scelta Fuoco/Drago → Regala.
- Atteso / osservato:
  - Opzioni con testa e tipo di danno: OK (vedi passo 4; le voci sono in italiano).
  - Senza scelta nessun modificatore applicato: OK per l'effetto (DANNI della card resta 2d10+3), ma la card elenca comunque 5 righe opzionali spuntabili con condizioni "solo se: Drago / Leone / Capra…" (le righe di tutte e tre le teste, nessuna applicata finché la testa non è scelta). Spuntata la prima, il DANNI della card non cambia.
  - Con Drago + Fuoco: la card passa a una sola riga "+1 Fuoco Flagello della Chimera (solo se: non: Bursting Breath Used)"; spuntata nella finestra dadi il tiro Danno mostra totale +4 (= +3 +1) e titolo "(+1 Flagello della Chimera)"; senza spunta +3. La casella si azzera dopo ogni tiro (il pannello dice "validi per il prossimo tiro": voluto). OK.
  - Etichette in italiano: **KO** — nelle condizioni restano inglesi "non: Bursting Breath Used", "non: Pouncing Whirl", "non: Pouncing Whirl Used", "Stride Half", "Charging Horns", "non: Charging Horns Used" (mentre "Drago/Leone/Capra" e "Il bersaglio è: Impreparato" sono tradotte). Nel titolo del tiro l'etichetta perde "Fuoco" ("+1 Flagello della Chimera").
  - Mobile: OK. Nessuno scorrimento orizzontale (scrollWidth 375), i select e i pulsanti Annulla/Regala/Compra restano in vista (y 694-800), scelte salvate e card con la sola riga "+1 Fuoco…".
- Osservazioni aggiuntive: (1) con la testa Drago (o Leone) il testo dell'oggetto dice "danno perforante invece di contundente": la riga DANNI della card resta "2d10+3 contundente" anche dopo la scelta (il test `itemModes.test.ts` non copre il tipo di danno base). Non verificato se il tiro lo ignori; la card sì. (2) I due select del modale sono etichettati entrambi solo "Scelta": non si capisce quale sia la testa e quale il tipo di danno.
- Screenshot: shots/q4-armi.png (senza scelta), q4-opzioni.png, q4-opzioni-scelte.png, q4-drago-fuoco.png, q4-danno-true.png, q4m-card-senza-scelta.png, q4m-scelte.png, q4m-dopo.png
- File sospetto: `src/utils/choiceLabel.ts` (tabella delle etichette dei predicati: mancano gli atomi `chimera-flail:bursting-breath-used`, `:pouncing-whirl[-used]`, `:stride-half`, `:charging-horns[-used]`); `src/components/desktop/WeaponOptionsModal.tsx` (etichette dei select); per il tipo di danno la logica dell'override `DamageDice … damageType piercing` di `chimera-flail.json`
- Gravità: media (etichette inglesi, tipo di danno non aggiornato), bassa (etichette "Scelta" uguali)

### Q5 — Ricontrollo P2, Counterclockwork Focus
- Esito: OK (il KO del primo giro è risolto)
- Passi: 1) `H-guerriero-web-walker-L16` senza Web Walker, con `shieldmarshal-dedication` (L2) + `counterclockwork-focus` (L4), nessuna arma iniziale; aggiunte da "+ Aggiungi arma" → Regala: Pistola a Pietra Focaia e Spadone. 2) card: Pistola con "Modificatori opzionali per un tiro: +2d6 Focus Anti-Meccanico (solo se: Tratto bersaglio: Costrutto)" con casella; Spadone nessuna casella né riga. 3) spuntata la casella sulla card, aperta la finestra dadi (icona d20): casella già spuntata lì; 5 tiri "Danno" con spunta e 5 senza (nella finestra). 4) screenshot a dadi fermi. 5) ricaricata la pagina, aperto il pannello "Effetti situazionali". 
- Atteso / osservato: totali con spunta 19, 15, 11, 16, 15 (+6 fisso; compatibili con 1d4+2d6+6 = 9–22), senza spunta 9, 8, 10, 10, 9 (1d4+6 = 7–10). Titolo del tiro con spunta "Tiro del danno: Pistola a Pietra Focaia (+2d6 Focus Anti-Meccanico)"; nello screenshot sono visibili 3 dadi (d4 + 2 d6). OK. La riga DANNI della card resta "1d4+6 perforante" (statica, l'opzionale non la modifica: accettabile). La casella si azzera dopo ogni tiro ("validi per il prossimo tiro": voluto).
- Pannello situazionale generale: la riga "+2d6 – Danni delle armi del gruppo: Armi da fuoco (Focus Anti-Meccanico; solo se: Tratto bersaglio: Costrutto; si attiva dalla card dell'arma)" è un `div.situational-toggle` senza input (nessuna casella): OK.
- Select "Scelte giornaliere → Focus Anti-Meccanico": opzioni "Nessuno / Adamantio / Ferro freddo / Orichalcum" (niente "None"/"Cold Iron"): OK. Il testo d'aiuto dice "senza scelta la resistenza non si applica". Nota minore: "Orichalcum" è rimasto non tradotto, mentre il menu dei materiali dell'arma dice "Oricalco" (vedi "Fuori lista").
- **Modifica al brief arrivata dopo la chiusura (decisione dell'utente):** nel pannello situazionale generale la riga "+2d6" di Counterclockwork Focus non deve comparire affatto. Quanto sopra sul pannello (riga senza casella, testo "si attiva dalla card dell'arma") descrive lo stato PRIMA di quella correzione: NON ricontrollato dopo (budget di sessione finito, server fermato). Da rifare in un nuovo giro: ricaricare la pagina e verificare che la riga non ci sia più (resto di Q5 invariato).
- Screenshot: shots/q5-armi.png, q5-spunta-card.png, q5-dado.png, q5-dadi-in-volo.png, q5-dadi-fermi.png, q5-pannello.png
- File sospetto: —
- Gravità: —

### Q6 — Ricontrollo P3, modali Necromante ed Evocatore
- Esito: OK (il KO del primo giro è risolto; solo ritocchi cosmetici)
- Passi: 1) Necromante: `H-necromante-L5` (in realtà L16) con tutti i talenti di classe del Necromante fino al 16° aggiunti via script (come nel primo giro). Click sul nome della classe → modale "Necromante": Panoramica / Incantesimi sepolcrali / Schiavi / Talenti; testo di ogni tab salvato e passato a grep. 2) Evocatore: `D-evocatore-eidolon-L5` (eidolon Bestia): modale con Panoramica / Eidolon (Bestia) / Abilità / Talenti.
- Atteso / osservato (Necromante): tab Talenti con nomi italiani, p.es. "Parlante dei Morti", "Diventare Spirito", "Concentrazione Funebre" (Grave Focus), "Invertire il Danno", "Barriera Muscolare", "Canto dell'Anima", "Legare lo Spirito Eroico", "Sifone del Vuoto (Necromante)": nessun nome inglese nell'elenco / OK. Panoramica: "Incantesimi nella nenia (incl. Danno)" senza "harm" / OK. Testi dei sepolcrali: nessuna occorrenza di "thrall", "Thrall Charge", "Muscle Barrier", "Bony Barrage", "Bind Heroic Spirit" (grep sul testo completo dei 4 tab): ora "schiavo/schiavi", "Carica dello Schiavo", "Barriera Muscolare attiva", "Armatura di Sbarramento Osseo attiva", "Legare lo Spirito Eroico attivo" / OK. Accenti veri ("Volontà 32", "vitalità"), nessun apostrofo ASCII al posto dell'accento, né "danni vitale" né "una lanciere" / OK.
- Atteso / osservato (Evocatore): Panoramica "Tradizione: Primordiale" (in italiano; prima "primal") e riga "La riserva focus è di 1 punto" nella tab Abilità (prima "pool") / OK. "Agire Insieme": non provato (il pulsante dipende da `canAct`, falso per questo PG).
- Note cosmetiche (non bloccanti): la descrizione dell'eidolon dice "Tradizione: primeva" mentre il resto del modale dice "Primordiale" (stessa tradizione, due traduzioni); "condividete un unica riserva di PF" (sarebbe "un'unica").
- Screenshot: shots/q6-necro-Panoramica.png, q6-necro-Incantesimisepolcrali.png, q6-necro-Schiavi.png, q6-necro-Talenti.png, q6-evoc-*.png
- File sospetto: —
- Gravità: —

### Q7 — Ricontrollo P5, Magical Knowledge
- Esito: OK (il KO bloccante del primo giro è risolto); resta il testo del prerequisito in inglese (cosmetico)
- Passi: 1) `B-mago-custom-pack` (senza `customPack`) a L8, `skillIncreases {3:Arcana, 5:Occultism, 7:Medicine}`, `thaumaturge-dedication` (L2): in scheda Arcano E, Occultismo A, Religione A, Medicina A, Natura N. 2) slot "Talento di classe" L8 → cerca "Magical Knowledge" → "Conoscenza Magica (Liv 8, Classe)" → dettaglio → Seleziona. 3) aperti i due slot figli, scelti Arcano (menu "da esperto a maestro") e Religione (menu "da addestrato a esperto"). 4) variante negativa: PG con `backgroundId` vuoto e Medicina al posto di Occultismo (solo Arcano E, nessun'altra delle quattro addestrata). 5) mobile 375×812 (profilo separato): righe figli da tab Creazione, aperti i due menu, scelte Arcano/Religione.
- Atteso / osservato: "Conoscenza Magica" selezionabile / OK: "Seleziona" abilitato, nessun "Prerequisiti mancanti", lo slot diventa "Conoscenza Magica" e compaiono i 2 figli abilità + 2 figli "talento di abilità dell'abilità portata a maestro/esperto". "Talenti concessi" nel dettaglio mostra "Talento di abilità dell'abilità portata a maestro/esperto" (niente "Mk Feat Master/Expert") / OK. Menu 1 solo "Arcano"; menu 2 solo "Occultismo" e "Religione" / OK. Dopo le scelte: Arcano M +15, Religione E +12, Occultismo A +11 / OK; `choiceMap` salvata `skillMaster=arcana`, `skillExpert=religion`. Variante negativa: "Prerequisiti mancanti: trained in at least one of Arcana…" e "Seleziona" disabilitato / OK.
- Mobile: OK. Menu 1 (Arcano) e menu 2 (Occultismo / Religione) si aprono, la descrizione è in italiano, Annulla/Accetta in vista (y 756-800), `scrollWidth` 375 = `innerWidth`, scelte salvate.
- Residuo: nel dettaglio la riga "Prerequisiti:" e l'avviso "Prerequisiti mancanti:" riportano ancora il testo inglese "trained in at least one of Arcana, Nature, Occultism, or Religion and expert in at least one other" (parte della Dedizione tradotta: "Dedizione del Taumaturgo"). Bassa.
- Non provato: scelta dei due "talenti di abilità" figli (non richiesti dal brief) e il ritorno a L7 / L8 (provato nel primo giro).
- Screenshot: shots/q7-dettaglio.png, q7-scelte.png, q7-negativo.png, q7m-righe.png, q7m-menu1.png, q7m-menu2-scelto.png
- File sospetto: per il residuo `src/utils/checkPrerequisites`/traduzione dei prerequisiti di testo libero (n.d.)
- Gravità: bassa

### Q8 — Ricontrollo P6 e P1 su mobile
**(a) Adept Storyteller con Esecutore Virtuoso (desktop 1440×900)**
- Esito: OK (il difetto del primo giro è risolto); restano residui cosmetici dopo la scelta
- Passi: 1) Bardo L12 (`classId 3gweRQ5gn7szIWAv`, `H-guerriero-web-walker-L16` modificato) con `magaambyan-attendant-dedication` (L2), `uzunjati-storytelling` (L4), `adept-storyteller` (L12). 2) primo menu "Narratore Esperto — talento di abilità di Esibizione (livello 7 o inferiore) 1" → scelto "Esecutore Virtuoso"; compare lo slot "ESECUTORE VIRTUOSO — SCELTA · Scelta richiesta", lasciato senza scelta. 3) controllo del testo di tutta la scheda e delle tab Armi/Difesa/Risorse/Talenti/Azioni. 4) poi scelto "Acting" nello slot di Esecutore Virtuoso.
- Atteso / osservato: senza la sua scelta nessuna formula "{item|flags…}" / OK: il pannello situazionale non compare affatto (0 `.situational-header`), nessuna occorrenza di `{item|`, `flags.system`, `rulesSelections`, `performanceType` in nessuna tab. Dopo la scelta "Acting" il pannello mostra "+2 Circostanza – Intrattenere (Esecutore Virtuoso; solo se: Azione: Perform:acting)".
- Residui (cosmetici): le nove opzioni dello slot sono inglesi (Acting, Comedy, Dance, Keyboards, Oratory, Percussion, Singing, Strings, Winds) e la condizione dopo la scelta è "Azione: Perform:acting" (atomo di predicato non etichettato). Bassa.
- Screenshot: shots/q8-con-scelta.png, shots/q8-fine.png
- File sospetto (residui): `src/utils/choiceLabel.ts` (scelte/predicati dell'Esecutore Virtuoso)
- Gravità: bassa

**(b) Web Walker su mobile 375×812**
- Esito: NON COMPLETATO (budget di sessione finito)
- Fatto: PG `H-guerriero-web-walker-L16` seminato in un profilo mobile; il pannello "Effetti situazionali" NON è nelle tab Creazione/Attacco/Equipaggiamento/Talenti/Azioni ma nella tab DIFESA (sotto Aggiungi condizione/Riposo). Lì compare "Opzioni dei talenti — Scegli l'opzione che stai usando ora… Camminatore sulla Ragnatela: — nessuna —" con "Ragnatele" tra le voci; `scrollWidth` 375 = `innerWidth` a pannello chiuso/iniziale (misurato sulla tab Creazione: 375/375).
- Non provato: scelta di "Ragnatele" dal select, leggibilità della riga risultante (senza "solo se"), overflow orizzontale dopo la scelta. Screenshot parziale: shots/q8m-difesa.png.

## Fuori lista
- Select della scuola di Student of Perfection (Q2): "Unblinking Flame / Unbreaking Waves / Unfolding Wind / Untwisting Iron" in inglese in UI italiana (gli incantesimi concessi sono tradotti).
- Select "Scelte giornaliere → Focus Anti-Meccanico" (Q5): "Orichalcum" non tradotto (nel menu dei materiali dell'arma è "Oricalco").
- Descrizione dell'eidolon Bestia (Q6): "Tradizione: primeva" contro "Primordiale" nel resto del modale; "condividete un unica riserva" (refuso).
- Console: dal profilo Playwright molti warning `[proficiency]` di validazione dev (classi con competenze "prima del solito"); nessun pageerror né errore rosso notato (non analizzati a fondo).

## Stato finale
- Porta 5215: dev server avviato da questa sessione (vedi il messaggio al coordinatore per chiusura/porta).
- Chiusi: Q1 OK, Q2 OK, Q3 OK (a e b), Q4 KO parziale (etichette inglesi + tipo di danno "contundente" con la testa del Drago), Q5 OK, Q6 OK, Q7 OK, Q8a OK, Q8b non completato.
- Non verificato: Q8b (scelta "Ragnatele" su mobile e overflow dopo); "Agire Insieme" dell'Evocatore; effetto reale del tipo di danno perforante sul tiro del Flagello; piano a più livelli/ritorno di livello per Magical Knowledge (già provato nel primo giro).
- Script e screenshot: scratchpad della sessione, cartella `qa/` (q1…q8o.mjs, `shots/`, `console.log`).
