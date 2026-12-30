# Controlli generali del catalogo

## Esito

Sei controlli nella configurazione ordinaria di Vitest. Resta aperto il doppio beneficio su Società. I due omonimi fra privilegi sono di impatto minore. I rilievi 4 e 5 documentano scarti dal confronto letterale, senza attribuire loro un guasto di gioco.

Base `08a126f01`, ramo `claude/codex-controlli-generali`. Solo prove, nessun intervento nell'app e nessun commit.

## Rilievi

### 1. Società, una scelta in più oltre a esperto

**Medio.** Cambia il grado di un'abilità durante il gioco. Partire senza Società e mettere allo stesso livello Fascinated by Society e Shieldmarshal Dedication. Il primo JSON concede Società o, in caso di sovrapposizione, un'altra abilità. Il secondo concede Società o la promozione a esperto. Vale anche l'ordine inverso.

- Atteso da Player Core p. 24 e dalle due descrizioni, due benefici totali. Se Società sale a esperto, non resta anche la scelta sostitutiva. Se resta addestrata, spetta una scelta.
- Ottenuto nel Piano e in `recalculateSkills`, Società esperta e un'altra casella che conferisce davvero il grado addestrato. Con Investigator Dedication ci sono due caselle invece dell'unica indipendente prevista dal suo testo.
- I due JSON `shieldmarshal-dedication` e `zephyr-guard-dedication` hanno entrambi una promozione con predicato `skill:society:rank:1`. Il conteggio esclude gli altri benefici legittimi, per esempio Sapienza di Katapesh. I casi provano l'effetto con due concessioni attive, senza stabilire quali combinazioni siano ammesse dal GM o dai vincoli tra dedizioni.

**Quantità** — 34 coppie su 949, in entrambi gli ordini (68 su 1.898). Ognuna delle due dedizioni sopra si combina con queste 17 fonti distinte.

| Gruppo | Fonte che dà Società | Coppie |
| --- | --- | ---: |
| Divinità | Champion e Cleric con Abadar | 4 |
| Mistero e linea di sangue | Oracle con Ancestors e Sorcerer con Imperial | 4 |
| Scelta libera indipendente | Investigator | 2 |
| Talenti di stirpe | Angelkin, Axiomatic Lore, Beastbrood, Catch the Details, Fascinated by Society, Merfolk Lore, Minotaur Lore, Ru-Shi, Samsaran Lore, Surface Culture, Tengu Lore, Vampire Lore | 24 |

Per riprodurre bastano due voci attive, senza costruire un PG. Si riempie la casella proposta con Esibizione e si legge il grado dopo il ricalcolo delle abilità. La prova verifica sia il numero di caselle sia il loro effetto. Fonti puntuali in `pf2e/feats` (descrizioni e percorsi `system.skills.society.rank`), `class-features/ancestors`, `class-features/bloodline-imperial`, `deities/core-gods/abadar`. I nomi e le scelte esatte sono in `noti.ts`.

### 2. Ossa, una coppia di privilegi diversi

Minore, non bloccante. Nei JSON `class-features/necromancer/bone` e `class-features/bones` il primo nome identifica la specializzazione del Necromante, il secondo un mistero dell'Oracolo. Cercando per nome italiano si trova «Ossa» per entrambi. Nel confronto dei nomi per categoria ci si aspetta di distinguere i due concetti. La classe li distingue ancora nella scheda. Nessun errore di calcolo dimostrato.

### 3. Schivatore di Esplosioni, una coppia con la stessa meccanica

Minore, non bloccante. Confrontare `class-features/blast-dodger` del Tiratore e `class-features/explosion-dodger` dell'Alchimista. Titoli distinti nei due JSON e identici in `classFeatureNamesIt`. Entrambi danno maestro in Riflessi e trasformano il successo in successo critico. Il nome comune può essere intenzionale.

### 4. Cinque coppie già note tra versioni legacy e Remaster

Nessuna nuova anomalia di gioco. Le due voci del catalogo hanno ID distinti e lo stesso nome italiano. Sono le manette normali, buone e superiori (Handcuffs e Manacles), Tonaca della Devozione (Cassock of Devotion e Devoted Vestments) e Continuare la Buona Battaglia (due grafie di Keep Up the Good Fight). Riscontro nelle voci di equipaggiamento e talenti e nella lista esistente dei nomi duplicati. Il controllo registra le coppie esatte, quindi l'aggiunta di un terzo ID riapre il caso.

### 5. Differenze fra pacchetto ed effetti caricati

40 effetti su 545 con 106 differenze elementari rispetto al JSON di partenza, più due regole di stato su 43 condizioni (Risucchiato su `hp`, Indebolito su `str-damage`). Nelle condizioni i due selettori hanno lettori dedicati. Gli scarti degli effetti includono espansioni di varianti, errata e spostamenti di regole. L'elenco esatto per ID, direzione, tipo e selettore è in `generali/noti.ts`. Esempi verificati sulle descrizioni e sui lettori

- Musical Accompaniment, Furtività −4 di stato nel file dell'effetto, di circostanza dopo l'errata.
- Deadweight Mutagen, quattro gradi. Il testo include anche i TS contro il movimento forzato, il caricatore aggiunge il modificatore di oggetto.
- Emblazon Energy e Antimagic spostano i TS dello scudo in `emblazonShield`. Aquatic Combat sposta il −2 agli attacchi in `weaponRange`.
- I tre scudi magici esplicitano la CA di circostanza. La copertura e Follow the Expert espandono i gradi. Su hp e str-damage delle condizioni la penalità non va estesa alle prove (come in `conditionRules.test.ts`).

## File e comportamento

- `regole.test.ts` estende il conteggio di `conditionRules.test.ts` e la copertura di `effectLibraryChecklist` al confronto esatto dei multinsiemi. Fonte dei tipi di penalità Player Core, cap. 8, e JSON letti da disco. Non giudica la formula o il predicato.
- `prerequisiti.test.tsx` parte dalle frasi grezze e aggiunge quelle effettivamente offerte. Estende `prerequisites.audit` senza ripeterne il giudizio sui requisiti non verificabili. 1.939 frasi distinte e 1.652 elenchi bloccanti diversi montati in EN e IT, con spiegazione sia in riga sia nel dettaglio.
- `guarigione.test.tsx` estende `conditionRules.spec` e `CharacterSheetPage.finestraPfConfini`. Player Core pp. 411–412, JSON dying, wounded, unconscious, doomed e Diehard. A 1 PF si esce da Morente e ci si sveglia, Ferito aumenta solo perdendo Morente. Curare Ferite lo cancella. Il riposo toglie un grado di Condannato. Condannato riduce di altrettanto la soglia 4 o 5. La prova aziona il + prima e al limite e tenta anche di superarlo.

- `riserve.test.ts` estende K5, `focusPoolReload` e `resourceLevelChanges`. Si spende con la fonte attiva, si scende al 1°, si salva e si riapre con JSON e `migrateCharacter`, poi si risale al 20°. L'atteso viene dall'invariante del builder, nessun recupero senza riposo o altra azione. 666 cicli — 110 fonti di focalizzazione, 419 righe di innati a usi finiti, 10 contatori di classe, 105 gradi di slot, 10 slot vincolati, 5 plasmaggi, 2 veleni, 5 usi separati (Tough to Kill, True Hypercognition, Inspired Stratagem, Immortal Techniques, Living Lexicon).
- `italiano.test.ts` estende `glossarioVietati` e il controllo dei nomi duplicati. Confronta gli ID per categoria tenendo insieme dati del caricatore e tabelle italiane. Legge il dizionario, i JSON italiani, traduzioni e tabelle laterali comprese le divinità. Cerca famiglie lessicali anche nelle etichette dei collegamenti. Confronta 17 tipi di danno, i tratti del lotto 3b del glossario e le rese comuni fra UI e tabella. Verifica la composizione reale dei titoli del Piano e cinque tipi di velocità, anche con prefisso e modificatori firmati (5 piedi equivalgono a 1,5 m).
- `addestramenti.test.ts` estende `concessioniCoppie` e `dedizioniLoreFisse` con un conteggio indipendente dalla concordanza tra lettori. 116 configurazioni di concessione, 949 coppie con abilità comuni nei due versi. In più, 835 coppie classe e background dai gradi fissi nei JSON, scambiando i due insiemi, prima e dopo aver speso la scelta. Si provano sia slug sia ID.

**Matrice delle cure** — 15 ingressi per 30 stati. Morente, stabilizzato, Privo di sensi manuale, combinazione con Morente o con stabilizzato. Condannato da 0 a 2 e Ferito da 0 a 1. Campo, modalità mobile, pulsante rapido, cursore, pozione minore, Guarire, runa sacra, Steal Death su cavaliere e cavalcatura, Consuma Anima, Curare Ferite, riposo di PG e famiglio, Reclaim Power per slug e ID. Pozione e Guarire danno il tiro da trasferire nel campo PF. Sul tiro noto il test attiva anche la penalità magica. Per la soglia altre 16 prove prima e al limite considerando anche Condannato fino alla soglia minima 1.

Altri lettori controllati: `pf2e-loader`, `effectLibrary`, `checkSlotFeatPrerequisites`, `FeatBrowser` (riga, dettaglio, blocco di solo livello), `HPManageModal`, `RestModal`, `ActiveConditions`, `restoreHitPoints`, `processInnateSpells`, `classResources`, `spellText`, `traitLabel`, `speedLabel`, `buildLevelSections`, `getFeatPlanChoices`, `recalculateSkills`, `getSkillOverlapSlots`.

## Test visti rossi prima del fix

Nessuna correzione di produzione. Ciascun file ha una prova che richiede il rifiuto di un guasto costruito in memoria e poi esige il confronto pulito, salvo i casi numerati in `noti.ts`. Un caso nuovo, ripetuto o scomparso fa fallire la prova.

| File | Guasto inserito |
| --- | --- |
| regole | Selettore inventato `fake-save-check` e penalità senza tipo trasformata in penalità di stato a tutti i TS. Una copia del loader riceve anche il JSON alterato. |
| prerequisiti | Blocco muto, motivo sconosciuto e dettaglio vuoto con riga valorizzata. |
| guarigione | Privo di sensi rimesso sulla copia appena guarita. |
| riserve | Cancellazione di `dormantCurrent` nella copia con il dominio di Blessing of the Sun Gods. |
| italiano | Due nomi uguali per due ID di prova, velocità in piedi e velocità senza unità. |
| addestramenti | Esperto in Natura e contemporanea scelta sostitutiva applicata. |

Rossi osservati anche sul catalogo durante la messa a punto. Separati i doppi nomi e le differenze dai JSON. Nei casi di Società ho sottratto la scelta incondizionata dell'Investigatore. Per il Tiratore ho impostato la via e per il Fattucchiere il patrono anche nella mappa di scelta. Per le misure il valore zero non ha segno negativo. Le distanze delle descrizioni prima della conversione restano affidate alla guardia esistente.

## Comandi eseguiti

Il bundle generato locale precedente mancava di Paragon's Guard. Rigenerato dal pretest di npm.

- Vitest mirato per file e sulla cartella intera, `node node_modules/vitest/vitest.mjs run src/certificazione/generali/ --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache`. Sei file verdi su sei in 95,60 s. Il primo giro, prima di snellire i montaggi, era a 198,82 s.
- Diagnostica sintattica e semantica dell'API TypeScript sul solo gruppo di sette file, con le opzioni del progetto e senza emissione, verde. `node node_modules/eslint/bin/eslint.js src/certificazione/generali --no-cache` e `git diff --check` verdi.

- test:guardie: verde in 557 s, una sola esecuzione di `npm.cmd run test:guardie -- --skip-audit`. Principale 106 file verdi (6.366 prove passate, 33 saltate da Vitest), tre file di guardia isolati verdi (15 prove). L'avvio ha atteso che non ci fossero processi Node pesanti visibili. Il conteggio per riga di comando era indisponibile per i permessi di Windows.
- Per gli script npm che fissano i parametri internamente, un'opzione Node limitata alla sessione ha passato a Vitest `--no-cache`, minimo 1 e massimo 2 fork. Script del repository invariati.

- `npm.cmd run check:delegato -- --base 08a126f01 --allow "src/certificazione/generali/**,docs/report/controlli-generali-codex.md,docs/certificazione/contratti.md" --no-tsc`. Area rispettata, nessun residuo, chiavi allineate, dati grezzi intatti, lint pulito, fixture QA e sei file verdi. Nessun file del banco o dell'emulatore nel diff. Righe finali dello script

```text
NOTA tsc: SALTATO (--no-tsc)
ESITO: VERDE
```

## Checklist

1. Sì — guasti in memoria per ognuna delle sei prove e scarti osservati prima della registrazione.
2. N.a. — nessuna nuova stringa UI. I blocchi sono montati in EN e IT.
3. Sì — ricerche sul glossario, messaggi, unità e tratti. Limiti linguistici sotto.
4. Sì — due ordini con ID grezzo e slug, più Reclaim Power in entrambi i formati. Nessun nuovo rilevatore di produzione.
5. Sì — spesa al 20°, livello 1, riapertura, livello 20.
6. N.a. — nessuna voce del pannello situazionale aggiunta.
7. N.a. — nessuna scrittura di statistiche nell'inventario.
8. N.a. — nessuna modifica alle schede. Provati i due modi di utilizzare la finestra PF.
9. Sì — cercati incrementi doppi di Ferito e benefici concorrenti, con difetto al rilievo 1.
10. Sì — conteggi verificati sui risultati e sull'elenco degli scarti.
11. Sì — riferimenti a Player Core e descrizioni riportati nei casi. Per Società il testo decisivo di Shieldmarshal è «if you were already trained, you become an expert in Society instead».
12. Sì — ricontrollati la scelta libera dell'Investigatore, il salvataggio delle scelte, le unità a zero e il costo dei montaggi.
13. N.a. — nessuna correzione estesa ad altri talenti o oggetti.
14. N.a. — nessun lettore di produzione toccato. Cercati test affini e lanciata solo l'area richiesta.
15. Sì — lettori controllati elencati sopra. Nessun valore dell'app cambiato.
16. Sì — collisioni per ID dopo la fusione e caselle di abilità per fonte.

## Da ricontrollare nel browser

Nessuna schermata modificata. Per il rilievo 1, verificare nel Piano quali combinazioni si possono selezionare senza slot aggiuntivi.

## Non verificato

- Niente suite, build, `tsc -b`, audit, banco, browser o CI. I test sono ordinari `.test.ts(x)`. `scripts/test-guardie.mjs` è fuori area.
- I confronti riguardano il catalogo e i passaggi provati. Nessun PG intero. Per il riposo è isolato il ricalcolo generale e per le concessioni si ricalcolano solo le abilità. La modalità mobile usa la finestra vera e il lettore delle condizioni, senza montare l'intera scheda. Per l'oggetto e l'incantesimo si fornisce un risultato di dado possibile.
- Prerequisiti su scheda vuota ad alto livello e blocco di solo livello a parte. Non sono enumerate tutte le possibili schede che cambiano l'esito di un requisito. Si giudica la motivazione dei blocchi, senza decidere se ogni regola narrativa debba bloccare.
- Le riserve coprono le forme attivabili in isolamento, con una scelta valida come esempio e slot vincolati iniettati per sorgente. Non si dimostra la completezza di fonti mai emesse dal caricatore o che richiedono catene di talenti e scelte. Nessuna prova del trascorrere di giorni reali.
- Per gli addestramenti si incrociano forme di concessione e abilità comuni. Sono rappresentative le scelte di patrono, mistero, via e divinità e le concessioni di stirpe equivalenti. Per il predicato di promozione su Società sono conservati tutti i talenti di stirpe con grado diretto e sostituzione riconosciuti nel JSON.
- Le regole di lingua intercettano forme riconoscibili, senza giudizio semantico libero. Le omonimie sono confrontate per categoria, senza dedurre che due fonti siano offerte nello stesso menu. Non è stato verificato al tavolo l'effetto finale di tutte le 106 differenze della libreria.

## Decisioni richieste

Nessuna per usare i controlli. Al coordinatore la correzione del rilievo 1 e la scelta editoriale sui due omonimi fra classi.
