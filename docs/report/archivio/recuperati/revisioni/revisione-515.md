# Revisione #515: tranche 2, lotti l67-l69 dei testi delle creature (claude/tranche2-l67-l69)

Revisione su `d03e93a50` (base `a641d342a`) e poi sul commit successivo `7221fe9a7`, che aggiunge al glossario la riga «Tranche 2 l67-l69». Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l67-l69.it.json`, 152 + 146 + 155 = 453 voci);
- `docs/GLOSSARIO-IT.md` (+1 riga);
- il report.

`effectNamesIt.ts` non cambia.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r515/`, nello scratchpad. Ho letto anche i dati Foundry con node (Scorched Earth, Bloody Beetle Exoskeleton, Temporal Echoes).

- **Campione di fedeltà: 32 voci,** circa una ogni 10 per lotto, più le voci richieste: l67 #9-10, #22-26, #41, #49, #52, #82, #93, #111, #118, #127, #135, #147, #150; l68 #9, #13, #24, #36, #47, #63, #70, #76, #86, #95, #121, #128, #135, #144; l69 #1, #4, #21, #33, #54, #56, #60, #72, #99, #101, #112, #131, #139, #143, #154.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`;
  - chiavi doppie con `r508/dup.mjs`;
  - tratti di allineamento.

## Esito: 0 alte, 0 medie, 1 bassa

## Rilievo

### B1: Daughter of Cocytus Tough = «teppista», ma il glossario ha già tough (di una banda) = «duro»
- **Dove:** l68 #68-69 (Gang Up, Unrelenting Beating: «la teppista delle Daughters of Cocytus», 3 volte) e la riga nuova del glossario (`7221fe9a7`, «esecutrice / sgherro / **teppista** delle Daughters of Cocytus»).
- **Decisione già presa:** la riga del glossario Tranche 2 l31-l33 dice «tough (di una banda) = **duro** («il duro dei Diobel Sweeper / dei Washboard Dog»)». In app c'è già «il duro dei Washboard Dog».
- **È lo stesso caso:** le Daughters of Cocytus sono una banda di Absalom, e «tough» è il ruolo nella banda, come per i Washboard Dog.

**Correzione:**
- «**la dura** delle Daughters of Cocytus» in l68 #68-69;
- nella riga del glossario: «esecutrice / sgherro / **dura** delle Daughters of Cocytus».

## Richieste del coordinatore

### Ravener Husk: resa consigliata «guscio di ravener» ovunque
- **Due decisioni dell'utente si contraddicono:**
  - il nome della creatura, `creatures-summon.json:952`, «Ravener Husk» = «**Guscio di Ravener**», approvato con i nomi di Monster Core 2 (N3, `d68a1c515`, 2026-12-03);
  - il glossario, riga T13-T15 (`ead145604`, 2026-12-04), «ravener husk = **involucro di ravener**». Nel report `creature-t13-t15.md:301`, «guscio» era l'alternativa. Il nome già in app non era stato confrontato.
- **Il conteggio in app:**
  - «guscio di ravener»: il nome della creatura, t12 (3 volte), l68 (4), `spells.it.json` (1);
  - «involucro di ravener»: t15 (1), l39 (1), l44 (1), oltre alla riga del glossario.
- **Perché «guscio»:**
  - è il nome che il giocatore legge nella scheda della creatura, e i testi devono dire la stessa cosa;
  - nel glossario husk è già «guscio»: Hollow Husk = **guscio vuoto** (l43-l45), husk zombie = **zombie guscio**.
- **Allineamento (fuori da questo lotto, 4 righe):**
  - la riga T13-T15 del glossario: «ravener husk = **guscio di ravener**»;
  - «involucro di ravener» → «guscio di ravener» in `creatures-mc-texts/t15.it.json` (Soul Ward, «diventa un guscio di ravener»), `creatures-tranche-texts/l39.it.json:18` (Failed Ravener) e `l44.it.json:78` (Soul Ward).
- **Il testo di questa PR va bene così.** Il report del delegato indica le voci come l68 #80-83, ma sono #86-89 (Boneshatter e Breath Weapon di Brittle e Crumbling Ravener Husk).
- È una scelta tra due termini approvati dall'utente: la segnalo come decisione e non come rilievo.

### Attack of Opportunity: va bene «Attacco di Opportunità» per le creature legacy
- **L'app segue già il nome inglese della creatura:**
  - «Attack of Opportunity» = «**Attacco di Opportunità**»: 8 nomi con qualificatore e 101 volte nei testi;
  - «Reactive Strike» = «**Colpo Reattivo**»: 14 nomi e 70 volte nei testi.
  - Non c'è nessun caso in cui un Attack of Opportunity sia stato reso «Colpo Reattivo», né il contrario.
- **Perché tenerlo:**
  - le creature PFS legacy hanno la reazione con il nome vecchio, e il nome della capacità nella scheda è «Attacco di Opportunità»;
  - i testi che lo citano (l67 #39, l69 #33 e #154) devono richiamare quel nome;
  - è la stessa regola del pre-Remaster tradotto fedelmente.
- **La riga del glossario di `7221fe9a7` lo registra già.**
- **Nota fuori lotto:** il talento Reactive Striker è «Colpitore Reattivo» (`feats.it.json:2733`). È un'eccezione prevista dal glossario vietato (`glossarioVietati.test.ts:169`), quindi non è un problema.

### Il commit `7221fe9a7` (riga del glossario)
- La riga coincide con le tabelle del report e con i testi, salvo B1 («teppista») e le due note qui sotto (Bloody Beetle Exoskeleton, Temporal Echoes).
- **Conflitto con la #513 (l58-l60, `a9d7e2d18`) in `GLOSSARIO-IT.md`:** tutte e due aggiungono una riga nello stesso punto. Si risolve tenendo le due righe.
- Con la base e con le #509-#512 e la #514: 0 conflitti (`git merge-tree`).

## Altri controlli
- **Chiavi doppie** con gli 89 file `creatures-*-texts`: 0.
- **Effetti:** le code «Effetto: …» coincidono con i nomi delle capacità o con nomi già in app (Prosciugare la Vita, Furia, Tempesta di Sabbia, Parole Guida). Prepare Fangs non è noto al parser, quindi non serve una voce in `effectNamesIt`, come dice il delegato.
- **Regole del brief comune:**
  - guardia della #500: 0 / 0 / 0;
  - Requisiti al plurale;
  - rango per gli incantesimi (l67 #139-151, l69 #101);
  - Conoscenza (Navigazione);
  - Tradizione Bardica come capacità (l67 #93);
  - «danni persistenti da <tipo>», «penalità di stato di –1,5 m».
  - **Tratti di allineamento: nessuno.**
    - «Una creatura Buona» (l68 #36) è prosa pre-Remaster, ed è identica al testo già in app di `creatures-evoc-texts/e03.it.json:84`.
    - «tratto buono» (l68 #76) è prosa.
- **Nomi già in app usati nei testi** (tutti trovati in `spells.it.json` / `equipment.it.json`):
  - Velo di Riservatezza;
  - Fuoco delle Fate, accanto a Luce Rivelatrice, perché l'inglese li nomina tutti e due;
  - Dilemma;
  - Sbarramento di Forza;
  - Veleno Rapido di Piombo;
  - Olio di Non-Vita;
  - Fulmine in Bottiglia;
  - Pozione Curativa;
  - sciame di ciottoli.
- **Rese confermate (dubbio 3 del delegato):**
  - Immobile → Immobilizzato: l'inglese indica la condizione;
  - 1d4 bleed → danni da sanguinamento;
  - –10 → –3 m;
  - Minion = tirapiedi, come `traitLabel`;
  - Scorched Earth in originale per il clan;
  - Quickened = Velocizzato, 13 volte già in app.
  - **Il mefit della terra bruciata** (scenario 2-19) è una creatura diversa dal clan degli orchi Scorched Earth (scenario 2-10): tradurlo va bene.
- **Falsi positivi di `pat.mjs`:**
  - «troll del gelo»;
  - Fiala di Gelo;
  - «in piedi»;
  - i valori +N / –N;
  - «sciame di ciottoli indebolito», che è la creatura Weakened Cobbleswarm e non la condizione.

## Campione: fedeltà
Le 32 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (1,5, 3, 4,5, 6, 9, 12, 24 m).

Sono corretti anche:
- condizioni maiuscole e accordate: Immobilizzato, Impreparato/e, Prona, Nauseata, Rallentato/a, Velocizzata, Spaventata, Affaticata, Sovraccarica, Stordita, Confusa, Afferrata;
- azioni: Passo, Colpire, Muoversi, Afferrare, Costringere, Demoralizzare, Ricordare Conoscenza, Stritolare, Arma a Soffio;
- tratti: Sfoggio, Fortuna, Occulto, Linguistico, Predizione;
- refusi dell'inglese resi secondo il senso: «a cloud of acrid that smoke» (l67 #111), «a rain boiling water» (l69 #21).

## Note, non rilievi
- **Bloody Beetle Exoskeleton** = «esoscheletro di scarabeo» nella riga del glossario: il nome perde «Bloody». I testi vanno bene, perché l'inglese dice «the beetle exoskeleton». Se il nome si traduce, sarebbe «esoscheletro di scarabeo **insanguinato**». È facoltativo.
- **Temporal Echoes** = «eco temporale» nel glossario: nei testi il singolare «l'eco temporale» è giusto, perché l'inglese dice «the temporal echo». Ma il nome della creatura è plurale, quindi sarebbe «**echi temporali**». È facoltativo.

## Non verificato
- `test:guardie` non l'ho eseguito, e non l'ha eseguito nemmeno il delegato (su indicazione del coordinatore). Il delegato ha fatto girare 19 file di guardie mirate, tutti verdi.
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 420 voci fuori dal campione le ho controllate solo con i pattern e gli script.
