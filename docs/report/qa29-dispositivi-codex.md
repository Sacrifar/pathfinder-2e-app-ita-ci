# QA29 · Due dispositivi sulla stessa scheda

## Esito

Corretti i rilievi da 1 a 11, A ed E5 su `f64a89c78` nel ramo `claude/codex-qa29-dispositivi`. Nessun commit, push o PR. Riferimento QA 29-4, «Fuori lista» 1 e nota E5. Chiuse le voci su schede, bestiario, incontri e ingresso del giocatore. Registro aggiornato fino a B1614. Nessuna voce tolta da seguiti-in-attesa.

## Secondo correttivo su cc1855779

Corretti i cinque rilievi sul ramo `claude/codex-qa29-dispositivi`, registro B1615–B1619. I risultati dei giri precedenti si riferiscono ai commit indicati nei rispettivi titoli. I due casi fuori lista del ricontrollo sono esclusi dal brief. Nessun campo nuovo in Character, nessuna modifica al formato cloud, alle regole, alle dipendenze o ai testi dell’interfaccia.

- B1615. Una risposta arrivata dopo l’azione seguente lasciava come base la versione iniziale. In firebaseSync gli invii della stessa scheda e dello stesso account aspettano l’esito dell’invio precedente. Se il server ha accettato la scrittura ma il giocatore ha già modificato la scheda, la base diventa la copia inviata dal dispositivo. Usare il risultato già fuso nasconderebbe i dati dell’altro dispositivo che il giocatore non aveva ancora visto. La conferma tardiva non sostituisce la scheda aperta e non chiude la coda della nuova modifica. Una scrittura rifiutata non avanza la base.
- B1616. characterStorage accoda la data della cancellazione prima di invocare la sincronizzazione, prendendo il massimo tra l’orologio e la versione vista più un millisecondo. Una transazione superata da una modifica successiva restituisce un esito distinto. La richiesta resta in coda finché la sincronizzazione rilegge la versione vincente. Una lapide confermata non ritira il salvataggio di una scheda ripristinata nel frattempo. Una lettura della raccolta partita prima della cancellazione non può reinserire il vecchio documento.
- B1617. syncBases ricorda per raccolta fino a 1.024 coppie di id e impronta del contenuto con chiavi ordinate, inclusa la data. Il segno serve solo a riconoscere una copia immutata. Prima del primo giro si ricorda la versione da cui è partita la modifica. Le tre chiavi locali `pf2e-sync-mark-characters`, `pf2e-sync-mark-monsters` e `pf2e-sync-mark-encounters` sono sacrificabili come le basi. Durante la visita resta una copia in memoria delle impronte per la stessa area di archiviazione. In mancanza di prove di uguaglianza si conserva l’avviso quando sono in gioco modifiche locali. Nessuna fusione dedotta dalla sola impronta.
- B1618. In caso di risposta persa, il tentativo successivo riutilizza le copie da recuperare solo se ritrova sul server lo stesso risultato inviato, per contenuto e data. L’avviso parte una volta sola a transazione conclusa. Se invece il documento è cambiato si ripete il confronto.
- B1619. Tra le aggiunte agli effetti attivi, le consegne `gm:` dello stesso effectId lasciano una sola voce e due ricevute. A parità di grado e scelte si tiene la durata più lunga. Altrimenti prevale la consegna nella copia più recente. Le istanze manuali restano indipendenti.

Giro di critica su bestiario e incontri. Anche qui una rinomina annullata durante la risposta tornava al valore intermedio. I servizi GM conservano gli invii confermati se la raccolta cambia durante l’invio di una voce, senza confermare tutta la raccolta modificata. Anche le lapidi GM superano la data della voce vista. La lettura delle raccolte GM rilegge il locale dopo l’attesa e il controllo del proprietario precede la conferma. Restano le scritture GM per documento già descritte nei limiti del primo correttivo.

Altri lettori controllati: AuthContext, characterUpdate, characterStorage, sessionGift, gmSyncFields, gmReceipt, gmMonsterSync, gmEncounterLibrarySync, cloudSyncEngine e StorageErrorNotice.

## Rosso della CI dopo 48ebf6bef

Il blocco riguardava il server finto. La prova in CharacterSheetPage.iniziativa.dom.test.tsx ferma l’orologio e chiama `salvaNelCloud`. Questo avvia il salvataggio con `flushCharacterStorage` e aspetta `waitForCloudOps` prima di passare al turno successivo. Dopo il passaggio da setDoc a runTransaction, anche il salvataggio della scheda nel finto aspettava un `setTimeout(0)`. L’orologio che doveva farlo scattare sarebbe avanzato solo dopo la risposta.

In firestoreFintoTestUtils.ts il ritardo artificiale resta per le transazioni del tavolo, così React può mostrare l’invio in corso. Per la scheda restano la lettura e il commit asincroni, i permessi, i guasti simulati, i nuovi tentativi e la possibilità di sospendere esplicitamente la risposta. Il salvataggio normale può concludersi senza muovere l’orologio del giocatore. Il caso isolato ha registrato un solo tentativo anche senza React o firebaseSync. Non ho trovato un ciclo di richieste nell’app. Nessuna modifica alla sincronizzazione di produzione, alle attese del test di iniziativa o ai timeout.

Altri lettori controllati: schedaVeraTestUtils, tavoloVeroTestUtils, accessoVeroTestUtils, firebaseSyncLegacyTestUtils e le prove dei servizi, della scheda, delle vendite e del tavolo.

## Revisione del 29 dicembre

- 1. In firebaseSync ogni invio ricontrolla il documento in transazione, compresa la lapide. Fino a quattro tentativi ripartono dalla modifica locale originale. Solo dopo la conferma si aggiornano la coda, la base, la vista e l’avviso. In firebaseSync.twoDevices sono passate dopo la correzione le prove della quinta scheda, della cancellazione durante il commit e del ripristino esplicito successivo. Le 68 prove firebaseSync sono verdi. Il finto ora attende la lettura prima di verificare le scritture in volo.
- 2. A quota piena characterStorage e safeStorage rilasciano le tre basi sacrificabili prima di riprovare una volta. Rossi poi verdi il salvataggio offline e la prova con un altro dato. Verdi tutte le 13 prove safeStorage e le 14 characterStorage.
- 6 e 7. Senza base il dispositivo che riceve soltanto non avvisa. Un rifiuto non produce un avviso per una sostituzione mai avvenuta. Rossi poi verdi il caso senza coda e cinque rifiuti seguiti da conferma.
- 3. I saldi con un accredito comune non permettono di risalire al suo importo. Nel caso 100 + 30 + 50 − 20 il totale corretto è 160 mr. Le copie contengono solo 110 e 180 mr, senza importi per ricevuta. Si conserva il saldo con più ricevute, si avvisa e si rende scaricabile quello con la spesa. Non si aggiunge di nuovo il credito comune. Per lotti parzialmente sovrapposti senza un insieme prevalente rimane il saldo recente con avviso se i saldi differiscono. Se dalla prima copia serve recuperare la nota e dalla seconda la spesa, entrambe sono scaricabili dallo stesso avviso. Il prefisso coin_ distingue gli accrediti dalle consegne di oggetti ed effetti.
- 4 e 10. mergeSheetChanges confronta le aggiunte per instanceId e gli effetti per id. Per identificare lo stesso oggetto consegnato su due dispositivi sessionGiftDelivery usa l’impronta già calcolata per il destinatario e il dono. Per gli inventari vecchi si normalizzano le identità della base come all’apertura. La causa era la differenza tra la base priva di id e le due copie migrate.
- 5 e 8. gmSyncFields confronta le chiavi ordinate anche nei valori annidati. Senza base usa anche la conferma locale della raccolta. StorageErrorNotice raggruppa le copie diverse in un solo avviso. Il download GM è un backup di libreria importabile con i soli mostri e incontri alternativi. Le schede hanno un JSON ciascuna. Quando si scaricano più file il browser può chiedere di autorizzare i download multipli.
- 9. deviceInputs ricalcola i PF dal bacino di partenza. Ignora la modifica solo se il risultato riproduce i PF nella copia e il massimo manuale è invariato. Guerriero, livello 6 e Robustezza, 86/86 senza avviso.
- 11 e A. A pari data resta la copia locale GM. updateEncounter usa almeno la data precedente più uno, anche quando il computer è indietro. L’atteso del vecchio test del modello passa da 900 a 901 secondo la decisione del correttivo. Invariato il test Élite.
- E5. Solo handlePlayerJoin passa l’azione al gestore di GMSessionPage. La pagina usa la chiave specifica per permission-denied solo se sessionErrorKey avrebbe mostrato l’errore generico. MainMenu, cambio PG, creazione, ingresso GM, timeout e codice mancante seguono il percorso precedente.
- Misure con una scheda e il server simulato. Dieci salvataggi automatici hanno richiesto 10 letture di documento e 10 scritture. Cinque sincronizzazioni successive a vuoto hanno richiesto 5 letture di raccolta da un documento, 0 letture di transazione, 0 scritture sul server e 0 riscritture della base. Anche con 20 schede da circa 20 mila caratteri, oltre il limite della cache, i cinque giri a vuoto non hanno riscritto la base.

## File e comportamento

- B1605. La sincronizzazione in firebaseSync sceglieva una scheda intera. Ora confronta le modifiche con la copia confermata, usando mergeSheetChanges di characterStorage e recalculateMergedSnapshot di characterUpdate. Una modifica di un dispositivo può comprendere più gesti. Dove entrambi cambiano lo stesso dato prevale la versione più recente e si mantengono gli altri campi indipendenti. L’avviso di StorageErrorNotice offre l’altra copia con l’esportazione JSON ordinaria, finché resta aperto. Testi in it.ts ed en.ts. A parità di data senza base resta il confronto delle viste preparate e il blocco se divergono.
- B1606. Il salvataggio automatico sostituiva direttamente il documento, anche dopo una cancellazione successiva. Ora controlla il documento sul server prima di inviare e avvisa anche la scheda aperta. Restano valide le regole sulle lapidi, inclusa la modifica esplicita più recente della cancellazione.
- B1607 e B1608. In gmMonsterSync e gmEncounterLibrarySync il confronto per id perdeva PF o note. gmMonstersCloud e gmEncounterLibrary usano gmSyncFields con mergeGMFields sulle coppie vive. Una lista resta un campo unico. Conferma solo a raccolta invariata dopo gli invii.
- syncBases conserva una generazione locale per id e proprietario. Limiti in caratteri JSON di 256 mila per le schede, 96 mila per il bestiario e 48 mila per gli incontri. Se manca spazio si scarta la cache. Senza base, con date diverse, la scheda più recente prevale e si avvisa solo con modifiche locali in attesa. Una sincronizzazione a vuoto non rimpiazza altre basi per far posto a una riga esclusa dal limite. Nessun campo nuovo in Character o Firestore. Nessuna modifica alle regole.

Altri lettori controllati: CharacterSheetPage, AuthContext, sessionGiftDelivery, characterExport, gmArchiveEditor, GMSessionPage, MainMenu e GMSessionManager.

Le consegne si confrontano con le ricevute già comprese nella base. Per doni distinti si sommano le differenze di monete per taglio, le ricevute si uniscono e restano al massimo 30 impronte. Se una parte contiene già i doni dell’altra, il credito comune non si somma di nuovo. Un conflitto irrisolvibile offre l’altra copia. L’esportazione standard omette le ricevute locali e la vendita in corso, conserva le impronte e il saldo.

## Test visti rossi prima del fix

- Secondo correttivo, firebaseSync.twoDevices.test.ts › QA29 bis. Rossi gli otto annullamenti (punti eroe, PF, acquisto, nota, in automatico e alla riconnessione), tre modifiche consecutive, modifica esterna indipendente, risposta persa, cancellazione con data futura, cancellazione superata, base assente, due doni dello stesso effetto. Il rifiuto della prima scrittura e il vero conflitto con l’altro dispositivo erano verdi già alla prima prova.
- Altre prove rosse nello stesso file. La risposta di una lapide toglieva dalla coda il ripristino, una risposta già fusa faceva tornare la nota cancellata, una lettura della raccolta ripristinava la scheda eliminata durante l’attesa e l’espulsione della cache per quota causava un falso avviso. Il test della lettura lenta ora sospende esplicitamente la risposta del finto. Riutilizzare l’implementazione del mock dopo il ripristino di Vitest falliva quando si eseguiva il file intero.
- gmMonstersCloud.test.ts e gmEncounterLibrary.test.ts › QA29 bis. Rossi su entrambi i servizi la cancellazione con l’orologio indietro, la rinomina annullata durante la risposta e l’avviso alla modifica prima della prima sincronizzazione. Rossi anche l’incontro dopo lo scarto della base e il mostro escluso per spazio. Per le prove di capienza ho aumentato il testo della prima scheda e le note dei 200 mostri fino a verificare l’esclusione effettiva, poi ho verificato il falso avviso sul confronto precedente.

- CI su 48ebf6bef. CharacterSheetPage.iniziativa.dom.test.tsx › «al risveglio su Kyra dopo Svuota, Spaventato cala solo alla prossima fine turno di Valeros» è scaduta anche da sola a 20 secondi. Dopo la correzione è passata in 807 ms nel file completo, 68 prove verdi su 68 in 97,99 s.
- firestoreFintoTestUtils.test.ts › «il salvataggio della scheda termina anche a orologio del turno fermo». Prima della correzione, dopo aver lasciato eseguire le promesse, un solo tentativo e stato «attesa» invece di «riuscita». La prova controlla anche il documento scritto e ripristina gli orologi in finally.

- firebaseSync.twoDevices.test.ts › QA29 automatico, manuale, conflitto sulla nota, senza base, lapide successiva, doni distinti. Sei rossi sul servizio originale, poi dodici verdi nel file. Ripetuto il rosso dopo aver corretto la fixture del compagno e verificato il documento di A prima della modifica di B.
- gmMonstersCloud.test.ts › QA29 nome e PF. Restava 1 PF invece di 18.
- gmEncounterLibrary.test.ts › QA29 nome e note. Restava Ponte senza agguato.
- firebaseSync.twoDevices.test.ts, correttivo. Quinta scheda, cancellazione concorrente, modifica dopo la lapide, quota piena offline, letture in transazione, assenza di base e coda, cinque rifiuti, dono comune e spesa, due oggetti e due effetti, Robustezza e livello, inventario senza id. Al giro di critica lo stesso oggetto consegnato su entrambi i dispositivi dava quattro oggetti anziché tre. Anche questa prova è nata rossa, come il cambio di scudo contro dono nello zaino e il riordino delle chiavi dopo un salvataggio. Prove aggiuntive per il saldo con le date invertite e per le venti schede oltre il limite.
- safeStorage.test.ts, rilascio delle tre basi per un dato non PG. gmMonstersCloud.test.ts, trenta mostri con chiavi riordinate. gmEncounterLibrary.test.ts, pareggio, rinomina e due conflitti da recuperare. GMMonstersPage.bestiario.dom.test.tsx, Élite falliva sul campo Nome attacco. GMSessionPage.tavolo.dom.test.tsx, E5 mostrava ancora il messaggio generico.
- Ultime due prove in firebaseSync.twoDevices.test.ts, entrambe rosse prima della correzione. In «spesa e nota in conflitto su lati opposti» il secondo conflitto cancellava la copia da 110 mr dall’avviso. In «un effetto comune non annulla la spesa» tornavano 100 mr invece di 80 perché la ricevuta dell’effetto era trattata come un pagamento comune.
- Dopo il cambio di trasporto le prove del tavolo confondevano il salvataggio della scheda e la creazione del tavolo o la vendita. Il finto distingue i percorsi users e gmSessions. AuthContext.app.dom conta sia le vecchie scritture sia le transazioni della scheda e simula i rifiuti sul nuovo trasporto. Le attese dell’utente restano uguali.
- Giro di critica. L’uscita senza rete proponeva lo scarto di una modifica in coda, perché il controllo preliminare terminava subito senza connessione. Ora resta in attesa fino al controllo del server. AuthContext.app.dom.test.tsx › senza rete non si esce, rosso e poi verde. Nella prova «due aggiunte su scheda storica senza pets e date uguali» rimaneva solo lupo. Il confronto ora parte da una lista vuota. Cambio account e rifiuto seguito da nuovo tentativo sono prove aggiuntive, già verdi alla prima esecuzione.

## Comandi eseguiti

### Secondo correttivo su cc1855779

- Ricerca con `git grep -lE 'firestoreFintoTestUtils|firebase/firestore'` sui file di prova e controllo degli import indiretti descritti nella coda CI. Gli stessi 65 nomi risultano negli esiti Vitest. Eseguiti con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando per volta. In tutto 1.876 prove verdi. Sono 392 in 16 file di servizi e utilità, 89 nei 5 file con `--config vitest.isolated.config.ts` e 1.395 nei 44 file DOM. Inclusi 56 casi di firebaseSync.twoDevices, 20 di gmMonstersCloud, 20 di gmEncounterLibrary e 68 di iniziativa.
- Altre 47 prove verdi in storageWritesScan (26), storageFailureText (6), importCycles (9), bugRegistryAreas (2) e i18nParity (4). TypeScript mirato verde con `tsc -p <qa-codex>/qa29-fix-tsconfig.json --pretty false`.
- Chromium su localhost:5195 con `qa-codex/qa29-correttivo2.mjs`, Q18-ranger-gittata-L8.json e server finto in memoria. In IT ed EN, a 375 e 1440 px, salvataggio sospeso e annullato tramite il servizio, poi modifica senza base completa. Attesi e trovati i punti iniziali in locale e sul server, nota «ab», coda vuota e nessun avviso. Con conflitto e risposta persa, nota «B» e download della copia con «A». Avviso e riepilogo senza sbordo (339 e 444 px). A 1440 IT ho anche premuto i pulsanti dei punti eroe sulla scheda aperta, 1 → 3 → 1, con la prima scrittura sospesa. Risultato finale 1 sul server e sulla scheda, nessuna modifica in attesa, nessun avviso. E5, Orco a 18 PF e Ponte con nota «agguato» ancora corretti. WebSocket di sviluppo disconnesso come nel primo giro. Gli altri casi sono coperti da Vitest.
- Sessione locale senza login, Firebase reale o emulatore. Nessun commit, push o PR. Nessuna suite completa, build, tsc -b, audit generale o test:guardie in questa coda. Browser chiuso, cache Vite e TypeScript del giro rimosse.
- `npm run check:delegato -- --base cc1855779 --no-tsc --allow "<14 file del diff>"` con `qa-codex/qa29-ci-two.cjs` per mantenere maxForks=2, senza audit. Tutti i file in area, ESLint su 12 file senza errori o avvisi nuovi, fixture QA, 9 file principali e uno isolato verdi. Riga finale integrale `ESITO: VERDE`. `git diff --check` pulito.

### Coda CI su 48ebf6bef

Ricerca con `git grep -lE 'firestoreFintoTestUtils|firebase/firestore' -- '*.test.ts' '*.test.tsx'` e controllo degli import indiretti tramite gli helper. Dei 68 risultati due usano l’emulatore vero (gmSessionDelete.emulator e tableDeck.emulator) e uno contiene solo una stringa per la scansione del codice (testResetModulesScan). Restano 65 file con il finto o con un mock. Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` e, per i gruppi, `--no-file-parallelism` per eseguire un file alla volta. Un solo comando attivo.

- 1.845 prove superate in 65 file distinti. I nomi stampati da Vitest corrispondono ai 65 file trovati. Con la configurazione principale sono passate 1.760 prove in 60 file, comprese le 68 di iniziativa e le 58 del server finto. Con `--config vitest.isolated.config.ts` sono passate le altre 85 in gmItemLibraryCloud, gmMonstersCloud, gmSessionCoinGifts, gmSessionDeleted e gmSessionRemoved.
- A parte, 9 prove verdi in importCycles e 2 in bugRegistryAreas. TypeScript mirato con `tsc --noEmit` sui due file modificati, includendo src/vite-env.d.ts e src/utils/pwaManifest.test.ts per caricare i tipi della configurazione Vite. Con i soli due file il primo comando non riconosceva Array.at in tre punti già presenti su 48ebf6bef. Con i tipi del progetto è verde.
- `npm run check:delegato -- --base 48ebf6bef --no-tsc --allow "docs/report/qa29-dispositivi-codex.md,src/services/firestoreFintoTestUtils.ts,src/services/firestoreFintoTestUtils.test.ts"` con `qa-codex/qa29-ci-two.cjs` precaricato nello scratchpad per applicare le stesse opzioni a Vitest. Area, fixture QA e test del finto verdi. ESLint sui due file senza errori o avvisi nuovi. Riga finale integrale `ESITO: VERDE`. Anche `git diff --check` è pulito.
- Nessun profilo Chromium o cache di prova creato per questa coda. Nessuna nuova prova nel browser. Nessun commit, push o PR. La CI remota, test:guardie, suite completa, build e tsc -b non sono stati lanciati per questo intervento mirato.

### Correttivo su f64a89c78

Vitest mirato con --no-cache e un fork. test:guardie non lanciato, imposta due fork e non è prevista PR.

- Dopo il primo riavvio ho rilanciato la selezione interrotta. Il giro mirato dopo le correzioni ha chiuso 108 prove su 108 in 104,70 s. Includeva firebaseSync.twoDevices (31 a quel punto), GMMonstersPage.bestiario.dom (16, compresa Élite invariata), gmMonsterSync, gmEncounterLibrarySync, storageWritesScan, storageFailureText, importCycles e bugRegistryAreas. Prima del riavvio erano passati anche CharacterSheetPage.archivi.dom (58), accountArchive.sequenze (24) e sessionGiftDelivery (14).
- Chromium con Playwright, `QA_PORT=5195`, script `qa-codex/qa29-correttivo.mjs` nello scratchpad e firestoreFintoTestUtils. Vite ha servito in memoria le richieste a localhost, con rete esterna bloccata. La connessione WebSocket di sviluppo è rimasta scollegata. Il rifiuto simulato su /join ha mostrato una sola volta il messaggio previsto in IT ed EN a 375 e 1440 px. Sia l’avviso singolo sia quello per due copie misuravano 339 px su 375 e 444 px su 1440 in entrambe le lingue, senza scorrimento orizzontale.
- Nelle quattro combinazioni, 8 mr, due ricevute e nota «ponte», poi zero invii e ricezioni al giro successivo. Nel conflitto fra note è rimasta «B» e il JSON scaricato conteneva «A». Per il riepilogo ho inserito due copie di incontri nell’avviso e verificato nel file scaricato il formato pf2e-gm-library e i nomi «Imboscata A» e «Imboscata B». A 1440 IT, con la scheda aperta i punti eroe sono passati da 1 a 3 dopo la fusione, poi a 0 con un clic. Il server finto conservava nota «terza» e 8 mr. Provati anche i servizi GM con Orco a 18 PF e Ponte con nota «agguato», zero invii al giro successivo. Le modifiche esterne nel browser sono state inserite sul server simulato. Le prove con due archivi indipendenti sono in Vitest.
- Dopo il secondo riavvio ho controllato di nuovo stato e diff e provato le due regressioni rimaste aperte. TypeScript incrementale sui file interessati e sulle loro dipendenze verde con `tsc -p <qa-codex>/qa29-fix-tsconfig.json --pretty false`. Le prove già concluse in Chromium e i censimenti separati non sono stati ripetuti.
- `npm run check:delegato -- --base f64a89c78 --no-tsc --allow "<25 file del diff>"` senza audit, con `qa-codex/qa29-one.cjs` precaricato per imporre un solo fork e `--no-cache`. Tutti i 25 file in area, parità EN/IT, ESLint su 23 file senza errori o nuovi avvisi (sei già sulla base). Verdi le fixture QA, 18 file nella configurazione principale e uno in quella isolata. Inclusi i 33 test di firebaseSync.twoDevices, le ultime due regressioni e i quattro file DOM di GMSessionPage. Nessuna prova del banco o dell’emulatore modificata. Riga finale integrale `ESITO: VERDE`. `git diff --check` pulito.

## Checklist

1. Sì, rossi elencati sopra, distinte le prove di non regressione.
2. Sì, due testi nuovi nei due dizionari e letti in Chromium.
3. Sì, nome della scheda e testi localizzati.
4. N.a., nessun identificatore di talento.
5. N.a., nessuna soglia.
6. N.a., nessuna voce situazionale.
7. Sì, si conservano gli identificatori di istanza senza aggiungere statistiche derivate.
8. Sì, avviso comune alle due viste, misure sopra. Nessun CSS toccato.
9. Sì, consegna ripetuta e sincronizzazioni successive.
10. Sì, conteggi ricavati dagli esiti dei comandi.
11. N.a., persistenza senza modifiche alle regole di gioco.
12. Sì, rifiuto, nuova prova, account diverso, vecchia scheda e uscita offline.
13. N.a., nessuna estensione a oggetti.
14. Sì, prove dei servizi e dei lettori interessati.
15. Sì, lettori indicati sopra.
16. Sì, verificati id dei compagni, ricevute, separazione per proprietario e cicli.

## Da ricontrollare nel browser

### Secondo correttivo

Sessione finta su 5195, O3S4-guerriero-torcia-randello-L5.json, due archivi A e B con lo stesso account simulato. Sincronizzare all’inizio e dopo ciascun caso.

1. A con 1 punto eroe. Sospendere la prossima transazione della scheda, portare i punti a 3, aspettare il tentativo, tornare a 1 e sbloccare. Attesi 1 in A, sul server e in B, nessun avviso. Ripetere con PF 68 → 50 → 68, acquistando e togliendo una torcia e scrivendo e cancellando una nota. Ripetere iniziando senza rete e sospendendo il primo invio della riconnessione. Con «a» → «ab» deve rimanere «ab» senza avviso.
2. Far scrivere B con dieci minuti di anticipo, far scaricare la scheda ad A, eliminarla e sincronizzare B e A. Attesi due elenchi senza questa scheda. Se dopo la copia vista da A il server riceve una modifica esplicita più recente della cancellazione, al giro successivo deve tornare quella modifica.
3. Venti schede da circa 20 mila caratteri di note o 200 mostri con 500 caratteri di note sui PF. Modificare la prima voce esclusa dalla base completa. Attesi nuovo valore sul server e nessun avviso. Ripetere con un incontro dopo aver scartato la base e con una scheda modificata prima del primo giro.
4. Nota «A» in A e poi «B» in B ancora offline. Al ritorno in rete simulare la perdita della risposta dopo la scrittura. Attesi «B», un solo avviso e il JSON della copia con «A». Chiudere l’avviso, non deve riapparire.
5. In due archivi scollegati consegnare due Benedizioni con id diversi allo stesso PG. Ricollegare A, B, A. Attese una sola voce in Condizioni attive e due ricevute anche dopo la riconsegna.

### Verifiche precedenti

Per la coda CI, nessun cambiamento visibile nell’app. Per verificare la sequenza su 5195 con il tavolo finto, aprire Valeros con Spaventato 3 durante il suo turno, lasciare il telefono sospeso, svuotare l’iniziativa sul PC e dare il turno a Kyra. Riattivare il telefono dopo 30 secondi e controllare la scheda e la copia sul server finto. Spaventato deve restare a 3 fino al successivo passaggio da Valeros a Kyra, poi scendere a 2 una volta sola. L’arresto dell’orologio del test si riproduce in Vitest.

Sessione finta su 5195, Q18-ranger-gittata-L8.json, due archivi separati con lo stesso account simulato e sincronizzazione iniziale.

1. Scheda aperta in B senza rete. In A, Compagni → Aggiungi famiglio o compagno → Compagno animale → Lupo, chiamarlo Grigio e aggiungerlo. In B scrivere «ponte» nelle Note e ripristinare la rete. Attendere il salvataggio, poi Elenco → Sincronizza su entrambi due volte. Attesi un Grigio e «ponte» su entrambe le schede.
2. Ripartire dalla scheda con 0 mr e nessuna ricevuta. Dal tavolo finto inviare ad A prima 3 poi 5 mr. B ancora senza rete scrive «ponte». Ricollegarlo, sincronizzare e riconsegnare gli stessi doni con gli stessi id. Attesi ancora 8 mr, due ricevute e «ponte». In A scrivere «A», in B senza aver scaricato A scrivere «B» più tardi. Attesi «B» su entrambi, avviso e «Scarica l’altra copia» con nota «A». Ripetere senza base comune, stessa scelta per data e stessa possibilità di recupero.
3. Eliminare la scheda da A dopo l’ultima modifica di B offline. Al ritorno in rete e alla seconda sincronizzazione l’elenco non deve contenere il Ranger.
4. GM, Bestiario, salvare un mostro a 1 PF e sincronizzare. A imposta 18 PF e salva. B offline lo rinomina Orco e salva. Ricollegare e sincronizzare. Atteso Orco a 18 PF. In Incontri salvare un incontro, sincronizzare, aggiungere in B offline la nota «agguato» e successivamente rinominare in A «Ponte». Ricollegare B. Atteso Ponte con nota agguato. Ripetere la sincronizzazione, una riga in ciascuna raccolta.
5. E5, account finto io già fra i membri disconnessi di ABCD1234. In /join selezionare il Ranger, sospendere sul server finto la prossima scrittura del membro e premere «Entra nella sessione». Rimuovere il membro dal tavolo e liberare la scrittura prima dei 10 secondi, senza cambiare pagina. Atteso una volta «Ingresso nella sessione non riuscito.» o «Could not join the session.».
6. O3S4-guerriero-torcia-randello-L5.json, due archivi. A senza rete passa al livello 6. B al livello 5 aggiunge Robustezza tra i talenti generici. Ricollegare A, poi B, poi A. Attesi livello 6, Robustezza, 86/86 PF e nessun avviso.
7. Stessa fixture, dal tavolo finto consegnare ad A una torcia e a B un randello. Ricollegare e sincronizzare. Attesi due randelli e due torce, anche dopo una seconda consegna con gli stessi id. Ripetere con due effetti diversi del catalogo, attesi entrambi in Condizioni attive. Nella variante con il medesimo dono di una torcia sui due dispositivi, attese due torce totali, compresa quella iniziale.
8. Stessa fixture, impostare 100 mr. In due archivi offline consegnare lo stesso dono da 30 mr, poi solo ad A altri 50 mr. In B spendere 20 mr. Ricollegare in entrambi gli ordini. Attesi un avviso e il recupero del saldo da 110 mr a fronte dei 180 mr conservati. Il saldo da ripristinare al tavolo è 160 mr. Con A più vecchia, aggiungere anche note diverse. Attesi la nota di B e un unico avviso che permetta di recuperare sia la nota di A sia la spesa di B. Ripetere con lo stesso effetto al posto degli accrediti e una spesa da 20 mr su una sola copia. Attesi 80 mr e nessun avviso.
9. Stessa fixture, sei copie dall’elenco, tutte a 1 punto eroe. B offline scrive «ponte» su tutte, A porta la quinta a 3 punti eroe prima della nota. Sul server finto trattenere il primo invio di B fino alla sincronizzazione di A. Alla ripresa, quinta scheda a 3 punti con «ponte». Ripetere eliminandola in A dopo la nota, attese cinque schede e nessun ripristino.
10. Bestiario, salvare Orco con Ascia, poi aprire Élite a pari data con la copia senza attacco sul server finto. Atteso il campo Nome attacco con Ascia. In Incontri rinominare Imboscata in Ponte da un dispositivo con orologio indietro e sincronizzare anche l’altro. Atteso Ponte su entrambi. Per il recupero modificare lo stesso nome di due incontri su A e B senza sincronizzazioni intermedie, poi sincronizzare. Attesi un solo avviso, «Scarica le altre copie» e due incontri nel backup.
11. Con gli archivi finti su 5195, ripetere il caso 2 con cinque rifiuti prima dell’invio riuscito. Chiudendo l’avviso non deve apparirne un secondo. Ripetere con B senza base e senza modifiche, atteso nessun avviso. Il limite di spazio e il conteggio delle scritture si verificano nei test con quota simulata.

## Non verificato

Firebase reale, login, emulatore, build, suite completa, tsc -b, audit generali e banco esclusi dalle verifiche locali. Il browser è stato verificato prima delle ultime due correzioni alla fusione, coperte dai test del servizio.

Nessun campo nuovo in Character o Firestore. Nessuna modifica alle regole. Senza una base non si può dimostrare quale campo sia cambiato su entrambi i dispositivi. Si usa la coda delle schede o, per il GM, la conferma dell’intera raccolta. Una versione vecchia su un altro dispositivo può ancora sostituire l’intera scheda. Le ricevute non registrano gli importi, quindi il caso con spesa è coperto dall’avviso e dal recupero. Il bestiario e gli incontri usano ancora la normale scrittura per documento. La libreria degli oggetti GM resta fuori ambito.

## Decisioni richieste

Nessuna.

## Candidato strumento

Una prova che sovrapponga le scritture su due archivi separati per ciascuna raccolta rileverebbe anche le perdite durante il ritorno simultaneo in rete.
