# QA 28 F — secondo ricontrollo

## Esito
Correzioni B1287–B1296 nel worktree `claude/codex-qa28-f`, base `d5d1830b7`. Nessun commit, push o PR. L’ingresso in ritardo al tavolo resta fuori dal lotto.

## File e comportamento

- B1287. `customEditorFocus.ts` confronta il controllo attivo con il bordo superiore dell’area scorrevole e con il bordo reale della barra, più 5 px per il contorno e gli arrotondamenti. `CustomPackModal`, `CustomGearModal` e `CustomBuffModal` lo applicano al proprio contenitore. Annulla e Salva restano fermi.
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
- Dadi, scatti definitivi `stabile-dadi` dopo la comparsa del campo CA. La prima correzione lasciava 30 px di «Cancella tutti i tiri» sotto il bordo a tiro concluso (`finale-dadi`). Ridotti anche gli spazi verticali dei blocchi sul desktop con cronologia. A 1440 e 1920 IT ed EN, a CA vuota e con CA 1 (successo critico), titolo fra y 677 e 693,5, seconda riga intera fino a y 805,5, cronologia fino a y 815, pulsante finale fino a y 862 e pannello fino a y 864. Area 3D da 796×450 a 796×218 col tiro normale e 796×132 col critico. Sul telefono rimane 355×280.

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

Nessuna. Il comportamento dell’ingresso in ritardo resta da decidere separatamente.

## Candidato strumento

Nel giro di tastiera confrontare il rettangolo del controllo con tutti i bordi visibili, inclusi quelli delle barre fisse, e misurare anche il tratto esterno nei PNG.
