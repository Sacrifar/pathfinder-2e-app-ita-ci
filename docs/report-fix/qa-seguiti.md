# QA seguiti (2026-11-13) — report

- Porta: 5214 (dev server avviato da questa sessione). Viewport: desktop 1280x800 (default di `lib.mjs`; il brief indica 1440x900: differenza segnalata), mobile 375x812 dove previsto. Lingua IT. Chromium unico, profili in scratchpad `qa/`.
- Metodo: PG seminati in `localStorage` da fixture (`scripts/qa/fixtures/`) o da fixture modificate via script (campi `feats`, `level`…); script e screenshot nello scratchpad della sessione.
- Stato: PARZIALE (budget finito dopo P6; P7, P8 e mobile non provati).

## Percorsi

### P1 — Opzioni dei talenti nel pannello situazionale
**(b) Anadi con Web Walker** (fixture `H-guerriero-web-walker-L16`, L16)
- Esito: OK
- Passi: 1) seminato PG, aperta scheda, aperto pannello "Effetti situazionali". 2) senza scelta: sezione "Opzioni dei talenti" con select "Camminatore sulla Ragnatela" = "— nessuna —"; nessuna riga del talento tra "Dipendono dal bersaglio" né tra i modificatori. 3) scelto "Ragnatele".
- Atteso / osservato: compare "Modifica del grado di successo: Successo → successo critico – Tiri salvezza (Camminatore sulla Ragnatela)" e "+2 Circostanza – CA, Tutti i tiri salvezza" senza "solo se" / osservato uguale. Scelta salvata (`choiceMap.webWalker = webbing`).
- Screenshot: shots/p1b-0.png, p1b-1.png
- File sospetto: n.d.
- Gravità: —

**(a) Discerning Strike** (fixture H-guerriero-web-walker-L16 con Pathfinder Agent Dedication + Discerning Strike aggiunti via script)
- Esito: OK (parziale: opzioni del tiro di danno dell'arma non provate, il PG non aveva armi)
- Passi: 1) pannello situazionale: select "Colpo Perspicace" (default "Recuperare Conoscenze", opzioni: Recuperare Conoscenze / Rapporti Accurati); tra i "Modificatori opzionali per un tiro" compare "+1d6 – Danni (Colpo Perspicace)". 2) scelto "Rapporti Accurati".
- Atteso / osservato: compare anche il sanguinamento / osservato "Modificatore +1 Senza tipo Sanguinamento – Danni dei Colpi (Colpo Perspicace)" tra "Dipendono dal bersaglio o dal tiro"; scelta salvata (`choiceMap.discerningStrike = thorough-reports`). Nota: il select non ha voce "— nessuna —", la scelta di default è Recuperare Conoscenze, quindi "senza scelta" = default.
- Screenshot: shots/p1a-0.png, p1a-1.png
- File sospetto: n.d.
- Gravità: —

### P2 — Counterclockwork Focus
- Esito: KO (parziale: la condizione compare, il tiro di danno non include i 2d6)
- Passi: 1) fixture H-guerriero-web-walker-L16 (Guerriero L16) con Shieldmarshal Dedication + Counterclockwork Focus (`counterclockwork-focus`) aggiunti via script; aggiunte dall'interfaccia (+ Aggiungi arma → Regala) "Pistola a Pietra Focaia" (Flintlock Pistol) e "Spadone" (Longsword). 2) scheda Armi: card pistola. 3) spuntato "+2d6 Focus Anti-Meccanico (solo se: Tratto bersaglio: Costrutto)" sulla card; poi aperto il tiro (icona d20 → finestra dadi, che mostra la stessa opzione già spuntata) e tirato "Danno" 5 volte con opzione spuntata e 5 senza.
- Atteso: il danno tirato/mostrato include 2d6 con la condizione confermata. Osservato: NO. Con l'opzione spuntata il totale resta 7–10 (= 1d4 + 6, uguale a opzione non spuntata: 7–10 su 10 tiri). Anche la riga DANNI della card resta "1d4+6 perforante" a opzione spuntata. Con 1d4+2d6+6 il totale sarebbe 9–22 (media ~15). Un solo dado (d4) visibile nel canvas. Il tiro Danno non applica l'opzionale "+2d6".
- Visto OK: sulla pistola compare l'opzione "+2d6 Focus Anti-Meccanico (solo se: Tratto bersaglio: Costrutto)" con casella da spuntare (sia sulla card sia nel pannello situazionale "Modificatori opzionali per un tiro", come "+2d6 – Danni delle armi del gruppo: Armi da fuoco"); sullo Spadone nessuna opzione né riga; nessuna riga senza dadi nel pannello.
- Screenshot: shots/p2-attivo.png (opzione spuntata, DANNI invariato), shots/p2-danno.png (totale 10 = 4+6 con opzione spuntata)
- File sospetto: src/utils/weaponOptionalModifiers.ts (modificato, non committato) e/o il punto in cui il tiro danno legge gli opzionali spuntati (finestra dadi / GlobalDiceDisplay); n.d. con certezza
- Gravità: alta
- Nota: il select "Scelte giornaliere → Focus Anti-Meccanico" ha voci "None / Adamantio / Cold Iron / Orichalcum" (parte inglese, vedi Fuori lista).

### P3 — Modali di classe in italiano
- Esito: KO (restano parole inglesi in entrambi i modali; tab Talenti del Necromante non localizzata)
- Passi: 1) fixture `D-evocatore-eidolon-L5` (eidolon Bestia): click sul nome della classe nella scheda apre "Gestione Evocatore"; tab Panoramica e Abilità. 2) fixture `H-necromante-L5` (in realtà L16): modale, tab Panoramica / Incantesimi sepolcrali / Schiavi / Talenti; poi stesso PG con tutti i talenti di classe del Necromante fino al 16° aggiunti via script (id `e0000002-…-c008`) per riempire la tab Talenti.
- Evocatore, osservato: OK "PF Condivisi", "Incantesimi di collegamento", "Azioni Condivise", "Abilità Condivise", "Talento Evoluzione". KO: nella Panoramica "Tradizione: / primal" (tradizione dell'eidolon in inglese, due volte); tab Abilità: "Il pool focus è 1 punto" ("pool" inglese). "Agire Insieme" non compare: nel codice (SummonerModal.tsx:253) è condizionato a `canAct`, falso con questo PG; non verificabile → non provato.
- Necromante, osservato OK: "Vuoto"/"del vuoto" (es. "8d12 Vuoto", "Sifone del Vuoto"), "sanguinamento" ("16 sanguinamento"), "Schiavo/Schiavi", tab Schiavi con "Diventare Spirito", "Recuperare il Potere" e "Creare Schiavo", "Incantesimo sepolcrale".
- Necromante, KO (parole inglesi): (1) tab **Talenti** — tutti i nomi dei talenti in inglese: "Death Speaker", "Grave Focus", "Become as Spirit", "Reclaim Power", "Invert Harm", "Overwhelming Harm", "Zombie Horde (Necromancer)", … (la brief si aspetta "Diventare Spirito", "Recuperare il Potere", nessun "Grave Focus"/"Harm"). (2) Panoramica: "Incantesimi nella nenia (incl. harm)". (3) Incantesimi sepolcrali, testi: "thrall" in "…Prosciugato 1 e 1 thrall…" (Sangue Fiorente), "Un secondo thrall distrutto…" (Tsunami di Carne), "…dal thrall" (Canto dell'Anima), "Distruggendo un secondo thrall…" (Sbarramento Osseo), "…puoi creare un thrall adiacente…" (Legare lo Spirito Eroico), "distruggendo il thrall si aggiunge +8…" (Carica dello Schiavo), "Due Colpi per Thrall Charge" (Conglomerato di Arti); etichette miste: "Muscle Barrier attivo", "Armatura di Bony Barrage attiva", "Bind Heroic Spirit attivo".
- Cosmetica: apostrofi ASCII al posto degli accenti ("Volonta' o e' Spaventata", "vitalita'", "Velocita aggiuntiva", "Volonta 32"); "danni vitale" (concordanza); "da una lanciere" (genere).
- Screenshot: shots/p3-necro-Talenti.png, shots/p3-evoc-Panoramica.png, shots/p3-evoc-Abilit.png (nomi file senza accenti)
- File sospetto: src/components/desktop/NecromancerModal.tsx (modificato); src/components/desktop/SummonerModal.tsx; src/i18n/it.ts; elenco talenti del modale (nome talento non passa dalla traduzione); tabella delle traduzioni dei testi dagli incantesimi sepolcrali (probabile `necromancerGraveSpells`/simile)
- Gravità: media (testi inglesi in UI italiana), bassa per i soli accenti

### P4 — Visiera Pharasmina
- Esito: OK
- Passi: 1) fixture H-guerriero-web-walker-L16 senza talento; Equipaggiamento → + Aggiungi equip. → "Visiera Pharasmina" → Regala. 2) pulsante "Investi" (compare nella sezione INDOSSATO, Investiti 1/10). 3) aperto "Effetti situazionali".
- Atteso / osservato: "Senso: Vedere l'Invisibile" / osservato "Senso: Vedere l'Invisibile (Visiera Pharasmina; solo se: Rivelare l'invisibile)", insieme a "Senso: Scurovisione (… solo se: Penetrare la notte)" e "+2 Oggetto – Tutti i tiri salvezza (… solo se: Vedere oltre la morte, Effetto con tratto: Morte)". Prima di investirla nessuna riga. Nessun "See Invisibility".
- Nota: nel salvataggio l'oggetto risulta `invested:true, worn:false`, ma sta nella sezione INDOSSATO e gli effetti si applicano (probabile design: l'investitura indossa).
- Screenshot: shots/p4-dopo.png, shots/p4-gear.png
- File sospetto: —
- Gravità: —

### P5 — Magical Knowledge (desktop)
- Esito: KO (il talento non è selezionabile dall'elenco; il resto del flusso, provato con il talento seminato, funziona)
- Passi: 1) fixture `B-mago-custom-pack` (Mago) portata via script a L8 con `skillIncreases {3:Arcana, 5:Occultism, 7:Medicine}` + Thaumaturge Dedication (L2) → Arcano esperto, Occultismo addestrato, Religione addestrata (verificato in scheda: Arcano E, Occultismo A, Religione A; Natura N). 2) slot "Talento di classe" L8 → cerca "Magical Knowledge" → "Conoscenza Magica" (tab Talenti di archetipo). 3) poiché Seleziona è disabilitato, ripetuto con il talento seminato in `feats` (`magical-knowledge`, L8): compaiono i 2 slot figli. 4) primo menu "da esperto a maestro", secondo "da addestrato a esperto"; scelti Arcano e Religione; poi i due menu dei talenti. 5) livello 7 e ritorno a 8.
- KO #1: con i requisiti esatti (esperto in Arcano, addestrato in Occultismo e Religione, Dedizione del Taumaturgo presente) il dettaglio dice "Prerequisiti mancanti: trained in at least one of Arcana, Nature, Occultism, or Religion and expert in at least one other" e "Seleziona" resta disabilitato → il talento non si può aggiungere dall'interfaccia. Il testo del prerequisito è inoltre **in inglese** nel dettaglio italiano (anche nella riga "Prerequisiti:").
- KO #2 (minore): nel dettaglio, "Talenti concessi" mostra "Mk Feat Master / TALENTO" e "Mk Feat Expert / TALENTO" (etichette segnaposto interne, non tradotte).
- OK (talento seminato): primo menu solo "Arcano" (unica abilità esperta); secondo menu solo "Occultismo" e "Religione" (addestrate, senza Arcano; Natura e Medicina escluse); scelti Arcano e Religione i due menu di talenti: Arcano → Identificazione Rapida, Identificazione Sicura, Ingannare un Oggetto Magico, Riconoscere Incantesimo, Senso Arcano, Stenografia Magica; Religione → Esortare i Fedeli, Identificazione Rapida, Identificazione Sicura, Ingannare un Oggetto Magico, Riconoscere Incantesimo, Santificare l'Acqua, Simbolo del Pellegrino, Stenografia Magica (c'è Riconoscere Incantesimo e Identificazione Rapida); Student of the Canon assente perché il PG già lo ha. Non verificato il livello di ogni voce (nessun livello mostrato nel menu; tra i nomi non compare nulla di evidentemente oltre l'8°). Scelti Senso Arcano e Riconoscere Incantesimo: compaiono nella tab Talenti. In scheda a L8: Arcano M +15, Religione E +12 (Occultismo A). A L7: Arcano E +12, Religione A +9 (effetto sparito); tornando a L8 le scelte sono ancora lì e Arcano M / Religione E tornano. Prompt dei menu in italiano ("Seleziona un'opzione per leggerne la descrizione").
- Screenshot: shots/p5-pick.png (prerequisito mancante), shots/p5d-menu1.png, p5d-menu2.png, p5f-l7.png, p5f-l8bis.png
- File sospetto: src/utils/magicalKnowledge.ts (nuovo) / checkPrerequisites per prerequisiti di testo libero; src/data/featSupplementRules.ts (segnaposto "Mk Feat …")
- Gravità: alta (talento non aggiungibile), bassa per le etichette

### P6 — Adept Storyteller
- Esito: OK (con due anomalie visibili, vedi sotto)
- Passi: 1) PG seminato da fixture H-guerriero-web-walker-L16 con classe cambiata in Bardo (`classId 3gweRQ5gn7szIWAv`), L12, `feats`: Magaambyan Attendant Dedication (L2), Uzunjati Storytelling (L4), Adept Storyteller (L12), aumenti Performance. 2) piano livelli: sotto "Narratore Esperto" compaiono 2 righe "TALENTO DI ABILITÀ DI ESIBIZIONE (LIVELLO 7 O INFERIORE) 1/2". 3) aperti i due menu, scelti il primo voce del menu 1 (Esecutore Virtuoso) e del menu 2 (Esibizione Affascinante). 4) tab Talenti.
- Atteso / osservato: due menu di talenti di Esibizione di 7° o meno / OK (8 voci l'uno: Esecutore Virtuoso, Esibizione Affascinante, Esibizione Impressionante, Intrattenere Distraente, Maestro dell'Apprendista, Recupero Comico, Sputo Comico, Vanto Trionfante). Il secondo menu non contiene il talento scelto nel primo / OK (menu 2 = stesse voci tranne Esecutore Virtuoso). I talenti scelti compaiono tra i talenti / OK: "Narratore Esperto (Esecutore Virtuoso, Esibizione Affascinante)" tra i talenti di classe e i due talenti sotto "Talenti bonus (2)", Lv 12.
- Anomalia 1: "Invidia del Talento" (livello 7) compare nel menu 2 ma NON nel menu 1 (che ha 8 voci come il 2, quindi forse un limite di 8 elementi o un filtro diverso); non indagato.
- Anomalia 2 (formula grezza a schermo): dopo aver scelto Esecutore Virtuoso, il pannello situazionale mostra "+2 Circostanza – Intrattenere (Esecutore Virtuoso; solo se: Azione: Perform:{item|flags.system.rulesSelections.performanceType})": la formula Foundry non risolta compare nel testo (il talento ha uno slot "ESECUTORE VIRTUOSO — SCELTA" ancora da fare).
- Screenshot: shots/p6-menu1.png, p6-menu2.png, p6-talenti.png
- File sospetto (anomalia 2): src/utils/situationalEffects.ts / selectorLabel.ts (modificati, non committati)
- Gravità: bassa (anomalia 1), media (anomalia 2)

### P7 — Awakened Jewel e Perfect Ki
- Esito: NON PROVATO (budget di sessione finito)
- Preparazione già fatta: id talenti `awakened-jewel` (Sarangay, L1: trucchetto occulto innato da scegliere), `student-of-perfection-dedication`, `perfect-ki-adept` (L6, prerequisito la Dedizione) e `perfect-ki-expert`. PG da costruire cambiando classe/livello della fixture come in P6 (Guerriero `8zn3cD6GSmoo1LW4` L10 con questi talenti in `feats`).

### P8 — Holy Bloom, Elemental Overlap, Chimera Flail
- Esito: NON PROVATO (budget di sessione finito)

### Mobile 375x812 (P1, P5, P8)
- Esito: NON PROVATO (budget di sessione finito)

## Fuori lista
- Select "Scelte giornaliere → Focus Anti-Meccanico" (P2): voci "None" e "Cold Iron" in inglese in UI italiana (Adamantio e Orichalcum tradotte).
- Viewport desktop 1280x800 (default di `lib.mjs`) invece di 1440x900 del brief.

## Stato finale
- Chiusi: P1 OK, P2 KO (tiro danno senza i 2d6), P3 KO (inglese residuo), P4 OK, P5 KO (Magical Knowledge non selezionabile), P6 OK con 2 anomalie. Non provati: P7, P8, mobile.
- Script e screenshot: scratchpad della sessione, cartella `qa/` (script p1a…p6b.mjs, `shots/`, `console.log`).
