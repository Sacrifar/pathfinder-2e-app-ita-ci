# Revisione #516: tranche 2, lotti l70-l72 dei testi delle creature (claude/tranche2-l70-l72)

Revisione su `71cb10fd4` (base `a641d342a`) e poi sul commit successivo `5878eeee9`, che aggiunge il tratto Injury = «Da ferita» e la riga «Tranche 2 l70-l72» del glossario. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l70-l72.it.json`, 135 + 127 + 143 = 405 voci);
- `l07.it.json` (1 riga, Injury);
- `effectNamesIt.ts` (+8 voci);
- `docs/GLOSSARIO-IT.md` (+1 riga);
- il report.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r516/`, nello scratchpad.

- **Campione di fedeltà: 34 voci,** circa una ogni 12 per lotto, più le voci richieste: l70 #2, #13, #21, #25, #37, #42, #56, #63, #73-77, #98, #103, #124, #130; l71 #1, #7, #13, #24, #36, #53, #63 (per intero), #69, #82, #95, #117, #123; l72 #10, #26, #29, #37, #44-50, #63-67, #75, #89, #103, #111, #130, #135.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`;
  - chiavi doppie con `r508/dup.mjs` e `r510/effdup.mjs`;
  - tratti di allineamento;
  - seconda persona nei testi.

## Esito: 0 alte, 0 medie, 1 bassa

## Rilievo

### B1: l71 #63 (Unstable Feedback), due frasi in seconda persona nella tabella delle impennate
- **Dove:**
  - riga 4, Trasformazione Mostruosa: «altrimenti è Confuso fino all'inizio del **tuo** turno successivo»;
  - riga 5, Burrasca Improvvisa: «e **tu** devi riuscire in questo tiro salvezza subito dopo l'impennata».
- **Perché:** l'inglese dice «your» e «you», ma è un residuo della tabella del Player Core, che parla al giocatore. Qui il soggetto è l'incantatore, che spesso è un PG, mentre la scheda la legge il GM. Le altre 18 righe dicono «l'incantatore». La scheda di un mostro che dà del tu si legge male, e chi legge non capisce a chi si riferisca.
- Non ci sono altri casi nei tre lotti. La seconda persona di l70 #56 (Curse of the Grave, «Ogni notte devi…») è l'effetto della maledizione, che parla alla vittima come l'inglese: va bene.

**Correzione:**
- «fino all'inizio del **suo** turno successivo»;
- «e **l'incantatore** deve riuscire in questo tiro salvezza subito dopo l'impennata».

## Richieste del coordinatore

### Le 8 voci di `effectNamesIt`: vanno bene
- **Le voci:**
  - Individuare la Debolezza;
  - Magia della Stirpe (+1 Inganno);
  - Rete Uncinata;
  - Rabbia del Prepotente;
  - Spezzacuori;
  - Magia del Sangue Imperiale;
  - Comando del Capo;
  - Fischio Infuriante.
- **Coincidono con i nomi delle capacità e con le code dei testi:** `eff.mjs` dà OK in 7 casi su 8.
  - Imperial Blood Magic è l'unico senza un nome di capacità uguale, perché la capacità si chiama Blood Magic (l71 #82). La coda «Effetto: Magia del Sangue Imperiale» è la traduzione letterale dell'effetto, e la voce serve proprio per questo.
- **Pinpoint Weakness = Individuare la Debolezza** è giusto: senza la voce, il parser ne prendeva un pezzo, come dice il report.
- **Chiavi:** 220, nessuna doppia. Il blocco sta dopo «Watery Form», lontano da quelli delle altre PR.

### Le 18 impennate della sorgente (l71 #63): vanno bene, salvo B1
- La tabella ha 20 righe: 18 nomi nuovi, più Tremito (Tremor) e Logorare la Vita (Life Sap, nome approvato dall'utente il 2026-12-04).
- **«Impennata della sorgente»** è già la resa in app (l20, `equipment.it.json`, per esempio «Impennate della Sorgente» per [Wellspring Surges]).
- **I nomi sono tutti traduzioni fedeli e leggibili:**
  - Risucchio di Massa per Mass Siphon: l'effetto toglie il peso, e «massa» tiene il doppio senso;
  - Che la Banda Suoni per Strike up the Band;
  - Impennata d'Incantesimo / Impennata Doppia.
- **Nessun nome si scontra con quelli già in app** (grep sui nomi).
- **Dettagli giusti:**
  - etichette di scuola come `traitLabel.ts`: conjuration = evocazione, evocation = invocazione, detection = individuazione;
  - CD, aree (3, 6, 9, 12 m), «rango di controbilanciamento 4, modificatore +17»;
  - «prova semplice CD 11»;
  - «Intimidire e Intrattenere»;
  - «Manuale di Gioco 298».
  - La frase della riga 19 («o tra i suoi incantesimi preparati o innati se ha un repertorio») ripete l'incongruenza dell'inglese: è fedele e va bene così.

### Il commit `5878eeee9` (Injury = «Da ferita»): va bene
- **Testi corretti:** l72 #29, #31, #89, «(Da ferita, Veleno)», e `l07.it.json` («perdono gli eventuali tratti Contatto, Inalato o Da ferita»).
- **Coincide con il chip dei tratti** (`injury: 'Da ferita'`) e con la riga del glossario.
- **In app non resta nessun «Ferimento»** (grep su `src/data/i18n`).
- La riga del glossario coincide con le tabelle del report e con i testi.

### Runt: resa consigliata «Cucciolo» anche nel testo
- **Il nome che il giocatore vede** nell'intestazione della capacità è già «Famiglio (**Cucciolo**)» (`lotto-1.it.json:1310`). Il testo di l70 #73-76 invece dice «di nome Runt» (8 volte). Nella stessa scheda si leggerebbero due nomi per lo stesso famiglio.
- **È un soprannome fatto di una parola comune** (runt = il più piccolo della cucciolata), come Snowy Owl = Civetta delle Nevi (#513) e i titoli dei PNG.
- **Correzione consigliata in questa PR:** «Runt» → «Cucciolo» nei 4 testi di l70 #73-76 («un drake delle praterie Minuscolo di nome Cucciolo», «Cucciolo cede parte…»).
- L'alternativa, cioè lasciare «Runt» e cambiare il nome della capacità in «Famiglio (Runt)», toccherebbe un nome già approvato: non la consiglio.

### Mark Target: resa consigliata «Marchiare il Bersaglio»
- **In app ci sono due forme:**
  - «Mark Target (Dainiki Only)» = «**Marchiare** il Bersaglio (solo Dainiki)» (`lotto-1:2147`, i tanuki di questa PR);
  - «Mark Target» = «**Segnare** il Bersaglio» (`lotto-2:2144`, il Venator).
- **Perché «Marchiare»:**
  - è la forma dei nomi con «Mark» già in app: Mark Quarry = Marchiare la Preda, Mark for Death = Marchiare per la Morte;
  - il glossario ha Venator's Mark = **Marchio** del Venator (T10-T12);
  - i testi dei tanuki (l72 #63, #65, #67) richiamano l'intestazione «Marchiare il Bersaglio (solo Dainiki)», quindi vanno bene così.
- **Allineamento (fuori lotto, 1 riga):** `lotto-2.it.json:2144`, «Mark Target» → «Marchiare il Bersaglio». Nei testi non c'è nessun «Segnare il Bersaglio» da cambiare: l'unica altra occorrenza, in `spells.it.json`, è un'altra frase.

### Snapdrake: resa consigliata «Polline di Drake Schioccante»
- **Il nome della creatura in app** è «Snapdrake» = «**Drake Schioccante**» (`creatures-summon.json:1115`), e i testi di l72 #44-50 dicono «il drake schioccante».
- **Il nome inglese resta solo nel veleno:**
  - «Snapdrake Pollen» = «Polline di Snapdrake» (`lotto-1:3171`);
  - «Marshy Snapdrake Pollen» = «Polline di Snapdrake Palustre» (`lotto-1:2149`).
  - Nella stessa scheda si leggono «drake schioccante» e «Snapdrake».
- **Correzione consigliata in questa PR** (3 righe):
  - `lotto-1:3171`, «Polline di Drake Schioccante»;
  - `lotto-1:2149`, «Polline di Drake Schioccante Palustre»;
  - l72 #49, «esposte al Polline di Drake Schioccante».
- **Fuori da questa PR non c'è altro da cambiare:** nei testi, «Polline di Snapdrake» compare solo in l72.

## Altri controlli
- **Conflitti** (`git merge-tree`): 0 con la base `a641d342a` e con le #509-#515.
- **Chiavi doppie** con gli 89 file `creatures-*-texts`: 0.
- **Regole del brief comune:**
  - guardia della #500: 0 / 0 / 0;
  - Requisiti al plurale;
  - rango per gli incantesimi;
  - Tradizione Bardica (l70 #0);
  - Punto Focalizzazione (l72 #26).
  - **Tratti di allineamento: nessuno.**
- **Nomi di incantesimi e oggetti già in app** (trovati in `spells.it.json` / `equipment.it.json` / nei nomi):
  - Soggiogare, Fiamma Fluttuante, Ammaliamento;
  - Ondata di Disperazione, Paura, Possessione;
  - Proiettile / Squarcio Telecinetico, Mano Telecinetica;
  - Canto Ammaliante, Divorare i Sogni, Esigere il Patto, Sovraccaricare;
  - Fiala di Acido, Fuoco dell'Alchimista, Elisir di Vita, Fiala di Gelo.
- **Falsi positivi di `pat.mjs`:**
  - Fiala/Fiale di Gelo;
  - «Successo: Omertius / Wanikkawi», nomi propri dopo l'esito;
  - i valori +N / –N.

## Campione: fedeltà
Le 34 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (1,5, 3, 4,5, 6, 9, 12, 18, 90 m; –1,5 m e –3 m di penalità).

Sono corretti anche:
- condizioni maiuscole e accordate: Spaventato, Assordato, Affascinata, Sovraccarica, Abbagliata, Impreparato/a, Prosciugata, Maldestra, Stupefatto, Privo di Sensi, Stordita, Nauseata, Controllato, Afferrato;
- azioni: Sopravvivere, Cercare, Spingere, Sostenere, Congedare, Muoversi;
- talenti: Linguaggio dei Segni, Leggere le Labbra;
- «prova semplice CD 5 / 15»;
- nota sulla Gamemastery Guide come nei lotti precedenti;
- gli errori dei nomi nell'inglese (l70 #98, «hunter wight» per un Prowler Wight; l71 #69, «tough robber» per Experienced Robbers) resi alla lettera, come dice il report.

## Non verificato
- `test:guardie` non l'ho eseguito, e non l'ha eseguito nemmeno il delegato. Il delegato ha fatto girare 18 file di guardie mirate, tutti verdi.
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 370 voci fuori dal campione le ho controllate solo con i pattern e gli script.
