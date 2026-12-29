# Seguiti L9 | Testi e note

## Esito
Correttivo completato su `claude/codex-seguiti-l9-fix`, base `18681f337`. Riprodotti e corretti tutti gli otto rilievi e l’osservazione sul Fucile Drake (Fuoco). Nessuna voce del correttivo rimasta aperta o non riprodotta. Aggiornate le righe B1460, B1461 e B1463. Nessun commit, push o PR.

### Revisione del lotto
- B1460, rilievi 1, 2, 3 e 5. La nota comune delle bombe attribuiva a chi attacca la possibilità di liberarsi. Ora Glue Bomb e Goo Grenade esplicitano in IT ed EN chi può Sfuggire o Interagire, in tutti gli otto gradi. Stessa ambiguità nell’imperativo inglese di Crystal Shards, risolta nelle tre versioni. Per Erraticannone il secondo d8 determina il tipo di 1d6 danni da aggiungere a mano. Per Piccolo Amore torna «Volteggiare, se sei Spring-Heeled Jack». Quattro testi condivisi da nove armi seguono la forma «danni persistenti da …». Nessuna variazione al tiro.
- Prima del fix, `formeTestiIt.test.ts:153` rosso con quattro occorrenze e `weaponNotes.test.ts` con 22 casi rossi nei gruppi A, B e C. Dopo, 88 prove verdi sui due file in 41,62 s. La prova della CI è invariata.

- B1460, rilievo 4 e osservazione Fuoco. Le due descrizioni Acido e Fuoco ora riportano «Colpo del Draghetto» come le altre tre e le note. Il glossario non prescrive un nome per Drake Shot. Il nome di catalogo «Fucile Drake» rimane identico. Nota e descrizione di Fuoco specificano «Se poggia al suolo, cade Prono». Il collegamento alla condizione resta attivo.
- B1461, rilievi 6 e 8. Il controllo cercava il grado solo dopo il nome di un materiale. Ora intercetta anche il grado prima delle rune della cotta elfica. In `equipment-combat.it.json` riga 1055 spostato il grado dopo +3. Il totale del lotto sale a 42 riordini in 37 descrizioni. Alla riga 1080 il materiale della giusarma e del bastone è argentalba, come nel glossario e nella prova.
- B1463, rilievo 7. La ricerca precedente ignorava gli elenchi e la resa «normale». Ora verifica i gradi espliciti in sequenza, con controesempi per gli aggettivi estranei. Proiettile a Bossolo Dorato (Maggiore) elenca minore, standard e maggiore. Muro di Arbusti dà copertura minore alla base, standard al 3° e maggiore al 5°.
- Prima del secondo gruppo, cinque prove rosse e 81 verdi. `weaponNotes.test.ts` ha rilevato la frase sul Fuoco. `equipmentDescriptionsIt.test.ts` ha rilevato le due attivazioni, la condizione del Fuoco, il grado della cotta, il materiale della giusarma e le due coperture. Il controllo sintetico di esempi e controesempi era già verde, verifica il riconoscimento delle frasi indipendentemente dai dati.
- Confronto delle sei righe JSON contro la base, identiche salvo le sostituzioni previste. Rilette le descrizioni EN delle varianti interessate e le altre note del lotto. Le altre osservazioni della revisione restano invariate. B1462 e L9.5 non richiedono interventi.

### Consegna iniziale
L9.1–L9.4 chiuse (B1460–B1463), L9.5 non riprodotta sul ramo `claude/codex-seguiti-l9`, senza commit, push o PR. Tutte le 105 armi hanno almeno un promemoria che la scheda non applica, nessuna eccezione.

## File e comportamento
- L9.1, B1460. Le chiavi Foundry di tipo Note non avevano testo nella finestra dei dadi. `weaponStrikeNotes.ts` usa gli ID delle armi e gli esiti del Colpo. `strikeOutcomeTicks.ts` porta le note al tiro e `weaponNotes.ts` al controllo di copertura. Insultato e Abbattere seguono le spunte. Nessuna modifica a bonus o dadi. Il primo giro ha rilevato la taglia inglese di Boulder Seed nella nota IT, corretta prima di proseguire.

- L9.2, B1461. In `equipment-combat.it.json` 36 riordini e in `equipment.it.json` 5, per 41 sintagmi in 36 descrizioni. Incluse tutte e sei le forme di Rovo, le rune nei collegamenti e il solo potenziamento (+1). Invariati gli ID, i nomi di catalogo, i gradi e i valori. La ricerca estesa comprende anche ossidiana, alverio, pelle di drago e rune con @UUID. Non ho trovato un elenco nominativo dei 38 risultati storici, quindi riporto le righe originali effettivamente corrette.
  - Combattimento 234, 273, 287, 290, 344, 440, 482, 523, 693, 748, 782, 784, 797, 812, 840, 856, 865, 894, 911, 916, 961, 992, 993, 997, 1030, 1037, 1052, 1057, 1059, 1070, 1080.
  - Equipaggiamento 6185, 6306, 6311, 7015, 9183.
  - Falsi positivi lasciati invariati. In combattimento 219, 224, 687, 709 e 806 descrivono il materiale dello scudo e la cifra di chiodatura o umbone. 254, 338, 538, 607–610, 847, 932, 946 e 1020 descrivono testa, lama, decorazione, anelli o boccale prima del nome dell’arma o dell’armatura. In equipaggiamento 6116, 6649, 6763 e 7033 l’oro o l’argento sono nella frase introduttiva. «Armatura di corallo», «corsaletto di legno», «armatura di pelle», «armatura di cuoio», «cotta di maglia elfica» e «pistola bocca di drago» sono nomi di base. «Resistente al freddo» è una runa. In 911 «affilate» qualificava le piume, ora «dai bordi affilati» per evitare l’equivoco con la runa. In 252 l’acciaio serve da paragone. In 290, 482, 583, 663, 812, 961, 6306 e 9183 i riferimenti descrittivi a materiali, le didascalie e i nomi propri restano anche dove il profilo dell’arma cambia ordine. «Sciabola elfica» è il tipo di arma.
- L9.3, B1462. Confrontati i riferimenti `spells-srd` di ogni descrizione con `spells.it.json`, controllati i casi ambigui sul testo originale. La lista chiusa di `equipmentSpellNamesCase.test.ts` aveva già assorbito parte del vecchio seguito (#575). Oggi 187 minuscole prima, 182 comuni dopo. Quattro rinvii specifici in corsivo con iniziale maiuscola e un richiamo alla lettura dei tarocchi chiarito. Conteggi aggiornati solo per queste cinque occorrenze.
- L9.4, B1463. Nel glossario e nei testi italiani D9 diventa «copertura maggiore». Sostituite 20 occorrenze di «copertura superiore» (azioni 2, oggetti da combattimento 2, talenti 7, incantesimi 4, creature 5 fra t07, e04, l10 e l55). La Tenda Animale Portatile contrappone il suo beneficio alla «copertura standard». Una sola occorrenza di «riparo standard».
- L9.5 non riprodotta, nessun intervento né riga di difetto. Nel sorgente `heritageDescriptionsIt.ts` 26 misure in ft su 21 righe di dati. «feet» appare nel commento sul formato. Il caricatore in `src/data/index.ts` applica `convertFeetInItalianText` a tutti i lignaggi, inclusi i file parziali. La prova in `formatDistance.test.ts` copre proprio 3 ft → 0,9 m. Il test sugli oltre 300 lignaggi esclude residui di unità imperiali nel testo italiano caricato.

### Casi dubbi di L9.3
- Seme Antico, la Purificazione richiama il rituale specifico Costrizione (Geas). Rhyton dell’Ifrit Radiante, lo stesso comando è l’ordine impartito, mentre la durata di Affaticato dipende dall’incantesimo Comando (Command).
- Il Mazzo del Destino, le due ripetizioni del rituale appena citato sono Strazio (Harrowing). Nella distruzione il referente è invece la lettura dei tarocchi.
- Anello dei Desideri Recalcitranti, richiesta accettata, rifiutata o restituita. I due lanci avevano già la maiuscola. Occhio di Abaddon, la suggestione è il messaggio. Tridente del Fulmine, il fulmine è la scarica.
- Luce dell’Alba, luce come tratto o categoria di incantesimi. Zaino del Viaggiatore, teletrasporto anche generico. Scrutare come tratto o verbo. Scassinare, saltare e riparare come azioni comuni.
- Centro della palla di fuoco (15), muri di pietra o spine, ragnatela, scudo, nebbia, oscurità e turbine indicano oggetti, aree o fenomeni. Ali di drago è il disegno. Invisibilità, levitazione, paura, sonno e incubo descrivono stati, effetti o nomi di oggetti. Scambio mentale e disintegrazione qualificano pozione e dardo. Presagio, guida e messaggio conservano il significato comune.

Altri lettori controllati: `weaponStrikeView`, `thrownStrike`, `checkRollDegree`, `GlobalDiceDisplay` e `RollOutcome`, oltre alla spunta di Atletica di `situationalEffects`. Descrizioni e nomi passano per `src/data/index.ts`, `translations.ts` e il parser delle annotazioni. Percorsi delle note aggiunti in `MAPPA-APP.md`.

## Comandi eseguiti
### Correttivo
- `npm.cmd run generate:pf2e-data` ha confermato i dati invariati. Ogni esecuzione Vitest usa `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`, una alla volta.
- `src/i18n/`, `src/data/i18n/`, `weaponNotes`, `strikeOutcomeNotes`, `importCycles`, `heritageDescriptionsIt` e `formatDistance` con configurazione principale. 796 prove verdi su 56 file in 393,09 s.
- `--config vitest.isolated.config.ts src/data/i18n/index.test.ts` ha verificato il caricamento delle traduzioni da cache vuota. Due prove verdi in 29,38 s.
- Secondo giro su armi, inventario, dadi, registro e lettori collegati. 629 prove verdi su 24 file in 218,60 s. I test DOM disattivano intenzionalmente i dadi 3D. File Vitest selezionati con gli stessi parametri del giro principale, oltre alle due cartelle di traduzione già controllate.
  - `weaponFormulaRules.test.ts`, `bombOwnDamage.test.ts`, `damageDiceOwnRules.test.ts`, `weaponFlatModifiers.test.ts`, `runePersistent.test.ts`, `persistentStrikeRolls.test.ts`, `fixQaIIris.test.ts`, `fixQaI2Armi.test.ts`, `weaponDiceAnnotation.test.ts`, `grantedCritSpec.test.ts`, `bugRegistryAreas.test.ts`, `damageBreakdown.test.ts`, `equipmentRules.test.ts`, `itemBattleForms.test.ts`, `itemActivations.test.ts`, `itemSpells.spellhearts.test.ts`, `runeNameAgreementIt.test.ts`, `sanguinamentoPersistente.test.ts`, `GlobalDiceDisplay.notesLiveRegion.dom.test.tsx`, `WeaponsPanel.singleUseDamage.dom.test.tsx`, `WeaponsPanel.treRegole.dom.test.tsx`, `InvestToggle.test.tsx`, `situazioni.test.ts`, `calcola.test.ts`.
- Totale finale senza ripetizioni, 1.427 prove verdi su 81 file. TypeScript mirato con `types.mjs` nello scratchpad e opzioni da `tsconfig.json`, zero errori nei tre file TS.
- `npm.cmd run check:delegato -- --base 18681f337 --no-tsc --allow "src/utils/weaponStrikeNotes.ts,src/utils/weaponNotes.test.ts,src/data/i18n/equipmentDescriptionsIt.test.ts,src/data/i18n/equipment-combat.it.json,src/data/i18n/equipment.it.json,src/data/i18n/spells.it.json,docs/BUG-REGISTRO.md,docs/report/seguiti-l9-testi-codex.md"` verde. ESLint pulito sui tre file TS, fixture QA e due file di prove verdi. `NODE_OPTIONS` carica `fork.cjs` dallo scratchpad per imporre un fork e nessuna cache anche ai sottocomandi. Il controllo dei tipi mirato sostituisce il build globale. `git diff --check` verde.
- `test:guardie` non eseguito. Il brief esclude la PR e richiede verifiche mirate con un solo fork. Incluse tutte le prove delle due cartelle i18n, anche quella rossa in CI.

### Lotto iniziale
Vitest su `src/utils/weaponNotes.test.ts`, senza cache e con un solo fork. Primo gruppo 37 rossi, poi 2 rossi, infine 43 verdi (33,37 s).
Secondo gruppo 28 rossi, poi 70 verdi (67,50 s). Il danno persistente del Fucile del Draghetto è già gestito da weaponOwnRules e weaponOptionalModifiers. Restano da ricordare spargimento ed effetto a segno della sola attivazione.
Terzo gruppo 8 test rossi, poi 108 verdi con `strikeOutcomeNotes.test.ts` (54,91 s). Le tre prove di copertura hanno ridotto il residuo da 105 a 70, 35, 0.
- Dati e unità, prima delle correzioni 3 rossi e 21 verdi. Nel giro successivo 113 verdi (compresi i 9 di `importCycles.test.ts`) e un rosso per «affilate» nel testo del ventaglio. Dopo la correzione, 408 verdi su 15 file in 220,82 s.
- File di questo ultimo giro con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1` — `glossarioVietati.test.ts`, `weaponFormulaRules.test.ts`, `bombOwnDamage.test.ts`, `damageDiceOwnRules.test.ts`, `weaponFlatModifiers.test.ts`, `runePersistent.test.ts`, `persistentStrikeRolls.test.ts`, `fixQaIIris.test.ts`, `fixQaI2Armi.test.ts`, `weaponDiceAnnotation.test.ts`, `grantedCritSpec.test.ts`, `GlobalDiceDisplay.notesLiveRegion.dom.test.tsx`, `WeaponsPanel.singleUseDamage.dom.test.tsx`, `equipmentDescriptionsIt.test.ts`, `equipmentSpellNamesCase.test.ts`.
- Controllo TypeScript mirato tramite `types.mjs` nello scratchpad, con le opzioni del progetto. Zero diagnostiche sintattiche o semantiche sui sei file TypeScript modificati.
- Riscontro sulle 58 righe JSON cambiate rispetto a HEAD. Chiavi, riferimenti Foundry e valori di potenziamento invariati.
- `test:guardie` non eseguito. Nessuna PR prevista, controlli mirati del brief e un solo fork.
- `npm.cmd run check:delegato -- --base HEAD --no-tsc --allow …` verde sui 19 file indicati. ESLint senza problemi sui sei file TypeScript, fixture QA e tre file di test verdi. L'opzione esclude il build TypeScript globale, sostituito dal controllo mirato sopra. Tramite `NODE_OPTIONS`, la sonda `fork.cjs` imposta un solo fork e disabilita la cache per i sottocomandi Vitest dello script.
- `bugRegistryAreas.test.ts` verde, 2 prove in 15,23 s.
- `git diff --check` verde.

## Test visti rossi prima del fix
- Correttivo, `formeTestiIt` «nessuna forma vietata nel testo grezzo», `weaponNotes` gruppi A, B e C, `equipmentDescriptionsIt` fucili, giusarma, materiale e copertura. Dettaglio delle due riproduzioni in «Revisione del lotto».
- `weaponNotes.test.ts` A «Note nella finestra del Colpo», B «Fucili e bombe», C «Bombe e pistole a ragnatela» e controllo dell’elenco a ogni tranche. Il controllo aggiuntivo di doppioni e lingua era già verde sui testi presenti.
- `equipmentDescriptionsIt.test.ts` «il materiale segue le rune e la cifra anche con più rune e collegamenti» e «Andare in Copertura distingue la copertura standard da quella maggiore».
- `equipmentSpellNamesCase.test.ts` «distingue il nome del rituale o dell’incantesimo dalle parole comuni nello stesso testo».
- L9.5 verde sulla base, controllati `heritageDescriptionsIt.test.ts` e `formatDistance.test.ts`.

## Checklist
1. Sì, prove rosse indicate sopra.
2. Sì, note EN e IT, dati italiani confrontati con le fonti EN.
3. Sì, test sulle unità, chiavi e nomi italiani del Colpo.
4. Sì per il formato del loader. Le armi sono riconosciute dal loro ID Foundry, anche nella vista del Colpo. Gli slug nella tabella indicano i file di origine.
5. N.a., nessun effetto di livello.
6. Sì, nessuna nuova riga situazionale.
7. Sì, nessun campo nell’inventario o nel salvataggio.
8. Sì, percorso comune alle due schede. Vedi QA.
9. Sì, controllati `weaponOwnRules`, `weaponOptionalModifiers`, `runePersistent`, `strikeTraitToggles`. Nessun secondo tiro di danno. Per Flaying Knife va usato il d8 invece del d6 della runa, la nota ricorda la sostituzione manuale.
10. Sì, confronto con l’elenco iniziale delle 105 armi e conteggi dai dati.
11. Sì per i dubbi di regola. Player Core p. 292, il bersaglio prende lo spargimento anche sul fallimento, i vicini solo a segno salvo eccezioni specifiche. Guns & Gears Remastered pp. 107 e 162, prova semplice CD 5 per l’inceppamento e rischio a ogni attacco finché Insultato. Pp. 154–156 per i fucili e le pistole di bestia. Letta la descrizione completa di ogni variante, sotto le parafrasi come richiesto dal brief.
12. Sì, spunta spenta, accesa e rimossa, confronto fra successo e critico, sorgente localizzata, deduplica e prove delle attivazioni monouso. Corretti taglia di Boulder Seed e falso positivo del ventaglio.
13. Sì, inventario sotto con gruppo di prove per ogni oggetto.
14. Parziale, verificati i test dei percorsi modificati e i lettori dei danni. Esclusi gli omonimi di creature, privilegi, incantesimi e le verifiche di meccaniche indipendenti.
15. Sì, lettori indicati nel report.
16. Sì, controllo dei doppioni per arma e dei testi delle note. Nessuna modifica alle chiavi salvate.

## Da ricontrollare nel browser
### Correttivo
Sessione finta su 5196. `qa-codex/seguiti-l9-fix/browser.mjs` prepara in memoria `DCP2-druido-scorpione-L5.json` con le cinque armi già impugnate per il confronto, tre oggetti pronti e il Muro di Arbusti nel primo slot di 3° grado. Con argomento aggiuntivo `drake` il fucile resta fra gli oggetti pronti. Su telefono aprire Equipaggiamento da Altro. Ripetere a 1440 e 375 px in italiano e inglese.

1. In Armi (Colpi sul telefono) scegliere il primo attacco dell’arma, poi Attacco nella finestra dei dadi e CA 1. Per i risultati che richiedono un critico ripetere fino al successo critico. Chiudere la finestra dopo ogni tiro.
   - Fucile Ragno (Maggiore), al critico «danni persistenti da veleno» / «persistent poison damage».
   - Bomba di Colla (Maggiore), a segno «il bersaglio può Sfuggire (CD 37)» / «The target can Escape (DC 37)».
   - Erraticannone, «aggiungi 1d6 danni del secondo tipo» / «add 1d6 damage of the second type».
   - Fucile Drake (Fuoco), a segno «Se poggia al suolo, cade Prono» / «If on the ground, it falls Prone».
   - Piccolo Amore, al critico «Volteggiare, se sei Spring-Heeled Jack» / «Spring-Heeled Jack can Vault».
2. In Incantesimi (Magia sul telefono) aprire Muro di Arbusti e leggere la voce Intensificato (3°). Atteso «forniscono copertura standard» / «provide standard cover».
3. In Equipaggiamento, sezione Pronto, toccare il nome e chiudere ogni dettaglio prima del successivo.
   - Flagello di Slithermaw (Eroico), «fortificazione superiore +3 di grado alto» / «greater fortification high-grade elven chain».
   - Giusarma Sinuosa di Sorshen, «+4 di argentalba di grado alto» / «high-grade dawnsilver guisarme».
   - Proiettile a Bossolo Dorato (Maggiore), «copertura minore, standard o maggiore» / «greater, standard, or lesser cover».
   - Nella variante `drake`, Fucile Drake (Fuoco), «Colpo del Draghetto» / «Drake Shot» e «Se poggia al suolo, cade Prono» / «on the ground, it falls Prone».

### Lotto iniziale
Fixture `I7a-kholo-evaso-L8.json` con variante in memoria di `browser.mjs` e `gear.mjs` nello scratchpad `qa-codex/seguiti-l9`. Il kit aggiunge Erraticannon impugnato, Spellcutter, Elder Seed e Portable Animal Blind. Sessione finta su 5196 senza login. A 1440 e 375 px in IT ed EN. Sul telefono si accede a Equipaggiamento da Altro.
1. L9.1. Armi (Colpi sul telefono), Erraticannone, primo pulsante di attacco, Attacco nella finestra dei dadi, CA 10. Una sola nota «Tira 1d8 per il tipo di danno dell’arma» / «Roll 1d8 for the type of all weapon damage» con gli otto tipi in ordine.
2. L9.2. Equipaggiamento, aprire Tagliaincantesimi. Nel primo paragrafo «spada d'arme poderosa superiore +2 di adamantio».
3. L9.3. Equipaggiamento, aprire Seme Antico, scorrere fino a Purificazione. «sotto l'effetto della Costrizione» con il nome in corsivo.
4. L9.4. Equipaggiamento, aprire Tenda Animale Portatile. In fondo «benefici della copertura standard». In Azioni, Andare in Copertura, «copertura maggiore».
5. L9.5. Aprire Lignaggio, Kholo Formica. Sul telefono Altro → Creazione e livelli → Kholo Formica. Nella prima frase «alto circa 0,9 m» in IT e «about 3 feet tall» in EN.

### Risultati nel browser
Correttivo, 40 verifiche riuscite nelle quattro combinazioni IT/EN a 1440/375. In `qa-codex/seguiti-l9-fix/shots` ci sono 36 schermate del primo giro e le 4 della riprova del dettaglio del fucile. I quattro file `error-drake-*` sono del tentativo iniziale di aprirlo fra gli oggetti pronti mentre era impugnato. Riprova con il fucile pronto riuscita in tutte le combinazioni. Larghezza della pagina uguale al viewport, nessun errore JavaScript di pagina. In console richieste bloccate con le connessioni esterne disabilitate e avviso sul meta tag Apple. Server e browser chiusi.

Lotto iniziale

Verificati nelle quattro combinazioni la nota singola del Colpo, le descrizioni dei tre oggetti e la misura del lignaggio. Entrambi i riferimenti a Costrizione sono in corsivo. In inglese restano «+2 greater striking adamantine longsword», «Geas» e «standard cover». In `shots/` ci sono 20 catture valide, con prefissi `colpo`, `lama`, `seme`, `tenda` e `kholo`. I due file `error-*-375.png` provengono dal primo tentativo sul telefono con il selettore della vecchia scheda. Ritestato con `.phone-dock` e `.phone-links`. Cache Vite nello scratchpad e configurazione caricata con `runner`. Nessun errore JavaScript di pagina. In console, richieste esterne bloccate dalla sonda e avviso sul meta tag Apple obsoleto.

## Non verificato
Nel correttivo sono stati provati nel browser i dieci casi elencati. Per le altre varianti valgono le verifiche automatiche. Non provati effetti di libreria attivati manualmente, armi clonate o personalizzate. Il correttivo riguarda i testi e non introduce automazioni. Nessun `tsc -b` globale né nuova esecuzione della CI.

Nel lotto iniziale un esempio per voce nel browser. Le altre armi, le altre descrizioni e il testo di Andare in Copertura sono stati controllati sui dati o nei test. Nessun controllo completo di CI, build, suite generale, audit o impiego del cloud. I promemoria sul bersaglio o sul contesto restano manuali.

## Decisioni richieste
Nessuna. Il coordinatore può rimuovere i seguiti sopra da `seguiti-in-attesa.md`, lasciato intatto.

## Candidato strumento
Controllare l’ordine dei materiali anche dopo la risoluzione dei collegamenti alle rune. La scansione del solo testo grezzo può fermarsi prima di un @UUID.

## Armi e prove
File sorgente `src/data/pf2e/equipment/<slug>.json`. A, B e C sono i gruppi di `weaponNotes.test.ts` descritti sopra.

| Arma | Slug | Promemoria dal testo | Prova |
|---|---|---|---|
| Black Scorpion Stingmace | `black-scorpion-stingmace` | Critico, esposizione al veleno e TS su Tempra CD 36 | A |
| Bloodletting Kukri | `bloodletting-kukri` | Critico senza sanguinamento preesistente, PF temporanei per 1 minuto | A |
| Boastful Hunter | `boastful-hunter` | Solo Insultato, rischio di inceppamento a ogni attacco | A |
| Cane of the Maelstrom | `cane-of-the-maelstrom` | Creatura colpita, Ondata Deformante | A |
| Dazzling Shortbow | `dazzling-shortbow` | Critico a distanza, Tempra CD 19 o Abbagliato | A |
| Erraticannon | `erraticannon` | A ogni attacco, due tipi tirati separatamente | A |
| Fearcutter | `fearcutter` | Critico contro sacrilego, Spaventato 1 | A |
| Flaying Knife | `flaying-knife` | Sanguinamento da Ferimento con dado diverso e penalità contro le malattie | A |
| Gluttonous Spear | `gluttonous-spear` | Critico, Indebolito e PF temporanei | A |
| Golden Blade of Mzali | `golden-blade-of-mzali` | Una prova semplice rimuove entrambi i persistenti | A |
| Holy Water | `holy-water` | Danni solo alle creature sacrileghe | A |
| Hyldarf's Fang | `hyldarfs-fang` | Il fuoco ignora la resistenza anche per veleno e persistente | A |
| Jistkan Colossus Crusher | `jistkan-colossus-crusher` | Critico contro costrutti, Tempra CD 35 | A |
| Kithrender | `kithrender` | Danni mentali agli altri nemici alleati, legami speciali | A |
| Little Love | `little-love` | Critico, salto gratuito ogni 10 minuti | A |
| Serpent Dagger | `serpent-dagger` | Critico, veleno e Tempra CD 19 | A |
| Shard of Self-Destruction | `shard-of-self-destruction` | Critico, sanguinamento proprio e rischio di malattia | A |
| Unholy Water | `unholy-water` | Danni solo alle creature sacre | A |
| Blasting Stone (Greater) | `blasting-stone-greater` | Esplosione, Tempra contro sordità | A |
| Blasting Stone (Lesser) | `blasting-stone-lesser` | Esplosione, Tempra contro sordità | A |
| Blasting Stone (Major) | `blasting-stone-major` | Esplosione, Tempra contro sordità | A |
| Blasting Stone (Moderate) | `blasting-stone-moderate` | Esplosione, Tempra contro sordità | A |
| Bottled Lightning (Greater) | `bottled-lightning-greater` | A segno, Impreparato fino all’inizio del prossimo turno dell’attaccante | A |
| Bottled Lightning (Lesser) | `bottled-lightning-lesser` | A segno, Impreparato fino all’inizio del prossimo turno dell’attaccante | A |
| Bottled Lightning (Major) | `bottled-lightning-major` | A segno, Impreparato fino all’inizio del prossimo turno dell’attaccante | A |
| Bottled Lightning (Moderate) | `bottled-lightning-moderate` | A segno, Impreparato fino all’inizio del prossimo turno dell’attaccante | A |
| Boulder Seed | `boulder-seed` | Masso, spinta per taglia, terreno e caduta sul critico | A |
| Boulder Seed (Greater) | `boulder-seed-greater` | Masso, spinta per taglia, terreno e caduta sul critico | A |
| Carver-cutter | `carver-cutter` | Solo Abbattere, Maldestro 1 per 1 minuto | A |
| Carver-cutter (Greater) | `carver-cutter-greater` | Solo Abbattere, Maldestro 1 per 1 minuto | A |
| Carver-cutter (Major) | `carver-cutter-major` | Solo Abbattere, Maldestro 1 per 1 minuto | A |
| Carver-cutter (True) | `carver-cutter-true` | Solo Abbattere, Maldestro 1 per 1 minuto | A |
| Crystal Shards (Greater) | `crystal-shards-greater` | Velocità ridotta mentre sanguina, Interagire per ridurre la CD | A |
| Crystal Shards (Major) | `crystal-shards-major` | Velocità ridotta mentre sanguina, Interagire per ridurre la CD | A |
| Crystal Shards (Moderate) | `crystal-shards-moderate` | Velocità ridotta mentre sanguina, Interagire per ridurre la CD | A |
| Drake Rifle (Acid) | `drake-rifle-acid` | Solo Colpo del Draghetto, spargimento e conseguenza per elemento | B |
| Drake Rifle (Cold) | `drake-rifle-cold` | Solo Colpo del Draghetto, spargimento e conseguenza per elemento | B |
| Drake Rifle (Electricity) | `drake-rifle-electricity` | Solo Colpo del Draghetto, spargimento e conseguenza per elemento | B |
| Drake Rifle (Fire) | `drake-rifle-fire` | Solo Colpo del Draghetto, spargimento e conseguenza per elemento | B |
| Drake Rifle (Poison) | `drake-rifle-poison` | Solo Colpo del Draghetto, spargimento e conseguenza per elemento | B |
| Dread Ampoule (Greater) | `dread-ampoule-greater` | Spaventato 1 o 2 in base all’esito | B |
| Dread Ampoule (Lesser) | `dread-ampoule-lesser` | Spaventato 1 o 2 in base all’esito | B |
| Dread Ampoule (Major) | `dread-ampoule-major` | Spaventato 1 o 2 in base all’esito | B |
| Dread Ampoule (Moderate) | `dread-ampoule-moderate` | Spaventato 1 o 2 in base all’esito | B |
| Dwarven Daisy (Lesser) | `dwarven-daisy-lesser` | A segno, Tempra contro Abbagliato | B |
| Dwarven Daisy (Moderate) | `dwarven-daisy-moderate` | A segno, Tempra contro Abbagliato | B |
| Frost Vial (Greater) | `frost-vial-greater` | Penalità di status alle Velocità fino alla fine del prossimo turno del bersaglio | B |
| Frost Vial (Lesser) | `frost-vial-lesser` | Penalità di status alle Velocità fino alla fine del prossimo turno del bersaglio | B |
| Frost Vial (Major) | `frost-vial-major` | Penalità di status alle Velocità fino alla fine del prossimo turno del bersaglio | B |
| Frost Vial (Moderate) | `frost-vial-moderate` | Penalità di status alle Velocità fino alla fine del prossimo turno del bersaglio | B |
| Ghost Charge (Greater) | `ghost-charge-greater` | Indebolito se il bersaglio principale subisce danni | B |
| Ghost Charge (Lesser) | `ghost-charge-lesser` | Indebolito se il bersaglio principale subisce danni | B |
| Ghost Charge (Major) | `ghost-charge-major` | Indebolito se il bersaglio principale subisce danni | B |
| Ghost Charge (Moderate) | `ghost-charge-moderate` | Indebolito se il bersaglio principale subisce danni | B |
| Glue Bomb (Greater) | `glue-bomb-greater` | Effetto fuori dall’acqua, critico e rimozione | B |
| Glue Bomb (Lesser) | `glue-bomb-lesser` | Effetto fuori dall’acqua, critico e rimozione | B |
| Glue Bomb (Major) | `glue-bomb-major` | Effetto fuori dall’acqua, critico e rimozione | B |
| Glue Bomb (Moderate) | `glue-bomb-moderate` | Effetto fuori dall’acqua, critico e rimozione | B |
| Goo Grenade (Greater) | `goo-grenade-greater` | Penalità di circostanza e rimozione anche del persistente | B |
| Goo Grenade (Lesser) | `goo-grenade-lesser` | Penalità di circostanza e rimozione anche del persistente | B |
| Goo Grenade (Major) | `goo-grenade-major` | Penalità di circostanza e rimozione anche del persistente | B |
| Goo Grenade (Moderate) | `goo-grenade-moderate` | Penalità di circostanza e rimozione anche del persistente | B |
| Mud Bomb (Greater) | `mud-bomb-greater` | Abbagliato solo sul critico | B |
| Mud Bomb (Lesser) | `mud-bomb-lesser` | Abbagliato solo sul critico | B |
| Mud Bomb (Major) | `mud-bomb-major` | Abbagliato solo sul critico | B |
| Mud Bomb (Moderate) | `mud-bomb-moderate` | Abbagliato solo sul critico | B |
| Necrotic Bomb (Greater) | `necrotic-bomb-greater` | Danni solo ai viventi, Nauseato sul critico | B |
| Necrotic Bomb (Lesser) | `necrotic-bomb-lesser` | Danni solo ai viventi, Nauseato sul critico | B |
| Necrotic Bomb (Major) | `necrotic-bomb-major` | Danni solo ai viventi, Nauseato sul critico | B |
| Necrotic Bomb (Moderate) | `necrotic-bomb-moderate` | Danni solo ai viventi, Nauseato sul critico | B |
| Peshpine Grenade (Greater) | `peshpine-grenade-greater` | Sbigottito fino alla fine del prossimo turno del bersaglio | C |
| Peshpine Grenade (Lesser) | `peshpine-grenade-lesser` | Sbigottito fino alla fine del prossimo turno del bersaglio | C |
| Peshpine Grenade (Major) | `peshpine-grenade-major` | Sbigottito fino alla fine del prossimo turno del bersaglio | C |
| Peshpine Grenade (Moderate) | `peshpine-grenade-moderate` | Sbigottito fino alla fine del prossimo turno del bersaglio | C |
| Pressure Bomb (Greater) | `pressure-bomb-greater` | Spinta secondo taglia e caduta sul critico | C |
| Pressure Bomb (Lesser) | `pressure-bomb-lesser` | Spinta secondo taglia e caduta sul critico | C |
| Pressure Bomb (Major) | `pressure-bomb-major` | Spinta secondo taglia e caduta sul critico | C |
| Pressure Bomb (Moderate) | `pressure-bomb-moderate` | Spinta secondo taglia e caduta sul critico | C |
| Redpitch Bomb (Greater) | `redpitch-bomb-greater` | Maldestro solo sul critico | C |
| Redpitch Bomb (Lesser) | `redpitch-bomb-lesser` | Maldestro solo sul critico | C |
| Redpitch Bomb (Major) | `redpitch-bomb-major` | Maldestro solo sul critico | C |
| Redpitch Bomb (Moderate) | `redpitch-bomb-moderate` | Maldestro solo sul critico | C |
| Skunk Bomb (Greater) | `skunk-bomb-greater` | Tempra per chi è colpito o nell’area, esiti diversi | C |
| Skunk Bomb (Lesser) | `skunk-bomb-lesser` | Tempra per chi è colpito o nell’area, esiti diversi | C |
| Skunk Bomb (Major) | `skunk-bomb-major` | Tempra per chi è colpito o nell’area, esiti diversi | C |
| Skunk Bomb (Moderate) | `skunk-bomb-moderate` | Tempra per chi è colpito o nell’area, esiti diversi | C |
| Spider Gun | `spider-gun` | Veleno persistente sul critico al posto della specializzazione | C |
| Spider Gun (Greater) | `spider-gun-greater` | Veleno persistente sul critico al posto della specializzazione | C |
| Spider Gun (Major) | `spider-gun-major` | Veleno persistente sul critico al posto della specializzazione | C |
| Sulfur Bomb (Greater) | `sulfur-bomb-greater` | Penalità o Nauseato secondo esito, immunità per 1 minuto | C |
| Sulfur Bomb (Lesser) | `sulfur-bomb-lesser` | Penalità o Nauseato secondo esito, immunità per 1 minuto | C |
| Sulfur Bomb (Major) | `sulfur-bomb-major` | Penalità o Nauseato secondo esito, immunità per 1 minuto | C |
| Sulfur Bomb (Moderate) | `sulfur-bomb-moderate` | Penalità o Nauseato secondo esito, immunità per 1 minuto | C |
| Tallow Bomb (Greater) | `tallow-bomb-greater` | Critico su vivente, minimo Nauseato 1 finché brucia | C |
| Tallow Bomb (Lesser) | `tallow-bomb-lesser` | Critico su vivente, minimo Nauseato 1 finché brucia | C |
| Tallow Bomb (Major) | `tallow-bomb-major` | Critico su vivente, minimo Nauseato 1 finché brucia | C |
| Tallow Bomb (Moderate) | `tallow-bomb-moderate` | Critico su vivente, minimo Nauseato 1 finché brucia | C |
| Vexing Vapor (Greater) | `vexing-vapor-greater` | Prova semplice prima di concentrarsi, durata diversa sul critico | C |
| Vexing Vapor (Lesser) | `vexing-vapor-lesser` | Prova semplice prima di concentrarsi, durata diversa sul critico | C |
| Vexing Vapor (Major) | `vexing-vapor-major` | Prova semplice prima di concentrarsi, durata diversa sul critico | C |
| Vexing Vapor (Moderate) | `vexing-vapor-moderate` | Prova semplice prima di concentrarsi, durata diversa sul critico | C |
| Water Bomb (Greater) | `water-bomb-greater` | Prova immediata contro acido o fuoco, spegnimento secondo versione | C |
| Water Bomb (Lesser) | `water-bomb-lesser` | Prova immediata contro acido o fuoco, spegnimento secondo versione | C |
| Water Bomb (Major) | `water-bomb-major` | Prova immediata contro acido o fuoco, spegnimento secondo versione | C |
| Water Bomb (Moderate) | `water-bomb-moderate` | Prova immediata contro acido o fuoco, spegnimento secondo versione | C |
