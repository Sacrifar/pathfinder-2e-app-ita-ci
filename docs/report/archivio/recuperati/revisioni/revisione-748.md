# Revisione PR #748: fix QA n264, Taumaturgo e Skysunder (2026-12-13)

PR https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/748, punta `1c5e1b207` (codice in `df4f6f4d8`), base `83dc09f3f` (`lavoro/migliorie-6`). Report del delegato: `docs/report/fix-qa-n264-taumaturgo.md`.

## Esito

**Approvabile.** 0 alte, 0 medie, 1 bassa (da verificare, robustezza). I due punti sono chiusi senza effetti collaterali che io abbia trovato.

## Punto 1 (FL-3): regole con due interruttori

Codice: `situationalEffects.ts:1172-1178`, `:2044-2045`, `SituationalEffectsPanel.tsx:323-327`.

- **Solo le regole con più interruttori.** `awaitsToggle` si calcola solo se `needed.length > 1`. Le righe con un solo interruttore non passano da qui e restano come prima.
- **Interruttori accesi altrove.** Il controllo usa `buildSheetFacts(character)`, i cui `toggles` sono `getEffectiveToggles(character)` (`activeRules.ts:1062`). È lo stesso insieme `on` del pannello: contiene anche quelli derivati dalla scheda (ira, posture, armatura, scudo) e quelli salvati. Un interruttore acceso da un'altra parte conta quindi come acceso.
- **Criterio.** È il predicato valutato, non «tutti accesi»:
  - con un `or` di due interruttori, basta uno acceso: `pass`, la riga resta;
  - le condizioni sul tiro (`action:recall-knowledge`, `check:statistic:perception`) danno `conditional`, non `fail`, quindi la riga resta una spunta;
  - si nasconde solo quando gli interruttori accesi rendono il predicato falso.
- **RollTwice.** L'interruttore proprio della regola (la spunta stessa) è contato come acceso, come altrove (`ownToggles`).
- **Dove si nasconde.** Nell'elenco del tiro (`listAllOptionalRollModifiers`) e sotto la riga accesa del pannello. La riga spenta continua a dire cosa darebbe: è coerente con la regola del pannello «solo voci che si attivano lì».
- **Copertura.** Il confronto su tutte le 355 fixture (un interruttore alla volta, prima e dopo) non trova differenze. I test nuovi coprono lanterna (+2 Intensificare, +1 aura) e regalia (+1 contro mentale solo nell'aura).

**Regola.** È giusta: Intensificare la Vulnerabilità dà il suo bonus solo mentre è attiva, e il beneficio della lanterna o della regalia vale solo nell'aura. Il predicato Foundry lo esprime già: la correzione lo rispetta invece di leggere un solo interruttore.

## Punto 2 (FL-1): dado dell'attivazione nel danno senza tiro per colpire

Codice: `GlobalDiceDisplay.tsx:583-620`, `:887-889`, `optionalRollStore.ts:402-450`.

- **Cosa arma il danno.** `armedByDamage` prende `autoArmOnAttack(optionalModifiers, wasAutoArmed)` e tiene solo le spunte del danno. Le spunte `armOnAttack` delle armi nascono in `weaponOwnRules.ts:282`, dagli interruttori di attivazione senza altre condizioni.
- **Una sola volta.** `wasAutoArmed` è uno stato per finestra (`autoArmedIds`, svuotato in `optionalRollStore.ts:310` quando cambia la finestra).
  - Tiro per colpire e poi danno: il tiro per colpire arma e segna l'id, il danno lo trova segnato e non lo arma di nuovo. Il dado entra una volta e il tiro lo consuma.
  - Il giocatore toglie la spunta a mano: resta tolta.
  - Danno senza tiro per colpire: arma e segna una volta. Un secondo danno nella stessa finestra (per esempio Critico dopo Danno) non riarma.
- **Attivazione monouso.** La risorsa non si consuma due volte: si spende all'apertura della finestra (comportamento di prima) e qui si arma solo il dado.
- **Test.** Per ogni arma il test copre «danno senza tiro per colpire», «tiro per colpire e poi danno», «spunta messa a mano», «spunta tolta a mano». Gli ultimi tre controllano proprio il doppio consumo.
- **Spunte del solo attacco.** Backswing (Follow-Up Assault) riguarda il tiro per colpire: il filtro `modifierAppliesToRoll(…, damage)` lo esclude dal danno, quindi non resta armato per il Colpo successivo.
- **Titoli.** I titoli dei tasti Danno, Critico e Triplo usano `wouldArm` in anteprima, senza consumare (`consume = false`).

**Regole delle 6 armi.** Ho riletto le description del JSON per Skysunder: il dado di Retribuzione Divina è `DamageDice diceNumber 1` sul pugnale del clan d4, dall'errata del lotto H5 (`errataSystem.ts:535-542`), con «additional damage die». Le altre cinque sono le frasi della tabella del delegato (dadi aggiuntivi «on a hit» / «this Strike»). Non cambia nessuna regola, solo il momento in cui il dado si arma.

## Rilievi

### Alte
Nessuna.

### Medie
Nessuna.

### Basse

**B1 (da verificare). Il controllo `awaitsToggle` valuta il predicato senza risolvere le scelte.** `situationalEffects.ts:1176`
- Passa `ar.rule.predicate` grezzo. Altrove la stessa funzione lo passa da `resolvePredicateChoices(ar.rule.predicate, ar.selections)` (`:1129`).
- Scenario ipotetico: una regola con due interruttori e un atomo `{item|flags.system.rulesSelections.x}` nel predicato. Se l'atomo non risolto vale `fail` invece di `conditional`, la regola verrebbe nascosta anche con tutti e due gli interruttori accesi.
- Il confronto sulle 355 fixture non lo ha mostrato.
- Fix consigliato: `evaluateSheetPredicate(resolvePredicateChoices(ar.rule.predicate, ar.selections), current)`.

### Note (non rilievi)
- Iris of the Sky aggiunge anche «1d6 persistent fire damage». Qui si arma solo il dado di fuoco immediato. Il persistente resta sul suo percorso (pulsanti del danno persistente), non toccato da questa PR.
- L'attivazione si spende all'apertura della finestra anche se poi non si tira niente: è il comportamento di prima e non riguarda questa PR.

## Cosa non ho fatto

Non ho lanciato test né suite e non ho aperto il browser. Le regole le ho viste sul JSON (Skysunder, errata H5) e nelle frasi riportate dal delegato per le altre armi. Non ho consultato AoN: non c'era un conflitto da risolvere.

---

## Ricontrollo alla punta 9b1a3282d (diff 1c5e1b207..9b1a3282d)

Il diff tocca 10 file, +291 −23. Gravità secondo la «Scala delle gravità» di `docs/QA-PLAYBOOK.md`.

### Esito

**Sei correzioni su sei sono giuste. Resta 1 rilievo medio (M1, Duchy Defender), che il delegato aveva già dichiarato come limite. 0 alte, 0 basse.**

### I sei punti

1. **B1, `resolvePredicateChoices` in `awaitsToggle`: chiuso.**
   - `situationalEffects.ts:1179` ora valuta `resolvePredicateChoices(ar.rule.predicate, ar.selections)`, la stessa forma usata a riga 1137.
   - Il blocco è stato spostato prima del controllo `autoApplied` delle regole di grado. Quel controllo ora esclude `awaitsToggle` (riga 1185), quindi una regola di grado in attesa di un secondo interruttore non si applica più da sola. È corretto.
2. **Spunta tolta a mano non riarmata: chiuso.**
   - In `OptionalModifierTicks.tsx` il cambio a mano di una spunta `armOnAttack` chiama `markAutoArmed` prima di `setArmedModifier`.
   - Sia il riarmo all'attacco sia `armedByDamage` passano da `autoArmOnAttack(…, wasAutoArmed)`, quindi la scelta del giocatore vale per tutta la finestra.
3. **Danno da fallimento: chiuso per le cinque armi legate al Colpo.**
   - `dropDiceOfMissedStrike` disarma le spunte di danno `armOnAttack` e le segna come già armate, nei due rami (`failureTick` e `missHalf`).
   - Il dado non entra nel tiro del fallimento e non passa al Danno successivo della stessa finestra.
   - È giusto per le armi il cui dado dipende dal Colpo: Skysunder «on a hit», Piston Gauntlets «If this Strike hits», Carver-cutter «This Strike deals», Hydra Head Club «Your Strike attempt deals», Iris «Make a Strike… the target takes».
   - Duchy Defender: vedi M1.
4. **Firma dei doppioni: chiuso.**
   - Fra due regole uguali resta quella attiva: la gemella in attesa viene sostituita (`g.effects[twin] = effect`) invece di far sparire la riga.
5. **RollOption dipendente con il prerequisito spento: chiuso.**
   - `unavailableOptions` mette in `offOptions` le opzioni che non sono sulla scheda e i cui predicati falliscono tutti.
   - In `atomOutcome` (`activeRules.ts:1193`) il controllo su `offOptions` viene prima di quello su `toggles`. Un interruttore rimasto acceso con il prerequisito spento risulta quindi falso, e la regola che lo legge riceve `awaitsToggle`.
   - La condizione `needed.some(t => optionPredicates.has(t))` copre anche il caso con un solo interruttore (Stalwart Song).
6. **`wouldArm` in `typedExtras`: chiuso.**
   - `optionalRollStore.ts:426-428`: sia i tipi sia `applyArmedModifiers` ricevono `wouldArm`. Nell'anteprima compare quindi anche un dado tipizzato armato dall'attacco.
   - Le spunte già armate non vengono contate due volte (`!armedNow.some(...)` a riga 342).

### M1 (media): Duchy Defender, i 2d8 dell'attivazione non entrano nel danno da fallimento

**Regola.** Ho letto le stesse frasi nella description del JSON `equipment/duchy-defender.json`, nel .txt di Guns & Gears (Remastered), riga 11543, e in Player Core 2 alla riga 6669 (Certain Stratagem). AoN non si è aperta: la ricerca non restituiva risultati, ma i due testi ufficiali coincidono con Foundry.

- Declare Judgment: «The next time the duchy defender damages this target, it deals an additional 2d8 precision damage». La condizione è che l'arma *danneggi* il bersaglio, non che *colpisca*, a differenza delle altre cinque armi.
- Certain Stratagem: «When you make a Strike … and miss, you deal half of your strategic strike damage to the target. This damage type is that of the weapon». È danno di un Colpo fatto con quell'arma e del tipo dell'arma: alla lettera è la prossima volta che il Duchy Defender danneggia il bersaglio.
- Lo stesso vale per il fallimento di Confident Finisher (e di Precise Finisher), se un Fiorettista usa quest'arma.
- Il dimezzamento di Certain Stratagem riguarda solo il «strategic strike damage»: i 2d8 si aggiungono interi.

**Scenario.** Un Investigatore con Duchy Defender accende Declare Judgment («alkenstar-criminal»), Escogita uno Stratagemma, manca e arma Stratagemma Certo. L'app tira solo metà del danno dello stratagemma e scarta i 2d8 della finestra: per regola andavano aggiunti, 2d8 di precisione, in media 9 danni. È un numero sbagliato in un caso raro ma possibile al tavolo.

**Fix consigliato.**

- Segnare l'interruttore di Duchy Defender come «vale su qualunque danno», per esempio con un campo `onAnyDamage` sulla spunta.
- Nel ramo del fallimento, sommare i suoi dadi interi al tiro dimezzato (per esempio `floor(Xd6/2) + 2d8`, oppure un secondo tiro non dimezzato come propone il delegato), invece di scartarli.
- Le altre cinque armi restano come sono.
- In alternativa, se il coordinatore preferisce la lettura restrittiva, il comportamento attuale va bene, ma serve un promemoria visibile nell'etichetta del danno da fallimento («Duchy Defender: aggiungi 2d8 di precisione»): oggi il limite è scritto solo nel report.

### Non verificato

Non ho lanciato test né suite e non ho aperto il browser. Ho letto i test nuovi solo nell'elenco dei file del diff.

---

## Ultimo ricontrollo alla punta be3733767 (diff 9b1a3282d..be3733767)

Il diff tocca 16 file, +226 −34. Gravità secondo la «Scala delle gravità» di `docs/QA-PLAYBOOK.md`.

### Esito

**Approvabile: 0 bloccanti, 0 alte, 0 medie, 0 basse.** M1 è chiuso. Le due letture sul fallimento critico sono corrette per regola.

### 1. M1, Duchy Defender: chiuso

- **Dato.** La voce `alkenstar-criminal` di `STRIKE_TRAIT_TOGGLES` ha `onAnyDamage: true`. `weaponOwnRules.ts` lo passa alla spunta (`armOnAttack` + `onAnyDamage`) solo quando l'interruttore a uso singolo è acceso e non restano altre condizioni.
- **Danno da fallimento** (`takeDiceOfMissedStrike` / `rollMissedStrike` in `GlobalDiceDisplay.tsx`):
  - le spunte `onAnyDamage` non ancora armate in questa finestra vengono armate;
  - si prendono solo quelle realmente armate, quindi una spunta tolta a mano (segnata con `markAutoArmed`) resta fuori;
  - poi tutte le spunte di danno `armOnAttack` vengono disarmate e segnate.
  - Le altre cinque armi seguono come prima la strada dello scarto.
- **Uso singolo.** L'interruttore si spende all'apertura della finestra del Colpo (`spendSingleUseStrikeToggles`, `WeaponsPanel.tsx:231`), quindi i 2d8 non possono tornare al Colpo dopo. Nella stessa finestra la spunta viene disarmata e segnata, quindi non passa nemmeno al Danno successivo.
- **Tiro.** La formula è `<dadi del fallimento>+2d8`. Con `halved`, il campo `unhalvedDice = extra.length` dice quanti gruppi in coda restano interi, e `halvedTotal` calcola `floor((totale − coda)/2) + coda`. Vale la stessa convenzione di `undoubledDice`, già usata per il critico.
  - `parseDiceFormula` non fonde gruppi della stessa taglia, quindi la coda è proprio il 2d8 anche se un giorno il danno da fallimento usasse dei d8.
  - Con Precise Finisher (`fullOnMiss`, non dimezzato) i 2d8 si sommano senza `unhalvedDice`: corretto.
- **Etichetta:** «…: solo il danno del fallimento; +2d8 <fonte>».
- **`unhalvedDice` non entra in altri tiri.**
  - Si imposta solo in `rollMissedStrike` e solo con `halved` e almeno un dado extra.
  - `useDiceRoller` lo legge solo dentro `if (options?.halved)` e lo salva sul `DiceRoll` solo insieme a `halved`.
  - Il ricalcolo 3D (`recomputeRollFrom3DResults`) lo usa solo con `lastRoll.halved`.
  - È un'opzione del singolo tiro, non uno stato condiviso: nessun residuo può finire nei tiri dopo, né nei TS dimezzati o nei critici.

### 2. Fallimento critico: tutte e due le letture sono corrette

- **Finalizzatori (Confident Finisher, Precise Finisher).** Player Core 2, tratto finalizzatore (`.txt`, riga 9976): «Some finisher actions also grant an effect on a failure. Effects added on a failure don't apply on a critical failure.»
  - Il codice segna le spunte dei finalizzatori `onFailureOnly`. Con la CA scritta e grado 0 (`knownCriticalFailure`, calcolato come `knownHit`/`knownFailure` sullo stesso tiro), `takeHalfOnMissModifier` le spende senza restituirle, e il Danno torna al ramo normale.
  - Che lì si tiri l'arma è il comportamento solito dell'app su un mancato senza effetto di fallimento: il tiro non è bloccato e decide il giocatore. Non è un rilievo.
- **Brutal Finish** (ramo `failureTick`) scatta solo con `degree === 1` (`knownFailure`), quindi non su un fallimento critico. È coerente con la stessa regola del tratto.
- **Stratagemma Certo.** Player Core 2, riga 6669: «When you make a Strike … and miss, you deal half of your strategic strike damage». «Miss» comprende il fallimento critico, che è un mancato, e la spunta non è `onFailureOnly`: con grado 0 resta e dimezza.
  - **Duchy Defender sul critico mancato** tira quindi metà + 2d8: è coerente con la lettura di M1 («the next time … damages»), perché anche quel danno è dell'arma.
- **Le due spunte insieme.** Con Stratagemma Certo e un finalizzatore armati e un fallimento critico, il finalizzatore viene speso (`lost`) e Stratagemma Certo viene restituito e usato: corretto.

### Non verificato

Non ho lanciato test né suite e non ho aperto il browser. Non ho verificato con un caso tirato il raggruppamento dei risultati del 3D (`rollsWithTotal` contro `rollResults`): mi affido alla stessa convenzione già usata per `undoubledDice` e al caso nuovo in `rollFrom3DResults.test.ts`.
