# Revisione #521: fuori lista del QA n243b (claude/fix-qa-n243b)

Commit `bcd3a078c` e `011e552cc`, sulla base `d22903aa9`. Report del delegato: `docs/report/fix-qa-n243b.md`.

Il diff tocca 13 file:
- `translations.ts`, `feats.it.json`, `classSpecializations.ts`, `heritageDescriptionsItParts/part2.ts`;
- `glossario-vietati.json` e il suo test;
- `monsterAdjustments.ts` e due test aggiornati;
- `creatures-summon.json` (`qualifiers`, +19 voci);
- `creatureQaN243.test.ts`, il glossario e il report.

La revisione è in sola lettura: `git show`, `git diff`, `git grep` e node sui JSON Foundry (script in `r521/`, nello scratchpad). I test mirati li ho lanciati nel worktree `riserva-r2-o3-4b86b8`, fermo su `011e552cc`, con `maxForks=2`.

## Esito: 0 alte, 1 media, 1 bassa

## Rilievi

### M1: le copie Élite/Debole salvate con il nome tradotto smettono di essere riconosciute appena cambia la traduzione della creatura
- **Dove:**
  - `monsterAdjustments.ts:72`, `autoAdjustedName`;
  - `monsterAdjustments.ts:233`, `applyAdjustment`.
- **Il meccanismo:**
  - Prima della PR, il `nameIt` composto dall'app era sempre `«<nome inglese> (Élite)»`. Dipendeva solo da `name`, quindi `autoAdjustedName` lo riconosceva per sempre.
  - Ora il valore salvato è `«creatureNameIt(base) (Élite)»`, cioè la traduzione **del giorno in cui il GM ha salvato la copia**.
  - `autoAdjustedName` lo riconosce solo se è uguale alla traduzione **di oggi**.
  - Se il nome italiano della creatura cambia, la copia già salvata (nel `localStorage` e nel cloud) non viene più presa per un nome dell'app ma per un nome scritto dal GM. In questo progetto i nomi cambiano spesso: per esempio Toady nella #519.
- **Cosa succede quando non viene riconosciuta:**
  - `writtenMonsterName` (`sessionNames.ts:51`) e `logNameIt` (`GMMonsterStatBlock.tsx:504`) mandano in sessione e nel registro il nome italiano vecchio.
    - Il nome inglese non arriva più.
    - Un giocatore con l'app in inglese vede «Cacciatore Orco (Élite)».
    - È proprio l'invariante che fissa `GMMonsterStatBlock.resaItaliana.dom.test.tsx:231` («in sessione `Electric Eel (Elite)` e nessun Élite»). Il test resta verde solo perché la traduzione non cambia mentre gira.
  - `monsterNameIt` (`summonLocalization.ts:231`) mostra il nome vecchio invece di quello nuovo, sia nel bestiario sia al tavolo.
- **Perché è media:**
  - si rompe un comportamento che un test protegge, cioè il nome inglese in sessione;
  - il guasto è silenzioso, visto da altri giocatori, e resta nei dati salvati;
  - la PR voleva sistemare solo il campo dell'editor.
- **Correzione consigliata:**
  - (a) segnare sulla copia che il nome è composto dall'app, per esempio con `nameItAuto: true` messo da `applyAdjustment` e tolto dall'editor quando il GM cambia il campo;
  - `autoAdjustedName` guarda quel segno, e in più le due forme di oggi, per le copie già salvate.
  - Così il valore salvato può restare tradotto e non invecchia.
- **Alternativa** (b), solo nella resa, come le altre traduzioni dei mostri:
  - `applyAdjustment` torna a salvare `«<nome inglese> (Élite)»`;
  - il campo «Nome (italiano)» dell'editor mostra `shownMonsterName` quando `autoAdjustedName` riconosce il valore;
  - se il GM salva senza toccare il campo, l'editor rimette il valore originale.
- **Test da aggiungere:** una copia salvata con un `nameIt` tradotto «vecchio», per esempio «Vecchio Nome (Élite)» per Orc Hunter, con `source`. Prima deve tornare un nome dell'app, poi in sessione deve arrivare il nome inglese. Con la PR com'è oggi il test fallisce.

### B1: «Roiling Incant (Evocation)» = «Incanto Turbinante (**Evocazione**)», ma nell'app evocation è **Invocazione**
- **Dove:** `creatures-summon.json`, `qualifiers`, `"Evocation": "Evocazione"`.
- **Il problema:** l'incanto ribollente di Bestiary 3 è legato alla scuola di magia evocation. Nell'app la scuola si chiama:
  - evocation = **Invocazione**;
  - conjuration = **Evocazione** (`traitLabel.ts:45`; già nella revisione 516).
  - Con la resa della PR, un incanto di invocazione si legge come uno di evocazione (conjuration).
- **Correzione:** `"Evocation": "Invocazione"`, nella riga del glossario e nella tabella del report.

## Le domande del coordinatore

### 1. La regola `performance-inglese` e i nomi nuovi: vanno bene
- **Falsi positivi: nessuno.**
  - La guardia è verde sullo stato finale e gli unici casi che la regola trova sono i 9 corretti.
  - I riferimenti `@UUID[...Impressive Performance]` e `@Check[performance…]` non contano, perché la guardia li toglie prima di cercare. Le etichette `{…}` invece le legge, ed è giusto, perché si vedono.
  - `(?<!#)` esclude soltanto l'etichetta dei tiri in linea `#Performance`, che a schermo non si vede.
  - Il nome comune minuscolo («le tue performance», «Controperformance», «performance visiva») passa, perché la regola distingue le maiuscole. Nei testi italiani ho controllato le occorrenze minuscole: sono tutte il nome comune, nessuna è l'abilità.
- **Casi che le sfuggono:**
  - «PERFORMANCE» tutto maiuscolo e la forma minuscola usata come abilità («prova di performance»). Oggi non ce n'è nessuno, quindi non serve allargare la regola.
  - I testi inglesi (`en`) delle creature non vengono letti, ed è giusto.
- **I nomi nuovi:**
  - «Esibizione Marziale» ed «Esibizione di Branco» seguono la forma della maggior parte dei talenti con Performance: Esibizione Affascinante, Impressionante e Ingannevole.
  - Sono coerenti con il glossario: la revisione #496 vieta «Esibizione» solo nella prosa, dove l'abilità è Intrattenere.
  - La musa Guerriera (`classSpecializations.ts:293`) e l'eredità Ambitious Human sono allineate.
  - Il riferimento `@UUID[...Martial Performance]` nel privilegio del bardo (`bard.ts:38`) prende il nome dalla traduzione, quindi diventa «Esibizione Marziale» da solo.
- **«Esperto di Spettacoli»:** è la scelta del coordinatore. Non si scontra con nessun nome già in app: Showstopper è «Spettacolo Imperdibile», un altro talento.
- **Fuori dalla PR:** Anthemic Performance = «**Intrattenere** Inneggiante» e Distracting Performance = «**Intrattenere** Distraente» (`feats.it.json`) non seguono la forma «Esibizione …». Con questa PR sono gli unici due su sei. Da uniformare in un lotto di pulizia: «Esibizione Inneggiante», «Esibizione Distraente».

### 2. `applyAdjustment`: niente regressioni immediate, ma c'è M1
- **Mostri fatti a mano:** non c'è regressione.
  - Senza `source`, il nome resta inglese, con lo stesso criterio di `handMadeIds` (`GMSessionManager.tsx:210`, `GMMonstersPage.tsx:98`).
  - Nota: la fonte è un campo che il GM può scrivere nell'editor. Un mostro fatto a mano con una fonte scritta e un nome uguale a una creatura dell'archivio prende la traduzione dell'archivio. Va bene, ed è lo stesso comportamento di `handMadeIds`.
- **Nome scritto dal GM:** vince sempre, con `monster.nameIt ||` prima della traduzione. Lo dice il test «Il capo (Élite)».
- **`autoAdjustedName` e il registro di sessione:** oggi restano in inglese, perché anche la forma tradotta è riconosciuta (test del Cacciatore Orco, e `resaItaliana` alla riga 231). Restano in inglese però solo finché la traduzione non cambia (M1).
- **`creatureNameIt`** è sincrona: la tabella è importata in modo statico. `applyAdjustment` non dipende quindi da un caricamento in corso.
- **Le 4 asserzioni cambiate sono giustificate:**
  - fissavano proprio il valore salvato che il brief chiede di cambiare;
  - le asserzioni sulla resa e sulla sessione nello stesso test non cambiano;
  - in `resaItaliana` l'asserzione sulla sessione resta, e continua a vietare «Élite».
  - Il caso «(Central Research)» → «(PFS 3-99)» di `creatureQaN243.test.ts:30` sposta il controllo «tag che resta inglese» su un codice vero. Il caso vecchio è ora nel test nuovo, con la resa tradotta.
  - Nessuna è stata riscritta solo per vedere verde.

### 3. I tag fra parentesi: la regola vera è «i luoghi si traducono»
- **La regola:** il glossario, alla riga 11, riporta la **decisione dell'utente del 2026-12-02**: «I luoghi di Golarion si traducono … tradurre ovunque».
  - In originale restano solo **divinità, organizzazioni e PNG** (Sarenrae, Aspis Consortium, Aldori), **i titoli dei libri** («Towns of the Inner Sea») e i piani con un nome proprio (Leng, Stormholt, Tindalos).
  - Restano uguali anche i luoghi con la stessa forma in italiano (Golarion, Taldor, Geb).
  - Lo controlla `luoghiGolarion.test.ts`, e le righe delle tranche lo ripetono («luoghi tradotti, PNG e organizzazioni in originale»).
  - L'idea che i luoghi restino in originale va quindi corretta: vale per PNG e organizzazioni, non per i luoghi.
  - I qualificatori già presenti seguono la stessa regola: Cripta, Tempio Immondo, Tomba del Re del Cielo. I nomi propri senza una parola comune restano: Umbra, Leadroar.
- **«Ricerca Centrale»:** va bene.
  - Le due varianti di Brain Guzzler (PFS #6-10, *Once in Whispers*) sono uguali, salvo l'Arco d'Ulna in più nella seconda. Il tag è quindi l'area dello scenario in cui compare, un luogo fatto di parole comuni.
  - Il dato Foundry non lo conferma esplicitamente (nessuna descrizione), e il delegato lo dichiara.
- **Gli altri tag li ho controllati sulle fonti Foundry:**
  - Living Graffiti, Blood/Chalk/Ink/Oil (Bestiary 3): il materiale, giusto.
  - Giant Tapir (Snared), Pathfinder #175: lo stato, «Intrappolato» giusto.
  - Agile Warrior (Nightmares), Pathfinder #166: «Incubi» va bene.
  - Path Maiden (Spring's Path), Pathfinder #199: luogo/sentiero, «Sentiero della Primavera» va bene.
  - Dwarf Longshot Squad (Guns), Battlecry!: «Armi da Fuoco» va bene.
  - Evocation: B1.
- **Codici invariati:** `qualifierIt` traduce solo i pezzi, separati da virgole, che compaiono esattamente nella tabella.
  - BB, PFS …, Q9, AoE, i numeri di grado e Level N non sono in tabella, quindi restano come sono. Il test fissa «(Nero, BB)», «(PFS 1-24, Bastone Animale)», «(AoE)» e «(Q9)».
  - Le parole comuni nuove (Red, Staff, Blood…) toccano solo un gruppo fatto esattamente di quella parola. «Blood Magic» e «Blood and Brilliance» non cambiano, e comunque sono nomi di incantesimi e oggetti, non di creature.

## Test eseguiti (`riserva-r2-o3-4b86b8`, `011e552cc`, `maxForks=2`)
7 file, **99 verdi**:
- `creatureQaN243.test.ts`;
- `monsterAdjustments.test.ts`;
- `sessionNames.test.ts`;
- `glossarioVietati.test.ts`;
- `GMMonsterStatBlock.resaItaliana.dom.test.tsx`;
- `creatureNames.unique.test.ts`;
- `luoghiGolarion.test.ts`.

## Non verificato
- Suite completa, `tsc -b`, lint, `test:guardie`, `test:isolated`.
- Nessuna prova nel browser.
- M1 l'ho ricavato dal codice e non l'ho riprodotto con un test: il test proposto nel rilievo lo riproduce.

---

## Ricontrollo: 011e552cc..4e062ef20

### Esito: 0 alte, 0 medie, 1 bassa. M1 e B1 sono chiusi.

### M1: chiuso
- **Il segno:**
  - `applyAdjustment` mette `nameItAuto: true` solo quando compone il nome da solo, cioè senza un `nameIt` di partenza. Con un nome scritto dal GM lo toglie.
  - `autoAdjustedName` riconosce il segno, più le due forme di prima per le copie salvate senza segno.
  - `monsterNameIt` usa sempre la traduzione di oggi.
- **Il test della traduzione invecchiata** («Vecchio Nome (Élite)») riproduce il caso: in sessione arriva l'inglese, a schermo la traduzione di oggi.
- **Dove passa il segno:**
  - lo tiene `cleanGMMonster`: salvataggio, export e import JSON, e scarta i valori diversi da `true`;
  - lo tengono `normalizeGMMonster` e `isGMMonster`, che servono al cloud e alla sincronizzazione.
  - Le regole Firestore non elencano i campi del mostro, quindi il campo nuovo passa.
  - Il segno non vale mai `undefined` nei dati: si mette o si cancella, e Firestore non lo rifiuta.
- **Chi scrive `nameIt`:** fuori dai test, solo l'editor (`GMMonsterEditor.tsx:556`), che toglie il segno. Il nuovo test DOM lo copre, e copre anche un altro campo che non tocca il segno.
- **I 2 test aggiornati sono giustificati:**
  - `sessionNames.test.ts:56` e `resaItaliana.dom.test.tsx:118` simulano il nome scritto dal GM spargendo la copia, che ora porta il segno;
  - con `nameItAuto: undefined` modellano quello che fa davvero l'editor, cioè togliere il segno;
  - l'atteso, il nome del GM che vince, non cambia.

### B1 (Evocation): chiuso
«Invocazione» in `qualifiers`, nel glossario e nel report.

### «Esibizione Inneggiante» ed «Esibizione Distraente»: vanno bene
- Ora i sei talenti con Performance hanno la stessa forma.
- In app non resta nessun «Intrattenere Inneggiante/Distraente»: non c'è in nessuna descrizione e nessun testo li cita con il nome vecchio.

### Rilievo nuovo
**B2 (bassa): con il segno, cambiare il nome inglese della copia cambia il nome italiano a schermo, ma non il campo dell'editor**
- **Il caso:** il GM cambia «Nome (inglese)» da «Orc Hunter (Elite)» a «Bob (Elite)».
  - Il segno resta, perché l'editor lo toglie solo su `nameIt`.
  - A schermo, e in italiano, si legge «Bob (Élite)».
  - Il campo «Nome (italiano)» dice invece ancora «Cacciatore Orco (Élite)».
  - Prima del ricontrollo vinceva il valore salvato.
- **Correzione consigliata:** nell'editor, togliere il segno anche quando cambia `name`. Il nome italiano diventa del GM, come quello che vede nel campo. Un caso nel test DOM.

### Counter Performance: resa consigliata «Controesibizione»
- **Le forme oggi in app sono tre:**
  - l'incantesimo di focalizzazione si chiama «**Controperformance**» (`translations.ts:691`; `spells.it.json` non ha un nome per lui);
  - il testo dell'incantesimo per id (`spells.it.json:2409`) dice già «La tua **esibizione** protegge…»;
  - il talento d'archetipo Counter Perform, che dà l'incantesimo, è «**Contro Intrattenere**» (`feats.it.json:767`).
- **La regola `performance-inglese` non lo prende** perché distingue le maiuscole e cerca la parola intera. «Controperformance» non è un errore di glossario in senso stretto, perché «performance» è un prestito italiano corrente. È però l'unico nome rimasto costruito sulla parola inglese, mentre la famiglia dei nomi è ora tutta «Esibizione …».
- **Resa consigliata: «Controesibizione»** per l'incantesimo, coerente con:
  - i sei talenti «Esibizione …»;
  - il suo stesso testo («la tua esibizione»);
  - il divieto di «Esibizione» solo nella prosa (#496), che non tocca i nomi.
- Una forma con Intrattenere («Contro-Intrattenere») è sconsigliata: un verbo come nome di un incantesimo si legge male, ed è proprio il difetto di «Contro Intrattenere».
- **Righe da cambiare:**
  - `translations.ts:691`, il nome dell'incantesimo;
  - `equipment.it.json:6764`, «Attivazione—Controperformance» diventa «Attivazione—Controesibizione»;
  - una riga del glossario.
- **Il talento Counter Perform (fuori PR):** «Contro Intrattenere» va cambiato insieme all'incantesimo. Proposta: «**Controesibirsi**», la forma verbale come l'inglese «Counter Perform». È un nome nuovo da approvare.

### Test eseguiti (`riserva-r2-o3-4b86b8`, `4e062ef20`, `maxForks=2`)
8 file, **116 verdi**:
- `creatureQaN243.test.ts`;
- `monsterAdjustments.test.ts`;
- `sessionNames.test.ts`;
- `glossarioVietati.test.ts`;
- `GMMonsterStatBlock.resaItaliana.dom.test.tsx`;
- `GMMonsterEditor.nameItAuto.dom.test.tsx`;
- `gmMonsterStorage.test.ts`;
- `gmEncounterLibraryBackup.test.ts`.

### Non verificato
- Suite completa, `tsc -b`, lint, `test:guardie`.
- Nessuna prova nel browser.
- B2 l'ho ricavato dal codice, senza un test.
