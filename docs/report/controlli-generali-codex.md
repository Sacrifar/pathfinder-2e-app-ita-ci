# Controlli generali del catalogo

## Esito

Sei controlli nella configurazione ordinaria di Vitest. Restano aperti quattro difetti di gioco medi (6–9) e il caso minore di Società (1). I due omonimi fra privilegi sono di impatto minore. I rilievi 4 e 5 descrivono gli scarti letterali. Le conseguenze di gioco misurate sono riportate separatamente.

Base `08a126f01`, ramo `claude/codex-controlli-generali`. Solo prove, nessun intervento nell'app e nessun commit.

## Rilievi

### 6. A1, fuoco sott'acqua

**Medio, aperto.** Poco frequente salvo avventure subacquee. Guerriero di 10°, pugnale impugnato, Emblazon Energy sul pugnale, fuoco senza dominio corrispondente. Sul fondo, Player Core p. 437 e `other-effects/effect-aquatic-combat.json` escludono la componente di fuoco. Atteso 1d4+3 perforante. Con Aquatic Combat, `getStrikeLine` mantiene anche 1d4 fuoco, come in superficie. **Un Colpo** con componente automatica, senza rune facoltative.

### 7. A2, Mutageno Sereno e danni da incantesimo

**Medio, aperto.** Poco frequente, si ripete a ogni incantesimo di danno finché dura il mutageno. Mago di 10°, Palla di Fuoco di rango 3. Player Core 2, Serene Mutagen (riga 17760 del testo) e descrizioni integrali dei quattro oggetti `equipment/serene-mutagen-*.json` prevedono −1 per dado anche sugli incantesimi. Atteso 6d6−6 fuoco. `resolveSpellDamage` restituisce 6d6 fuoco, come senza effetto. Riprodotto su **4 gradi su 4**, Lesser, Moderate, Greater e Major. La modifica di Volontà nel rilievo 5 è distinta dalla penalità mancante. Il log riporta quattro volte `@weapon.system.damage.dice` senza valore. È la formula di `strike-damage` dei quattro effetti, valutata senza un Colpo. Il riscontro sul danno magico viene dalla formula restituita per Palla di Fuoco.

### 8. A3, Ingrandire su bersaglio già Grande

**Medio, aperto.** Richiede l'applicazione della versione base a una creatura già Grande. Guerriero minotauro di 10°, Forza +4, pugno. Taglia iniziale `lg` in `ancestries/minotaur.json`. Per `spells/spells/rank-2/enlarge.json` la scelta Grande non ha effetto. Atteso 1d4+4 contundente, ottenuto 1d4+6. **Una scelta errata su due provate**. Con Enorme il pugno arriva correttamente a 1d4+8.

### 9. A4, Seguire l'Esperto omette Sapienza

**Medio, aperto.** Poco frequente, richiede una prova ripetuta di Sapienza. `actions/exploration/follow-the-expert.json` consente la prova pertinente e il ChoiceSet di `other-effects/effect-follow-the-expert.json` include `lore`. **Una voce assente su 17** in `effectChoiceOptions`. Al 10° con Sailing Lore addestrata e alleato esperto si attende +14, inclusi +2 di circostanza. Il menu offre solo le 16 abilità ordinarie. Con Acrobazia la Sapienza resta +12. Impostando direttamente `sailing-lore` e `fte-expert`, `calculateSkills` dà +14. Il difetto riguarda la scelta disponibile.

### 1. Società, scelta in più solo con due concessioni forzate allo stesso livello

**Minore.** La prova forza due slot personalizzati allo stesso livello. Nei 29 JSON delle classi i livelli ordinari di stirpe e di classe (`system.ancestryFeatLevels` e `classFeatLevels`) non coincidono dal 2° in poi. Anche una seconda dedizione ha vincoli propri. Le 34 coppie sono casi di stress al 2°. A livelli distinti tutti e 68 gli ordini cronologici danno il risultato giusto.

- Caso minimo con Società inizialmente non addestrata, Fascinated by Society e Shieldmarshal Dedication insieme al 2°. Secondo Player Core p. 24 e le due descrizioni spettano due benefici in totale. Il Piano permette sia la promozione a esperto sia la sostituzione. Scegliendo Esibizione, `recalculateSkills` la porta davvero ad addestrata. Stesso esito invertendo l'ordine dell'array.
- Con Fascinated by Society al 1° e Shieldmarshal al 2° si ottiene esperto senza casella libera. Con Shieldmarshal al 2° e Fascinated by Society al 5° si ottiene addestrato e una sostituzione. L'eventuale scelta indipendente di Investigator Dedication si aggiunge sempre al conteggio.
- I JSON di Shieldmarshal e Zephyr Guard hanno il predicato `skill:society:rank:1`. I casi a livelli separati misurano il calcolo su due fonti attive. I prerequisiti di accesso alle dedizioni restano fuori dalla simulazione.

**Quantità** — 34 coppie su 950, in entrambi gli ordini (68 su 1.900). Ognuna delle due dedizioni sopra si combina con queste 17 fonti distinte.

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

- `regole.test.ts` estende il conteggio di `conditionRules.test.ts` e la copertura di `effectLibraryChecklist` al confronto esatto dei multinsiemi. Fonte dei tipi di penalità Player Core, cap. 8, e JSON letti da disco. Controlla anche identità e varianti. Il confronto generale non giudica formula o predicato. Per gli esiti di gioco mirati si veda Ritocco 1.
- `prerequisiti.test.tsx` parte dalle frasi grezze e aggiunge quelle effettivamente offerte. Estende `prerequisites.audit` senza ripeterne il giudizio sui requisiti non verificabili. 1.939 frasi distinte e 1.652 elenchi bloccanti diversi montati in EN e IT, con spiegazione sia in riga sia nel dettaglio.
- `guarigione.test.tsx` estende `conditionRules.spec` e `CharacterSheetPage.finestraPfConfini`. Player Core pp. 411–412, JSON dying, wounded, unconscious, doomed e Diehard. A 1 PF si esce da Morente e ci si sveglia, Ferito aumenta solo perdendo Morente. Curare Ferite lo cancella. Il riposo toglie un grado di Condannato. Condannato riduce di altrettanto la soglia 4 o 5. La prova aziona il + prima e al limite e tenta anche di superarlo.

- `riserve.test.ts` estende K5, `focusPoolReload` e `resourceLevelChanges`. Si spende con la fonte attiva, si scende al 1°, si salva e si riapre con JSON e `migrateCharacter`, poi si risale al 20°. L'atteso viene dall'invariante del builder, nessun recupero senza riposo o altra azione. 666 cicli — 110 fonti di focalizzazione, 419 righe di innati a usi finiti, 10 contatori di classe, 105 gradi di slot, 10 slot vincolati, 5 plasmaggi, 2 veleni, 5 usi separati (Tough to Kill, True Hypercognition, Inspired Stratagem, Immortal Techniques, Living Lexicon).
- `italiano.test.ts` estende `glossarioVietati` e il controllo dei nomi duplicati. Confronta gli ID per categoria tenendo insieme dati del caricatore e tabelle italiane. Legge il dizionario, i JSON italiani, traduzioni e tabelle laterali comprese le divinità. Cerca famiglie lessicali anche nelle etichette dei collegamenti. Confronta 17 tipi di danno, i tratti del lotto 3b del glossario e le rese comuni fra UI e tabella. Verifica la composizione reale dei titoli del Piano e cinque tipi di velocità, anche con prefisso e modificatori firmati (5 piedi equivalgono a 1,5 m).
- `addestramenti.test.ts` estende `concessioniCoppie` e `dedizioniLoreFisse` con un conteggio indipendente dalla concordanza tra lettori. 116 configurazioni di concessione, 950 coppie con abilità comuni nei due versi. In più, 835 coppie classe e background dai gradi fissi nei JSON, scambiando i due insiemi, prima e dopo aver speso la scelta. Si provano sia slug sia ID.

**Matrice delle cure** — 15 ingressi per 30 stati. Morente, stabilizzato, Privo di sensi manuale, combinazione con Morente o con stabilizzato. Condannato da 0 a 2 e Ferito da 0 a 1. Campo, modalità mobile, pulsante rapido, cursore, pozione minore, Guarire, runa sacra, Steal Death su cavaliere e cavalcatura, Consuma Anima, Curare Ferite, riposo di PG e famiglio, Reclaim Power per slug e ID. Pozione e Guarire danno il tiro da trasferire nel campo PF. Sul tiro noto il test attiva anche la penalità magica. Per la soglia altre 16 prove prima e al limite considerando anche Condannato fino alla soglia minima 1.

Altri lettori controllati: `pf2e-loader`, `effectLibrary`, `checkSlotFeatPrerequisites`, `FeatBrowser` (riga, dettaglio, blocco di solo livello), `HPManageModal`, `RestModal`, `ActiveConditions`, `restoreHitPoints`, `processInnateSpells`, `classResources`, `spellText`, `traitLabel`, `speedLabel`, `buildLevelSections`, `getFeatPlanChoices`, `recalculateSkills`, `getSkillOverlapSlots`.

## Ritocco 1

Base `fd74e2b06`. I numeri dei rilievi della prima consegna restano invariati. Sono aperti i quattro difetti medi 6–9, elencati con i loro sette esiti in `noti.ts`. Un esito nuovo o scomparso fa fallire la prova indipendentemente dal confronto delle regole caricate.

- **Ritocco 2 su `100cb20e7`** — Rosso su Bless con `selector: []` e `selectors: ['ac']`. Aggiunta di `HLBhINtyRcHk6d7h` e rimozione di Bless segnalate con ID, titolo e indicazione di verificare la fonte prima di aggiornare `fontiEffetti.ts`.
- **R9 aperto** — Ripristinare solo `lore` dà rosso, Navigazione e Pesca +14/+14 anziché +14/+12. Senza guasti iniettati, sei file verdi in 91,87 s.

### Guasto → rosso

Trasformazioni temporanee di Vite in memoria, con riscontro del file trasformato. Due esecuzioni sulla cartella, un guasto per prova in ciascuna. Entrambe rosse su tutti e sei i file (97,30 s e 78,50 s). Le lettere qui sotto seguono la revisione indipendente. Durante la messa a punto di B1 c'erano anche frasi italiane equivalenti e tre avvisi presi per blocchi. Dopo averli distinti, ho riprovato i due guasti sul solo file dei prerequisiti. Entrambi rossi sui campioni, con le omissioni sotto. Per B7, B8 e S2 ho fatto verifiche mirate aggiuntive.

| Caso | Guasto inserito | Riscontro |
| --- | --- | --- |
| B1 A | Tutti i motivi italiani diventano «Requisito mancante» | Rosso su riga e dettaglio, fra gli altri Champion Dedication richiede Forza +2 e Carisma +2. |
| B1 B | Il validatore conserva solo il primo requisito | Rosso su Champion Dedication, manca Charisma +2 nel risultato e manca la seconda clausola in EN e IT. |
| B2 A e B | Il + diminuisce il grado oppure invia Ferito | Rossi, partendo da Morente 3 si ricevono `dying,2` o `wounded,4` anziché `dying,4`. Con l'invio corretto il test applica il comando, controlla tre gradi e ripreme il + disabilitato. |
| B3 A | Scompaiono gli slot di Spell Mastery | Rosso, mancano entrambe le chiavi ai ranghi 2 e 3, capienza e spesa 1. |
| B3 B | Al 20° il grado 3 speso torna con massimo e spesa nulli | Rosso, per esempio Animist da 2/2 a 0/0. Controllati anche 12 ritorni con spesa parziale. |
| B4 A e B | Aggiunti 1.000 piedi o tolte tutte le velocità secondarie | Rossi, Nuoto 303 m anziché 3 m oppure solo 7,5 m. La riga completa ha cinque misure diverse e sono verificati anche i prefissi. |
| B5 D | Heroism al posto di Bless | Rosso a parità di 545 voci, manca `Gqy7K6FnbLtwGpud` e si ripete `l9HRQggofFGIxEse`. |
| B5 E | Su Bless resta la regola valida e si aggiunge +2 oggetto senza selettore | Rosso con «Gqy7K6FnbLtwGpud selettore assente». |
| B6 F | Esibizione diventa Furto con Tengu Lore e Shieldmarshal | Rosso in entrambi gli ordini. Mancano i gradi attesi in Esibizione e compare l'addestramento indebito in Furto. |
| B6 C | Tolto Arcano soltanto con Merfolk Lore e Shieldmarshal | Rosso in entrambi gli ordini già prima della scelta, anche se Società è invariata. |
| B7 A1–A4 | Omesse le sole autorizzazioni degli esiti, senza alterare gli effetti | Rosso su sette risultati reali, riportati nei rilievi 6–9. |
| B8 | Ordine di lettura invertito, poi prova separata senza l'opzione Naga Lore | L'inversione da sola deve restare verde. Stesse 116 fonti, 950 coppie e 835 incroci iniziali. Togliendo l'opzione il controllo diventa rosso. |
| S2 A e B | Benedizione applicata alla CA oppure come bonus di oggetto | Rossi distinti, `ac/status/1` e `attack/item/1` anziché `attack/status/1`. |

### Perimetro e ripetibilità

- B1 confronta 38 talenti con clausole mancanti scritte a mano, verificate nei JSON grezzi. Comprende congiunzioni, alternative, attributi, gradi, Sapienze, armi, armature, sensi, linguaggi, talenti, specializzazioni, lignaggio, divinità e magia. Per tre ulteriori frasi non bloccanti si controlla la traduzione. Per gli altri elenchi del catalogo il controllo generale usa ancora i motivi restituiti dal validatore.
- B3 confronta i multinsiemi di chiavi, capienze e spese del 20° prima della discesa e dopo la riapertura. Il valore di partenza è quello della riserva attiva. Si richiede la conservazione anche quando massimo e spesa coincidono. Le 666 prove di conservazione e le 12 parziali non censiscono riserve mai emesse.
- B5 fissa in `fontiEffetti.ts` i percorsi ammessi alla consegna e le quattro carte adattate, inclusa Body of Air da Vapor Form. Legge identità e regole dai file grezzi a ogni esecuzione. Per ampliare la libreria occorre verificare la nuova fonte e aggiungerla all'elenco.
- B6 e B8 confrontano tutti i gradi con le concessioni dirette dei JSON e, per gli effetti collaterali, anche con le fonti prese singolarmente. Dopo ciascuna scelta è ammesso soltanto l'addestramento richiesto. Nagaji Lore ha una casella separata con due Sapienze, esercitata 46 volte. I 68 casi a livelli distinti di S1 non hanno eccezioni. Per i talenti con tratto lineage il verso con la stirpe dopo la guardia è un caso ipotetico.
- S4 usa chiavi esplicite prima della scelta dei rappresentanti, controlla identità campione e alza le soglie ai conteggi osservati. Non si presume che la stessa numerosità garantisca da sola l'identità di tutto il catalogo. S2 riguarda il bonus finale di Bless. Restano fuori i lettori dedicati di Risucchiato e Indebolito.

### Verifiche del ritocco

- `node node_modules/vitest/vitest.mjs run src/certificazione/generali/ --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 --no-cache` senza trasformazioni. **6 file verdi su 6 in 72,91 s**.
- Diagnostica sintattica e semantica TypeScript sui nove file del gruppo, senza emissione, verde. ESLint mirato con `--no-cache` e `git diff --check` verdi.
- Configurazione temporanea di Vite rimossa. Nessuna nuova esecuzione di `test:guardie`, suite, audit, build, banco o `tsc -b`.
- `npm.cmd run check:delegato -- --base fd74e2b06 --allow "src/certificazione/generali/**,docs/report/controlli-generali-codex.md,docs/certificazione/contratti.md" --no-tsc`. Come nella prima consegna, opzioni Vitest applicate nella sessione Node per usare al massimo due fork e disattivare la cache. Tutti i dieci file sono nell'area ammessa. Fixture QA, lint e sei file di prova verdi.

```text
NOTA tsc: SALTATO (--no-tsc)
ESITO: VERDE
```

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

## Comandi della prima consegna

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
10. Sì — 34 coppie forzate riprodotte allo stesso livello, 68 ordini cronologici a livelli diversi corretti. Nessun doppio beneficio dimostrato negli slot ordinari.
11. Sì — riferimenti a Player Core e descrizioni riportati nei casi. Per Società il testo decisivo di Shieldmarshal è «if you were already trained, you become an expert in Society instead».
12. Sì — ricontrollati la scelta libera dell'Investigatore, il salvataggio delle scelte, le unità a zero e il costo dei montaggi.
13. N.a. — nessuna correzione estesa ad altri talenti o oggetti.
14. N.a. — nessun lettore di produzione toccato. Cercati test affini e lanciata solo l'area richiesta.
15. Sì — lettori controllati elencati sopra. Nessun valore dell'app cambiato.
16. Sì — collisioni per ID dopo la fusione e caselle di abilità per fonte.

## Da ricontrollare nel browser

Nessuna schermata modificata. Per il rilievo 9 resta da verificare in scheda il percorso di scelta della Sapienza dopo la futura correzione.

## Non verificato

- Niente suite, build, `tsc -b`, audit, banco, browser o CI. I test sono ordinari `.test.ts(x)`. `scripts/test-guardie.mjs` è fuori area.
- I confronti riguardano il catalogo e i passaggi provati. Nessun PG intero. Per il riposo è isolato il ricalcolo generale e per le concessioni si ricalcolano solo le abilità. **S3** — I 15 ingressi della matrice non corrispondono a 15 integrazioni. Per il mobile si monta la finestra e si riproduce la chiamata a `restoreHitPoints`. Un guasto al callback della scheda mobile può sfuggire. Pozione e Guarire ricevono un esito possibile sullo stesso campo magico, senza azionare i comandi degli oggetti e degli incantesimi. Per la pozione si cerca solo `1d8` nel testo, per Guarire si controlla la formula.
- Prerequisiti su scheda vuota ad alto livello e blocco di solo livello a parte. Non sono enumerate tutte le possibili schede che cambiano l'esito di un requisito. Si giudica la motivazione dei blocchi, senza decidere se ogni regola narrativa debba bloccare.
- Le riserve coprono le forme attivabili in isolamento, con una scelta valida come esempio e slot vincolati iniettati per sorgente. Non si dimostra la completezza di fonti mai emesse dal caricatore o che richiedono catene di talenti e scelte. Nessuna prova del trascorrere di giorni reali.
- Per gli addestramenti si incrociano forme di concessione e abilità comuni. Sono rappresentative le scelte di patrono, mistero, via e divinità e le concessioni di stirpe equivalenti. Per il predicato di promozione su Società sono conservati tutti i talenti di stirpe con grado diretto e sostituzione riconosciuti nel JSON.
- Le regole di lingua intercettano forme riconoscibili, senza giudizio semantico libero. Le omonimie sono confrontate per categoria, senza dedurre che due fonti siano offerte nello stesso menu. Non è stato verificato al tavolo l'effetto finale di tutte le 106 differenze della libreria.

## Decisioni richieste

Nessuna per usare i controlli. Al coordinatore la priorità delle correzioni dei rilievi 6–9 e 1 e la scelta editoriale sui due omonimi fra classi.
