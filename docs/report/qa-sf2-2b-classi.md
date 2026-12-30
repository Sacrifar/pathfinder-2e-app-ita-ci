# QA SF2-2b — classi (4 percorsi, lista chiusa)

Brief di Coord-A. Dev server 5187, worktree coordinamento-progetto-0e2de3 (branch lavoro/seguiti-finali-2), Chromium Playwright 1.64.1, desktop 1440x900 e mobile 375x812. Solo QA, nessun fix. Script e screenshot nello scratchpad della sessione (`.../scratchpad/qa/`, `shots/`).

Note di metodo: Ranger creato dall'interfaccia (Umano / Accolito / Ranger, L3), poi patch di `localStorage` (`classSpecializationId='edge_vindication'`, `deityId='eErEiVmBqltYXFJ6'` = Iomedae) e − / + di livello per il ricalcolo.

## P1 — Ranger Giustiziere (Vindicator), Religione con «Dedizione del Giustiziere +2»
**Esito: OK** (desktop e mobile 375)

Passi:
1. Ranger L3, specializzazione Giustiziere, divinità Iomedae (patch). Il piano livelli mostra al L2 «Talento di classe: 🔒 Dedizione del Giustiziere — Concessa dalla tua scelta di Giustiziere» (concessa da sola dall'edge, nessuna scelta manuale).
2. Desktop: pannello «Effetti situazionali» → «Modificatori opzionali per un tiro» → riga «+2 Circostanza – Religione (Dedizione del Giustiziere; solo se: Azione: Costringere, Azione: Raccogliere Informazioni, Azione: Fare Buona Impressione, Azione: Richiedere, Bersaglio marcato: Preda cacciata, Il bersaglio venera la tua divinità)».
3. Tiro «Tira Religione» senza spunta: titolo «Prova di Religione», d20=7, modificatore +5, totale 12 (Religione addestrato: +5 a L3).
4. Stesso tiro con la spunta: titolo «Prova di Religione (+2 Dedizione del Giustiziere)», modificatore +7, d20=7, totale 14.
5. Mobile 375: il pannello situazionale sta nella tab **Difesa** (non in Abilità); spunta in Difesa, poi tab Abilità → «Tira Religione»: titolo «Religione (+2 Dedizione del Giustiziere)», modificatore +7, totale 19 (d20=12). La spunta persiste cambiando tab. Nessun overflow orizzontale (375/375) in nessuna tab.

Atteso: +2 solo con la spunta. Osservato: come atteso, desktop e mobile.
Screenshot: `shots/p1-roll-false.png`, `shots/p1-roll-true.png`, `shots/p1m-difesa.png`, `shots/p1m-roll.png`.
Difetti: nessuno sul percorso.
Osservazioni minori (non difetti): su mobile la spunta del modificatore sta nella tab Difesa, lontana dalla tab Abilità dove si tira (da verificare se voluto); la dedica è chiamata «Dedizione del Giustiziere» (non «Dedica del Vindicator» come nel brief): coerente con la traduzione dell'app.
Fuori lista: la console dev stampa molti `[proficiency] Barbarian/Champion: … reaches expert/master at level N` (warning di `gameRuleValidator`, solo DEV, non legati ai percorsi).

## P2 — Automa: Propulsione Arcana, Potenziamento Superiore / Inferiore
**Esito: KO parziale** (tutto il comportamento è corretto; 1 difetto di testi in inglese nell'interfaccia italiana)

Fixture: `automa-L10.json` (Arcane Propulsion senza Greater Augmentation), seminato in `localStorage`; − / + di livello per il ricalcolo. Le varianti L17 e L9 sono patch di `localStorage` del fixture (nessun file nel repo toccato).

**2a. Automa L10, Propulsione Arcana senza Potenziamento — OK**
1. «+Bonus» → tab Effetti → ricerca «Propuls»: blocco «Suggeriti per questo personaggio» con «Propulsione Arcana — Talenti — Livello 9 — Dal talento Propulsione Arcana»; dettaglio: «Durata: 5 minuti / Cosa fa: Volo 7,5 m», pulsante «Attiva».
2. Prima di attivare: nessun volo di base (solo «Volo Incerto» nel pannello situazionale, spento).
3. Attiva → la riga Velocità mostra «7,5 m, Volo 7,5 m» (Velocità di volo = Velocità a terra, `speed {land:25, fly:25}`); card effetto «Propulsione Arcana — Volo 7,5 m — Durata: 5 minuti».
4. «Rimuovi effetto» → ritorna solo «7,5 m», nessun volo (`speed {land:25}`).
Screenshot: `shots/p2-effetti.png`, `shots/p2-on.png`, `shots/p2-off.png`.

**2b. Derivato L17 con Greater Augmentation (Potenziamento Superiore al posto di Heroic Presence) — OK**
1. Il piano mostra «Potenziamento Superiore — Scelta 1» con select «Seleziona… / Propulsione Arcana» (offerta nel menu: sì).
2. Prima della scelta «Propulsione Arcana» è nei Suggeriti di «+Bonus → Effetti»; dopo aver scelto `arcane-propulsion` nel menu non è più suggerita (restano Piastre Ablative, Corpo d'Aria, Ascesa Ciclonica, Spettri nella Tempesta) e la Velocità diventa «7,5 m, Volo 7,5 m» in modo permanente (`speed {land:25, fly:25}`), senza dover attivare nulla.
Screenshot: `shots/p2g-menu.png`, `shots/p2h-dopo.png`.

**2c. Automa L9 con Resistenza Magica (L5) + Potenziamento Inferiore (L9), scelti dall'interfaccia — KO parziale (solo testi)**
1. Il menu di Potenziamento Inferiore elenca «Resistenza Magica» (unica opzione, coerente con i talenti posseduti). Scelta: Gelo su Resistenza Magica, poi «Resistenza Magica» nel Potenziamento.
2. Compare la sotto-scelta (riga duplicata «Potenziamento Inferiore — Scelta») con opzioni **«Magical Resistance All»** e **«Magical Resistance Increase»** (valori `all` / `increase`).
3. Pannello Difesa → «Resistenze e immunità»: senza sotto-scelta Gelo 5; con «All»: Gelo 5, Elettricità 5, Sonoro 5 (fonte «Resistenza Magica»); con «Increase»: Gelo 5 a L9, Gelo 6 a L10 (1 + metà livello), corretto.
Atteso: etichette in italiano (es. «Resistenza 5 agli altri due tipi di danno» / «Resistenza scelta pari a 1 + metà del livello»). Osservato: chiavi Foundry umanizzate in inglese («Magical Resistance All», «Magical Resistance Increase»; troncato in «Magical Resis…» nel select stretto del piano).
File sospetto: risoluzione delle etichette dei ChoiceSet nidificati (`src/utils/featChoiceParsing.ts` / `featChoiceOptions.ts`; chiavi `PF2E.SpecificRule.Automaton.Enhancement.MagicalResistanceAll|Increase` dentro `lesser-augmentation.json`); mancano le traduzioni.
Gravità: **bassa** (testo in inglese in IT, funzione corretta). Screenshot: `shots/p2k-ALL.png`, `shots/p2l-ALL.png`, `shots/p2l-INC10.png`.
Osservazione minore: la sotto-scelta ha la stessa etichetta della scelta principale («Potenziamento Inferiore — Scelta»), poco distinguibile.

## P3 — Pannello situazionale: Ghoul (Glutton for Flesh) e Barbaro (Guard's Fury)
**Esito: KO parziale** (Ghoul OK; Barbaro: la pulizia dopo la fine dell'ira funziona, ma il toggle `guards-fury-adjacent` non è raggiungibile dall'interfaccia)

**3a. Ghoul L10 — OK**
PG: fixture `automa-L10` con `ghoul-dedication` (L2), `grave-strength` (L6, dà +5/+10 ft di Velocità da sazio/pienamente sazio), `glutton-for-flesh` (L10) aggiunti via patch; − / + di livello.
1. Pannello situazionale: due toggle «Ghoul completamente sazio» e «Ghoul sazio», entrambi spenti, Velocità «7,5 m».
2. Accendo «Ghoul completamente sazio» → si accende anche «Ghoul sazio» (`activeToggles ["ghoul-fully-satiated","ghoul-satiated"]`), Velocità «10,5 m» (+10 ft).
3. Spengo «Ghoul sazio» → si spegne anche «completamente sazio», Velocità torna «7,5 m».
4. Riaccendo solo «Ghoul sazio»: Velocità «9 m» (+5 ft), «completamente sazio» resta spento; dopo ricaricamento della scheda lo stato è lo stesso.
Atteso = osservato. Screenshot: `shots/p3-full.png`, `shots/p3-off.png`.
Osservazione minore: l'ordine delle due righe cambia (con «sazio» acceso passa prima di «completamente sazio»); il brief dice «pienamente sazio», l'app «completamente sazio».

**3b. Barbaro L4 con Dedizione della Guardia Ulfen + Furia della Guardia (Guard's Fury) — KO parziale**
PG: Barbaro creato dall'interfaccia (Umano / Accolito / Barbaro, L4), istinto scelto (Furia, poi Animale) e feat aggiunti via patch (`ulfen-guard-dedication`, `guard's-fury`: lo slug conserva l'apostrofo).
1. Con l'ira attiva (pulsante «Entra in Furia» in Azioni): CA 16 → 15 (penalità −1 di Guard's Fury applicata, riga «Modificatore −1 Senza tipo – CA (Furia della Guardia)» nel gruppo «Furia ATTIVO» del pannello situazionale). Danni del Pugno 1d4+1 → 1d4+2 (ira).
2. **Nel pannello situazionale e nel modale Barbaro (tab Furia) NON compare nessun toggle `guards-fury-adjacent` (adiacente all'alleato designato)**: non esiste modo, dall'interfaccia, di accendere «+4 invece di +2 ai danni dell'ira». Forzando `activeToggles=['guards-fury-adjacent']` in `localStorage` e ricaricando, il danno del Pugno resta 1d4+2 (l'aumento a +4 non viene applicato) e il toggle non è visibile.
3. Pulizia (con il toggle forzato come sopra): «Termina Furia» dalla scheda (tab Azioni) → ira spenta, `activeToggles []`, CA 16; «Entra in Furia» di nuovo → toggle spento (`activeToggles []`). Stesso risultato dal modale Barbaro (tab Furia: «Inizia a Furiare» / «Termina Furia», `activeToggles []` dopo la fine e dopo il rientro). Quindi la riconciliazione dei toggle orfani (J1) funziona, ma si può provare solo con il toggle forzato.
Atteso (brief): accendere ira + `guards-fury-adjacent`, terminare l'ira, rientrare: toggle spento. Osservato: la parte «accendere il toggle» non è possibile da UI.
File sospetto: `src/data/pf2e/feats/archetype/ulfen-guard/guards-fury.json` (regole `RollOption guards-fury-adjacent` + `AdjustModifier strike-damage slug rage`: l'audit `docs/audit/archetype-ulfen-guard.md` la classifica «non letta»); l'ira del Barbaro è calcolata da `activeRage` (`barbarianRage.ts`) e non da un FlatModifier con slug `rage`, quindi l'AdjustModifier non ha dove agire; manca anche la chiave i18n `situational.situation.guards-fury-adjacent` in `src/i18n/it.ts` / `en.ts` (la ricerca per la chiave non dà risultati).
Gravità: **media** (effetto del talento mancante: +2 ai danni dell'ira vicino all'alleato non applicabile né attivabile; nessun avviso a schermo). Se invece è deciso che l'effetto resta solo descrittivo, va documentato e il test J1 «Guard's Fury» è inosservabile da UI.
Screenshot: `shots/p3h-rage.png`, `shots/p3k-rientro.png`, `shots/p3l-modal-rage.png`.

## P4 — Cineticista: Water Gate + giunzione d'aura; Body of Air
**Esito: 4a OK; 4b NON COPERTO** (budget di sessione esaurito prima di provarlo)

**4a. Water Gate con giunzione d'aura, L5 → L13 — OK**
PG: fixture `utente-taren-voss-kineticist-L5` con patch di `localStorage` (gate e giunzioni da Aria ad Acqua: `classSpecializationId` e `gateId` = `MvunDFH8Karxee0t`, `air_gate_*` → `water_gate_*`, `baseJunctions water_impulse_junction`; i vecchi impulsi d'aria restano nel piano, non rilevante). Aura junction scelta al L5.
1. L5: pannello situazionale «Aura cinetica — spento — Resistenza Fuoco 2 (Portale dell'Acqua)».
2. Accendo «Aura cinetica» (stato «ATTIVO», `activeToggles ['self:effect:kinetic-aura']`): `resistances [fire 2]`; pannello Difesa «Resistenze e immunità: Fuoco 2 — Portale dell'Acqua».
3. Livello 13: resistenza Fuoco 6 (Difesa e pannello: «Resistenza Fuoco 6 (Portale dell'Acqua)»); a L13 compare anche, correttamente, il gruppo «Dipendono dal bersaglio o dal tiro» con «+8 Schizzo – Danni: Elemental Blast (solo se: Effetto con tratto: Acqua)» dalla giunzione del colpo critico, e «+2 Stato – Atletica».
4. Di nuovo L5: Fuoco 2, l'aura resta accesa.
Atteso = osservato (2 e 6). Screenshot: `shots/p4b-L5.png`, `shots/p4b-L13.png`.

**4b. Body of Air, Cineticista L14 con Breastplate +1 — NON COPERTO**
Non provato: serve un derivato L14 dal fixture Aria (`taren-L8` / `automa-L10` contengono `body-of-air` al L17) con Corazza (Breastplate) +1 equipaggiata; da fare in una nuova sessione con effetto atteso preso dalla descrizione del talento (`src/data/pf2e/feats/.../body-of-air.json`, errata in `errataSystem.ts` voce `'Body of Air'`).

## Sintesi
Conteggi per gravità: **alte 0, medie 1 (P3b Guard's Fury), basse 1 (P2c testi inglesi)**, osservazioni minori 4 (spunta Religione su mobile in tab Difesa; sotto-scelta Potenziamento con etichetta identica; ordine righe Ghoul; warning `[proficiency]` in console DEV).
Percorsi: P1 OK, P2 KO parziale (bassa), P3 KO parziale (media: 3a OK, 3b KO), P4 4a OK / 4b NON COPERTO.

Difetti:
1. **MEDIA — Guard's Fury, `guards-fury-adjacent` non raggiungibile**: nessun toggle nel pannello situazionale né nel modale Barbaro; l'aumento dell'ira da +2 a +4 vicino all'alleato non è applicato (forzando il toggle in `localStorage` il danno non cambia). La riconciliazione a fine ira funziona (scheda e modale) solo con il toggle forzato. File: `guards-fury.json` (AdjustModifier su slug `rage` non letto), `barbarianRage.ts`, chiave i18n `situational.situation.guards-fury-adjacent` assente.
2. **BASSA — Potenziamento Inferiore con Resistenza Magica**: opzioni del sotto-menu in inglese («Magical Resistance All», «Magical Resistance Increase»). File: `featChoiceParsing.ts` / `featChoiceOptions.ts` + traduzioni delle chiavi `PF2E.SpecificRule.Automaton.Enhancement.MagicalResistance*`.

Verificato OK: Giustiziere/Religione +2 (desktop e 375), Propulsione Arcana (attivabile e Potenziamento Superiore), resistenze di Resistenza Magica (All, Increase a L9/L10), Ghoul sazio/pienamente sazio e Velocità, Water Gate aura L5/L13.

Lezione nuova: nessuna.
Candidato hook: nessuno.
Candidato strumento: uno script QA che, dato un PG, lista i toggle `toggleable` delle regole dei suoi talenti e segnala quelli che non compaiono nel pannello situazionale (avrebbe scovato `guards-fury-adjacent`); un test Vitest analogo su un PG Barbaro con Guard's Fury a ira accesa.
