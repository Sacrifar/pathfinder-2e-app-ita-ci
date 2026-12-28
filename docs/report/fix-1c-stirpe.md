# Lotto 1C: stirpe e privilegi (N10, N12)

## Esito

**N10 chiusa. N12 chiusa per le strade a) e b), come concordato col coordinatore.** Le strade c) (Breath Control) ed d) (Energized Spark) sono fuori dal lotto: le loro chiavi restano aperte (sotto). Branch `claude/fix-1c-stirpe`, PR in bozza [Sacrifar/pathfinder-2e-app-ita#363](https://github.com/Sacrifar/pathfinder-2e-app-ita/pull/363) verso `lavoro/migliorie-6`.

## N10: Velocità di nuoto dell'Azarketi

- Description di `ancestry-features/azarketi/swim.json`: «Azarketi get a base Swim speed of 30.» Regola: `BaseSpeed` `swim` 30.
- Description di Mistbreath Azarketi: «Your land Speed is 25 feet, but your swim Speed is only 15 feet.»
- Manuale: *Absalom, City of Lost Omens*, voce della stirpe Azarketi: Speed 20 feet, Swim 30 feet; voce Mistbreath Azarketi: terra 25, nuoto 15. Il manuale dà ragione all'audit.
- Causa: dalle capacità di stirpe `getActiveRules` leggeva solo le difese e i Colpi.
- Fix: `src/utils/activeRules.ts`, `grantedAncestryFeaturesOf` prende anche le `BaseSpeed`, solo dalle capacità che la stirpe elenca o che un talento concede (non da tutta la cartella). `recalculateSpeed` è invariato.
- Altri lettori controllati: Combattimento Acquatico (con la Velocità di nuoto non dà più Colto alla Sprovvista; provato), pannello situazionale (nessuna riga nuova; provato). `BaseSpeed` in tutte le capacità di stirpe dei dati: solo `azarketi/swim.json`.

## N12: talenti e reazione concessi dai privilegi di classe

### Causa e correzione

Il `GrantItem` di un privilegio di classe arrivava solo al piano dei livelli: sulla scheda lo scriveva soltanto chi aveva un modulo dedicato.

- a) Nuovo `src/utils/classFeatureGrantedFeats.ts`: elenco dichiarato (classe, privilegio, talento, livello, tipo di slot) e `ensureClassFeatureFeats`, che usa `ensureGrantedFeats` e gira nella catena `prepared` di `recalculateCharacter`, subito **prima** di `syncTemporaryFeats`. Le voci sono `source: 'bonus'` con `grantedBy: 'class-feature-feat:<privilegio>'`, non occupano slot, ci sono anche sopra il livello (come per il Forgiarune) e non valgono finché non ci si arriva.
- Niente lettore generico di `GrantItem`: darebbe anche Pet (Strega) e Deadly Simplicity, e riscriverebbe le voci dei moduli già esistenti.
- b) `featGrantedActions.ts`: `getClassFeatureGrantedActionNames` con un elenco di un solo privilegio (`reactive-strike`), letto da `getCharacterActions` (pannello Azioni e stampa). Hunt Prey e Shift Immanence non sono toccate.
- Eccezione: **Warrior of Legend** non riceve Blocco con lo Scudo (trovata dall'advisor dopo il primo commit, corretta nel commit `f472c56e3`).
- **Ordine delle voci (errore dei primi commit, corretto in `53a554f18`):** il passo girava dopo `syncTemporaryFeats`, che riscrive in fondo all'elenco i talenti temporanei di Combat Flexibility: al ricaricamento la scheda cambiava ordine (B723, «il file si assesta»). L'ha trovato `fighterCombatFlexibility.settle.test.ts`, fuori dal primo gruppo di test lanciato. Le schede di prova sono rimaste identiche.

### Regole e manuali (una riga per concessione)

| Classe e privilegio | Talento / azione (livello) | Frase della description | Manuale | Test (in `classFeatureGrantedFeats.test.ts`) |
|---|---|---|---|---|
| Campione, Shield Block | shield-block (1) | «You gain the Shield Block general feat» | Player Core 2 (txt r. 5607) | «Campione: Blocco con lo Scudo» |
| Guerriero, Shield Block (**oltre la chiave K16**) | shield-block (1) | la stessa | Player Core (txt r. 10818) | «Guerriero: Blocco con lo Scudo» |
| Custode, Shield Block (**oltre la chiave**) | shield-block (1) | la stessa | Battlecry! (txt r. 2338) | «Custode: Blocco con lo Scudo» |
| Magus, Sparkling Targe (**era nella chiave, l'audit lo provava su un solo possessore per privilegio**) | shield-block (1) | «You gain the Shield Block general feat.» | Impossible Magic (txt r. 654) | «Magus Sparkling Targe…» |
| Alchimista, Alchemy | alchemical-crafting (1) | «You gain the Alchemical Crafting feat» | Player Core 2 (txt r. 3721) | «Alchimista: Fabbricazione Alchemica» |
| Magus, Aloof Firmament | cat-fall (1) | «You gain the Cat Fall general feat, though you benefit from it only as long as you aren't using a shield and are wearing light or no armor.» La condizione resta testo | Tian Xia Character Guide (txt r. 8112) | «Magus Aloof Firmament: Cat Fall» |
| Taumaturgo, Esoteric Lore | dubious-knowledge (1) | «You also gain the Dubious Knowledge skill feat.» | Dark Archive Remastered (txt r. 2175-2176) | «Taumaturgo: Dubious Knowledge» |
| Custode, Tough To Kill | diehard (3) | «You gain the Diehard general feat.» | Battlecry! (txt r. 2430-2434) | «Custode: Tenace» |
| Animista, Liturgist | circle-of-spirits (1) | «You gain the Circle of Spirits feat.» | War of Immortals (txt r. 627) | «Animista Liturgist…» |
| Animista, Medium | relinquish-control (1) | «You gain the Relinquish Control feat.» | War of Immortals (txt r. 638) | «Animista Medium…» |
| Animista, Seer | apparition-sense (1) | «You gain the Apparition Sense feat.» | War of Immortals (txt r. 646) | «Animista Seer…» |
| Animista, Shaman | spirit-familiar-animist (1) | «You gain the Spirit Familiar feat.» | War of Immortals (txt r. 678) | «Animista Shaman: Spirit Familiar» |
| Animista, Shaman (**esteso oltre la chiave, ok del coordinatore**) | enhanced-familiar (2) | «At 2nd level, you gain the Enhanced Familiar feat.» | War of Immortals (txt r. 678-679) | «…Enhanced Familiar al 2°» |
| Animista, Shaman (**esteso oltre la chiave**) | incredible-familiar-animist (9) | «Invocation of Growth (9th): … You gain the Incredible Familiar feat.» | War of Immortals (txt r. 680) | «…Incredible Familiar al 9°» |
| Guerriero, Reactive Strike | azione Reactive Strike (1) | «You gain the Reactive Strike reaction.» | Player Core (txt r. 10793) | «Reactive Strike del Guerriero» |
| Warrior of Legend (**eccezione**) | niente shield-block | «You don't gain Shield Block as a class feature.» | War of Immortals (txt r. 3127) | «Warrior of Legend non riceve…» |

Ho letto i testi di tutti i privilegi di classe cercando frasi che tolgano o sostituiscano uno di questi privilegi: l'unica è Warrior of Legend.

### Chiavi: prima → dopo

| Elenco | Chiave | Prima | Dopo |
|---|---|---|---|
| `k16Occorrenze.known.ts` | `stirpe:velocita-di-nuoto` | 1 | tolta (N10) |
| `backgroundHeritage.known.ts` | `BE-28` | 1 | tolta (N10) |
| `k16Occorrenze.known.ts` | `concessione:shield-block` | 2 | tolta |
| `k16Occorrenze.known.ts` | `concessione:reactive-strike` | 1 | tolta |
| `k16Occorrenze.known.ts` | `concessione:alchemical-crafting` | 1 | tolta |
| `k16Occorrenze.known.ts` | `concessione:cat-fall` | 1 | tolta |
| `k16Occorrenze.known.ts` | `concessione:dubious-knowledge` | 1 | tolta |
| `k16Occorrenze.known.ts` | `concessione:diehard` | 1 | tolta |
| `k16Occorrenze.known.ts` | `concessione:talenti-animista` | 4 | tolta |
| `k16Occorrenze.known.ts` | `concessione:breath-control` | 1 | **1, aperta** (strada c: catena di `originGrants`, lotti 1I/1J) |
| `k16Occorrenze.known.ts` | `concessione:energized-spark` | 7 | **7, aperta** (strada d: dopo 1D) |
| `k16Occorrenze.known.ts` | `concessione:hunt-prey`, `shift-immanence`, `energy-shot` | 1, 1, 1 | invariate (N13, lotto 1K) |

`KNOWN_SPLIT` è invariato.

### Il buco dell'audit: un solo possessore per privilegio

`k16Occorrenze` prova ogni privilegio sul primo personaggio che lo raggiunge: per Shield Block il Campione. Guerriero, Custode e (con l'altro privilegio) il Magus Sparkling Targe restavano in ombra. Nuovo `src/audit/k16ConcessioniPossessori.audit.test.ts`: ogni classe e ogni scelta al 20°, ogni `GrantItem` senza predicato di un talento o di un'azione con uuid fisso (61 coppie classe/regola). Con la correzione scollegata trovava 17 mancanze invece di 5; con la correzione ne restano 5, elencate in `KNOWN_MISSING`:

- `Ranger|Vindicator#7` (dipende dalla divinità), `Witch|Familiar (Witch)#1` (talento Pet), `Wizard|Wizard Spellcasting#0` (Cast a Spell): eccezioni;
- `Rogue|Avenger#2`, `Exemplar|Divine Spark and Ikons#0`: i difetti hunt-prey e shift-immanence. **1K deve togliere queste due righe quando li chiude.** Energy Shot non c'è: la via Spellshot non passa da `getReachedClassFeatures`.

Limiti del controllo: non prova le scelte che solo codice dedicato legge (dottrine del Chierico, vie del Pistolero; le prova `k16Occorrenze`), né gli archetipi di classe scritti in un campo proprio (Warrior of Legend).

### Altri lettori controllati

- **Ricalcolo e livello:** Diehard non si somma due volte (la regola del talento fa `upgrade` a 5, Tough To Kill fa `max(…, 5)`). Il talento di Warrior of Legend (`applyWarriorOfLegend`) è invariato.
- **Non raddoppio:** Comandante, Druido, Esemplare, Forgiarune, Taumaturgo con lo Scudo e Chierico Warpriest tengono la loro unica voce, con la loro origine (test). L'Inventore ha la sua voce dalla specializzazione: le schede di prova non cambiano per lui.
- **Formule dell'Alchimista:** con la voce concessa la scheda Fabbricazione offre le quattro caselle di Alchemical Crafting. Non sono un doppione: `getFormulaBookClassAllowance` conta solo le formule di classe e dichiara che quelle di Alchemical Crafting e del campo di ricerca si aggiungono; lo dice anche Player Core 2 («in addition to any formulas you gained from Alchemical Crafting and your research field»). La formula confermata resta dopo il ricalcolo (test).
- **Famiglio dello Shaman:** `getFamiliarAbilityLimit` non legge Enhanced né Incredible Familiar per nessuna classe (`petStats` aggiunge solo il bonus del Druido). È un difetto già noto: `compagni.known.ts`, `famiglio:limite:famiglio-potenziato` e `famiglio:limite:famiglio-incredibile` (alta). Quando lo si corregge deve riconoscere anche `incredible-familiar-animist`.
- **Relinquish Control:** ora ogni Animista Medium ha le due spunte del pannello situazionale che il talento già dava a chi lo aveva (`featSupplementRules`). La finestra dell'Animista ha un proprio interruttore (`relinquishControlActive`) che non risulta collegato a quelle spunte: preesistente, fuori lotto, da valutare.
- **Prerequisiti:** i talenti che chiedono Shield Block ora risultano soddisfatti per Campione, Guerriero, Custode e Magus Sparkling Targe. Le voci concesse non possono essere segnalate per prerequisiti mancanti (Incredible Familiar è un talento di 10° preso al 9°, Cat Fall può andare a chi non è addestrato in Acrobazia): `checkPrerequisites` si usa solo quando si sceglie un talento, e l'avviso sui talenti in scheda (`getUnmetDedicationFeats`) riguarda solo gli archetipi senza dedica.
- **Pannello situazionale (provato):** per ogni riga della tabella, la scheda con le voci concesse e la stessa scheda con un talento estraneo al loro posto danno lo stesso pannello (a parte il numero in coda agli id, un contatore delle regole). Unica differenza: l'Animista Medium ha in più le due spunte di Relinquish Control. La nota di Dubious Knowledge non mette righe.
- **Doppia classe:** come `getReachedClassFeatures`, l'elenco guarda solo la classe primaria; i privilegi della seconda classe non concedono talenti (non provato, preesistente).

## Rilievo della revisione di #363 (1 bassa): doppione senza avviso

- Rilievo: un talento scelto a mano in uno slot, che la classe concede già (Q01: shield-block 3 nello slot generale accanto alla voce di classe del 1°), non diceva niente.
- Fix: in `levelSections.ts` (`isAlreadyGrantedByClass`) la riga dello slot con la copia a mano ha la nota `featChoice.alreadyFromClass` quando c'è una voce `class-feature-feat:` dello stesso talento (slug o `_id`) a un livello minore o uguale e il talento non è ripetibile. Niente si cancella (invariante del builder). Testo del coordinatore: IT «Già concesso dalla classe: puoi sceglierne un altro», EN «Already granted by your class: you can choose another».
- Lettori: desktop (`LevelSidebar`) e telefono (`MobileCharacterSheet`) mostrano già `staleNote` sulle righe del piano; la stampa non lo mostra (come per l'avviso dei doppioni delle scelte). Riguarda solo le voci concesse da questo lotto: i moduli dedicati (Comandante, Druido, Esemplare…) restano senza nota.
- Test (`classFeatureGrantedFeats.test.ts`, «piano: copia scelta a mano…», sulla riga che il giocatore vede): «Q01: la riga dello slot del 3°…» e «vale per ogni talento che la classe concede…» (ogni riga della tabella, per slug e per `_id`) **rossi prima del fix**; «niente nota quando la copia a mano vale da sola…» e «una concessione a un livello più alto della copia non la segnala» sono guardie, verdi anche prima. Il caso del talento ripetibile usa una voce concessa scritta a mano: nessun talento di classe di oggi è ripetibile.
- Controlli dopo il fix: `classFeatureGrantedFeats` e `repeatableChoiceCopies` 101 verdi; i 31 file di test non di audit che usano il piano, 1568 verdi (1 saltato); audit `sceltaTalenti` (con C21) e `testoIt`, 95 verdi (5 saltati); `test:guardie` verde (220 s); `check:delegato` **VERDE** (con `src/components/desktop/levelSections.ts`, `src/i18n/it.ts` ed `en.ts` aggiunti all'area; `tsc -b` 0 errori, eslint 0 problemi su 39 file); poi `k9Stats`, `k10` e `backgroundHeritage`, 25 verdi in 4 file. Con questi sono stati lanciati tutti gli audit che leggono il piano (cercati in tutta `src/audit`: lo importano `backgroundHeritageLib`, `k10Lib`, `k9Stats`, `sceltaTalenti`, `testoIt`; `testoIt.known` e `testoIt.percorsi` lo nominano soltanto): per questo **non** ho rifatto l'`audit:effects` completo, il cui ultimo giro è sul codice senza la nota. Non vista nel browser.
- **Caso fuori dal rilievo, provato con una sonda poi cancellata, non corretto:** una scheda salvata prima di questo lotto in cui un **talento** (non uno slot) concede sopra il livello della classe uno di questi talenti ora mostra due righe gratuite, senza nota. Provato: Alchimista con Herbalist Dedication (`alchemical-crafting@2 herbalist-dedication` accanto a quella di classe al 1°) e Custode con Defender's Grit (`diehard@4` accanto al 3°). Nessuno slot si perde. Scegliendo il talento adesso resta invece una riga sola. Altri talenti dei dati che concedono gli stessi sopra il 1° livello: le dediche Alchimista, Firework Technician, Poisoner, Wandering Chef (Alchemical Crafting), Rivethun Invoker, Three Clear Breaths, I Will Return (Diehard), Familiar Sage, Familiar Master, Emissary Familiar (Enhanced Familiar), Viking Weapon Familiarity (Shield Block); di questi non ne ho provato nessuno.
- **Lotto 1D (#362, aperto, non ancora sulla base):** non tocca `levelSections.ts`, `it.ts`, `en.ts` né la fotografia di K16, quindi nessuna altra nota scrive sulla riga dello slot. File in comune: `src/utils/activeRules.ts`, `src/audit/obsidianEsporta.audit.test.ts`, `scripts/qa/fixtures/Q10k-kitsune-foxfire-L5.json`. `git merge-tree` fra i due branch: nessun conflitto di testo (non dice se i test restano verdi).
- Da ricontrollare nel browser, a 1440 e 375: nota sotto la riga «Talento generale» del 3° di Q01, in italiano e in inglese; sul telefono la riga resta leggibile.

## Modifiche sotto `src/audit` e collegate

- `k16Occorrenze.known.ts`, `k16OccorrenzeGruppi.ts`: tolte le chiavi chiuse e i loro gruppi.
- `k16OccorrenzeSources.ts`: il giro «classi e scelte» è diventato la funzione esportata `classRoutes`, usata da `classOwners` e dal controllo nuovo (stessi possessori di prima: la fotografia di K16 cambia solo nelle righe attese).
- `k16ConcessioniPossessori.audit.test.ts`: nuovo, con `KNOWN_MISSING` nel file.
- `k16Occorrenze.baseline.json`: riscritta (sotto).
- `backgroundHeritage.known.ts`: tolta solo `BE-28`.
- `ruleCoverage.ts` (`isPartiallyReadRule`): le `BaseSpeed` delle capacità di stirpe contano come lette; `ruleFieldsLib.audit.test.ts` lo chiede.
- `obsidianEsporta.audit.test.ts` e `scripts/obsidian/collegamenti.mjs`: tolto il doppione `azarketi-nuoto`. Le chiavi `concessione:*` chiuse non sono citate lì.

## Fotografie riscritte

### `k16Occorrenze.baseline.json` (per 1D)

Giro completo con `AUDIT_UPDATE_BASELINE=1` (2584 regole su 2584, 1474 s). Cambiano solo:

- 11 righe da `atteso-assente` a `atteso`: `class-features:` Alchemy#0, Aloof Firmament#0, Esoteric Lore#0, Liturgist#0, Medium#0, Reactive Strike#0, Seer#0, Shaman#0, Shield Block#0, Sparkling Targe#5, Tough To Kill#0 (tutte `:GrantItem`);
- 1 riga nuova in `effetto`: `ancestry-features:azarketi/Swim#0:BaseSpeed`.

Se 1D riscrive la stessa fotografia, deve rifarlo **dopo** l'unione di 1C (o risolvere il conflitto rigenerando).

### Schede di prova QA (`scripts/qa/fixtures`, `QA_FIXTURES_WRITE=1`): 66 file

Confronto automatico prima/dopo: in ogni file ci sono **solo voci in più** in `feats`; nessun altro campo cambia.

- **shield-block** (61): Q01, Q02, Q02b, Q03, Q07, Q07b, Q10k, Q10l, Q10m, Q10n, Q10q, Q22a–Q22o, Q23a, Q23b, Q26, Q27, Q28, Q32, Q33, Q35, Q37, Q38, Q39, Q40, Q41, Q43, Q47, Q49, QFA-01, QFA-07, QFA-08, QFA-09, QFA-10, QFA-11, QFA-23, QFA-24, QFA-26, QID-01 (e slug), QID-07 (e slug), QID-09 (e slug), QLV-01, QLV-07, QLV-11, QU-guerriero-L3.
- **alchemical-crafting** (2): Q17a, QLV-02.
- **dubious-knowledge** (3): Q21b, QID-05 (e slug).
- **diehard** (2, già contati sopra): QLV-01, QLV-07.

QFA-25 e QLV-12 (Warrior of Legend) erano cambiate nel primo commit e sono tornate come prima con l'eccezione. Q01 ora ha Blocco con lo Scudo due volte: quello della classe al 1° e quello che la specifica sceglie a mano nello slot generale del 3°. Non ho cambiato la specifica.

`situationalNoChange.baseline.json` e `src/utils/__reference__` (specifiche): non riscritte.

## Test riscritti (non per avere verde: contavano voci che ora comprendono quella di classe)

- `__reference__/dedications.test.ts` (C2): contava tutte le voci `bonus`; ora conta quelle delle dediche (2) e chiede in più il solo shield-block di classe.
- `characterAtLevel.test.ts` (B271): confrontava tutta la lista della vista; ora quella senza le concessioni di classe, e chiede che Blocco con lo Scudo resti.
- `characterExport.variantRules.test.ts`: confronta le voci del giocatore; chiede in più una sola voce di classe, anche dopo un secondo giro di salvataggio.
- Altri 16 file, tutti con un Guerriero, un Custode o un Alchimista di prova: contavano le voci o confrontavano l'intero elenco per dire «il talento del giocatore resta» o «non è stato salvato niente di concesso». Ho letto la causa di ogni rosso: c'era in più solo la voce di classe. Ora passano da `__fixtures__/chosenFeats.ts` (l'elenco senza le voci di classe); le asserzioni sulle voci di classe stanno in `classFeatureGrantedFeats.test.ts`. File: `archetypeActiveReaders`, `archetypeFeatInactive`, `archetypeFeatsFixture`, `archetypeSpellPicks`, `clearFeatSlotConfirm`, `customEffects`, `dinamoModular`, `dinamoStasianSmash`, `dinamoSterling`, `effectiveFeats`, `featSelection`, `featSkillGrantsArchetypeE2`, `grantedItems`, `originGrants`, `seguitiR1`, `swashbucklerEvasiveness`. Il diciassettesimo rosso (`fighterCombatFlexibility.settle`) era un errore vero: non è stato toccato.

## Test visti rossi prima del fix

- N10: `ancestryFeatureSpeed.test.ts` › «Azarketi: terra 20 piedi, nuoto 30 piedi», «Azarketi Respiro di Nebbia…», «il ricalcolo ripetuto non somma di nuovo», «Combattimento Acquatico…» (4 su 6; gli altri 2 sono guardie). L'asserzione nuova di `ruleFieldsLib.audit.test.ts` non è stata vista rossa.
- N12: `classFeatureGrantedFeats.test.ts`, 46 su 63 rossi prima di collegare il modulo. Verdi anche prima, perché guardie: «cambiando classe la voce sparisce» (14), «una copia sola per chi l'aveva già», «chi non ha il privilegio non riceve Reactive Strike», «la voce offre le formule» (la funzione risponde `standard` anche senza voce). Il test «la formula confermata resta» è stato riscritto sulle funzioni vere dopo il collegamento: non è stato visto rosso in questa forma.
- Warrior of Legend: «Warrior of Legend non riceve il Blocco con lo Scudo…» rosso prima dell'eccezione.
- `k16ConcessioniPossessori`: rosso con la correzione scollegata (17 mancanze).
- Ordine delle voci: `fighterCombatFlexibility.settle.test.ts` › «L9: voce specchio con slotType bonus…» (test esistente) rosso con il passo dopo `syncTemporaryFeats`, verde con il passo prima.
- La prova del pannello situazionale è una guardia nata a lavoro fatto: non è stata vista rossa sul comportamento (i suoi rossi in sviluppo venivano dal confronto sbagliato).
- I casi nuovi di `grantedFeatLevels.audit.test.ts` sono nati insieme al fix: non sono stati visti rossi.

## Comandi eseguiti

Vitest sempre con `maxForks=2`, un comando pesante alla volta.

- `npm run generate:pf2e-data`: ok.
- N10: `ancestryFeatureSpeed.test.ts` rosso 4 su 6, poi con `sf2ColpiStirpe.test.ts` 44 verdi.
- N12: `classFeatureGrantedFeats.test.ts` rosso 46 su 63, 79 verdi alla consegna della PR, 83 dopo la nota della revisione.
- Concessioni, guardie delle letture, schede di prova, personaggi di riferimento e aree vicine (26 file): 3685 verdi, 14 saltati, dopo la riscrittura delle schede.
- Tutti i file di test che citano talenti, azioni o funzioni toccati (grep, più `situationalNoChange`): 114 file eseguiti, 3238 verdi, 2 rossi (`characterAtLevel`, `characterExport.variantRules`), poi riscritti e verdi. Il file in più nell'elenco, `foundryCreatureToGMMonster.test.ts`, è escluso dalla suite principale (converte i mostri del GM) e non è stato eseguito.
- Dopo l'eccezione di Warrior of Legend: concessioni, schede di prova, Warrior of Legend e `__reference__` (22 file), 3473 verdi, 14 saltati.
- K16 con riscrittura della fotografia e controllo dei possessori: 7 su 7, 2584/2584 regole.
- **Allargamento a chi usa le classi cambiate:** 100 file che confrontano elenchi di talenti, azioni o voci concesse: 44 rossi in 17 file (sopra). Dopo il fix dell'ordine e l'adattamento dei test, tutta l'area (ogni file non di audit che nomina una delle classi cambiate e legge talenti o azioni, più quelli del grep sui talenti; **436 file eseguiti** su circa 1.390 della suite): 11787 verdi, 15 saltati, 1 rosso, la prova del pannello ancora in scrittura, poi verde (`classFeatureGrantedFeats` 79 su 79). In Windows l'elenco intero supera la riga di comando: tre gruppi.
- **Alla consegna della PR (`53a554f18`; i controlli dopo la nota della revisione stanno nella sezione del rilievo):** `npm run audit:effects` completo, 61 file, 685 verdi, 5 saltati, 872 s; `npm run test:guardie` verde; `check:delegato --base origin/lavoro/migliorie-6` senza `--audit`, **ESITO VERDE** (area, residui, i18n, dati intatti, `tsc -b` 0 errori, eslint 0 problemi su 36 file, schede di prova, 23 file di test cambiati). Area dichiarata: `docs/MAPPA-APP.md`, il report, `scripts/obsidian/collegamenti.mjs`, `scripts/qa/fixtures/**`, `src/audit/**`, `src/utils/**`.
- `npm run obsidian:esporta -- --vault <cartella vuota nello scratchpad>`, rifatta a report chiuso: 603 file, **avvisi: 0**; poi `obsidianEsporta.audit.test.ts` da solo: 57 verdi. Il vault vero non è stato toccato.
- La base ha solo 4 commit di handoff in più (`docs/HANDOFF.md` e un diario): nessun file in comune.

## test:guardie: esito

test:guardie: verde in 220 s sul codice finale, nota della revisione compresa (63 + 12 + 1 file; 3708 + 159 + 2 test, 11 saltati). Verde anche nei giri precedenti.

## Da ricontrollare nel browser

A 1440 e 375, su schede nuove e su schede già salvate:

- Azarketi, riquadro delle Velocità: terra 20 piedi (6 m) e nuoto 30 piedi (9 m); Respiro di Nebbia 25 e 15. Anche in stampa.
- Guerriero, Campione, Custode, Magus Sparkling Targe: Blocco con lo Scudo tra i talenti (voce concessa, nessuno slot occupato) e la sua reazione tra le Azioni, una sola volta; anche in stampa.
- Guerriero: «Colpo Reattivo» tra le Azioni, una volta. Guerriero con Warrior of Legend: c'è Colpo Reattivo, non c'è Blocco con lo Scudo.
- **Scheda salvata di Guerriero, Campione o Custode con Blocco con lo Scudo scelto a mano in uno slot generale (dal 3°)** (Q01): ora il talento compare due volte. La copia a mano resta e occupa il suo slot, con la nota «Già concesso dalla classe: puoi sceglierne un altro»: controllare nota e riga nelle due lingue e che il giocatore possa sostituirla.
- **Lo stesso vale per ogni talento ora concesso:** una scheda salvata in cui il giocatore ha scelto a mano, sopra il livello della concessione, il talento della pratica dell'Animista, Fabbricazione Alchemica, Cat Fall, Dubious Knowledge, Tenace (sopra il 3°) o Enhanced Familiar (sopra il 2°) mostra due copie. Una copia presa al livello della concessione o più in basso la sostituisce (nessun doppione). Da guardare sui personaggi già esistenti.
- Alchimista: scheda Fabbricazione con le quattro caselle di Alchemical Crafting; contatore del libro di formule nella finestra dell'Alchimista (il totale ora può comprendere anche quelle quattro).
- Animista: talento della pratica tra i talenti (Medium: due spunte di Relinquish Control nel pannello situazionale); Shaman al 2° e al 9° con i due talenti del famiglio.
- Custode al 3°: Tenace tra i talenti, morente massimo 5.

## Non verificato

- Browser (nessuno aperto: il brief non lo chiede), build, suite completa, `test:isolated`, `test:shuffle`, CI. L'area lanciata non è la suite: i file che non nominano le classi cambiate non sono stati eseguiti, e l'esperienza di questo lotto dice che il controllo completo prima dell'unione serve.
- Schede con doppia classe.
- Il giro completo di `k16Occorrenze` (quello che riscrive la fotografia) è stato fatto prima dell'eccezione di Warrior of Legend (che non tocca i suoi possessori) e prima dello spostamento del passo davanti a `syncTemporaryFeats`. Su `53a554f18` è passato il giro a campione dell'`audit:effects` completo, uguale alla fotografia.
- `audit:effects` completo sul codice con la nota (`7fef797d9`): non rifatto; lanciati solo i cinque audit che leggono il piano.

## Checklist

1. Test rosso prima del fix: **sì**, con le eccezioni dichiarate in «Test visti rossi».
2. Stringhe in entrambe le lingue: **sì**, l'unico testo nuovo (`featChoice.alreadyFromClass`) è in `en.ts` e `it.ts` e il test lo legge nelle due lingue; talenti e azione hanno i nomi dei dati (provato il nome italiano di Reactive Strike).
3. Nomi inglesi nell'interfaccia italiana: **n.a.** per testi nuovi; le voci aggiunte non sono state viste a schermo.
4. Slug e `_id`: **sì**, per ogni talento una copia salvata con l'`_id` non viene doppiata (nessuno di questi slug ha apostrofi).
5. Livello: **sì**, sotto e sopra la soglia e ritorno (Tenace al 3°, Shaman al 2° e al 9°).
6. Righe inerti nel pannello situazionale: **sì con riserva**: provato che solo Relinquish Control aggiunge righe, e cambiano un numero; c'è però l'interruttore non collegato nella finestra dell'Animista (preesistente).
7. Dati calcolati non salvati nell'inventario: **n.a.**; sono voci di talento con la loro origine, ricostruite a ogni ricalcolo.
8. Desktop e mobile: **non verificato a schermo**; leggono la stessa scheda ricalcolata e le stesse righe del piano (nota compresa, `staleNote`); elenco in «Da ricontrollare nel browser».
9. Doppia applicazione: **sì**, moduli dedicati elencati e provati; Tenace non alza due volte il morente massimo.
10. Il report dice quello che fa il codice: **sì**, conteggi presi dai comandi e dal confronto automatico delle schede.
11. Regola dal manuale: **sì**, tabella con frase e riga del testo del manuale (non la pagina stampata).
12. Advisor: **sì**.
13. Estensione ad altri oggetti: **sì**, una riga per Guerriero, Custode, Magus e i due talenti dello Shaman, con frase e test.
14. Test di tutta l'area: **sì** (436 file), vedi «Comandi eseguiti». La prima scelta (solo i file che citavano i talenti) era troppo stretta: l'allargamento ha trovato l'errore d'ordine.
15. Tutte le strade dello stesso dato: **sì**: ricalcolo, azioni e stampa (stessa funzione), piano dei livelli (invariato), scheda Fabbricazione, pannello situazionale, famiglio.
16. Collisioni e doppioni: **sì**: la reazione compare una volta; il doppione con una copia scelta a mano più in alto ha la nota sulla riga dello slot (Q01); le due righe gratuite delle schede salvate (talento che ridà il talento) sono dichiarate, senza nota.

## Decisioni richieste

Nessuna per unire. Da valutare più avanti: l'interruttore di Relinquish Control in due posti.

## Advisor

Consultato cinque volte (le ultime due: dopo l'apertura della PR, per correggere righe del report e allargare la nota sui doppioni; dopo il fix della revisione, per il confronto con la #362, gli audit del piano che mancavano e il caso del talento che ridà il talento). Le prime tre: all'inizio (N10 subito; N12 non breve: riferire prima), dopo il primo commit di N12 (ha trovato il dubbio su Warrior of Legend, che era un errore vero; ha chiesto di ricontrollare il famiglio e le formule dell'Alchimista, confermati come scritto sopra) e a lavoro committato, prima del push (ha chiesto di allargare i test a chi usa le classi cambiate, di rifare l'esportazione Obsidian, di controllare i prerequisiti e di provare il pannello: fatto, e l'allargamento ha trovato l'errore d'ordine).

## Candidato hook / Candidato strumento

- Candidato hook (lezione già scritta in `docs/lezioni/qa-browser-5.md`, errore ripetuto): comando Bash composto con `git` (heredoc, ciclo, redirezione) in un worktree isolato → un comando git per chiamata, lo script dello scratchpad scritto con Write.
- Candidato strumento: un comando «test dell'area di una classe» (i file che nominano le classi toccate e leggono talenti o azioni, a gruppi per la riga di comando di Windows): scelti a mano per talento, qui ne mancavano 17 rossi.
- Candidato strumento: dopo ogni concessione nuova, un controllo che legga i testi degli archetipi di classe («You don't gain … as a class feature») e chieda che le concessioni dichiarate lo rispettino.
