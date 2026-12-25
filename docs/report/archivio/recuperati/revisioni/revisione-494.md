# Revisione #494: tranche 2, lotti l07-l09 dei testi delle creature (claude/tranche2-l07-l09)

HEAD `5c354eef5`. Il diff contro `origin/lavoro/migliorie-6` tocca:
- 3 JSON nuovi (`creatures-tranche-texts/l07-l09.it.json`, 391 voci);
- 3 voci in `src/data/effectNamesIt.ts`;
- il report.

La revisione è in sola lettura: `git show`, `git grep` e node sui JSON estratti in `r494/`, nello scratchpad.

- **Campione di fedeltà: 66 voci,** una ogni 6 per lotto: l07 20, l08 22, l09 24. Ho letto per intero anche l07 #61 (Brew Tomb Juice, nomi degli oggetti) e le voci del Custode delle Vette e dei Cieli (genere).
- **Glossario: tutte le 391 voci,** con `r493/pat.mjs`. Ho aggiunto anche Fiamma Stregata/Fuoco di Strega, Naniti/Nanoniti, kobold e Tempo Libero.
- **Effetti: tutte le 391 voci,** con uno script. Ogni «Effetto: X» del testo italiano l'ho confrontato con il nome italiano della capacità omonima: ci sono 8.365 nomi nei `names` dei testi già in app.

## Esito: 0 alte, 0 medie, 1 bassa

## Rilievi

### B1: l09 #80, «Effetto: Presa delle Profondità» sotto la capacità «Presa degli Abissi» (è il dubbio 1)
Due voci Foundry diverse portano lo stesso nome inglese:
- l'**incantesimo** Grasp of the Deep (`spells/rank-4`, dell'animista): 6d6 danni contundenti e Afferrato, con TS su Volontà; è «Presa delle Profondità» in `spells.it.json:720`;
- l'**effetto della creatura** «Effect: Grasp of the Deep» (`bestiary-effects`): debolezza 10 al freddo e –2 ai TS su Tempra.

La capacità del Custode degli Oceani e dei Fiumi è il secondo, non l'incantesimo. Il parser però trova il nome dell'incantesimo, così la scheda mostra un'intestazione e un rimando con due nomi diversi. Lo script lo trova come **unico caso** su 391 voci.

**Soluzione coerente:**
- non rinominare la capacità, perché non è l'incantesimo;
- aggiungere `'Grasp of the Deep': 'Presa degli Abissi'` a `EFFECT_NAME_IT_OVERRIDES` e scrivere «Effetto: Presa degli Abissi» nel testo di l09 #80.

Il timore del dubbio 1 non regge:
- La libreria degli effetti (`effectLibrary.ts`) legge solo spell-effects, equipment-effects, feat-effects e other-effects, e l'incantesimo non ha un suo «Spell Effect».
- La voce quindi tocca solo il rimando nel testo della creatura. `effectNameIt` userebbe l'override solo per un effetto della libreria che si chiamasse proprio «Grasp of the Deep», e non ce n'è nessuno.

**Fuori lotto (preesistente):** lo stesso incantesimo si chiama «Presa delle Profondità» in `spells.it.json` e «Presa del **Profondo**» in `src/utils/animistApparitions.ts:270`, negli incantesimi dell'apparizione. Va scelto un nome solo.

## Glossario: pulito su tutte le 391 voci
- Nessuna occorrenza di:
  - «terreno difficile superiore», «tiro salvezza di», «prova piatta/secca»;
  - «gelo», «Drenato», «Indebolito/Debilitato»;
  - piedi o miglia, «focus», «kobold»;
  - Fuoco di Strega o Fiamma Stregata, Nanoniti o Naniti: nei lotti non ci sono né witchflame né nanites.
- **Danni persistenti:** «danni persistenti da fuoco / da veleno / da vuoto» (7 volte) seguono la regola del glossario. Gli aggettivi vanno prima («danni spirituali persistenti»), gli altri tipi «danni persistenti da X»: in app la forma è usata 87 volte. «Danni persistenti da sanguinamento»: 8.
- **Tratti e altri termini:** «Intermezzo» per downtime, «prova semplice CD N», «1,5 km», «Movimento Libero», «Colpi Reattivi».
- **Script:** le sole altre righe segnalate sono il trattino lungo «–N» e le conversioni in metri (+20 piedi → +6 m), cioè falsi positivi dello script.

## Coerenza dei nomi proposti con i nomi già in app
I nomi da approvare non li giudico. Ho cercato solo incoerenze con `creatures-summon.json`, `creatureNames.ts`, `translations.ts`, `spells.it.json`, `equipment.it.json` e i testi già in app.
- **Coerenti:**
  - Manticora, Grifone, Chimera, Pitone e Basilisco («Veleno del Basilisco Reale»);
  - Idra, «Teste d'Idra Stargut» e «Rigenerazione dell'Idra»;
  - «wight cacciatore», come «Generare Wight Cacciatore»;
  - zombie: «Zombie Goblin» come «Zombie della Peste» e «Zombie Guscio»; lich, mummie («Mummia di Palude»);
  - alicorno, come «Crine/Lancia d'Alicorno»; «Inghiottita Intera», come «Inghiottire Intero»;
  - «argento dell'alba» (dawnsilver), come i lingotti.
- **Oggetti di Brew Tomb Juice (l07 #61):** tutti uguali al catalogo. Sono Antidoto e Antipeste (Moderato/Inferiore), Elisir di Vita (Inferiore/Minore), Radice Tombale, Mutageno Juggernaut e Olio di Serpente.
- **Genere del custode:** il Custode delle Vette e dei Cieli è al femminile, come l'inglese («she»); gli altri custodi sono al maschile.

## Campione: fedeltà
Le 66 voci sono fedeli: niente omissioni, numeri, dadi, CD e metri giusti. Sono corretti anche:
- tiri salvezza «su …» e minuscola dopo gli esiti;
- condizioni maiuscole e accordate (Spaventata, Nauseata, Stupefatta, Prosciugata, Priva di Sensi, In Fuga);
- tratti e nomi delle azioni.

**Note, non rilievi:**
- **l07 #6 e #7, «peste pallida» in minuscolo.** La malattia nell'app è «Peste Pallida», sia come nome della capacità sia nell'unico altro testo che la cita. L'inglese è minuscolo, quindi va bene così; volendo, si può allineare al maiuscolo dei nomi propri.
- **l08 #9, Runecarved Lich: «incantesimi che ha contrastato».** È la resa di «countered» (il tomo assorbe gli incantesimi contrastati). Non è counteract, quindi non viola la regola del controbilanciare; il glossario non ha una resa per «counter» al di fuori di Controincantesimo.
- **l08 #3, «se l'oggetto non è incustodito»** per «if the object is attended». Il senso è giusto, ma «se l'oggetto è custodito» si legge meglio.

## Non verificato
- Guardie e `test:guardie` non li ho eseguiti: il report del delegato li dà verdi.
- Nessuna prova nel browser.
- Le 325 voci fuori dal campione le ho controllate solo con i pattern e con lo script degli effetti, senza leggerle.
