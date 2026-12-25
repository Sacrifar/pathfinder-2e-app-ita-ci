# Revisione #511: tranche 2, lotti l55-l57 dei testi delle creature (claude/tranche2-l55-l57)

Revisione su `a3e0102f2`, già unito alla base `a641d342a`, e poi sul commit successivo `f7f6e23ae`, che aggiunge solo la riga «Tranche 2 l55-l57» al glossario. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l55-l57.it.json`, 134 + 112 + 151 = 397 voci);
- il glossario (+1 riga);
- il report.

`effectNamesIt.ts` non cambia.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r511/`, nello scratchpad.

- **Campione di fedeltà: 29 voci,** una ogni 14 per lotto, più le voci richieste: l55 #32-35; l56 #13, #35, #101; l57 #21, #103-104, #145-146.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`;
  - chiavi doppie con `r508/dup.mjs`;
  - confronto con gli scheletri.

## Esito: 0 alte, 0 medie, 3 basse

## Rilievi

### B1: «attaccante mitico» contro «assaltatore mitico», già approvato
- **Dove:**
  - l57 #21 (Unimpeded, Mythic Hippogriff): «L'attaccante mitico pone fine…»;
  - la riga nuova del glossario: «mythic striker = **attaccante mitico** (mai «colpitore»)».
- **Cosa c'è già:**
  - il glossario, nella riga della tranche 2 l10, dice: «mythic ambusher / striker / brute = **imboscatore / assaltatore / bruto mitico** (mai «colpitore»)»;
  - l10 lo usa nel testo: «Un assaltatore mitico infligge 1d6 danni di precisione aggiuntivi…».
- **Effetto:** con la riga nuova, il glossario avrebbe due rese diverse per lo stesso termine.

**Correzione:**
- in l57 #21, «**L'assaltatore mitico** pone fine…»;
- nella riga del glossario, «mythic striker = **assaltatore mitico** (come l10; mai «colpitore»)».

### B2: Cyclops Seeker = «ciclope cercatore»: va messo prima il ruolo
- **Dove:** l57 #103-104, con 6 occorrenze di «il ciclope cercatore», e la riga del glossario.
- **Regola:** il glossario, alla riga 156 (N2, approvata dall'utente), dice «Stirpe + ruolo: prima il ruolo». In app si legge già così: Cyclops Zombie = «Zombie Ciclope», Merfolk Warrior = «Guerriero Marinide».

**Correzione:** «il **cercatore ciclope**», nei testi e nella riga del glossario.

### B3: riga del glossario, Merfolk Wavecaller = «marinide chiamaonde» contro il nome già in app
- **In app** il nome della creatura è «**Richiamaonde Marinide**» (`nameIt`, con il ruolo prima).
- **I testi della PR vanno bene:** l57 #145-146 dicono «il marinide», come l'inglese «the merfolk».
- **Correzione:** solo nella riga del glossario, «Merfolk Wavecaller = **richiamaonde marinide** (come il nome in app)».

## Richieste del coordinatore
- **«il Pitone»** (The Python, l55 #32-35): va bene.
  - Segue la regola della riga l49-l51: i titoli dei PNG si traducono nelle parole comuni.
  - L'app non aveva il nome in inglese.
- **«il Custode di Ancorato»:** va bene.
  - Ancorato resta così, perché è il nome del luogo già in uso nei background: «Ancorato!», «Ancorato alla Roccia».
  - Keeper = Custode, come nella #507.
- **magic weapon = «Arma Runica»** (l56 #13, vulnerabilità del nosferatu): va bene.
  - Runic Weapon = «Arma Runica» in `spells.it.json`. È il nome Remaster, e segue la regola legacy → Remaster.
- **l57 #21 «attaccante mitico»:** è B1, da correggere in «assaltatore mitico».
  - «Colpitore Mitico» resta vietato: è il nome vecchio della runa, in `glossarioVietati.test.ts:166`.
- **Riga del glossario (`f7f6e23ae`):** coincide con i testi, tranne:
  - B1 (attaccante);
  - B2 (ciclope cercatore);
  - B3 (marinide chiamaonde).
  - Luoghi tradotti: Tronco Stregato, Segreta Amarantina.
  - Restano in originale, perché l'app li usa già così: Iblydos (10 testi in app), Amneros e Bothros.

## Altri controlli
- **Scheletri:** l55 134/134, l56 112/112, l57 151/151. Gli `en` sono identici e nella stessa posizione, e nessuna voce è vuota.
- **Conflitti** (`git merge-tree`): 0 con la base `a641d342a` e 0 con la #510 (`claude/tranche2-l52-l54`).
- **Chiavi doppie** con gli 89 file `creatures-*-texts`: 0.
- **Regole del brief comune:**
  - guardia della #500: 0 / 0 / 0. Le Conoscenze sono tra parentesi (Astrologia, Navigazione);
  - Requisiti al plurale;
  - rango per gli incantesimi;
  - Purificare Afflizione (l55 #38);
  - Fetore (l55 #39, l56 #29);
  - Cascata Arcana.
  - Gli allarmi di `pat.mjs` sono falsi positivi: lo «stadio 1» del licantropo, i +1,5 m alla Velocità al posto di «+5 foot», «livello –2».
- **Nomi già in app usati nei testi:**
  - Afferrare l'Anima (Seize Soul);
  - Assumere Sembianze;
  - Sguardo Concentrato;
  - Armeggiare Istintivo;
  - pipefox;
  - nella coda di l56 #101: Strisciare, Stupefare, Dolore Fantasma, Banchetto Vampirico.
- **«Punti Ferita di guarigione»** (l56 #35): è la forma già presente in app, accettata nella #509.

## Campione: fedeltà
Le 29 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (3, 4,5, 6, 9, 12, 18, 30 m; Velocità 7,5 e 6 m).

Sono corretti anche:
- stadi della malattia (Plague of Ancients) e del veleno (Drifting Toxin);
- condizioni maiuscole e accordate: Velocizzato, Rallentato/a, Impreparato/e, Maldestra, Prosciugata, Infiacchito, Condannato, Privo di Sensi, Confuse, Immobilizzato, Afferrato/a, Trattenuto/a, Prono;
- azioni: Passo, Muoversi, Interagire, Fuggire, Afferrare;
- Plasmaggio e controbilanciamento;
- Danno (Harm).

## Non verificato
- `test:guardie` non l'ho eseguito. Il report del delegato dà verdi le guardie dopo il merge della base.
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 370 voci fuori dal campione le ho controllate solo con i pattern e gli script.
