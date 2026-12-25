# QA n265-W — punta `19f08b2a3`

Porta 5196, server Vite del worktree. Report non committato.

**Totale: 63 righe, 57 OK, 6 KO** (righe 9, 11, 12, 15, 17, 63 → tre difetti: KO-1 bassa, KO-2 media, KO-3 media). Fuori lista: 1 media (FL-1), 1 bassa (FL-2).

Fonti: A = `fix-abilita-divinita-dedizioni.md`, P = `fix-concessioni-preesistenti.md`, R = `fix-concessioni-residui.md`, O = `fix-ordine-aumenti-abilita.md`, S = `fix-dedizioni-santificazione.md`, X = riga in più del brief.

| n. | Fonte | Caso | 1440 IT | 1440 EN | 375 IT | 375 EN | Larghezza effettiva | Esito | Note |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | A:1 | DD1 Dedizione del Chierico | OK | OK | OK | OK | 1440/375 | OK | Religione +6, Intimidire +4, nessuna casella |
| 2 | A:2 | DD2 Campione, due caselle | OK | OK | OK | OK | 1440/375 | OK | Scelto Arcano, la seconda non lo offre; Arcano/Società +4 |
| 3 | A:3 | DD3 Shelyn (Dedizione) | OK | OK | OK | OK | 1440/375 | OK | Due voci; Intrattenere +6, Artigianato +0, Religione +5 |
| 4 | A:4 | DD4 Chierico di Shelyn | OK | OK | OK | OK | 1440/375 | OK | +4 con Intrattenere; poi Artigianato +3 e Intrattenere +1 |
| 5 | A:5 | DD5 Evocatore | OK | OK | OK | OK | 1440/375 | OK | Intimidire +6, Natura +5; Arcano/Società +4 |
| 6 | A:6 | DD6 Druido | OK | OK | OK | OK | 1440/375 | OK | Natura +6, Atletica +8; Arcano +4 |
| 7 | A:7 | FL8 Conoscenza (Guerra) | OK | OK | OK | OK | 1440/375 | OK | |
| 8 | A:8 | I8c Conoscenza (Non Morti) | OK | OK | OK | OK | 1440/375 | OK | |
| 9 | A:9 | Q33 Hellbreaker | KO | OK | KO | OK | 1440/375 | KO | Bassa, IT: nei Talenti «(Diavolo)» invece di «Diavoli»; nessuna casella. Vedi KO-1 |
| 10 | A:10 | Mantide, Linguista, Animal Actor | OK | OK | OK | OK | 1440/375 | OK | Nessuna casella grado; già addestrato → esperto; Mantide solo santificazione; Animal Actor una casella Conoscenza (Lupo T). Talenti seminati nella fixture Guerriero |
| 11 | A:11 | Hellbreaker scheda nuova | KO | OK | KO | OK | 1440/375 | KO | Preso dal selettore: due Conoscenze, nessuna casella. IT: «(Diavolo)», vedi KO-1 |
| 12 | A:12 | Lama del Leone + Conoscenza Aggiuntiva | KO | OK | KO | OK | 1440/375 | KO | IT con «Spionaggio» niente casella, vedi KO-2. Con «Espionage» tutto OK anche in IT. Serve Intrattenere addestrato (prerequisito) |
| 13 | A:13 | Stregone aberrante, addestramento | OK | OK | OK | OK | 1440/375 | OK | Selezionate 2/4 prima e dopo «Applica»; talento seminato (Car 10) |
| 14 | A:14 | Maresciallo «Intimidire» | OK | OK | OK | OK | 1440/375 | OK | Menu: Diplomazia, Intimidire; Intimidire A +4 |
| 15 | A:15 | Lore da altra fonte (retaggio) | KO | OK | KO | OK | 1440/375 | KO | Come KO-2; con «Espionage» la casella compare e la scelta conta |
| 16 | A:16 | Lore di livello successivo | OK | OK | OK | OK | 1440/375 | OK | Nessuna casella al 2° |
| 17 | A:17 | Sostitutiva non attiva | KO | OK | KO | OK | 1440/375 | KO | Come KO-2; con «Espionage»: «(Inganno, Navigazione, non attiva)», parte spenta a opacità 0,55 |
| 18 | A:18 | Stesso livello: Officer's Expertise | OK | OK | OK | OK | 1440/375 | OK | Nei due ordini casella e Conoscenza addestrata (T +15) |
| 19 | A:19 | Due talenti, stessa Lore | OK | OK | OK | OK | 1440/375 | OK | Una sola casella, sotto il secondo, nei due ordini |
| 20 | A:20 | Ordine nel livello Comandante/Allievo | OK | OK | OK | OK | 1440/375 | OK | Guerra addestrata, casella sotto il Comandante, nei due ordini |
| 21 | A:21 | Stellar Dancer, casella vuota | OK | OK | OK | OK | 1440/375 | OK | Intrattenere E, Natura e Fate addestrate: nessuna casella. Rose Warden non provato (l'atteso è «o») |
| 22 | A:22 | DD6: una sola voce «Ordine Animale» | OK | OK | OK | OK | 1440/375 | OK | |
| 23 | A:23 | Wild Hunter | OK | OK | OK | OK | 1440/375 | OK | Conoscenza di Caccia già presa: nessuna casella |
| 24 | A:24 | Psychic + Harrower | OK | OK | OK | OK | 1440/375 | OK | Una sola casella (sotto Harrower) |
| 25 | P:1 | Stregone draconico, esemplare | OK | OK | OK | OK | 1440/375 | OK | Primordiale: Intimidire T +4, Natura T +5, browser «la mia tradizione» primordiale (Stabilizzare sì, Scudo no); Imperiale: casella via, tradizione arcana; tornando a Draconico resta Primordiale |
| 26 | P:2 | Old Soul, una sola casella | OK | OK | OK | OK | 1440/375 | OK | Due caselle offrono solo Natura; scelta la prima, la seconda sparisce |
| 27 | P:3 | Dedizione Oracolo, Lore | OK | OK | OK | OK | 1440/375 | OK | Testo libero con «warfare»; Fiamme: casella e Lore spariscono; tornando c'è ancora. In più «Abilità a tua scelta» perché Religione è già addestrata |
| 28 | P:4 | Psychic, «non attiva» | OK | OK | OK | OK | 1440/375 | OK | Casella solo con Occultismo; tolto Occultismo: Arcano U e «(Arcano, non attiva)» |
| 29 | P:5 | Evocatore, sostitutiva senza l'altra | OK | OK | OK | OK | 1440/375 | OK | Eidolon Angelo, Religione dal background: una casella senza Religione né Diplomazia. A 1440 IT anche con entrambe addestrate: due caselle, stesse esclusioni |
| 30 | P:6 | Magaambyan al 10°, Arcano maestro | OK | OK | OK | OK | 1440/375 | OK | Arcano M +17; la casella offre solo Natura |
| 31 | P:7 | Classe Oracolo, Lore | OK | OK | OK | OK | 1440/375 | OK | «Library» → Occultismo e Conoscenza (Biblioteche) T; Fiamme: casella e Lore spariscono; tornando il nome c'è ancora |
| 32 | P:8 | Doppia Classe Oracolo | OK | OK | OK | OK | 1440/375 | OK | Stessa casella sotto il mistero della seconda classe, stesso giro di 31 |
| 33 | P:9 | Colpi Incantati primordiale | OK | OK | OK | OK | 1440/375 | OK | Spada Lunga: armata la spunta «+1d6 Forza Colpi Incantati», il testo dice «il Colpo ottiene il tratto primordiale se non lo aveva» (EN «gains the primal trait») |
| 34 | P:10 | Finestra Oracolo | OK | OK | OK | OK | 1440/375 | OK | Panoramica e Mistero: Occultismo e Conoscenza (Guerra); con Fiamme la Lore non c'è più; nessun elemento oltre il bordo a 375. A 375 aperta da Creazione → Privilegi e scelte di classe |
| 35 | R:1 | Investigatore, Società non addestrata | OK | OK | OK | OK | 1440/375 | OK | Società T +9 e una sola casella senza Società; la scelta (Acrobazia) diventa addestrata |
| 36 | R:2 | Investigatore, Società addestrata | OK | OK | OK | OK | 1440/375 | OK | Due caselle senza Società né la scelta dell'altra |
| 37 | R:3 | Maresciallo già addestrato | OK | OK | OK | OK | 1440/375 | OK | Solo la scelta del talento; una sola voce «Diplomazia»; scelta → esperto (E +9) |
| 38 | R:4 | Captivator già addestrato | OK | OK | OK | OK | 1440/375 | OK | «Inganno» → esperto (E +13), in più le due scelte dei trucchetti (vedi Fuori lista FL-1) |
| 39 | R:5 | Lignaggio, seconda classe | OK | OK | OK | OK | 1440/375 | OK | Dopo «Sangue di Drago Primordiale» la casella offre solo Primordiale, vuota, «Salvato: Arcano, non valido per questo retaggio» |
| 40 | R:6 | Innati con esemplare della Dedizione | OK | OK | OK | OK | 1440/375 | OK | Forma di Drago (8) innata, tradizione primordiale → arcana seguendo l'esemplare (dal salvataggio: la riga non mostra la tradizione); al 17° nessuna domanda sulla tradizione |
| 41 | R:7 | Oracolo seconda classe (guardia) | OK | OK | OK | OK | 1440/375 | OK | Occultismo e Conoscenza (Biblioteche) T +11; la finestra Oracolo li mostra (in doppia classe si passa da «Meccaniche di classe») |
| 42 | O:1 | Provocatore: Intrattenere esperto | OK | OK | OK | OK | 1440/375 | OK | E +14 al 10°; con l'aumento all'11° (menu «esperto → maestro») M +17 |
| 43 | O:2 | Favore dei Cavalieri Infernali | OK | OK | OK | OK | 1440/375 | OK | «Furtività» scelta sotto il talento: Intimidire E, Furtività E |
| 44 | O:3 | Comandante + Officer's Expertise | OK | OK | OK | OK | 1440/375 | OK | Nessuna casella, Conoscenza (Guerra) M. A 375 IT la riga dell'aumento del 12° dice «Warfare Lore», vedi FL-2 |
| 45 | O:4 | Bardo, Conoscenza (Bardica) | OK | OK | OK | OK | 1440/375 | OK | 18°: E +22 (nome IT «Tradizione Bardica»); 14°: T +16 |
| 46 | O:5 | Intelligenza al 5° e aumento al 3° | OK | OK | OK | OK | 1440/375 | OK | Inganno scelto come abilità in più del 5°, poi aumento del 3°: resta addestrato (T +7). Gli aumenti di caratteristica sono seminati |
| 47 | O:6 | Stagnino, Demolitore | OK | OK | OK | OK | 1440/375 | OK | Menu «addestrato → esperto»; cambiato in Accolito l'aumento resta; Demolitore: T +7 al 5°, E +10 al 6° |
| 48 | O:7 | Xun: scelte | OK | OK | OK | OK | 1440/375 | OK | Le due caselle offrono Religione, Società, Conoscenza (Scrittura): nessuna delle quattro |
| 49 | O:8 | Taumaturgo 9° | OK | OK | OK | OK | 1440/375 | OK | Scheda Religione E con l'aumento in più; il menu dell'aumento del 9° dà «addestrato → esperto». L'aumento in più è seminato nel salvataggio |
| 50 | O:9 | Vishkanya Sangue Antico | OK | OK | OK | OK | 1440/375 | OK | Nessuna «abilità a tua scelta» con l'aumento del 3° su Società; con Società fra le iniziali compare. Retaggio e aumento seminati |
| 51 | O:10 | Xun, secondo menu | OK | OK | OK | OK | 1440/375 | OK | Primo menu: Furtività; il secondo non è vuoto e, scelta Furtività, non la offre più; con Società: Furtività E, Società E |
| 52 | O:11 | Conoscenza Magica | OK | OK | OK | OK | 1440/375 | OK | Arcano solo in «da esperto a maestro»; Arcano M, Natura E; il menu dell'aumento dell'8° dà Natura «addestrato → esperto» |
| 53 | O:12 | Dhampir Anima Antica | OK | OK | OK | OK | 1440/375 | OK | Due menu distinti; il secondo resta vuoto e senza Arcano; Arcano e Occultismo T |
| 54 | S:1 | Aura del campione con Dedizione | OK | OK | OK | OK | 1440/375 | OK | Una riga accesa, «Emanazione di 4,5 m intorno a te (Aura del Campione)» (EN «15 ft»), contatore 1; sull'orso «Giuramento del Difensore», resistenza 4. Il nemico «Non morto» si sceglie nelle «Scelte giornaliere» del pannello: senza, niente riga |
| 55 | S:2 | Aura spenta / privo di sensi | OK | OK | OK | OK | 1440/375 | OK | Spenta resta spenta dopo ricarica, senza Giuramento; riaccesa torna; privo di sensi: niente riga; tolto il compagno: niente riga |
| 56 | S:3 | Infiacchito 2, runa Sacro | OK | OK | OK | OK | 1440/375 | OK | Infiacchito 2 «da Sacro (Spada Lunga)» (EN «from Holy (Longsword)»), Colpo +21 → +19; nessun tratto «empio». A 375 la condizione si legge in Difesa |
| 57 | S:4 | Tratto «concentrazione» | OK | OK | OK | OK | 1440/375 | OK | «(concentrazione)», «(concentrazione, ombra)», «(concentrazione, manipolare)»; EN «(concentrate…)» |
| 58 | S:5 | Riga dell'aura nel pannello | OK | OK | OK | OK | 1440/375 | OK | Senza nulla: niente riga né contatore; Giuramento + destriero: riga, contatore 1; Determinazione: una riga sola col raggio. Scostamento dalla lettera della ricetta: con l'aura accesa il +1 ai salvezza non sta sotto la riga ma tra i «Modificatori opzionali per un tiro»; sotto la riga compare da spenta. È la regola del pannello B728 (`SituationalEffectsPanel.tsx:335`: un effetto da tiro non si ripete). Con Espandere «4,5 m (9 m con Espandere l'Aura)» |
| 59 | S:6 | Espandere l'Aura, finestra | OK | OK | OK | OK | 1440/375 | OK | Panoramica, Reazione, Aura: «4,5 m (9 m con Espandere l'Aura)» (EN «15 ft (30 ft…)», «15-foot» nel testo lungo); senza talento solo 4,5 m, nessuna nota |
| 60 | S:7 | Doppia Classe, Colpi «Sacro» | OK | OK | OK | OK | 1440/375 | OK | Pugno e Spada Lunga con «Sacro»/«Holy»; spenta la Doppia Classe spariscono. Personaggio seminato su DC3 con Campione seconda classe |
| 61 | S:8 | Sessione da giocatore (finta) | OK | OK | OK | OK | 1440/375 | OK | In sessione: riga (contatore 1) e «Giuramento del Difensore … Sospendi aura»; riga spenta → offerta via da «Le mie offerte» e dai dati pubblicati agli alleati (`offers: []`, controllati a 1440 IT e 375 IT/EN), la riga resta; riaccesa torna; fuori sessione nessuna riga. Sospendendo da «Le mie offerte» sparisce anche la riga (era l'unica offerta) |
| 62 | S:9 | Aura riaccesa, privo di sensi, eidolon | OK | OK | OK | OK | 1440/375 | OK | Spenta, riaccesa, privo di sensi: niente riga né Giuramento; tolta: tornano accesi. Evocatore (DCP8) con Dedizione del Campione e solo eidolon: nessuna riga |
| 63 | X | Lesser/Greater Augmentation (+ Marshal, Captivator) | KO | KO | KO | KO | 1440/375 | KO | Il menu a due gradi va (voci distinte Arcano/Artigianato); NON va l'applicazione: la scelta si salva e il grado non sale, vedi KO-3. Confronto: Maresciallo e Captivator portano a esperto (righe 37-38) |

## KO

### KO-1 (bassa, righe 9 e 11) — «(Diavolo)» nei Talenti, «Conoscenza (Diavoli)» tra le abilità
- Passi: IT, fixture Q33, tab Talenti, le due «Conoscenza Aggiuntiva» del Segugio Infernale.
- Atteso: «(Diavoli)» e «(Cavalieri Infernali)». Visto: «(Diavolo)» e «(Cavalieri Infernali)»; l'abilità è «Conoscenza (Diavoli)».
- Causa (verificata con grep e blame, preesistente dal 2026-11-09): `src/utils/featChoiceDisplay.ts:54-55` cerca prima il nome del tratto («devil» → «Diavolo») e solo dopo il soggetto della Conoscenza (`translations.ts:4130`, «Devil» → «Diavoli»).

### KO-2 (media, righe 12, 15, 17) — la Conoscenza scritta in italiano non è riconosciuta
- Passi: IT, Ladro 2 con Intrattenere addestrato; «Dedizione della Lama del Leone» al 2°; «Conoscenza Aggiuntiva» al 1°; nella casella «Sottocategoria di Conoscenza» scrivere «Spionaggio».
- Atteso: la Dedizione apre «Conoscenza a tua scelta». Visto: nessuna casella. La scheda salva «Spionaggio Lore» accanto a «Espionage Lore» e mostra DUE righe «Conoscenza (Spionaggio)» A +7.
- «Spionaggio» non è tra i suggerimenti (234 voci). Scrivendo «Espionage» tutto funziona. Lo stesso per la casella del retaggio (riga 15).
- Stesso schema con una Conoscenza nota: scritto «Guerra» si salva «Guerra Lore»; scelto il suggerimento «Conoscenza (Guerra)» si salva «Warfare Lore» (corretto).
- Nota: non sembra del lotto (è la lettura del testo libero). `canonicalLoreSubject` (`src/utils/customItems.ts:328`) traduce i nomi italiani solo per le Conoscenze «note».

### KO-3 (media, riga 63) — Potenziamento Inferiore/Superiore su Conoscenza Automa: il grado non sale
- Passi: Automa (seminato su BP4); talento di stirpe di 1° «Conoscenza Automa»; al 9° «Potenziamento Inferiore» (o al 17° «Potenziamento Superiore»), scelta «Conoscenza Automa», abilità «Arcano».
- Atteso (description di Automaton Lore, parte «Enhancement»): Arcano da addestrato a esperto; da esperto a maestro.
- Visto: Arcano addestrato resta T +12 (al 17° T +20), uguale dopo ricarica e livello −/+, in IT/EN a 1440 e 375. Con Arcano già esperto (provato solo a 1440 IT, al 9°) resta E +14.
- Il salvataggio è corretto (`automatonLoreSkill` = `arc-expert` / `arc-master`). La regola c'è nel JSON: `automaton-lore.json` ha un `ActiveEffectLike` che porta il grado a 2/3 con predicato `enhancement:automaton-lore:arc-expert` / `arc-master`; sulla scheda non ha effetto (l'addestrato dello stesso talento invece si applica).
- Con grep, in `src` `arc-expert` compare solo nei tre JSON dei talenti, in `utils/choiceLabel.ts:147-158` e in due test, sia qui sia su `origin/main`: nessun codice dedicato. Comportamento non provato su `main`.
- Nota: il menu mostra «Arcano»/«Artigianato» senza dire il grado a cui si arriva.

## Fuori lista

### FL-1 (media): l'Ammaliatore offre incantesimi di 1° grado come «trucchetti»

- Passi: PG con la Dedizione dell'Ammaliatore (Captivator Dedication) al 2°; nel piano, «Scegli il primo trucchetto (occulto, illusione o mentale)».
- Visto: l'elenco contiene anche incantesimi di 1° grado (Paura, Benedire, Comando, Sonno, Ammaliamento…). Scelta «Paura»: in Incantesimi compare come innato 1/1. Scelto un trucchetto vero («Stordimento»): innato ∞.
- Atteso (testo del talento: «Choose two cantrips from the occult list»): solo trucchetti.
- Origine verificata: il filtro del ChoiceSet in `src/data/pf2e/feats/archetype/captivator/level-2/captivator-dedication.json:129-137` (e il gemello alle righe seguenti) chiede `item:level:1` senza `item:trait:cantrip`. Non toccato da questi fix.

### FL-2 (bassa): nel piano mobile la riga dell'aumento mostra la Conoscenza in inglese

- Passi: 375, lingua IT; PG con un aumento di abilità su una Conoscenza (es. Ladro 12° con Dedizione del Comandante, aumento del 12° su Conoscenza (Guerra)); scheda Creazione, Livello 12.
- Visto: «AUMENTO ABILITÀ — Warfare Lore».
- Atteso: «Conoscenza (Guerra)», come in Abilità e nel menu dell'aumento.
- Origine verificata: `src/components/desktop/levelSections.ts:277-283` (`getSkillIncreaseName` restituisce il nome salvato quando l'abilità non è in `skillsData`). Preesistente (riga spostata dal refactor d9d322a70). A 1440 il piano non mostra il nome, solo il conteggio.

## Fixture create

Nessuna fixture nuova nel repo. I personaggi sono stati seminati dagli script (nello scratchpad) partendo dalle fixture di `scripts/qa/fixtures` (BP3, BP4, DC3, DCP, QID, G-bardo, O3S2): talenti, aumenti, stirpe e armi aggiunti in memoria, poi ricalcolo con livello −/+.

Riga 61: server Vite con il plugin di `scripts/qa/sessione-finta.mjs` sulla porta 5196; per leggere ciò che la scheda pubblica agli alleati, `publishSessionCharacter` è stato registrato in `localStorage` solo dallo script di prova. La vista di un secondo giocatore non è stata aperta.
