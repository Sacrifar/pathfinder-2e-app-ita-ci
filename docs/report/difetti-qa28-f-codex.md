# QA 28 F — secondo ricontrollo

## Esito
Correzioni B1287–B1296 nel worktree `claude/codex-qa28-f`, base `d5d1830b7`. Nessun commit, push o PR. L’ingresso in ritardo al tavolo resta fuori dal lotto.

## File e comportamento

- B1287. `customEditorFocus.ts` confronta il controllo a fuoco visibile con il bordo superiore dell’area scorrevole e con il bordo reale della barra, più 5 px per il contorno e gli arrotondamenti. `CustomPackModal`, `CustomGearModal` e `CustomBuffModal` lo applicano al proprio contenitore. Per clic e tocchi si veda il correttivo F2 in fondo.
- B1288. `CustomBuffModal.tsx` mostra il primo problema nella barra. Prima il nome assente o di soli spazi, poi la mancanza di effetti, poi l’eventuale errore del validatore. Nuova chiave `customBuffUi.needName` in `en.ts` e `it.ts`.
- B1289–B1292, B1295–B1296. Regole di presentazione elencate sotto, senza cambi ai dati, ai calcoli o ai tiri.
- B1293. `SessionQueue.tsx` raggruppa i messaggi a sinistra della chiusura. Sul telefono un ResizeObserver tiene aggiornato lo spazio per il Menu. Chiusura, durata, ricezione e cambio del personaggio seguono il flusso esistente.
- B1294. `ActionsPanel.tsx` applica costo e ricerca prima di calcolare la lista Classe usata sia per il numero sia per le righe. Nel giro Tutti → 1 → 2 → Reazione → Tutti, numero e righe sono 2 → 0 → 0 → 2 → 2.

Altri lettori controllati: editor da Home e Menu, `CustomGearSection`, `EquipmentBrowser`, `WeaponsPanel`, `BuffBrowser`, `DesktopCharacterLayout`, `sheetPanels`, schede telefono e `SessionQueueGate`. La stampa continua a leggere l’elenco non filtrato di `getCharacterActions`. Il componente dei dadi, il pannello Tesoro e `CraftingPanel` conservano i loro comandi.

## Test visti rossi prima del fix
`rosso.log` nello scratchpad `qa-codex/fix28f` contiene 10 rossi e 39 verdi sulla base.

- `qa28Modals.dom.test.tsx` › Editor, il fuoco sotto la barra risale anche se la spiegazione occupa più righe (B1287). Bonus personale, la barra spiega Salva disabilitato e si aggiorna con nome ed effetti (B1288). Azioni, il numero su Classe segue costo e ricerca anche prima di aprire la categoria (B1294).
- `layoutQaFix.css.test.ts` › QA 28 F, spazi per testo e comandi. Titolo del formulario (B1289), contorno (B1290), cronologia (B1291), pulsanti del Tesoro (B1292), dono (B1293), larghezza descrizioni (B1295), distanza del valore (B1296).

## Misure CSS
Letto `docs/CSS-MAPPA.md`, inclusa la lista finale. Chromium a 1440 × 900 e 375 × 812, italiano e inglese. Anche 1920 × 900 per i dadi.

Le misure sono in px, larghezza × altezza arrotondate, IT. In `qa-codex/fix28f` ci sono scatti, log e sonde. `a` e `b` indicano 1440 IT ed EN, `c` e `d` 375 IT ed EN, `m` e `n` 1920 IT ed EN. `prima` è la base per pacchetto, azioni, dadi e dono, `prima2` per bonus, `prima3` per formulario e contorni, `prima4` per distanze nel Tesoro. `dopo` è il confronto. I primi tentativi con il pulsante sbagliato del bonus o senza membri connessi nel Tesoro sono conservati come diagnostica.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| Arma, area scorrevole | 858×756 | 858×756 | 375×671 | 375×671 |
| Tratti dopo digitazione | 826×44 | 826×44 | 343×47 a y 691 | 343×47 a y 671 |
| Barra arma con motivo | 858×48 | 858×48 | 375×89 da y 723 | 375×89 da y 723 |
| Barra bonus senza nome | 858×48 | 858×48 | 375×61 | 375×89 |
| Titolo con caratteri di sistema | 143×30 | 143×30 | 143×30 | 143×30 |
| Aggiungi formula | 171×40 | 171×40 | 171×44 | 155×44 |
| Formula a fuoco | 726×202 | 726×202 | 343×370 | 343×370 |
| Cronologia | 796×32 | 796×150 | 355×150 | 355×150 |
| Pannello dadi | 800×828 | 800×828 | 359×796 | 359×796 |
| Dai le monete | 141×45 | 141×45 | 141×45 | 141×45 |
| Dai oggetto | 127×45 | 127×45 | 127×45 | 127×45 |
| Avviso dono | 1416×92 | 1096×68 | 351×116 | 375×64 |
| Filtro Classe | 76×34 | 76×34 | 93×44 | 93×44 |
| Due descrizioni capacità, ciascuna | 174×62 | 808×62 | 185×68 | 325×68 |
| Riga ATTACCO, Pugno | 134×21 | 142×21 | 146×21 | 146×21 |

- `index.css` definisce già il contorno comune. Il margine di scorrimento è di 5 px, il tratto resta di 2 px con distanza di 2 px. `pixel.mjs` legge il PNG a riposo e con Tab, esclude 12 px agli angoli e cerca il colore del contorno lungo ogni lato. In `contorni.json` il lato inferiore passa dallo 0% al 100% in tutti e sei i confronti. Gli altri tre restano al 100%. Contrasto mediano minimo con i pixel adiacenti 11,76:1. Il margine misurato sotto la formula è 4–4,5 px, sotto Dai le monete 5,11 px.
- `mobile-character-sheet.css` contiene già i margini di B1282. Il titolo mantiene la sua larghezza e il pulsante cede spazio interno. Il pannello parte da x 11, il titolo da 23, il bordo destro del pulsante resta 12 px dentro il pannello. Google Fonts non caricati nella sandbox. La richiesta di accesso esterno non è stata approvata. Con caratteri di sistema il titolo entrava già. La sonda `largo` riproduce l’ingombro di 157 px con spaziatura e base del pulsante calibrate solo nel browser. Prima 156×60, dopo 157×30.
- `components.css` contiene il riquadro 3D, la cronologia e il pulsante del dono. Lo spazio si recupera dalla zona 3D. `gm-item-library.css` contiene i fieldset del Tesoro. A importo vuoto le distanze dai campi precedenti passano da 0 a 8 px per entrambe le consegne.
- `custom-pet-editor.css` allinea le etichette delle descrizioni alla griglia dello stesso blocco. `desktop.css` porta la distanza minima di ATTACCO da 0 a 8 px, già presenti sul telefono.
- Tab e Maiusc+Tab, 16 percorsi per combinazione, inclusi i quattro tipi di compagni e il bonus. Su 872 passaggi per combinazione prima risultavano parzialmente o totalmente nascosti 56, 55, 130 e 112 controlli rispettivamente in a, b, c e d, con ripetizioni. Dopo, zero su 3488 passaggi.
- Nel ricontrollo `finale-extra` a 375 IT ed EN ho inserito nel DOM della barra il messaggio lungo di conflitto, poi sono tornato al modulo valido compilando Nome. Nessuna sovrapposizione sia con barra da 130 px sia con barra da 61 px, 35 passaggi per stato e lingua.
- Gli scatti definitivi del dono sono `finale-coin`. A 1440 il Menu termina a x 320 e il dono parte a x 332. Testo e × sono centrati a y 790. A 375 il Menu misura 320×748, l’avviso occupa i 64 px sottostanti. Un clic sulla × chiude solo il dono e il Menu torna a 320×812. Stesse misure in EN.
- Dadi, scatti del giro F `stabile-dadi` dopo la comparsa del campo CA. La prima correzione lasciava 30 px di «Cancella tutti i tiri» sotto il bordo a tiro concluso (`finale-dadi`). Ridotti anche gli spazi verticali dei blocchi sul desktop con cronologia. A 1440 e 1920 IT ed EN, a CA vuota e con CA 1 (successo critico), titolo fra y 677 e 693,5, seconda riga intera fino a y 805,5, cronologia fino a y 815, pulsante finale fino a y 862 e pannello fino a y 864. Area 3D da 796×450 a 796×218 col tiro normale e 796×132 col critico. La revisione ha rilevato che il ridimensionamento cancellava i dadi. Misure aggiornate nel giro F2 in fondo.

## Da ricontrollare nel browser

Ripetere in IT ed EN a 1440 × 900 e 375 × 812. Usare `Q29-ladro-rissoso-L5` salvo diversa indicazione. Le sonde lavorano su Chromium, Vite 5196 e `scripts/qa/sessione-finta.mjs`, senza accesso a servizi reali.

1. Menu → Pacchetto personalizzato → + Arma personalizzata. Partire da Nome, premere Tab fino a Tratti, scrivere Agile. A 375 IT il campo finisce a y 718 e la barra parte da y 723. Andare fino ad Annulla e tornare con Maiusc+Tab. Ripetere per armatura, scudo, Talenti, Lignaggi, Speciali, Background, Incantesimi, Compagni (quattro tipi), Stirpi, Classi e Materiali.
2. Stato sul telefono, +Bonus sul desktop → Libreria → Nuovo → Aggiungi effetto. Con nome vuoto leggere «Dai un nome al bonus.» o «Give the buff a name.». Inserendo Prova il messaggio sparisce e Salva si abilita. Senza effetti e con nome compare «Aggiungi almeno un effetto.».
3. Creazione, sul telefono Altro → Equipaggiamento → Creazione. «Formulario» su una riga con 12 px ai lati. Per il contorno usare Q29 con Creazione Alchemica al 2° livello (sonda `craft` del kit con `addFeat`). Aprire lo slot 1, scorrere fino a portare la nona formula al bordo e raggiungerla con Tab. Quattro lati dorati.
4. Attacchi → Pugno → dadi, premere Attacco quattro volte. Controllare anche a 1920 × 900. A 1440 e 1920 il titolo e le prime due righe entrano nella cronologia e restano disponibili i comandi del tiro. Sul telefono scorrere la finestra fino alla cronologia.
5. Sessione GM finta con tre membri connessi → Pannello GM → Tesoro. Controllare gli 8 px sopra entrambi i pulsanti a importo vuoto. Inserire 3 mp, lasciare selezionati i tre giocatori, portare Dai le monete al bordo e raggiungerlo con Tab a 1440. Attesi 3 mp a testa, 9 mp totali e quattro lati dorati. Non inviare.
6. Giocatore della sessione finta, Q29, dono di 250 mr predisposto dalla sonda `coin`. Aprire il Menu prima degli 8 secondi. Leggere «Monete ricevute» con 2 mo e 5 ma. Premere ×. L’avviso si chiude lasciando il Menu aperto.
7. `O3S3-guerriero-rune-armatura-scudo-L8` → Azioni → Filtri sul telefono → Classe → 1 Azione. Classe (0), nessuna azione. Con Reazione, Classe (2), Colpo Reattivo e Parare con lo Scudo.
8. Pacchetto → Compagni → Nuovo → + Azione avanzata. Entrambe le descrizioni si allineano alla griglia. Nella scheda, Attacchi → Pugno. Tra ATTACCO e +13/+9/+5 ci sono 8 px.

## Comandi eseguiti

- `serve.mjs` e `measure.mjs` nello scratchpad con Playwright, `pixel.mjs` per i PNG e `summary.mjs` per le misure. I risultati numerici sono in `contorni.json` e `report.txt`.
- `vitest run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con limite di tempo. Prima prova sui due file modificati, 10 rossi. Nella prima ripetizione 48 verdi e un rosso perché l’autofocus di happy-dom sul campo di altezza zero spostava lo scroll simulato di −5 px. Esclusi gli elementi senza altezza, senza cambiare l’atteso.
- `area.log` verde, 131 file e 2689 prove in 537 s, comprese le 33 suite `CharacterSheetPage.*`, `importCycles.test.ts` (9/9) e i due file con i dieci nuovi test (49/49). `isolati.log` verde, 12 prove in 20 s nei due file `App.gameDataGate` e `gameDataModuleScan` con `--config vitest.isolated.config.ts`.
- `importatori.log` verde, altri 398 file in 213 s, 6629 prove superate e una saltata in `classFeatureDescriptionsIt.test.ts`. Elenchi dei tre gruppi in `files.json`. Escluse le certificazioni e gli audit estesi.
- `tsc -p <scratchpad>/fix28f/tsconfig.json --pretty false` verde in 12 s sui dieci file TS e TSX, con opzioni ereditate dal progetto, dichiarazioni e test del manifest. ESLint sui medesimi dieci file verde in 4 s. `git diff --check` pulito.
- `check:delegato -- --base d5d1830b7 --no-tsc --allow …` verde in 118 s sui 19 file elencati in `chiusura.log`, comprese le fixture QA e i 7 file di test associati. TypeScript eseguito separatamente come sopra.
- Solo per i due comandi aggregati ho impostato `NODE_OPTIONS=--require=<scratchpad>/qa-codex/fix28f/vitest-flags.cjs` per applicare a Vitest anche nei sottoprocessi `--no-cache`, da 1 a 2 fork e 900 s di limite per gruppo. Nessuna modifica alla selezione dei test.
- `npm run test:guardie` verde in 532 s (544 s compresa la preparazione), 116 file, 6313 prove superate e 35 saltate. Gruppo principale 6103 verdi e 32 saltate in `qaFixtures.test.ts`, audit 195 verdi e 3 saltate in `testoIt.audit.test.ts`, isolati 15 verdi. Dettagli in `guardie.log`.
- Vite e Chromium chiusi, verificati i PID. A fine prove nessun processo del lotto rimasto e nessun servizio in ascolto sulla porta 5196.

## Checklist

1. Sì, dieci test rossi sulla base, uno per ciascun punto.
2. Sì, messaggi in entrambe le lingue, provati in schermata.
3. Sì, nessuna nuova chiave, unità o etichetta grezza visibile.
4. Non applicabile, nessun rilevatore di talenti.
5. Non applicabile, nessuna soglia di livello.
6. Non applicabile, nessun comando situazionale.
7. Non applicabile, nessuna modifica alle copie salvate.
8. Sì, entrambe le interfacce alle due larghezze e nelle due lingue.
9. Non applicabile, nessun effetto applicato ai calcoli.
10. Sì, misure dai log e percorsi indicati.
11. Non applicabile, nessuna regola di gioco modificata.
12. Sì, cambio e ripristino filtri, Tab inverso, nome vuoto e compilato, chiusura dell’avviso. Nel primo giro mobile restavano 48 px vuoti sopra il dono. Aggiunta la misura dell’altezza.
13. Non applicabile, nessuna estensione a oggetti.
14. Sì, controlli d’area e importatori elencati sopra.
15. Sì, lettori elencati nella sezione File e comportamento.
16. Sì, una sola lista dei risultati per il conteggio e le righe, chiavi dei doni invariate, messaggio per effetti mancanti spostato nella barra.

## Non verificato

Nessun telefono fisico, tastiera virtuale, Safari, login, Firestore, CI, suite completa, build o `tsc -b` completo. Il controllo della larghezza originale del titolo con i caratteri remoti resta da ripetere dove sono disponibili.

## Decisioni richieste

Nessuna. Per l’ingresso in ritardo si veda il successivo giro G.

## Candidato strumento

Nel giro di tastiera confrontare il rettangolo del controllo con tutti i bordi visibili, inclusi quelli delle barre fisse, e misurare anche il tratto esterno nei PNG.

## QA 28 G — Ingresso in ritardo (B1297)

Sul ramo `claude/codex-qa28-f`, dopo `4991c159e`, senza commit, push o PR. Decisione del 27/12/2026. I comandi sono «Entra nella sessione» e «Join session», perciò `gm.sessionJoined` in `it.ts` e `en.ts` usa «Sei entrato nella sessione.» e «You joined the session.».

`MainMenu` e `GMSessionPage` controllano la presenza della schermata anche se riaperta. `gmSession.completeEntry` prepara la conferma solo per l’ingresso del giocatore ancora valido, anche dopo la scadenza del modulo. L’avviso resta in memoria nella scheda che ha chiesto l’ingresso fino al primo ritiro da `SessionQueue`, che può caricarsi dopo l’attivazione. Nessuna nuova scrittura sul server o nello storage. La × chiude il riquadro comune. Dono e ingresso scadono separatamente dopo 8 secondi.

Altri lettori controllati: `SessionQueueGate`, `SessionSheetSwitch`, `SessionLink`, `SessionRemovedNotice`, `GMSessionManager`, ascolti dell’account e dello storage in `gmSession`. Aggiornati la mappa §2.10 e il servizio finto di `SessionQueue.gameData.test.tsx`.

### Test visti rossi prima del fix

`GMSessionPage.tavolo.dom.test.tsx` › QA28 G. In `rosso2.log` le 14 sequenze sulla base falliscono tutte sulla conferma assente. I divieti passavano già da soli, quindi le prove abbinano il caso negativo a un ingresso valido. Il primo tentativo (`rosso.log`) usava anche «Personaggi», disponibile nel Menu solo sul telefono, poi sostituito da «Torna alla home». Il primo verde è in `verde.log`. Nel giro di critica il ritorno su /join prima della risposta ha prodotto un doppione (`ritorno.log`, 1 rosso e 14 verdi). La verifica della schermata ora riconosce anche l’istanza riaperta.

Nel secondo giro, `critica.log` ha registrato tre rossi. Digitando un altro codice nell’altro modulo e tornando alla home si riceveva ancora la conferma precedente, sia dal Menu a /join sia in direzione opposta. Il modulo nuovo non aveva l’errore che prima serviva per annullare la richiesta. Ora l’azione esplicita di cambiare scelta chiama `cancelPendingEntry` in entrambi i moduli. La sola navigazione mantiene la richiesta. Il terzo rosso è `layoutQaFix.css.test.ts` › QA28 G sulla home del telefono. In `conferme.log` passano tutti i 17 casi DOM e la prova CSS.

### Misure CSS

Letto `docs/CSS-MAPPA.md`, compresa la lista finale. `components.css` contiene già il riquadro condiviso e i pulsanti della home. Le regole nuove valgono durante l’avviso di ingresso. Sul telefono lo spazio riservato segue l’altezza misurata del riquadro e si riducono le distanze fra i pulsanti. Nel primo giro (`dopo`) il bordo superiore dell’avviso era a y 668 e nascondeva parte dell’ultimo pulsante. Nel giro `finale` i pulsanti sono tutti visibili.

| Elemento, px | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| Home, ingresso | assente | 1416×68 | assente | 351×68 |
| Menu aperto, dono a cui si aggiunge l’ingresso | 1096×68 | 1096×72 | 375×64 | 375×88 |
| Menu con avvisi | 320×900 | 320×900 | 320×748 | 320×724 |
| Chiusura | 44×44 | 44×44 | 44×44 | 44×44 |

Sulla home la conferma resta 11 px sopra il pulsante della lingua. Distanza dal pulsante del pacchetto in IT ed EN, rispettivamente 93,8 e 136,3 px a 1440, 27,5 e 10 px a 375. Col Menu aperto gli avvisi iniziano a x 332 sul desktop, a y 724 sul telefono. A 375 EN alla scadenza dell’ingresso resta solo il dono e il Menu recupera 24 px. La × riporta il Menu a 320×812 senza chiuderlo.

### Da ricontrollare nel browser

Provato in Chromium a 1440×900 e 375×812, IT ed EN. `qa-codex/fix28g` contiene `serve.mjs`, `probe.mjs`, scatti `prima`, `dopo` e `finale` e misure in `finale-browser.log`. Vite 5196 usa `firestoreFintoTestUtils` al posto dei servizi Firebase, con `gmSession` dell’app. Nessun login reale.

1. `Q29-ladro-rissoso-L5` → Menu → codice ABCD1234 → Collegati a sessione. Con la scrittura sospesa dalla sonda, premere Torna alla home. Sbloccare la scrittura. Attesa una sola conferma localizzata.
2. Tornare alla scheda prima degli 8 secondi e aprire il Menu. La sonda consegna 250 mr. Leggere sia la conferma sia «Monete ricevute» con 2 mo e 5 ma. Premere × oppure attendere la prima scadenza. Il Menu resta aperto.

### Comandi eseguiti

- `vitest run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, in serie con limite per processo. `area.log` 162 file, 2500 prove verdi in 656 s, comprese le 33 suite CharacterSheetPage e le 263 prove del tavolo prima degli ultimi due casi incrociati. `isolati.log` 8 file mirati, 107 verdi in 82 s. La configurazione normale esclude l’emulatore.
- Dopo gli ultimi ritocchi `conferme.log` 18 verdi in 52 s e `complementi.log` 13 file, 275 verdi in 69 s, inclusi doni, caricamento della coda e `importCycles.test.ts` (9/9).
- `tsc -p <scratchpad>/fix28g/tsconfig.json --pretty false` sui nove file TS/TSX, con opzioni del progetto, dichiarazioni e prova del manifest, verde in 7 s. ESLint sugli stessi file verde in 5 s.

- `lingue.log` 389 file, 7130 verdi e una prova saltata in `classFeatureDescriptionsIt.test.ts` in 259 s. `importatori.log` 92 file, 1725 verdi in 122 s. `files.json` elenca i gruppi e gli importatori. Le ripetizioni dei file fra i vari controlli non vanno sommate come prove distinte.
- `npm run check:delegato -- --base 4991c159e --no-tsc --allow …` verde in 201 s, 15 file, ESLint, fixture QA, parità dizionari e nove file di test sullo stato finale. TypeScript separato come sopra. `chiusura.log` contiene l’elenco. Per i comandi aggregati `NODE_OPTIONS=--require=<scratchpad>/fix28g/vitest-flags.cjs` applica anche ai sottoprocessi Vitest `--no-cache`, da uno a due fork e 900 s per gruppo.
- Vite e Chromium chiusi in `finally`, verificata la fine dei PID 50560/20836, 50092/43580 e 32884/62392. Porta 5196 libera.

**test:guardie** verde in 506 s (516 s con preparazione). 116 file, 6313 prove superate e 35 saltate. Nella corsa principale 6103 verdi e 32 saltate in `qaFixtures.test.ts`, audit 195 verdi e 3 saltate in `testoIt.audit.test.ts`, isolati 15 verdi. `git diff --check` pulito.

### Checklist G

1. Sì, 18 prove rosse e poi verdi nei tre passaggi documentati.
2. Sì, IT ed EN nei dizionari e su schermo.
3. Sì, testo italiano senza chiavi grezze.
4. Non applicabile, nessun identificativo di talento o oggetto.
5. Non applicabile, nessuna soglia di livello.
6. Non applicabile, nessun effetto situazionale.
7. Non applicabile, inventario invariato.
8. Sì, desktop e telefono alle due larghezze.
9. Non applicabile ai calcoli. La conferma si ritira una volta sola anche dopo due tentativi.
10. Sì, risultati e misure letti dai log del giro G.
11. Non applicabile, nessuna regola di gioco.
12. Sì, riapertura del modulo, cambio di codice fra schermate e spazio sulla home hanno richiesto le correzioni descritte.
13. Non applicabile, nessuna estensione ad altri oggetti.
14. Sì, prove dei file, degli importatori, dei lettori di CSS e dei cicli.
15. Sì, percorsi da /join e Menu, ripristino, riconnessione, uscita, espulsione, eliminazione, cambio di tavolo, account e personaggio, GM.
16. Sì, nessuna persistenza dell’avviso. Un solo riquadro, anche con due messaggi.

### Non verificato

Come previsto dal brief e dai limiti locali, nessun accesso reale, emulatore esterno, telefono fisico, suite completa, build, CI o `tsc -b` completo. Il controllo dei processi con CIM è stato negato dalla sandbox e la richiesta di autorizzazione non è andata a buon fine. Verificati invece i PID con `Get-Process` e la porta con `netstat`. Prima e dopo le guardie era presente solo il processo Node preesistente del 13 dicembre.

Nessuna decisione richiesta.

## QA 28 F2 — B1291 e B1287

Correttivi su `claude/codex-qa28-f` dalla punta `516e9df31`. Nessun commit, push o PR. Solo visualizzazione e gestione del fuoco. Nessuna modifica alle formule, al motore 3D o ai dati salvati.

### Test visti rossi prima del fix

- `layoutQaFix.css.test.ts` › il risultato non ridimensiona la tela 3D e la cronologia conserva la sua altezza. La vecchia prova imponeva `flex-shrink: 1`, proprio la causa di R1. Sostituito quel vincolo con la stabilità del riquadro, mantenendo la verifica della cronologia. In `rosso.log` fallivano i controlli sulla tela rigida, l’altezza legata alla finestra e lo spazio della barra. Rifinita poi la prova per la griglia, il minimo di 350 px e la regola desktop della barra.
- `qa28Modals.dom.test.tsx` › Editor, il pulsante premuto col puntatore resta sotto il dito, il campo di testo risale. Il modulo scorreva di 31 px già alla pressione. La prova Tab preesistente passava. In happy-dom `:focus-visible` equivale a `:focus`, quindi la prova simula il mancato abbinamento solo sul pulsante. Le prove in Chromium usano il mouse e il tocco di Playwright.

### Misure CSS

Letto `docs/CSS-MAPPA.md`, inclusa la lista finale. In `src/styles/components.css` sono già definiti pannello, tela e cronologia. Sul desktop l’altezza segue la finestra tra 350 e 450 px, con spazio riservato per la barra verticale. Il totale e l’eventuale critico affiancano etichetta, CA e ora. Tiro rapido e Tiri recenti condividono una riga. Sugli schermi bassi scorre il pannello.

Misure IT in px, danno critico dopo più tiri di Pugno. Scatti e log `prima` e `griglia` in `qa-codex/fix28f2`. La prova intermedia `prova` aveva una tela desktop alta 264 px. Affiancare le due sezioni inferiori ha consentito di ingrandirla ancora.

| Elemento | 1440×900 prima | 1440×900 dopo | 375×812 prima | 375×812 dopo |
|---|---|---|---|---|
| Pannello | 800×828 | 800×768 | 359×796 | 359×796 |
| Zona 3D | 796×231 | 788×350 | 355×280 | 355×280 |
| Tela | 756×191 | 748×310 | 339×220 | 339×220 |
| Risultato | 796×185 | 788×93 | 355×221 | 355×221 |
| Tiro rapido | 796×88 | 315×150 | 355×159 | 355×159 |
| Tiri recenti | 796×150 | 473×150 | 355×150 | 355×150 |

### Da ricontrollare nel browser

1. `Q29-ladro-rissoso-L5` → Attacchi → Pugno → dadi → tre Attacchi consecutivi. Scrivere CA 1 per vedere il critico, ripetendo l’attacco se esce 1 naturale. Tirare Danno e poi Critico. Il dado fermo deve restare sulla tela a ogni passaggio. A 900 px di altezza, dal terzo tiro si leggono il titolo e due righe intere.
2. `Q10-mago-maestria-evocazioni-L20` → Incantesimi (Magia sul telefono) → icona delle azioni di Catena di Fulmini → Danno tre volte. Restano visibili gli 8d12.
3. `Q29-ladro-rissoso-L5` → Menu → Pacchetto personalizzato → Compagni → Nuovo. Lasciare 18 px di «+ Speciale» sopra Annulla e Salva. A 2, 4, 6 e 9 px dalla barra ogni gesto deve aprire due descrizioni. Eliminare il blocco dopo ogni prova. Nell’ultima toccare la descrizione parzialmente coperta e scrivere «Testo». Il campo sale sopra la barra.

Altri lettori controllati: `GlobalDiceDisplay` con il suo ResizeObserver, `RollOutcome`, `WeaponsPanel`, `SpellRow`, `CustomPackModal`, `CustomGearModal` e `CustomBuffModal`. Il controllo di `:focus-visible` in `customEditorFocus.ts` evita di spostare il pulsante tra pressione e rilascio. Il campo di testo lo soddisfa anche al tocco.

### Risultati nel browser

Chromium su Vite 5196, servizi finti. `serve.mjs`, `probe.mjs`, `tab.mjs`, `sum.mjs`, PNG e log in `qa-codex/fix28f2`. Le misure finali vengono da `griglia.log` e `matrice.log`. La sonda legge la schermata della tela 550 ms dopo il ritorno dell’etichetta del tiro, riportando in vista la tela se necessario. Conta i pixel con distanza RGB dal fondo (26, 26, 46) superiore a 40, escluso un quadrato desktop di 50 px in alto a destra per la ×. Un ResizeObserver registra le dimensioni dall’apertura. La visibilità della cronologia viene misurata prima di qualsiasi riposizionamento della sonda.

| Vista IT | Tela in px | Pixel nei 3 attacchi | Con CA 1 | Danno | Danni critici | 3 tiri di 8d12, minimo |
|---|---|---|---|---|---|---|
| 1440×900 | 748×310 | 2026, 2001, 2006 | 2006 | 1101 | 1063 | 14366 |
| 1440×768 | 748×310 | 2013, 1994, 2015 | 2015 | 1068 | 1075 | 13496 |
| 1440×720 | 748×310 | 2020, 1725, 2037 | 2037 | 1050 | 1039 | 14526 |
| 1920×1080 | 748×410 | 3526, 3492, 3524 | 3524 | 990 | 1860 | 25444 |
| 1920×900 | 748×310 | 2002, 2018, 2036 | 2036 | 1058 | 1049 | 13843 |
| 375×812 | 339×220 | 3887, 3990, 3789 | 3789 | 1728 | 1714 | 20652 |

- In totale 72 catture con dadi su 72, incluse le ripetizioni EN a 1440 e 375. Nessun cambio di dimensioni all’interno di ogni serie. Prima, a 1440×900 IT ed EN, zero pixel in entrambi gli attacchi, con CA e nei danni critici. Sul telefono la tela era già stabile. Il primo giro esplorativo usava Palla di Fuoco (6d6), il definitivo Catena di Fulmini (8d12).
- A 1440×900 e 1920×900, dal terzo tiro, titolo e due righe intere anche con il critico e con i danni critici. «Cancella tutti i tiri» interamente visibile. A 768 e 720 il pannello scorre, tutti i comandi sono raggiungibili. Nel PNG del danno a 1920×1080 una punta del d4 è finita sotto il cerchio della ×. Il dado resta leggibile. Il pulsante di chiusura è rimasto al suo posto.
- Nel primo giro IT a 1440 e 375 il comando falliva a 2 e 4 px. A 6 px si apriva il blocco, quindi la sonda perdeva il pulsante. Per completare le prove ho aggiunto la rimozione del blocco fra i tentativi e usato «Pets» per la linguetta EN. Nel giro finale 16 attivazioni su 16 con le due descrizioni aggiunte. Con la prima descrizione di Speciale a fuoco e «Testo» digitato, restano 5,86 px sopra la barra a 1440 e 5,06 a 375.
- Tab e Maiusc+Tab, nove linguette (per Compagni il compagno animale) e tre editor degli oggetti, nome vuoto e compilato. A 1440 e 375, IT ed EN, 192 giri e 4056 fermate senza controlli coperti. La sonda confronta entrambi i bordi con quelli visibili del modulo, compresi 4 px per il contorno con tolleranza frazionaria.

### Comandi eseguiti

- `vitest run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con limite e un solo comando alla volta. `rosso.log` contiene i due fallimenti. `verde.log` contiene i 51 test verdi dei due file modificati in 36 s.
- `tsc -p <scratchpad>/fix28f2/tsconfig.json --pretty false` verde in 14 s sui tre file TypeScript con configurazione ereditata dal progetto, dichiarazioni e prova del manifest. ESLint sugli stessi tre file verde in 3 s.
- Vite e Chromium chiusi in `finally` e verificati per PID (21832/22964, 15332/48120, 61540/46436, 53940/38764). Nessun server in ascolto sulla porta 5196.
- `area.log` verde in 490 s, 118 file e 2246 prove. Compresi i 33 file `CharacterSheetPage.*`, `importCycles.test.ts` (9/9), `GlobalDiceDisplay.*`, gli editor, i loro importatori e i lettori del CSS. `isolati.log` verde in 21 s, 12 prove di `App.gameDataGate` e `gameDataModuleScan`. Elenchi in `files.json`.
- `npm run check:delegato -- --base 516e9df31 --no-tsc --allow …` verde in 77 s sui sette file del giro F2, comprese le fixture e i due file di test. TypeScript separato come sopra. `chiusura.log` riporta il comando completo. Nei due comandi aggregati `NODE_OPTIONS` precarica `vitest-flags.cjs` per applicare anche ai sottoprocessi Vitest `--no-cache`, da uno a due fork e 900 s per gruppo.
- **test:guardie** verde in 497 s (506 s con preparazione), 116 file, 6313 prove superate e 35 saltate. Principale 6103 verdi e 32 saltate in `qaFixtures.test.ts`, audit 195 verdi e 3 saltate in `testoIt.audit.test.ts`, isolati 15 verdi. Alla fine rimaneva solo il PID Node preesistente 22712. `git diff --check` pulito.

### Checklist F2

1. Sì, due prove rosse e riproduzioni in Chromium.
2. Non applicabile, nessuna nuova stringa.
3. Sì, verificati i comandi IT e EN.
4. Non applicabile, nessuna modifica agli identificatori.
5. Non applicabile, nessuna soglia di livello.
6. Non applicabile, nessuna nuova spunta.
7. Non applicabile, nessuna scrittura nell’inventario.
8. Sì, provati desktop e telefono.
9. Non applicabile, nessuna modifica ai calcoli.
10. Sì, misure dai log e dai PNG del giro F2.
11. Non applicabile, regole di gioco invariate.
12. Sì, tiri ripetuti, CA a dado fermo, critico, incantesimo, eliminazione e reinserimento del blocco, Tab inverso. La prova intermedia con il d4 più piccolo ha motivato la seconda disposizione.
13. Non applicabile, nessuna estensione a oggetti.
14. Sì, verificati i file d’area e gli importatori.
15. Sì, controllati il pannello condiviso e i tre contenitori degli editor.
16. Sì, le due descrizioni appaiono una volta per gesto. Nessun nuovo gestore, chiave o dato salvato.

### Non verificato

Nessun telefono fisico, tastiera virtuale, Safari, Firefox, login, Firestore, suite completa, build, CI o `tsc -b` completo. La sandbox ha negato la lettura delle righe di comando via CIM e la richiesta di autorizzazione non è andata a buon fine. Usati `Get-Process` per i PID e `netstat` per la porta. Prima delle guardie era presente solo il processo Node preesistente del 13 dicembre.

### Candidato strumento

Nel giro QA dei dadi confrontare le dimensioni della tela tra lancio e risultato e contare i pixel del dado anche dopo l’inserimento della CA. I soli rettangoli della cronologia lasciavano passare R1.

Nessuna decisione richiesta.

## QA 28 H — Condizioni del GM (B1298)

Su `claude/codex-qa28-h`, base `42b315657`, senza commit. Il minimo di 44 px per `.feat-list-item` passa da `mobile-character-sheet.css` a `desktop.css`, accanto alla regola comune sotto i 768 px. Il portale del GM non ha `.mobile-sheet-host`.

`git log -S` e il diff da `33a9a7f5a` non mostrano riduzioni recenti. In Chromium, anche servendo da quella revisione i sorgenti TS, TSX e CSS cambiati, le 43 voci misurano 40,5 px (19,5 di testo, 20 di spazio interno e 1 di bordo). Con il solo `ConditionBrowser` precedente a `180d1f6ff` la misura è identica ma `analizzaExtra` rileva zero bersagli piccoli. Il 14 dicembre `180d1f6ff` ha aggiunto il ruolo `button`, poi `b94791bc4` lo ha cambiato in `option`. Il controllo riconosce entrambi.

### Test visti rossi prima del fix

`src/styles/gmTouchTargets.css.test.ts` › B1298, le righe di condizioni e talenti hanno almeno 44 px anche senza la scheda mobile. Prima mancava il minimo nel foglio comune (1 rossa, 13 verdi).

### Misure CSS

Letta `docs/CSS-MAPPA.md`. Chromium, porta 5196, sessione finta, IT ed EN. Misure in px da `getBoundingClientRect()`, sonde e scatti in `qa-codex/fix28h`.

| Elemento | 1440 prima → dopo | 375 prima → dopo |
|---|---|---|
| GM, 35 condizioni e 8 benefiche | 279×40,5 → uguale | 299,5×40,5 → 299,5×44 |
| GM, elenco IT / EN | 279×608,5 → uguale | 299,5×347,69 / 371,69 → uguale |
| Scheda, condizioni | 279×40,5 → uguale | 375×44 → uguale su entrambe le interfacce |
| Scheda, elenco IT / EN | 279×617,5 → uguale | 375×502 / 526 → uguale |
| Talenti, altezza minima misurata | 100 righe da 498×65 → uguale | 10 righe del piano da 359×45 → uguale |

Altri lettori controllati: `ConditionBrowser` e `FeatsPanel` sono gli unici produttori di `.feat-list-item`. Sul telefono `hideBrowse` lascia la scelta al piano (`.browser-item`). Anche isolando in un riquadro di 375 px il DOM di «Sfoglia talenti» con i due fogli prima e dopo, le 100 voci restano alte almeno 65 px. A 1440 le liste coincidono pixel per pixel. Ripetendo sullo stesso Guerriero goblin 1 restano due pixel diversi nel sottotitolo italiano all’apertura.

### Da ricontrollare nel browser

Provato GM → Iniziativa → Condizione e `A-guerriero-rune-incorporate-L5` → Difesa / Stato → Aggiungi condizione. Selezionare la prima voce, raggiungere l’ultima con Fine, selezionarla, scorrere in fondo, filtrare Accelerato, cancellare il filtro e riaprire. Tutte le 43 righe restano leggibili, nessun taglio dei nomi. Nel GM la lista scorre da 1742 a 1892 px di contenuto. A 375 `analizzaExtra` passa da 43 a 0 bersagli piccoli in entrambe le lingue.

### Verifiche e limiti

Vitest con `--no-cache` e massimo due fork, 293 prove verdi in 20 file (104 s). `tsc -p` mirato ed ESLint verdi sul test. `check:delegato --base 42b315657 --no-tsc --allow …` verde sui sei file (67 s, incluse le fixture). `git diff --check` pulito.

`test:guardie` verde in 573 s (590 s con preparazione), 116 file, 6313 prove superate e 35 saltate. A fine giro la porta 5196 è libera e resta solo il PID Node preesistente 22712.

La sessione finta registra già prima del fix un errore su `rejectedIds.map` perché la risposta simulata non contiene il campo. Nessun login, font remoto, build o suite completa. Controllo dei PID con `Get-Process` e della porta con `netstat` perché CIM è stato negato e la richiesta di autorizzazione non è andata a buon fine.

**Checklist** — Sì per 1, 8, 10, 12, 14 e 15 (rosso prima del fix, entrambe le larghezze, misure, riapertura, prove d’area e lettori). Altri punti non applicabili a una modifica di solo stile. Nessuna decisione richiesta.
