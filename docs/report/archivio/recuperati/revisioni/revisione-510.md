# Revisione #510: tranche 2, lotti l52-l54 dei testi delle creature (claude/tranche2-l52-l54)

HEAD `ee87fd8ca`, già unito alla base `a641d342a`. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l52-l54.it.json`, 136 + 151 + 116 = 403 voci);
- `effectNamesIt.ts` (+6 voci);
- il report.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r510/`, nello scratchpad.

- **Campione di fedeltà: 29 voci,** una ogni 14 per lotto, più le voci richieste: l52 #36-39, #117; l53 #13, #53, #70, #121; l54 #35, #75, #79, #82, #105.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`;
  - chiavi doppie con `r508/dup.mjs`;
  - confronto con gli scheletri;
  - chiavi doppie di `effectNamesIt.ts` con `r510/effdup.mjs`.

## Esito: 0 alte, 0 medie, 2 basse

## Rilievi

### B1: PNG titolati lasciati in inglese, contro la regola della riga «Tranche 2 l49-l51»
La riga del glossario è già nella base unita al branch: «titoli dei PNG tradotti nelle parole comuni, salvo i soprannomi che l'app aveva già in inglese».

Nessuno di questi titoli c'è in app in inglese (grep sui nomi e sui testi). Restano però in originale, spesso abbreviati con l'articolo italiano: «il Prince», «la Putrid».

Nella stessa PR, invece, sono tradotti:
- «il Vecchio Herok» (Old Herok);
- «Capitano Talymir»;
- «Regina delle Spore».

| Inglese | Voci | Ora | Resa consigliata |
|---|---|---|---|
| Prince of Propaganda | l52 #37-39 (7 punti) | il Prince | **il Principe della Propaganda**, abbreviato «il Principe» |
| The Carcass Man | l53 #69-72 (6) | il Carcass Man | **l'Uomo Carcassa** |
| The Putrid | l54 #79-80 (5) | la Putrid | **la Putrida** |
| Forger of Tanglebriar | l54 #105 (2) | il Forger | **il Forgiatore di Tanglebriar**, abbreviato «il Forgiatore» |
| Old Marrow | l52 #117-118 (4) | Old Marrow | **il Vecchio Midollo**, come il Vecchio Herok e il Vecchio Scorzaspina della #509 |
| Venomfist | l52 #60-64 (6) | Venomfist | **Pugno Velenoso**, come Blackfingers = Dita Nere |

- **Restano in originale,** perché sono nomi propri senza parole comuni da tradurre: Duskfathom, Vyre, Simandu, Kimingio e gli altri della lista del report.
- **Va aggiornata anche** la riga «Restano in originale» del report.

### B2: Wight Spell Sniper = «wight cecchino magico»: va messo prima il ruolo
- **Dove:** l53 #13-14 (5 punti) e il valore di `effectNamesIt` «Prosciugare la Vita (Wight Cecchino Magico)».
- **Regola:** il glossario, alla riga 156 (N2, approvata dall'utente), dice «Stirpe + ruolo: prima il ruolo». La stessa PR la segue per gli orchi: profeta di sventura orco, cacciatore orco, devastatore orco.

**Correzione:**
- nel testo, «il **cecchino magico wight**»;
- in `effectNamesIt.ts`, `'Drain Life (Wight Spell Sniper)': 'Prosciugare la Vita (Cecchino Magico Wight)'`;
- la riga 23 della tabella dei nomi.

## Richieste del coordinatore

### Conflitto in `effectNamesIt.ts` e le 6 voci nuove: vanno bene
- **Risoluzione del conflitto:** i blocchi della base (l07-l08, l09, l29, l19, l21 e il blocco «Tranche 2, lotti l49-l51») ci sono tutti. Il blocco l52-l53 è in coda.
- **Chiavi doppie:** nessuna, 218 chiavi in tutto.
- **Le 6 voci nuove:**
  - Salasso, Il Fan Numero Uno! e Abbaiare Ordini coincidono con il nome della capacità già in app;
  - «Aura di Inquietudine (Presenza Spaventosa)» usa il nome della capacità (Aura di Inquietudine) con il qualificatore tra parentesi, nella stessa forma di «Furia (Immunità ai Punti Ferita Temporanei)», già in app;
  - Mutilating Bite = Morso Mutilante va bene. Nei dati Foundry è l'effetto della capacità Loathsome Bite (l53 #121, «Morso Ripugnante»): il nome diverso viene dalla fonte e non è un errore.
  - L'unica da cambiare è quella del wight (B2).
- **Coda «Effetto: …»:** nei testi coincide sempre con la voce.

### Tanglebriar: resa consigliata «in originale ovunque»
- **Decisione dell'utente.** La riga N5 del glossario (evocazioni, approvata dall'utente il 2026-12-04 con le opzioni consigliate) dice «nomi propri di Golarion in originale (… Tanglebriar Bhuta = **Bhuta di Tanglebriar**)». È successiva alla regola generale dei luoghi (riga 11) ed è specifica, come per Gloaming Arbor nella #509.
- **Uso in app:** Tanglebriar è in originale in circa 30 testi:
  - background (3);
  - talenti (3);
  - incantesimi (4);
  - equipaggiamento (4);
  - lotti del bestiario ed e08;
  - «Conoscenza (Tanglebriar)».
- **Solo due eccezioni,** da allineare fuori lotto:
  - `creatures-bestiary-texts/lotto-2.it.json:3506`: «Tanglebriar Dependent» = «Dipendente dal Roveto Intricato» → **«Dipendente da Tanglebriar»**;
  - facoltativo: «Purify Tanglebriar» = «Purificare il Roveto» → «Purificare Tanglebriar». Le due forme insieme possono confondere.
- **La PR è già giusta:** «isqulug / strisciante / reggente di Tanglebriar».
  - «Marciume del roveto» (tanglerot, malattia) va bene. È un nome comune di malattia e in app non ha un'altra forma.

### Warning Snare: «Trappola d'Avvertimento»
- **L'equipaggiamento ne ha due, distinte:**
  - Warning Snare = «Trappola d'Avvertimento» (`equipment.it.json:5821`);
  - Alarm Snare = «Trappola d'Allarme» (`equipment.it.json:119`).
- **La guardia `nomiDuplicati.test.ts:101`** tiene apposta separate le due coppie.
- **l54 #82 è giusto.** Sbagliato è il ragno di Leng in `lotto-2.it.json:4252`, che rende Warning Snare con «Trappola d'Allarme».
  - **Seguito fuori lotto:** `lotto-2:4252`, «Trappola d'Allarme» → «Trappola d'Avvertimento».
  - l14 e l40 vanno bene: lì l'inglese è Alarm Snare.

### Secret-Keeper's Mask: Padre Scuoiatore e Mietitore della Reputazione
- **I titoli di Norgorber in app li danno già così:** `deities/240-319.it.json:264` ha «Dita Nere, Padre Scuoiatore, il Maestro Grigio, il **Mietitore della Reputazione**».
- **Le rese della PR sono giuste.**
- **Da allineare fuori lotto è l'oggetto,** in `equipment.it.json:4307-4310`:
  - «(Blackfingers)» → «**(Dita Nere)**»;
  - «(Father Skinsaw)» → «**(Padre Scuoiatore)**»;
  - «(Mietitore di Reputazione)» → «**(Mietitore della Reputazione)**».
  - «(Maestro Grigio)» è già giusto.
- **Skinsaw da solo,** il nome del culto, resta in originale come in app: «culto Skinsaw», «assassino Skinsaw», «trofeo Skinsaw».

## Altri controlli
- **Scheletri:** l52 136/136, l53 151/151, l54 116/116. Gli `en` sono identici e nella stessa posizione, e nessuna voce è vuota.
- **Conflitti** (`git merge-tree`):
  - con la base `a641d342a`: 0;
  - con `claude/tranche2-l55-l57`: 0;
  - `claude/tranche2-l07-l09` va in conflitto su `effectNamesIt.ts` già con la base, quindi non dipende da questa PR.
- **Chiavi doppie** con gli 89 file `creatures-*-texts`: 0.
- **Regole del brief comune:**
  - guardia della #500: 0 / 0 / 0;
  - Requisiti al plurale;
  - rango per gli incantesimi;
  - bleed persistente solo dove lo dice l'inglese;
  - Purificare Afflizione (l53 #92);
  - Percezione Tellurica (l52 #12, l53 #129);
  - tratti di allineamento assenti. Quelli che `chk.mjs` segnala sono parole comuni («non sono vivi», «vendetta»).

## Campione: fedeltà
Le 29 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (9, 18, 36 m; Velocità di scalata 10,5 m).

Sono corretti anche:
- tiri salvezza «su …»;
- condizioni maiuscole e accordate: Rallentata, Stordita, Paralizzata, Confusa, Afferrata, Velocizzato, Spaventato, Nauseato, Prosciugato;
- azioni: Fuggire, Seguire Tracce, Fare Buona Impressione, Richiedere, Fintare, Muoversi, Riposizionarsi;
- Plasmaggio e controbilanciamento;
- «guarigione rapida 10».

## Note, non rilievi
- **Titoli di libri in-world rimasti in inglese:** «Visions and Fancies» (l54 #35, il libro degli incantesimi di Iravalinn) e «Zauglagaul at a Disadvantage» (l54 #94).
  - Il caso è diverso da «Treasure Vault», che è un manuale reale.
  - Con la regola delle parole comuni verrebbero «Visioni e Fantasie» e «Zauglagaul in Svantaggio».
  - **Facoltativo:** la resa consigliata è tradurli, per coerenza con B1.
- **«Riduce di 1 il numero di azioni»** (l53 #75): altrove in app si legge «riduci», alla seconda persona come nel manuale. Le due forme sono tutte e due corrette.

## Non verificato
- `test:guardie` non l'ho eseguito. Il report del delegato dà verdi le guardie mirate: 11 file e 113 test prima del merge della base, 10 file e 93 test dopo.
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 370 voci fuori dal campione le ho controllate solo con i pattern e gli script.
