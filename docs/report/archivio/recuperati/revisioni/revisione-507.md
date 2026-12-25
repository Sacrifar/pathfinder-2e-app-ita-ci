# Revisione #507: tranche 2, lotti l46-l48 dei testi delle creature (claude/tranche2-l46-l48)

SHA `fe5e4bbbc`. Il diff contro `origin/lavoro/migliorie-6` tocca solo:
- 3 JSON nuovi (`creatures-tranche-texts/l46-l48.it.json`, 123 + 154 + 118 = 395 voci);
- il report.

`effectNamesIt.ts` non cambia.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r507/`, nello scratchpad. Per il confronto ho usato gli scheletri `l46-l48.scheletro.json` della cartella delle note.

- **Campione di fedeltà: 29 voci,** una ogni 13 per lotto, più le voci dei PNG titolati (l46 #20-29, #92-93, #110-115) e quelle di thatchling.
- **Su tutte le voci:**
  - glossario con `r493/pat.mjs`;
  - effetti con `r496/eff.mjs`;
  - guardia della #500 con `r500/scan.mjs`;
  - controlli mirati con `r505/chk.mjs`;
  - luoghi.

## Esito: 0 alte, 0 medie, 0 basse

## Richieste del coordinatore
- **Personality Cage: non manca niente.**
  - Ho confrontato i lotti con gli scheletri.
    - l46 ha 123 voci su 123 e l48 118 su 118, nello stesso ordine e con nessuna voce vuota.
    - l47 ne ha 154 su 155: l'unica che manca è Personality Cage del Soulbound Mauler (6 varianti).
  - Quella voce ha gli stessi `en` e `creatures` di `lotto-1.it.json` #238, che è vuota apposta (`docs/report/lotto-c-bestiario.md:30`: parla di allineamento, resta in inglese).
  - Togliendola da l47 nessuna creatura perde testo, e la chiave doppia sparisce.
  - Il nome della capacità resta «Gabbia della Personalità» (`lotto-2:2442`).
- **thatchling in l48: coerente.**
  - In l48 #18 (Thatchling's Curse) dice «il thatchling», come l47 (Fan Hongrui e il thatchling dal cappuccio rosso), `lotto-1` e `lotto-2` («I thatchling ignorano…», «Il risolino del thatchling…»).
  - Nei testi delle creature non resta nessun «piccolo di paglia».
  - **Nota, non un rilievo:** il nome della capacità resta «Maledizione del Piccolo di Paglia», approvato e già in app, accanto a «Creare Progenie Thatchling». Se si vuole uniformare, «Maledizione del Thatchling», fuori lotto e facoltativo.
- **Conflitti sulla base nuova** (`672cba07d`, con le PR #495-#506): `git merge-tree` dà 0 conflitti. La PR non tocca il glossario né `effectNamesIt.ts`.
- **Regole del brief comune:**
  - Guardia della #500: 0 Esibizione, 0 Intimidazione, 0 «Conoscenza della X». Le Conoscenze sono nella forma «Conoscenza (Economia Domestica / Nani / Guerra / Willowshore)».
  - Bleed: in tutte le voci il numero di «persistent» in inglese e in italiano coincide.
  - Requisiti sempre al plurale.
  - Rango per gli incantesimi (l46 #4, #14, #21, #29, #34, #64, #105; l47 #34, #59, #79, #124; l48 #69, #86, #110). Livello solo per creature e oggetti.
  - Purificare Afflizione in l48 #116.
  - Fetore in l47 #24 e #52.
  - Percezione Tellurica (l46 #29, l48 #110): è la forma del glossario; lo script la segnala, ma è un falso positivo.
  - Assenti: status, Gauntlight, Borsa.
- **Effetti:** quelli che il parser non riconosce hanno il nome tradotto nel testo. Tra questi: Parata Gemella, Berretto Rosso Perduto, Esperienza di Premorte, Capacità Impersonata, Bere le Emozioni, Infiammabile, Ululato di Furia Vendicativa. Il report del delegato dà verde `creatureTextEffettiIt`.

## Dubbio: la Keeper, il Prince (of Wolves), la Speaker
**Resa consigliata: tradurli.**
- «**la Custode**» (The Keeper);
- «**il Principe dei Lupi**», abbreviato «il Principe»;
- «**il Principe delle Ombre**» (The Shadow Prince, l46 #28-29);
- «**l'Oratrice di Svaryr**», abbreviato «l'Oratrice».

**Cosa usa l'app:**
- **Keeper, Prince of Wolves, Shadow Prince, Speaker of Svaryr: nessuna forma, né inglese né italiana.**
  - L'unico «The Keeper» in `src` è il titolo di una divinità vudrana in `deitiesData.json`, un'altra cosa.
  - «Custode» è già la parola dell'app per keeper/guardian (glossario, riga dei retaggi: «guardian/keeper = Custode»).
- **Le figure dell'Harrow sono tradotte tutte.** `equipment.it.json:5189-5223` ha La Regina Madre, Il Principe Coniglio, Il Giocoliere, I Perduti, La Rocca, Il Fabbro di Serrature, La Rivolta e le altre.
- **Questa PR stessa le traduce** quando l'app ha già la forma: «la Regina Madre» (The Queen Mother) e «l'Inquisitore» (l46 #110).

«La Keeper» e «il Prince» sono gli unici titoli dello stesso gruppo di avventure lasciati a metà.

**Perché questi titoli non seguono la regola dei titoli.** La regola (Stag Lord, Tiger Lord, Vanish Man, Skinner) vale per i soprannomi che il testo ripete interi o che l'app aveva già in inglese. Qui invece:
- sono parole comuni;
- il testo li abbrevia, e l'abbreviazione lascia una parola inglese da sola con l'articolo italiano: «del Prince e di almeno due alleati», «quando la Speaker danneggia»;
- vanno coerenti con le altre figure dell'Harrow, che sono tradotte.

**Va bene in originale:** il nome proprio Svaryr, come nei «comandanti di Svarýr».

**Se si traducono, cambiano:**
- l46 #20-27: «il Principe dei Lupi», poi «il Principe»;
- l46 #28-29: «il Principe delle Ombre»;
- l46 #92-93: «l'Oratrice di Svaryr», poi «l'Oratrice»;
- l46 #112-115: «la Custode»;
- la riga dei nomi della PR, e quella del glossario se c'è.

## Campione: fedeltà
Le 29 voci sono fedeli: niente omissioni, e dadi, CD e distanze sono giusti (1,5, 3, 9, 18, 36 e 300 m; 1 miglio = 1,5 km).

Sono corretti anche:
- tiri salvezza «su …»;
- stadi delle malattie;
- condizioni maiuscole e accordate: Nauseata, Stupefatta, Rallentata, Impreparato, Immobilizzata, Paralizzata, Priva di Sensi, Affascinata, Affaticato, Stordito, Spaventata;
- «danni perforanti persistenti», la forma più usata in app (25 volte);
- azioni: Cercare, Nascondersi, Interagire, Inghiottire Rapido, Attacchi di Opportunità, Riparare;
- la nota «Paizo non ha fornito una CD» (l47 #127), resa per intero.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi (circa 435 s, sulla base `8e2573ec0`). Sulla base nuova non sono stati rilanciati, ma i conflitti sono 0.
- La guardia della #500 l'ho riprodotta con le sue regex.
- Nessuna prova nel browser.
- Le circa 365 voci fuori dal campione le ho controllate solo con i pattern e gli script.
