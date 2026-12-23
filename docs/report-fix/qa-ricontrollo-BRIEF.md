# Brief: ricontrollo QA nel browser dopo i fix (unico giro)

Solo report, NESSUN fix e nessuna modifica a file del repo salvo il report (e fixture nuove in `scripts/qa/fixtures/` con riga nel README, se servono). Leggi prima `docs/QA-PLAYBOOK.md` (kit, semina in `localStorage`, Playwright nello scratchpad) e `docs/LEZIONI-AGENTI.md`.

- Dev server su porta **5213** (un solo Chromium); fermalo alla fine e verifica che la porta sia libera.
- Lingua IT; viewport 1440x900 salvo dove è indicato 375x812.
- Report: `docs/report-fix/qa-ricontrollo.md`, scritto percorso per percorso appena concluso (esito OK/KO, passi, atteso/osservato, screenshot nello scratchpad, file sospetto, gravità). Lista chiusa: niente esplorazione libera.
- Memoria: "Kineticist Elemental Blast doppio" e "giocatore disconnesso resta in roster" sono voluti, non segnalarli.

## Percorsi (8)
1. **Chimera's Claw** — fixture `A-guerriero-hardlight-buckler-L6`: Armi → "+ Aggiungi arma" → "Artiglio della Chimera" → aggiungi → "Opzioni arma": sezione "Opzioni oggetto" con select "Testa di gatto / Testa di drago / Testa di capra". Con Testa di drago il +2 veleno è attivabile senza "solo se: Dragon Head"; con Testa di gatto la spunta scompare. Ripeti l'apertura a 375 px.
2. **Spell Trickster** — fixture `H-guerriero-spell-trickster-L16`: la prima scelta vuota dice "Scelta richiesta", la seconda vuota NON lo dice; a 1440 e 375 px.
3. **Sai Chi Sono Io?** — PG con Do You Know Who I Am? (vedi qa-desktop P7 per come costruirlo): "— nessuna —" → nessun "+1 Intimidire"; Città → +1; Metropoli → +2. Poi `H-guerriero-web-walker-L16`: senza scelta nessun modificatore del talento; "Ragnatele" → +2 e modifica del grado; etichette "Iniziativa (Percezione)" / "Ragnatele" in italiano se presenti.
4. **Punto focus** — guerriero senza focus + Blessing of the Sun Gods con dominio scelto (qa-desktop P4): la riserva nasce piena (icona non "used"); spesa e cambiato livello su e giù di 1, NON si ricarica.
5. **Oggetti con modalità** — `H-guerriero-oggetti-con-modalita-L16`: Scialle "Primavera/Estate/Autunno/Inverno" (Primavera → 35 ft), Visiera "Penetrare la notte / Rivelare l'invisibile / Vedere oltre la morte", descrizione "12d6 spirituale"; pannello situazionale: "Stagione corrente", "solo se: Primavera", nessun "Solo con azione: Solo con azione". Anche a 375 px.
6. **Devout Magic e divinità** — `H-guerriero-devout-magic-L16`: riga e modale con "Imposizione delle Mani" (nessun nome inglese). Poi PROFILO → "+ Seleziona": Abadar con "Incantesimi del chierico" in italiano, nessuna descrizione lunga in inglese, voce "Atei e Agenti Liberi". Poi `/browse` → Divinità: tab "Divinità" intera a 1440 px; in una divinità con più armi (Calistria o Gozreh) "Arma preferita" e "Fonte divina" in italiano.
7. **Modali di classe** — `D-evocatore-eidolon-L5`: Gestione Evocatore → Panoramica con descrizione dell'eidolon in italiano; "CD di classe (Evocatore)". `D-strega-famiglio-L5`: "CD di classe (Strega)". `H-necromante-L5`: tab "Schiavi" / "Incantesimi sepolcrali", "Bomba Necrotica"; nessun "della Tomba" riferito agli incantesimi.
8. **Vuoto nel selettore talenti (misura, non fix)** — 375x812, `F-guerriero-monk-dedication-L16`, ultimo slot "Talento di classe", cerca "Avanzat": misura con `getBoundingClientRect` la distanza tra `.feat-kind-hint` e il primo `.browser-item` e individua QUALE elemento occupa lo spazio (classe, altezza, regola CSS che la determina: `getComputedStyle` di min-height, padding, margin, gap, flex). Riporta numeri e selettore: serve a chi farà il fix.

In coda al report: console (errori veri, non i warning `[proficiency]`), anomalie fuori lista (solo elencate), cosa NON è stato verificato.
