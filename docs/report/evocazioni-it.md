# Evocazioni in italiano (lotto evocazioni-it)

Branch `claude/evocazioni-it` (da `origin/lavoro/effetti-stampa-forme`, feadf1f4e). Delegato per Coord-A.

## Esito
Con lingua IT il selettore «Evoca…» e la SummonCard mostrano il **nome della creatura** e i **nomi dei Colpi** in italiano (es. «Ratto Gigante», «Fauci»). In EN nulla cambia (stessi oggetti, stesso markup). Punto 3 (testi delle capacità) **non fatto**: troppe capacità (vedi sotto), proposto come lotto a parte.

## 1. Analisi
- **Da dove arrivano i testi in inglese**: l'indice (`creatureIndex.ts`, `entry.name`) e il JSON Foundry; `foundryCreatureToGMMonster` copia `name`, `attacks[].name`, `actions[].name/text` in inglese e lascia `nameIt: ''`. Il Pet salva `name` inglese. `SummonPickerModal` mostrava `entry.name`; `SummonCard` `pet.name` e lo statblock condiviso `GMMonsterStatBlock`, che già usa `monster.nameIt` quando la lingua è IT ma non ha `nameIt` per Colpi e azioni.
- **Quante creature evocabili**: 1 506 voci uniche su tutti gli incantesimi e ranghi (animal 388, construct 83, fey 90, plant/fungus 100, undead 193, lesser servitor 59, elemental 161, celestial 44, dragon 211, entity 81, fiend 130, giant 44, monitor 33, anarch 25, axiom 43; con sovrapposizioni), 1 502 nomi distinti; 456 di livello ≤ 2 (ranghi 1-3).
- **Colpi**: 410 nomi distinti (Jaws, Claw, Tail, Fist coprono ~50% dell'uso). **Capacità**: 2 626 nomi distinti, 630 solo per le creature di livello ≤ 2 → ben oltre il tetto di 60.
- **Traduzioni da riusare**: nomi dei Colpi/parti del corpo e animali dei compagni (`pets.ts`, `eidolonTemplates.ts`, GLOSSARIO «Compagni animali»), animali delle forme di battaglia e di `barbarian.animal.*`, termini dei mostri («Abilità dei mostri» nel glossario), armi in `equipment.it.json`. Non esiste nessuna tabella di nomi di creature del bestiario.

## 2. Cosa è stato fatto
- `src/data/i18n/creatures-summon.json`: 519 nomi creatura, 47 tipi di drago, qualificatori (Adult/Young/Spellcaster…), 137 Colpi. Copre **763 / 1 506** creature evocabili (51%) e ~81% degli usi di Colpi, più le armi (via `equipment.it.json`). Il resto resta in inglese: soprattutto nomi propri di Golarion e creature d'avventura.
- `src/utils/summonLocalization.ts`: `creatureNameIt`, `strikeNameIt`, `localizedCreatureName`, `creatureNameMatches`, `localizeSummonMonster` (copia di visualizzazione con `nameIt` e Colpi tradotti; azioni invariate perché glossario e ricariche le riconoscono per nome inglese). Qualificatori di fonte («(BB)», «(PFS 3-98)») preservati.
- `SummonPickerModal.tsx`: righe e anteprima in IT, la ricerca trova nome IT e inglese. `SummonCard.tsx`: titolo, aria-label e statblock in IT. La creatura salvata nel Pet resta inglese.
- Il file non è `*.it.json` di proposito (scansione doppioni K1b-2 per categoria = nome file).
- `docs/GLOSSARIO-IT.md`: nuova sezione «Evocazioni: creature e Colpi»; `docs/LEZIONI-AGENTI.md`: una riga.

## Ritocchi (decisioni Coord-A)
- Tabella: Pixie = Folletto; Vine Leshy = Leshy Liana, Colpo Vine = Liana; draghi Underworld = del Sottosuolo, Brine = di Salamoia (anche Brine Shark); Foot = Zampa, Tendril = Tentacolo, Trunk = Proboscide, Leg = Gamba (resta distinguibile da Foot); Elk = Wapiti (Moose = Alce); Giant Seahorse = Cavalluccio Marino Gigante.
- Test: nella tabella non ci sono due creature con lo stesso nome italiano; il test vacuo sull'anteprima del selettore e' sostituito da una prova dei Colpi in IT (Fauci) e in EN (Jaws) sullo stesso statblock localizzato che il selettore usa; test sull'ordine.
- `RestModal.tsx`: la frase «le evocazioni terminano» usa `localizedCreatureName`.
- Selettore: in IT l'elenco, a parita' di livello, e' ordinato sul nome mostrato (`sortByShownName`); in EN invariato.
- `check:delegato`: unico KO = `docs/report-fix/s11-materiali-scudi.md`, già sporco prima del lotto e non mio (non committato). Segnalazione aspetto: nessun CSS toccato da me (il check lo rileva su 2 file dei componenti); nessun controllo a 1440/375 px fatto.
- Limite del test dell'anteprima: il selettore carica la creatura in un effetto asincrono, che il rendering statico non esegue; la prova usa lo stesso statblock e la stessa funzione di localizzazione, non il selettore montato.

## Comandi eseguiti
- `npx vitest run src/utils/summonLocalization.test.ts src/components/desktop/SummonCard.test.tsx src/components/desktop/SummonPickerModal.test.tsx` → verdi (nuovi test: Giant Rat/Wolf in IT, «Jaws» → «Fauci», EN invariato, ricerca IT/EN, nessun refuso nella tabella rispetto all'indice).
- Esiti di `check:delegato`, tsc e lint: vedi sotto (sezione Chiusura).

## Non verificato
- Nessun controllo nel browser (solo test con rendering statico). Le traduzioni sono non ufficiali e scelte dal delegato: vedi glossario per quelle dubbie (tipi di drago imperiali, «Megera Notturna», «Wisp»/«Scamp» lasciati, «Limaccia Gigante», «Rana Lancia»).
- Il tab Pet non mostra altrove il nome della creatura evocata (solo la SummonCard), quindi non servivano altre modifiche a `PetsPanel`.

## Capacità (lotto evocazioni-it-2, branch `claude/evocazioni-it-2`)
- **Struttura**: `MonsterAttack` e `MonsterAction` hanno `nameIt?` (`gmMonsters.ts`); `GMMonsterStatBlock` mostra `nameIt` in IT e tiene `name` inglese come chiave per glossario, ricariche e manovre; le etichette dei tiri nel registro sono coppie `{en,it}` (`attackNameParts` in `maneuverControls`). `localizeSummonMonster` riempie `nameIt` di Colpi e azioni.
- **Chi usa i file del GM**: `GMCreatureBrowser`, `GMMonstersPage` (e `SummonCard`/`SummonPickerModal`) montano `GMMonsterStatBlock`: per i mostri del GM `nameIt` è vuoto, quindi nulla cambia finché qualcuno non lo compila; `GMMonsterEditor`, `monsterRecharge`, `summonModifiers` toccano solo i tipi (campo opzionale). Test: `GMMonsterStatBlock.test.tsx` (nuovo blocco «nomi italiani di Colpi e capacità»: «Pack Attack» → «Attacco di Branco», chip del glossario di Grab → «Afferrare», `maneuverControls` con `{en:'Jaws', it:'Fauci'}`), `summonLocalization.test.ts`.
- **Copertura misurata** (usi = coppie creatura/capacità sulle 1 506 creature evocabili; sonda temporanea con tutti gli incantesimi e ranghi 1-10): prima 3 890 / 6 908 usi (56%) e 467 nomi distinti su 2 626; dopo 4 423 / 6 908 (64%) e 693 distinti. Per le creature di livello ≤ 5: 1 485 / 2 707 (54,9%) → **1 996 / 2 707 (73,7%)**, 499 nomi distinti su 1 209. Oltre il livello 5: 57,8% (non obiettivo).
- **Aggiunte**: ~230 voci in `creatures-summon-abilities.json` (tutti i nomi con 2+ usi nelle creature ≤ 5), regole per «Fast Healing N (condizione)» e «Telepathy (N feet)», sensi Entropy/Metal Sense. Il resto è coda lunga di nomi da un solo uso (1 solo uso per ~700 nomi): si copre solo a mano o per famiglie.
- **Descrizioni (restano fuori)**: stima ~630 capacità distinte per le creature ≤ 2 e ~1 209 per ≤ 5, ognuna di 1-4 frasi con formule (@Damage, @Check, @UUID). Metodo possibile: un segmento per tipo (sensi/difese/veleni con regole a modello, azioni con testo breve a mano a lotti di 60), riuso di `actions.it.json` per le azioni di base, nessun testo del manuale copiato; stima 6-8 sessioni sonnet per ≤ 5, con i nomi propri lasciati in inglese.
- **Non verificato**: nessun controllo nel browser (solo rendering statico). Traduzioni non ufficiali; «Reefclaw» e «Web Lurker» lasciati in inglese come i nomi delle creature.

## Decisioni / proposte
- **Lotto a parte (punto 3)**: 2 626 capacità distinte; proposta in tre passi: (a) aggiungere `nameIt?` a `MonsterAttack`/`MonsterAction` e usarlo nello statblock (file fuori dal mio elenco: `gmMonsters.ts`, `GMMonsterStatBlock.tsx`, `foundryCreatureToGMMonster.ts`), così anche il GM beneficia della traduzione; (b) tradurre nomi delle ~150 capacità più frequenti (Grab, Pack Attack, Pounce, i veleni «X Venom» per regola, «Construct Armor (Hardness N)»…), molte già in `actions.it.json` e nel glossario dei mostri (`gm.glossary.*`); (c) testi solo per i rank 1-3 se serve (630 voci, ma molte sono il solito testo breve).
- Completare il 49% di nomi creatura rimasti in inglese: richiede decidere se tradurre i nomi propri (consiglio: no).

## Ritocchi capacità (revisione di Coord-A, branch `claude/evocazioni-it-2`)
- **Rigenerazione** (`summonLocalization.ts`): split su `,? or |, `, così «Acid, Cold, or Fire» → «acido, freddo o fuoco»; un breaker non in `regenerationBreakers` lascia tutto in inglese (come Fast Healing e Veleno). Aggiunti Unholy = empio, Vitality = vitalità, Spirit = spirituale, Mental = mentale, Orichalcum = oricalco, Chaotic = caotico. **Scarto dal brief**: Unholy/Vitality in GLOSSARIO-IT sono «empio» (`deity.sanct.*`) e «vitalità», non «sacrilego»/«vitale»: ho seguito il glossario come chiesto («verifica i termini lì»); cambiabile in una riga del JSON.
- **Nomi** (`creatures-summon-abilities.json`): «di status» → «di stato»; Ghost Touch = Tocco Spettrale; veleni «Veleno di X» senza articolo (Homunculus Poison incluso); Slow = Rallentato; Leaping Pounce = Balzo Spiccato; Vex = Irritare e Worry = Tormentare; `_nota` sull'ordine reale (tabella → regole → glossario → actions/feats).
- **Telepatia / Spingere**: regex `i` per «Feet»; «Telepathy (Touch Only)» = Telepatia (solo contatto); «Push or Pull N feet» = Spingere o Tirare N m.
- **Etichetta del tiro**: nuova funzione pura `nameLabelParts` in `rollLabel.ts` (coppia `{en,it}` solo se il nome italiano esiste e differisce), usata dallo statblock per Colpo, azione e mostro. Test in `rollLabel.test.ts` (da `attack.nameIt` di una creatura evocata, resa EN/IT) e in `summonLocalization.test.ts` (Push, Improved Push, Construct Armor senza Durezza, Rigenerazione con virgole e breaker ignoto, Telepatia, ritocchi).
- Esiti: vitest su `summonLocalization`, `rollLabel`, `GMMonsterStatBlock` → 99 test verdi. `check:delegato`, tsc e lint: vedi sotto.
- `check:delegato -- --base HEAD~1 --allow <8 file del lotto>`: VERDE (area, residui, stili, i18n, dati, tsc -b 0 errori, eslint 0). Commit sul branch, nessun push. Non verificato nel browser.
