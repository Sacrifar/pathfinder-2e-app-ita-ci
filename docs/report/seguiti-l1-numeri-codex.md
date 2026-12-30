# Seguiti L1, numeri del personaggio

## Esito
Lotto L1.1–L1.11 in a1b171452, base e7e8a1ef0. Primo correttivo e N2 in 96a67e021. Secondo correttivo locale su `claude/codex-seguiti-l1-fix` da 96a67e021, senza commit, push o PR. Elenco in attesa lasciato al coordinatore.

## Secondo correttivo del 28 dicembre
- L1.5 B1344, rilievo 1. Le tre spunte dell'armatura rispondevano al selettore dell'abilità anche nell'iniziativa. In `investigatorVials.ts` escludono esplicitamente `initiative`, sia nell'anteprima sia al consumo. Player Core pp. 271 e 435, il GM può indicare un'abilità per l'iniziativa, ma questo non le dà il tratto attacco.
- L1.5 B1344, rilievo 2. Il controllo di Furto considerava solo i talenti. Ora legge anche `ruleEquipment` e offre sempre una sola restituzione della penalità, separata dai bonus di oggetto. Letti i JSON integrali di entrambe le fonti e delle azioni `trip` e `disarm` con tratto attacco. Gli AP specifici non sono nei manuali txt disponibili.
  - `blade-of-the-rabbit-prince` (AP 160). L'attivazione permette di Sbilanciare o Disarmare con Furto al posto di Atletica. La lama va impugnata, come per le attivazioni con Interagire di un oggetto da tenere in mano (GM Core p. 220). Il controllo usa `isItemInUse`.
  - `the-crows` (AP 192). Finché la carta è investita, chi è almeno addestrato in Furto può usarlo per Disarmare. Conta il grado della scheda, anche oltre addestrato. Il teletrasporto giornaliero è un'altra capacità. Per Afferrare c'è già la spunta di Acrobazia.

- L1.7 B1346, osservazione A. Il modale rileggeva le scelte ma la pagina ricalcolava sempre la scheda a video. Ora `IntBonusSkillModal` usa il criterio della pagina (`shouldAdoptStoredCopy`, anche a data uguale se il contenuto è diverso). Se serve prepara la copia salvata e la passa insieme alle scelte nell'argomento temporaneo `IntBonusSkillEdit`. In `intBonusSkills.ts`, `applyIntBonusSkills` separa la copia dalle scelte prima di validarle e ricalcolarle. L'archivio conserva solo la mappa dei livelli. La pagina, di competenza L7, continua a inoltrare l'argomento senza modifiche. Un cambio di PF o punti eroe non causa avvisi. Scelte diverse a qualsiasi livello, un posto rimosso o un addestramento incompatibile fermano la conferma. La scheda senza data conserva il controllo sulle scelte e sugli addestramenti.

Altri lettori controllati: `useInitiativeRoll` per anteprima, tiro e dadi fisici, `getInitiativeCheck`, `modifierAppliesToRoll`, `sumArmedModifiers`, `applyArmedModifiers`, `syncArmedTicks`, `calculateSkills`, `skillProficiency`, `collectActiveItemActivations`, `CharacterSheetPage.handleApplyIntBonusSkills`, `prepareStoredCharacter`, `commitCharacterUpdate` e le chiamate dirette di `applyIntBonusSkills` con la sola mappa.

## Correttivo del 28 dicembre
- L1.7 B1346. La pagina può completare la data di una scheda che in archivio ne è priva. `IntBonusSkillModal` confronta tutte le scelte di Intelligenza all'apertura, a video e in archivio, ignorando la data. Restano i controlli di personaggio, livello e conflitti con altri addestramenti.
- L1.1 B1340 e N2 B1352. `settleHitPoints` conserva lo zero insieme ai PF nascosti fintanto che Risucchiato resta uguale. Sul cambio di classe o livello verifica le soglie di `dormantLower` anche se il massimo ridotto coincide. Esempio della sonda con Risucchiato 2, da 24/26 su 30 di base a 26/26 su 62 di base, anche passando per 152. La prova iniziale sul Guerriero con Cos 14 resta un controllo di regressione.
- L1.5 B1344 e B1351. Player Core pp. 271 e 416, l'armatura esclude le prove col tratto attacco anche su Destrezza. Sfuggire (`escape`) ammette Acrobazia e Atletica. La stessa opzione copre Sbilanciare con Acrobazia per `tumbling-opportunist` (Player Core 2, Acrobata) e Disarmare per `mockingbirds-disarm` (Firebrands p. 80). Per Furto occorre un talento attivo, `dirty-trick` (Player Core 2 p. 229, prova contro Riflessi) o `sly-disarm` (Player Core p. 173, Disarmare con Furto). Nessun uso trovato per Furtività nelle azioni e nei talenti esaminati. I gradi di successo e i requisiti della singola manovra restano al tavolo. `armorAttackLabels.ts` condivide solo le tre etichette con i dizionari. Tolti i due import statici da `investigatorVials.ts`.
- CI B373. Il Guerriero senza fonte non ha la riga della forma di battaglia. Il pannello offre +3 per una prova con tratto attacco. Su desktop e telefono il pulsante dell'abilità tira immediatamente. Solo nel pannello si può armare la spunta. `SituationalBattleForm.test.tsx` ora controlla le due etichette, due sole caselle e l'assenza della forma in IT e EN. `startupClosure.test.ts` invariato.
- L1.10 B1349, B1353 e B1354. Verificate le quattro voci giornaliere. La preda scade, il demone scelto ai preparativi resta, come il terreno prediletto. La Lama Dorata di Mzali perde il fuoco fino ai preparativi dopo Forma Elementale (JSON `golden-blade-of-mzali`, AP 172, manuale assente dai txt). Il riposo restituisce 1d6 da fuoco e il persistente da 1d8 sul critico. L'Arco Spiccateste recupera 2 PF a turno in combattimento, con sospensione fino al turno successivo o ai preparativi secondo l'attivazione (Howl of the Wild p. 103, `splithead-bow`). L'app usa una spunta manuale per il combattimento, come documentato in `ruleFields.known.ts`. Il riposo la riporta al valore iniziale e cancella anche eventuali marcatori `off:`.

Altri lettori controllati: `CombatColumn.handleSkillRoll`, `MobileCharacterSheet`, `SituationalEffectsPanel`, `generalPanelModifiers`, `getEffectiveToggles`, `itemToggleStats`, `persistentStrikeButtons`, `openStoredSheet` e quelli del lotto iniziale sotto.

## File e comportamento del lotto iniziale
- L1.1 B1340. In `drainedHitPoints.ts` lo zero mostrato col massimo minimo di 1 distingue la perdita per Risucchiato da una modifica manuale. Un nuovo calcolo non deve ripristinare il massimo né scartare i PF nascosti. Player Core p. 443 e JSON Drained, perdita una volta all'aumento, nessuna cura alla riduzione.
- N2. Guerriero umano 5°, Cos 14, 68, 61 o 40 PF su 68, Risucchiato 2. Confronto diretto con Chierico e passando da Mago e riapertura, poi ritorno a Guerriero. Identico prima e dopo L1.1. Nessuna prova che sia lo stesso difetto.
- L1.2 B1341. In `focusCalculator.ts` le fonti personali erano sommate alla classe e dimenticate a riserva vuota. Chiavi oggetto nella lista delle fonti già persistita, mantenute fino al recupero. Un altro oggetto arriva pieno.
- L1.3 B1342. In `grantOwnership.ts` il trasferimento di una copia ripetibile conserva il posto originale anche per la focalizzazione. Player Core p. 298, massimo di tre punti condivisi. Il vincolo di conservare lo speso durante le modifiche deriva dal builder.
- L1.4 B1343. In `runesmithFamiliar.ts` aggiunta alla tabella la variante Animista, assente perché il JSON non ha regole strutturate. War of Immortals p. 26, base di sei capacità anziché quattro, anche con concessione anticipata dello Sciamano.

- L1.5 B1344. Player Core p. 271 esclude le prove col tratto attacco. La riga Atletica resta ordinaria. `investigatorVials.ts` alimenta le opzioni del tiro di tutte le classi e offre la restituzione della penalità effettiva, alternativa a Stratega Atletico che già sostituisce l'intero contributo di Forza. Nessun recupero con armatura flessibile o Forza sufficiente.
- L1.6 B1345. `printSheet.ts` e `PrintSheet.tsx` leggono il massimo della scheda. Player Core p. 254 e JSON Diehard, morte a Morente 5. Ferito segue il massimo base meno uno come in Difesa.
- L1.7 B1346. `IntBonusSkillModal.tsx` conserva la fotografia delle scelte iniziali, confronta le proprietà ricevute e rilegge l'archivio alla conferma anche prima della notifica. Un conflitto avvisa e ferma il salvataggio.

- L1.8 B1347 e L1.9 B1348. `intBonusSkills.ts` ricalcola gli addestramenti del 1° prima del controllo dei doppioni. Il piano segnala la casella successiva come incompleta. Nella finestra compare il nome da sostituire. Si può deselezionare e sostituire la scelta, anche una Sapienza. Le opzioni obbligatorie del 1° restano disponibili e il testo libero viene accettato. Player Core p. 29, un incremento del modificatore di Intelligenza dà un addestramento aggiuntivo. Un aumento successivo a esperto rimane valido.
- L1.10 B1349. `situationalDuration.ts` distingue la preda dalle configurazioni giornaliere da mantenere. Player Core p. 154 e JSON Hunt Prey, la designazione scade ai preparativi successivi. Adeguate le due attese precedenti in `longRest.test.ts` e `CharacterSheetPage.seguitiG4.dom.test.tsx` che la classificavano fra le scelte da conservare.
- L1.11 B1350. `ResourcesPanel.tsx` controlla anche le risorse ricordate, come fa già il comando che le ripristina. Stesso criterio per frequenza, anche per il pulsante a incontro.

Altri lettori controllati: `recalculateHP`, `prepareStoredCharacter`, `updateFocusPool`, `withFocusPoints`, `ensureDomainInitiateGrants`, `getFamiliarAbilityLimit`, `calculateSkills`, `getOptionalRollModifiers`, `setArmedModifier`, `stackOptionalBonus`, `ActiveConditions`, `buildPrintPage1`, `buildLevelSections`, `MobileBuild`, `CharacterSheetPage`, `endEncounterStatesOnRest`, `applyEncounterEndEffects`, `setResources`. Aggiornata la mappa dei lettori.

## Test visti rossi prima del fix
- Secondo correttivo, `investigatorVials.test.ts` › l'iniziativa con abilità non applica né consuma le tre spunte di attacco. Con Acrobazia e Furto +2 invece di −1, con Atletica +1 invece di −2. Mancava il +3 al tiro successivo. Nello stesso file, le prove Blade of the Rabbit Prince e The Crows non trovavano la spunta +3 neppure con i requisiti soddisfatti.
- Secondo correttivo, `IntBonusSkillModal.conflitti.dom.test.tsx` › Applica conserva gli 11 PF salvati prima della notifica. Tornavano 60 PF e 1 punto eroe invece di 11 e 2, anche a parità di data. In «Applica ricontrolla anche se un altro livello cambia, il posto sparisce o il background dà la scelta» era già protetta la scelta dell'altro livello, ma la rimozione dell'aumento consentiva ancora la conferma. Nel giro di critica la prima correzione lasciava confermare Religione se un archivio senza data aggiungeva Accolito. Ripristinata la verifica anche su quella copia.
- Correttivo INT. `IntBonusSkillModal.conflitti.dom.test.tsx` › Applica sostituisce Arcano, zero chiamate. Anche in Chromium la scelta rimaneva Arcano.
- Correttivo PF. `drainedHitPoints.test.ts` › da 0/1 cambiare classe o livello, 24/24 e 1/1. N2, seme 5292 caso 334, ritorno 1/1. La sonda indipendente `n2.cjs` contava 69 divergenze di percorso e 354 di ritorno su 60.000, poi zero per entrambe.
- Correttivo prove. `investigatorVials.test.ts` › Sfuggire con Acrobazia e Furto solo con Dirty Trick o Sly Disarm, mancava +3. Riprodotti entrambi i rossi CI, dizionari statici e pannello con la sola opzione di Atletica.
- Correttivo riposo. `fixQaIIris.test.ts` › Golden Blade of Mzali e Arco Spiccateste, mancava +1d6 e restava la spunta. `longRest.test.ts` › azzera gli usi giornalieri, restavano entrambi i marcatori.
- `IntBonusSkillModal.conflitti.dom.test.tsx` › il background rende Religione gratuita, Applica attivo. `intBonusSkills.test.ts` › il piano segnala (classe, Sapienza libera e talento), tre conflitti dati per completi.
- `longRest.test.ts` › la preda dura oltre lo scontro, rimaneva anche di notte. `ResourcesPanel.usiRicordati.dom.test.tsx` › Reset Daily con la sola spesa nascosta, pulsante spento.
- `investigatorVials.test.ts` › Atletica con tratto attacco, mancava il +2 sulla manovra. `PrintSheet.test.tsx` › caselle di Morente e Ferito, 4 e 3 invece di 5 e 4.
- `IntBonusSkillModal.conflitti.dom.test.tsx` › Applica rilegge e Applica avvisa, in entrambi i casi inviava Arcano al posto di Medicina.
- `drainedHitPoints.test.ts` › a 0/1 il secondo calcolo e la riapertura conservano i PF del livello alto, prima 0/32 anziché 32/32.
- `focusPoolSources.test.ts` › oggetto personale tolto e rimesso e il punto segue il dono ripetibile, entrambi 1/1 anziché 0/1.
- `familiarAbilityLimit.test.ts` › Animista con Famiglio Incredibile, 4 invece di 6.

## Comandi eseguiti
### Secondo correttivo
Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`. Sulla base 5 prove rosse e 19 verdi. Primo giro dopo le modifiche 382/382, poi nel giro di critica 1 rossa su 41 (Accolito in archivio senza data). Dopo il ripristino del controllo, 417/417 in 19 file in 150 s, inclusi `importCycles`, `startupClosure`, `bugRegistryAreas`, iniziativa, armatura, oggetti, pannello, spunte e abilità di Intelligenza.

`vite-node --config vitest.config.ts` con `verifica.ts` nello scratchpad ha ricalcolato le quattro schede QA. Dopo aver tenuto conto dell'aumento di classe nelle tre schede del 4°, For 10 e Des 12. Confermati i valori di iniziativa e Furto nelle ricette. Togliendo la fonte con la spunta attiva, `syncArmedTicks` riporta il tiro da +1 a −2 per la lama e da +7 a +4 per la carta. La scheda INT si apre con 60 PF.

TypeScript 5.6.3 con `types.cjs` del primo correttivo sul programma del progetto, zero errori nei cinque file TS e TSX. `npm run check:delegato -- --base 96a67e021 --no-tsc --allow …` verde su otto file, compresi registro, mappa e report. ESLint pulito sui cinque file, fixture QA e quattro file di test vicini verdi. Usato `limite.cjs` del primo correttivo per imporre un solo fork senza cache. `git diff --check` pulito.

Nessuna PR prevista. `test:guardie` non eseguito per questo correttivo (il comando imposta due fork, il brief ne consente uno). Esclusi suite completa, build, audit, `tsc -b` completo e CI.

### Primo correttivo
Correttivo su a1b171452. Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`. Prima 5 rossi su 37 nel gruppo INT, armatura e avvio. Secondo gruppo 5 rossi su 5 prove selezionate per PF e riposo. Dopo le correzioni 423 verdi su 18 file in 314 s, inclusi `importCycles`, `startupClosure`, `SituationalBattleForm`, `bugRegistryAreas` e `CharacterSheetPage.seguitiG4`. Sei prove lunghe dei PF escluse da questo giro e lasciate al file completo di `check:delegato`.

Diagnostica TypeScript 5.6.3 con `types.cjs` sul programma del progetto limitata ai 13 file TS e TSX del correttivo, zero errori. `npm run check:delegato -- --base a1b171452 --no-tsc --allow …` verde sui 16 file, ESLint pulito su 13, fixture QA e sette file di test verdi, compreso `drainedHitPoints.test.ts` intero. Usato `limite.cjs` del correttivo per un solo fork senza cache. `git diff --check` pulito. Per il correttivo niente suite completa, build, audit, `tsc -b` o `test:guardie`. Il brief richiede solo prove pertinenti con un processo e non prevede PR.

### Verifiche del lotto iniziale
Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Primo gruppo, 400/401 prima della correzione della concessione rigenerata, poi 69/69 su fonti di focalizzazione e sequenze di concessione. Secondo gruppo, 4/4 prove mirate.
Terzo giro, 175/175 su 11 file compresi i 9 test di `importCycles.test.ts`. TypeScript 5.6.3 con il programma del progetto e diagnostica limitata ai 23 file TS e TSX del diff, zero errori.

`npm run check:delegato -- --base e7e8a1ef0 --no-tsc --allow …` verde sui 26 file in elenco. ESLint pulito su 23 file, fixture QA e 22 file di test vicini verdi. Nessun audit. Usato `limite.cjs` nello scratchpad per imporre a Vitest anche qui due processi al massimo e nessuna cache.

Dopo questo controllo ho allineato la ricerca del genitore di Domain Initiate a `getOwnedFeatEntries` per escludere le concessioni sospese. La variante di L1.3 con il solo `choiceMap` è un controllo aggiuntivo, già verde prima di questo allineamento. Ripetuti `focusCalculator.test.ts`, `focusPoolSources.test.ts` e `importCycles.test.ts` con 87/87 verdi, ESLint sui due file ritoccati e TypeScript su tutti e 23. `bugRegistryAreas.test.ts` 2/2 e `git diff --check` pulito.

`test:guardie` non eseguito. Nessuna PR prevista dal brief. Esclusi anche audit, suite completa, build e `tsc -b`.

## Checklist
1. Sì, prove rosse elencate sopra. N2 riprodotta con le sequenze del correttivo.
2. Sì, nuove chiavi in entrambi i dizionari.
3. Sì, nomi delle abilità e delle Sapienze dai lettori localizzati.
4. Sì, slug e id per Animista, Tenace, Listener's Boon, Dirty Trick, Sly Disarm, Blade of the Rabbit Prince e The Crows.
5. Sì, sotto e sopra livello, incluse riaperture.
6. Sì, il modificatore è opzionale sul tiro e restituisce la penalità effettiva.
7. Sì, nessun valore derivato scritto nell'inventario.
8. Finestra e piano condivisi, verifiche sotto.
9. Sì, manovra e Stratega Atletico si escludono nei due ordini.
10. Conteggi per comando, senza sommare le repliche.
11. Sì, fonti e regole parafrasate secondo il brief.
12. Sì, trasferimento con figlio ricreato, cambio della scelta a finestra aperta, riapertura con spese nascoste, Sapienza libera e ultima scelta obbligatoria. Nel secondo correttivo anche perdita della fonte a spunta accesa, date uguali e conflitto con Accolito senza data.
13. Sì, usi col tratto attacco e due armi con durata giornaliera descritti nel correttivo.
14. Test mirati sui percorsi toccati, esclusi gli audit e le suite pesanti.
15. Lettori elencati sopra.
16. Provati scambio della fonte, esclusione delle due spunte e conflitti tra schede.

## Misure CSS
Correttivo senza CSS. Sessione finta su 5196, 1440×900 e 375×812, IT ed EN. Prima rimaneva Arcano con avviso, dopo salvata Medicina senza avviso. Prima solo Atletica, dopo Atletica, Acrobazia e Furto con Dirty Trick. Eccedenza orizzontale del gruppo dei modificatori opzionali pari a 0 px in tutte le combinazioni. Sul desktop lanciata la prova di Acrobazia con il +3. Gli scatti del tiro mostrano ancora il dado in movimento.

### Lotto iniziale
Nessun CSS toccato. Letta la lista in CSS-MAPPA. La finestra riusa il riquadro di selezione e la stampa riusa le caselle esistenti.
Scatti prima e dopo con Chromium in sessione finta sulla porta 5196, IT ed EN, a 1440×900 e 375×812. Prima Applica era attivo e la stampa mostrava 7 caselle. Dopo la finestra indica Religione, Applica è disabilitato e le caselle sono 9. Eccedenza orizzontale misurata nella finestra e nel tracciato pari a 0 px in tutti e quattro i casi. A 375 px salvata anche Acrobazia al posto di Religione, confermata nel piano in entrambe le lingue.

## Da ricontrollare nel browser
### Secondo correttivo
Schede in `scratchpad/qa-codex/seguiti-l1-fix2`. Importarne una alla volta in sessione finta locale. Su desktop a 1440 e telefono a 375, in IT ed EN, le opzioni sono nel pannello situazionale (telefono, Stato).

- B1344, iniziativa. `L1-iniziativa.json`, Guerriero 4°, For 10, Des 12, armatura completa, Dirty Trick, +1 di circostanza all'iniziativa. Nel pannello spuntare Acrobazia con il tratto attacco. In Iniziativa usare «Altra abilità consentita dal GM», scegliere Acrobazia e confermare l'approvazione del GM. Anteprima e tiro −1. La spunta resta attiva. In Abilità tirare Acrobazia due volte, +1 poi −2. Ripetere spuntando e scegliendo Atletica (iniziativa −2, tiri +0 e −3) e Furto (iniziativa −1, tiri +1 e −2).
- B1344, lama. `L1-lama.json`, senza i due talenti. Con la lama impugnata attivare solo «Furto con il tratto attacco» +3. Tirare Furto, +1 poi −2. Riattivare, riporre la lama dall'inventario e tornare al pannello. Spunta assente, tiro −2. Impugnarla ancora, spunta disponibile e spenta.
- B1344, carta. `L1-carta.json`, Furto addestrato, carta investita. Attivare solo la spunta dell'armatura per Furto, lasciare spento il bonus di oggetto. Tirare Furto, +7 poi +4. Riattivare la spunta, togliere l'investimento dall'inventario. Spunta assente, tiro +4. Investire di nuovo, la spunta +3 ritorna spenta.
- B1346. Aprire `L1-INT.json` in due finestre dello stesso profilo. Nella prima, Creazione e livelli → bonus INT al 5°, togliere Arcano e scegliere Medicina. Nella seconda portare i PF da 60 a 11 e i punti eroe da 1 a 2. Applica nella prima, nessun avviso e alla riapertura Medicina, 11/60 PF e 2 punti eroe. Ripartire dalla scheda iniziale e nella seconda cambiare invece Arcano con Religione. Applica nella prima deve chiedere di riaprire, lasciando Religione. La finestra temporale prima della notifica è riprodotta in modo deterministico dal test DOM. Per l'archivio senza data ripetere la ricetta B1346 del primo correttivo.

### Correttivo
Schede e sonde in `scratchpad/qa-codex/seguiti-l1-fix`. Aprire una scheda per volta nella sessione finta su 5196, in IT ed EN. Per la scheda senza data caricare in archivio come fa `probe.mjs`, perché il normale import aggiunge la data.

- B1346. In `L1-fix.json` aprire Creazione e livelli (su telefono da Altro), bonus INT al 5°. Deselezionare Arcano, scegliere Medicina e applicare. Nessun avviso, alla riapertura Medicina. In due schede ripetere anche la prova di conflitto L1.7 sotto.
- B1344, B1351 e B373. Stessa scheda, pannello situazionale (telefono, Stato), modificatori opzionali. Armatura completa, tre opzioni +3 per Atletica, Acrobazia e Furto, nessuna forma di battaglia. Spuntare Acrobazia e tirarla da Abilità. La prima prova passa da −3 a +0, la seconda usa di nuovo −3. Cambiare lingua e verificare le tre etichette. Il caricamento dei dizionari è verificato da `startupClosure.test.ts`.
- B1340 e B1352. Con `mago-senza-stirpe.json` impostare Risucchiato 1, scendere all'8°, portarlo a 4 (0/1). Cambiare in Guerriero (0/24), poi in Mago (0/1). Con `mago-umano.json` ripetere (0/32 in Guerriero, 0/1 in Mago). Con l'Umano passare al 1°, 4° e 8° (0/7, 0/4, 0/1). Riportare Risucchiato a 1 e risalire al 12° (32/32).
- B1353. `golden-blade-of-mzali.json`, Forma Elementale usata già accesa, controllare il Colpo. A fine incontro ancora senza 1d6 da fuoco. Dopo il riposo lungo spunta spenta, +1d6 da fuoco e sul critico persistenti da 1d8 fuoco e 1d8 sanguinamento.
- B1354. `splithead-bow.json`, Guarigione dell'Arco Spiccateste selezionata. Dopo fine incontro resta selezionata, dopo riposo lungo torna allo stato iniziale spento. La spunta per la guarigione in combattimento si può riattivare.

### Lotto iniziale
In `scratchpad/qa-codex/seguiti-l1` si trovano `probe.mjs`, 16 scatti e le schede `L1-*.json` di `ricette.mjs`. Caricare una scheda alla volta in `pf2e-characters` come array di un elemento nella sessione finta locale e aprire `/sheet/<id>`. Per le modifiche dirette al salvataggio usare soltanto questa copia locale e riaprire la scheda.

- L1.1 — `L1-40.json`. Mago 12°, PF pieni. Impostare Risucchiato 1 (32/32), scendere all'8°, portarlo a 4 (0/1), riaprire due volte. Ancora 0/1. Ridurre a 1 e risalire al 12°, attesi 32/32.
- L1.2 — `L1-41.json`. Guerriero con Gemma indossata. Aprire a 1/1, simulare la spesa portando `spellcasting.focusPool.current` a 0 nella scheda salvata e riaprire a 0/1. Togliere Gemma, riaprire e indossarla ancora. Atteso 0/1, poi 1/1 dopo il riposo lungo. Un oggetto appena creato con un altro id dà subito 1/1.
- L1.3 — `L1-42.json`. Spendere il punto del dominio del fuoco di Listener's Boon. Nella copia salvata simulare il risultato del trasferimento sul talento, livello 14 e `innateOrigin` uguale a `10:class`, lasciando invariata la spesa. Riaprire due volte, atteso 0/1 anche dopo la rigenerazione di Domain Initiate. Il trasferimento vero fra due genitori di prova è coperto da `focusPoolSources.test.ts`.
- L1.4 — `L1-43.json`. Aprire il famiglio dell'Animista al 10°, attese sei capacità di base. Scendere al 9° e risalire, attese quattro e poi sei.
- L1.5 — `L1-44.json`. Con corazza di piastre, Forza 10 e Atletica addestrata al 4°, provare prima il tiro ordinario (+4), poi il tiro con la spunta per il tratto attacco (+6). Con Forza 16 la spunta scompare. Indebolito 1 abbassa entrambi i risultati di uno a Forza 10.
- L1.6 — `L1-45.json`. Aprire la stampa e contare Morente 5 e Ferito 4. Togliere Tenace, riaprire la stampa e contare 4 e 3.
- L1.7 — `L1-46.json` in due schede dello stesso profilo. Nella prima aprire il bonus INT del 5° con Arcano. Nella seconda cambiarlo in Medicina e salvare. Nella prima premere Applica. Attesi avviso di riapertura e Medicina ancora salvata.
- L1.8 — `L1-46.json`. Sostituire Arcano con Religione, poi scegliere il background Accolito. Riaprire il bonus INT del 5°. Religione è segnalata e Applica è spento. Deselezionarla, scegliere Acrobazia e applicare. Acrobazia occupa il bonus e Religione resta addestrata. Per il doppione con la classe usare direttamente `L1-45.json`.
- L1.9 — `L1-48.json`. Al 1° scegliere Atletica del Guerriero. Restano offerte sia Atletica che Acrobazia, il bonus del 5° è da completare. Passando ad Acrobazia il conflitto si sposta al 10°. Scrivere a mano `Sandpoint Lore` nel background Night Watch. Il testo resta salvato e il bonus del 15° va sostituito. Con `Legal Lore` la segnalazione del 15° scompare.
- L1.10 — `scripts/qa/fixtures/DCP14-ranger-fitta-lupo-L5.json`. Attivare Hunt Prey e terminare l'incontro. La spunta resta accesa. Completare il riposo lungo e riaprire, attesa spunta spenta.
- L1.11 — `scripts/qa/fixtures/Q12-bardo-composizioni-L20.json`. Lasciare piene le altre risorse giornaliere, consumare Studious Capacity e scendere al 15°. Reset giornaliero resta attivo. Usarlo, riaprire e tornare al 20°, atteso 1/1. Ripetendo con il solo reset dell'incontro, atteso 0/1.
- N2 — Da `L1-46.json` impostare Costituzione base 14 e partire a 68/68, 61/68 o 40/68. Con Risucchiato 2 duplicare il salvataggio. Cambiare in Chierico direttamente oppure passando per Mago con riapertura. Confrontare i PF in Chierico e poi di nuovo in Guerriero. Attesi risultati identici fra i percorsi e rispettivamente 58/58, 51/58 o 30/58 al ritorno.

## Non verificato
Scatti del lotto iniziale su L1.6 e L1.8, del primo correttivo su L1.5 e L1.7. Cambio di classe e livello, riposo, danni dell'arma e consumo della spunta al primo tiro verificati dai test. Nessun dispositivo reale o sincronizzazione remota. Per N2 manca la sequenza originale del banco, riprodotti casi con seme fisso.

Secondo correttivo senza modifiche di aspetto. Nessun browser o server avviato, il brief non indica una porta. Verificati il modale nel DOM e il risultato del ricalcolo con una copia di archivio simulata. La protezione riguarda i cambi già leggibili al clic su Applica per il bonus INT. Non copre una scrittura successiva alla rilettura o gli altri comandi della scheda.

## Decisioni richieste
Nessuna. Per L1.9 il giocatore può completare il 1° anche se richiede di rivedere il piano futuro. Per L1.5 attiva la casella solo chi effettua una prova con il tratto attacco. Per L1.7 si richiede la riapertura quando sono cambiate le scelte o un addestramento rende la selezione incompatibile.

## Lezione nuova / Candidato hook / Candidato strumento
Nel lotto iniziale mancavano `fast-check` e `pure-rand`. Usate offline le stesse versioni dal worktree vicino senza aggiornare manifest o lockfile. Nel correttivo la prova N2 riusa `mulberry32` del file di test. Per Vite usato il caricatore `runner` con cache nello scratchpad. Sarebbe utile permettere a `check:delegato` di ricevere direttamente il limite dei processi e l'opzione senza cache.
