# Seguiti 2 · Home e tavolo del GM

## Esito
Ultimo correttivo B1323 su `claude/codex-seguiti-2-fix`, base `9ff9eb5c7`. Riprodotti e corretti entrambi i rilievi del ricontrollo. Nessun commit, push o PR.

## Ultimo correttivo B1323
1. La rilettura avviata dal secondo clic poteva avviare una nuova scrittura dopo l’errore del modulo. In `gmSession.ts`, `confirmedWithin` limita la rilettura a 10 s. Scaduto il termine si attende solo la ricevuta già in coda. Il modulo si libera dopo 20 s e resta possibile la conferma tardiva di una scrittura già inviata.
2. Cambiando PG si tornava alla lettura ordinaria. La scrittura locale faceva sembrare presente il membro rimosso e la nuova ricevuta mancava di `createdAt`. Ora la ricevuta è condivisa per codice e account perché non contiene dati del PG. Al nuovo clic durante un rientro si legge il membro in transazione anche se cambia la scheda. Solo l’assenza confermata in tempo e la scelta ancora valida consentono una nuova registrazione con `createdAt`. Se il membro è presente resta una sola registrazione. Alla conferma, `namesForSheet` confronta il membro precedente con la scelta finale per evitare che Ezren erediti i nomi di Valeros.

Altri lettori controllati: `GMSessionPage` e `MainMenu` per l’ingresso, `SessionSheetSwitch` per il cambio a tavolo attivo, `joinWithSessionMember` per il membro locale, `SessionQueue` per l’avviso e `gmSessionLogic` per i nomi dei tiri senza ID. `firestore.rules` invariato. Aggiornata solo B1323 nel registro.

## Esito del primo correttivo
Correttivo sul ramo `claude/codex-seguiti-2-fix`, base `20dba6e42`, porta 5195 e sessione finta. Sonde, risultati JSON e PNG in `qa-codex/seguiti-2-fix`. Nessun commit, push o PR.

## Correttivo dopo la revisione
- B1320–B1322. Il messaggio assoluto scorreva fuori schermo. La home di chi ha effettuato l’accesso riserva un’intestazione fissa per account e avvisi. Scorrono i comandi e la lingua sotto l’intestazione, anche quando il messaggio è un rifiuto.
- B1323. Un nuovo clic durante un rientro sospeso riutilizzava una ricevuta senza timbro di creazione. Ora solo il nuovo tentativo esplicito controlla il membro in transazione, perché la scrittura locale in coda può nascondere la rimozione. Se manca e il tentativo è ancora valido, parte una nuova registrazione. A membro presente resta la ricevuta condivisa. Nessuna modifica alle regole Firestore.
- B1324. La larghezza minima fissa di 250 px faceva andare a capo le condizioni anche per «Orco 2». La riga ora tiene conto della larghezza del nome.
- B1327. Il Blob UTF-8 sostituiva i surrogati isolati con U+FFFD. In quel solo caso il download è un file `.json` con una singola stringa. Per riavere il valore originale usare `JSON.parse(await file.text())` una sola volta. Per il testo valido restano `.txt` e contenuto grezzo. Revoca dell’URL dopo 10 secondi come in `characterExport.ts`.
- B1328. La nota «(bleed)» o «(sanguinamento)» lascia invariato il primo danno già tipizzato e rende persistente il secondo. Le durate casuali in turni, minuti e ore, singolare e plurale IT/EN, escono dal tiro come i round. Player Core p. 409 e glossario, voce bleed. Il sanguinamento è un danno persistente. Nessun cambio a cumulo, scadenze o regole del critico.
- B1329. La conferma copriva solo i comandi dell’editor. La pagina intercetta anche i link interni aperti nella stessa scheda, inclusi menu mobile e barra laterale, e protegge la chiusura con `beforeunload`. Nessun blocco comune per i link nel router dell’app. La verifica rilegge l’archivio anche prima dell’evento storage.
- B1330. L’inventario non trovava `GMDamagedCopies` perché senza copie il componente restituisce null. In `testoIt.audit.test.ts` il campione prepara una vera chiave con `damagedKey`, ci mette `{bad`, apre il pannello e verifica la presenza della riga. `NON_MONTATI` invariato.

Altri lettori controllati: `SessionQueue`, `SessionQueueGate`, `ResponsiveLayout` (link desktop e telefono), `SessionPanel`, `gmArchiveRecovery`, `GMMonsterStatBlock` (tiro sul testo originale), `monsterDamageTextIt` (resa a schermo), `SummonCard` e `gmSession` (lettura indipendente del membro anche per la rimozione). Mappe aggiornate. Le voci B1320–B1329 restano nel file dei seguiti per il coordinatore.

## Esito del lotto iniziale
Riprodotte e corrette le dieci voci, B1320–B1329. Ramo `claude/codex-seguiti-2`, senza commit, push o PR. Prove Playwright locali sulla porta 5195 con sessione finta. Sonde e PNG in `qa-codex/seguiti2`.

## File e comportamento
- B1320. Il selettore fisso della lingua scavalcava gli ultimi pulsanti. Ora segue il fondo della home che riserva spazio per account e lingua, anche quando deve scorrere.
- B1321. L’arrivo della conferma cambiava margini e spaziatura. Lo spazio è stabile per chi ha effettuato l’accesso. L’avviso con chiusura e doni si trova a fianco dell’account o sotto su telefono. A 812×375 e 1280×600 rimane sopra il titolo. Prima, durante e dopo, le coordinate del pacchetto coincidono nelle 14 combinazioni di lingua e finestra.
- B1322. Il modulo smontato non poteva mostrare il rifiuto. `gmSession.ts` conserva la risposta anche dopo la scadenza del modulo e segnala il rifiuto a `SessionQueueGate` e `SessionQueue`. Una richiesta invalidata non genera avvisi. La conferma e il rifiuto durano otto secondi e si possono chiudere. Testi in `en.ts` e `it.ts`.
- B1323. La ricevuta includeva sempre entrambi i timbri necessari per creare il membro. Ora il client legge anche il proprio membro alla richiesta. Se esiste, la ricevuta omette il timbro di creazione. Se il GM lo cancella prima dell’arrivo della scrittura, il server nega la ricreazione (`firestore.rules`, righe 53–72, invariate). Una nuova richiesta esplicita col codice può entrare. È una protezione per il rientro già avviato, non un divieto permanente. Il client non può distinguere una rimozione anteriore alla prima lettura del membro da un nuovo ingresso.
- B1324. La larghezza minima della riga comprendeva anche casella, numero e icone. Con una condizione i comandi restano accanto al punteggio e le condizioni possono andare sotto. A 1440 IT con Spaventato 1 il nome base passa da 70 a 229 px.
- B1325. I vecchi tiri senza ID riconoscevano solo il nome attuale. `gmSession.ts` conserva nel membro fino a dieci nomi precedenti dello stesso PG anche quando si ricollega. `gmSessionLogic.ts` li usa solo per tiri senza ID. Un altro PG inizia senza questi nomi. Resta il limite dei vecchi tiri fra omonimi.
- B1326. La nota si perdeva in due passaggi. `GMEncounterLibrary` la consegna con PF e CA e `addMonsterCopies` la inserisce in ogni copia. Il commento resta nei dati privati del GM.
- B1327. Nessun lettore mostrava le copie. In `GMMonstersPage` → Editor Bestiario, `GMDamagedCopies` mostra la raccolta, l’eventuale registro delle eliminazioni e la data. Scarica il testo grezzo in .txt senza interpretare il JSON. Conferma la cancellazione di una sola chiave, ricontrollando il proprietario. Nessun comando se non ci sono copie. I dati correnti e gli altri account restano intatti.
- B1328. In `monsterDisplay.ts` i dadi di durata in round restavano nel tiro, due congiunzioni non separavano i termini, una nota di sanguinamento sostituiva un tipo già espresso e la CD senza virgola impediva di riconoscere il persistente. Player Core p. 409, il sanguinamento è persistente. Qui si interpreta testo libero senza modificare la regola. «1d6 (bleed)» rimane persistente, «2d6+3 slashing (bleed)» resta tagliente. Nessun JSON di contenuto coinvolto.
- B1329. La selezione azzerava la bozza. `GMMonstersPage` rilegge l’elenco anche prima della notifica da un’altra scheda e chiede conferma per un altro mostro, Crea mostro e le altre due linguette. «Salva come nuovo» resta disponibile.

Altri lettori controllati: MainMenu, GMSessionPage, SessionLink, SessionQueueGate, SessionQueue, watchMembers, initiativeOrder, clearSessionRolls, addMonsterBatch, splitMonsterStats, CombatantStatsEditor, GMArchiveWarning e accountArchive. Per il danno, GMMonsterStatBlock usa la stessa analisi per tipo, formula iniziale, persistente, spargimento, critico e triplo. Aggiornate le mappe di app e CSS e il registro B1320–B1329. Le voci originali restano in seguiti-in-attesa.md.

## Misure CSS
### Correttivo rispetto a 20dba6e42
Letto `docs/CSS-MAPPA.md`, inclusa la lista finale. In `components.css` sono definiti la home e il messaggio globale. In `gm-session.css` sono definite le righe del tracciato e le soglie del contenitore. Il telefono conserva il proprio layout. Scatti Chromium del kit locale con `probe.mjs`, sessione finta. Le coordinate sono in pixel CSS arrotondati.

| Finestra | Avviso, y in cima e in fondo IT/EN | Larghezza | Altezza conferma / rifiuto | Pacchetto y IT / EN |
|---|---|---|---|---|
| 320×568 | 80 | 296 | 68 / 72 IT, 68 / 68 EN | 450 / 450 |
| 360×640 | 80 | 336 | 68 / 68 | 482 / 482 |
| 375×667 | 80 | 351 | 68 / 68 | 496 / 496 |
| 812×375 | 12 | 464 | 68 / 68 | 225 / 225 |
| 1280×600 | 12 | 512 | 68 / 68 | 431 / 389 |
| 1440×900 | 12 | 512 | 68 / 68 | 581 / 539 |

Conferma e rifiuto, IT ed EN, in cima e a fondo pagina. Nessuna sovrapposizione con account, titolo, sottotitolo, pulsanti e lingua, nessuno spostamento tra prima, durante e dopo. A queste sei dimensioni il contenuto ora entra per intero. Provati anche 375×812 e 320×440. In quest’ultima finestra si scorre davvero di 125 px, il riquadro resta a y 80 e il contenuto scorre sotto il limite dell’intestazione a y 160. In tutto 64 combinazioni.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .gift-notice IT/EN | 512×68 | 512×68 | 351×68 | 351×68 |
| .hero-title IT/EN | 600×70 | 600×70 | 351×44 | 351×35 |
| Pacchetto IT | 292×69 | 292×69 | 320×64 | 320×44 |
| Pacchetto EN | 182×69 | 182×69 | 320×64 | 320×44 |
| Lingua IT | 118×53 | 118×53 | 118×53 | 118×53 |
| Lingua EN | 115×53 | 115×53 | 115×53 | 115×53 |
| .gm-combatant-line Orco 2 | 712×76 | 712×44 | 331×153 | 331×153 |
| .gm-combatant-line nome lungo | 710×75 | 710×76 | 329×171 | 329×171 |
| .gm-combatant-name-base lungo IT | 229×17 | 337×17 | 81×35 | 81×35 |
| .gm-combatant-name-base lungo EN | 230×17 | 337×17 | 81×35 | 81×35 |

Home a 375×667, tracciato a 375×812. Anche a 1024×768 «Orco 2» passa da 824×76 a 824×44 nelle due lingue, con Spaventato 1. Il nome lungo passa da 334 a 337 px e si legge interamente a 1024 e 1440. Al giro di critica il comando PNG finiva ancora sulla terza riga a 1024 IT (60 px). Ridotte le distanze fra i controlli finché icona e PNG sono rimasti affiancati. A 320×568 il titolo scorreva di 21 px, ora resta intero anche a fondo pagina. Per la versione definitiva usare `finale-*-false.json` per la home e `conferma-*-true.json` per il tracciato.

### Lotto iniziale
Letto docs/CSS-MAPPA.md, inclusa la lista finale. In `components.css` vivono home e avvisi globali. In `gm-session.css` vive la tabella comune del GM. Misure dei riquadri in px, con conferma sulla home e Spaventato 1 in tabella.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .hero-minimal EN | 600×315 | 600×315 | 311×556 | 351×480 |
| Pacchetto EN | 182×69 | 182×69 | 311×69 | 320×64 |
| .language-toggle-btn EN | 115×53 | 115×53 | 115×53 | 115×53 |
| .gift-notice EN | 1416×68 | 512×68 | 351×68 | 351×68 |
| .gm-combatant-line IT | 710×44 | 710×75 | 329×171 | 329×171 |
| .gm-combatant-name-base IT | 70×17 | 229×17 | 81×35 | 81×35 |
| .gm-damaged-copy Mostri IT/EN | assente | 1254×59 | assente | 285×95 |
| .gm-damaged-copy registro IT/EN | assente | 1254×59 | assente | 285×119 |

Le righe delle copie sono in `gm-monsters.css`, caricato dall’editor. Contenitore 1288 e 319 px. Download del testo `{bad` identico a 375 in entrambe le lingue, due righe dopo Annulla e una dopo Elimina. Tracker EN a 1440 da 73 a 230 px di nome. A 375 resta 81 px. La sonda ha atteso anche la scadenza naturale della conferma a 375×812 in entrambe le lingue.

## Test visti rossi prima del fix
### Ultimo correttivo B1323
- `GMSessionPage.tavolo.dom.test.tsx` › la rilettura scaduta non ricrea il membro rimosso dopo il ritorno alla home. Due tentativi di registrazione, membro ricreato, sessione attiva e un avviso di ingresso. Verde dopo il limite alla rilettura.
- Stesso file › altro personaggio al primo clic col rientro in coda, rimozione e reinvito. Con rimozione mancava «Ezren 0». Senza rimozione partivano due registrazioni.

### Correttivo
- Chromium, `probe.mjs prima`. A 320×568 la conferma finiva sopra lo schermo in entrambe le lingue. «Orco 2» con una condizione occupava 76 px anziché 44 a 1440 e 1024.
- Controprova `base-locale.mjs base` con `components.css` di `20dba6e42`. Nel primo giro il clic sulla × poteva riportare la pagina in cima prima del rifiuto. Ripristinando ogni volta lo scorrimento istantaneo, a fondo pagina sia conferma sia rifiuto iniziavano a y −80 IT e −106 EN a 320×568, −8 a 360×640 e −65 IT a 812×375. In cima erano visibili. Per questa ripetizione la porta 5195 era già occupata da un processo diverso. Vite ha servito le richieste di Chromium in memoria con la sessione finta, senza contattare quel processo.
- `GMSessionPage.tavolo.dom.test.tsx` › dopo la rimozione un nuovo Entra riesce anche con il vecchio rientro in coda. La tabella era vuota invece di contenere «PG 0».
- `GMStrumenti.archivi.dom.test.tsx` › uscita verso /, /characters, /browse, /join e /sheet. Zero conferme invece di una. «Scarica conserva il testo» falliva per la revoca immediata in tutti e tre i casi e per il formato errato con ciascuno dei due surrogati isolati.
- `monsterDisplay.test.ts` › seguiti 2, tre casi con un secondo dado tipizzato davano 2d6+3+1d6. «Esclude la durata» dava 1d6+1d4 in tutti i dodici casi.
- `testoIt.audit.test.ts` › inventario, unica voce assente `src/components/desktop/GMDamagedCopies.tsx`. Il primo avvio si era fermato prima delle asserzioni per EPERM su `audit-out/testoIt.json`. Riprodotto con `AUDIT_OUT` nello scratchpad.
- I due controlli aggiuntivi del giro di critica (rimozione successiva al secondo Entra e chiusura prima/dopo Salva come nuovo) sono stati eseguiti direttamente sulla correzione.

### Lotto iniziale
- Chromium, `probe.mjs prima`. A 375×667 EN il pacchetto finiva a y 644 e la lingua iniziava a 590. A 375×812 EN il pacchetto saltava da 643 a 577. A 812×375 e 1280×600 EN l’avviso iniziava a 219 e 444 contro fondo pulsanti 347 e 458. Tabella come sopra.
- `monsterDisplay.test.ts` › seguiti 2, sei casi rossi, compresa la variante DC in inglese.
- `GMSessionPage.tavolo.dom.test.tsx` › seguiti 2, rifiuto dopo la scadenza senza avviso e rimozione durante il rientro con membro ricreato.
- `GMSessionPage.tavolo.dom.test.tsx` › dopo la rinomina resta il tiro senza id. «Luna 0» anziché «Luna 19». Al giro di critica, altro rosso dopo Disconnetti e rientro. Ora le ricevute condivise conservano anche i nomi.
- `GMSessionPage.incontri.dom.test.tsx` › commento privato su entrambe le copie. Entrambi i campi erano vuoti.
- `GMStrumenti.archivi.dom.test.tsx` › copia illeggibile locale, zero righe invece di una. «Prima di abbandonare la bozza» rosso per ciascuna delle quattro destinazioni, nessuna conferma.

## Da ricontrollare nel browser
### Ultimo correttivo B1323
Sessione finta `openJoin`, codice ABCD1234, Valeros scollegato (account io), guerriero PG (`pg-io`). Il simulatore trattiene la prima scrittura del membro. Da /join scegliere PG, digitare ABCD1234, premere «Entra nella sessione» e attendere «Errore di connessione alla sessione».

1. Trattenere la lettura in transazione prima che legga il membro. Premere ancora «Entra nella sessione», attendere il secondo errore, tornare alla home. Il GM rimuove Valeros. Rilasciare prima la lettura e poi la scrittura. Nessun «Sei entrato nella sessione.», nessun collegamento attivo, Valeros resta assente.
2. Con la stessa preparazione e il secondo guerriero Ezren (`b`) già disponibile, dopo il primo errore il GM rimuove Valeros e comunica di nuovo ABCD1234. Selezionare Ezren e premere una volta «Entra nella sessione». Rilasciare la coda. La tabella mostra «Ezren 0». Ripetere senza rimuovere Valeros. Stesso risultato con un solo tentativo di registrazione.

### Correttivo
1. `scenaGiocatore` con `scripts/qa/gm/bestiario.json`, home, dimensioni della tabella sopra e 320×440. Scorrere fino alla lingua, attendere separatamente conferma e rifiuto e premere ×. A 320×440 il pulsante Pacchetto resta a y 324 a fondo pagina e il messaggio a y 80. Ripetere in cima, IT ed EN.
2. `scenaGM` di `probe.mjs`, Pannello GM → Iniziativa, PF 6/6, CA 16 e Spaventato 1. Controllare «Orco 2» e «Creatura delle profondità del castello incantato 1» nella stessa colonna. Il numero di copia rimane visibile, espandendo la riga il nome è intero.
3. Fixture `openJoin`, Valeros scollegato. Ingresso con ABCD1234 e scrittura sospesa. Dopo l’errore di connessione il GM rimuove Valeros e lo invita nuovamente. Premere Entra una volta prima di sbloccare la scrittura. Alla ripresa compare «PG 0». Se si omette il secondo clic o il GM rimuove dopo quel clic, nessun membro ricompare.
4. Guerriero goblin della stessa fixture GM, Editor Bestiario → Attacchi → Formula danni e tipo → Scrivi a mano. Con `2d6+3 slashing plus 1d6 slashing (bleed)`, con `fire` al posto del secondo `slashing` e con `2d6+3 tagliente più 1d6 tagliente (sanguinamento)`, Tira danno dà 2d6+3 e Danno persistente 1d6. Con `1d6 fire for 1d4 minutes` e `1d6 fuoco per 1d4 minuti` si tira solo 1d6, anche cambiando minuti con turni o ore.
5. Fixture `editor.mjs`, Editor Bestiario → Copie illeggibili → Scarica le due righe. Mostri dà il testo `{bad 🐉` invariato. La copia del registro contiene una stringa JSON che, letta una volta, finisce con l’unità UTF-16 DFFF.
6. Stessa fixture, due finestre. Rinominare il primo mostro in Bozza e cancellarlo nell’altra finestra. Selezionare Home dalla barra a 1440 o dal menu ☰ a 375. Annulla lascia «Bozza» e «Salva come nuovo». Conferma apre la home. Ripetere con Personaggi, Nuovo, Sfoglia e Sessione. Dopo Salva come nuovo non deve chiedere conferma.
7. Per B1330 aprire la prima copia del punto 5 in italiano. Nell’audit si deve leggere la riga con Mostri, Scarica ed Elimina.

### Lotto iniziale
Usare solo sessione finta. Le condizioni di rete, le copie danneggiate e i tiri vecchi sono precondizioni della fixture. La rete controllabile è quella delle prove DOM del tavolo, non quella di produzione.

1. Home, `scenaGiocatore` di scripts/qa/sessione-finta.mjs con gm/bestiario.json. Aprire / in EN e IT a 375×667, 360×640, 320×568, 812×375, 375×812, 1280×600 e 1440×900. Scorrere fino alla lingua, aprire Pacchetto personalizzato, chiuderlo, cambiare lingua. Nessuna intersezione con Pacchetto o Pannello GM.
2. Stessa scena, sonda `probe.mjs finale`. Attendere «Sei entrato nella sessione.» e la scadenza a 375×812, usare la × nelle altre finestre. Pacchetto sempre a y 618 a 375×812. Nessun pulsante sotto il riquadro a 812×375 e 1280×600.
3. Fixture `ingressoDalMenu`, PG guerriero pg-io al tavolo finto ABCD1234 con scrittura sospesa. Menu → codice ABCD1234 → Entra → Torna alla home. Al rifiuto compare «Ingresso nella sessione non riuscito.», chiudibile una volta, nessun collegamento.
4. Fixture `openJoin`, Valeros scollegato. Entra nella sessione → ABCD1234 → Entra nella sessione → Home. Mentre la ricevuta è sospesa, il GM sceglie Rimuovi dalla sessione per Valeros e conferma. Alla ripresa, nessun membro e stesso avviso del punto 3. Ripetendo l’ingresso con il codice si legge «PG 0».
5. `scenaGM` della sonda con «Creatura delle profondità del castello incantato 1», Spaventato 1, PF 6/6 e CA 16. Pannello GM → Iniziativa a 375 o tavolo a 1440. A 1440 il nome base ha almeno 229 px. Espandere la riga per leggere il nome intero e il numero.
6. Fixture del test «dopo la rinomina», pg-io Valeros con iniziativa 19 senza ID. Rinominare in Luna → Disconnetti → rientrare con ABCD1234. Il GM sceglie Pulisci tiri. «Luna 19» prima e dopo.
7. Fixture `preparaAgguato` con Orco e Fabbro. Incontri → Agguato → Avvia nella sessione. Espandere Orco 1 e Orco 2, leggere «di guardia» in Commento. Sul Fabbro il campo è vuoto. Il giocatore non vede la nota.
8. Fixture copie di `probe.mjs finale`. Editor Bestiario → Copie illeggibili su questo dispositivo (2) → Mostri → Scarica. File .txt con `{bad`. Elimina → Annulla lascia due righe, Elimina → conferma lascia solo il registro della Libreria oggetti.
9. Guerriero goblin di `scripts/qa/gm/bestiario.json` senza condizioni. Editor Bestiario → Attacchi → primo attacco → Formula danni e tipo → Scrivi a mano. Inserire una formula alla volta e premere Tira danno e, se presente, Danno persistente. Con «1d8+4 tagliente con 1d4 round» si tira 1d8+4. Con «1d8+4 slashing with 1d6 bleed» o «1d8+4 tagliente più 1d6 fuoco (persistente CD 15)» iniziale 1d8+4 e persistente 1d6. Con «1d8+4 tagliente più 1d4 sanguinamento ed altri 1d6» iniziale 1d8+4+1d6 e persistente 1d4. «2d6+3 slashing (bleed)» dà il solo 2d6+3.
10. Editor Bestiario, due finestre con Orco e un secondo mostro. Rinominare il secondo in Bozza e, nell’altra finestra, eliminarlo. Nella prima scegliere Orco, Crea mostro, Archivio creature o Tavolo di Gioco & Combattimento. Annulla conserva «Bozza» e «Salva come nuovo». Conferma cambia selezione.

## Checklist
Per l’ultimo correttivo B1323 valgono le verifiche di ingresso dei punti 1, 10, 12, 14, 15 e 16. Al giro di critica, cambiando PG senza rimozione è emersa una seconda registrazione. La prova ora richiede una sola scrittura della ricevuta e nessun nome ereditato. Gli altri punti riguardano il lavoro precedente. Questo intervento non modifica aspetto, stringhe o regole di gioco.

1. Sì per ciascun difetto, rossi e misure elencati sopra. Le due controprove successive sono indicate separatamente.
2. Sì, testi IT ed EN.
3. Sì, etichette delle copie localizzate senza chiavi di storage.
4. N.a. per slug e ID Foundry.
5. N.a. per livello.
6. N.a. per pannello situazionale.
7. N.a. per inventario.
8. Sì, home, tavolo ed editor a 1440 e 375. Schede PG escluse.
9. Sì, dadi persistenti e iniziali separati.
10. Sì, verificati file e comportamenti sul diff.
11. Sì, Player Core p. 409 per il sanguinamento. Nessuna modifica alle regole dei critici o alle durate.
12. Sì, rientro con rimozione prima o dopo il nuovo clic, annullamento dell’uscita, uscita dopo Salva come nuovo, nomi brevi e lunghi su tre larghezze e scorrimento oltre le sei finestre richieste.
13. N.a. per estensioni a oggetti.
14. Test mirati e controlli riportati sotto.
15. Sì, lettori elencati sopra.
16. Sì, controllati identità del personaggio, account, copia numerata e chiavi delle copie.

## Comandi eseguiti
### Ultimo correttivo B1323
- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1` su `GMSessionPage.tavolo.dom.test.tsx`. Due rossi iniziali. Dopo il primo fix, 25 verdi e due rossi sul cambio PG, inclusa la controprova senza rimozione. Dopo il secondo, 75 verdi con filtro `QA28|seguiti 2|conferma smarrita|rientro`, inclusi reinvito dello stesso PG, rimozione senza altri clic, conferme tardive e cambio di account.
- `tsc -p <qa>/seguiti-2-fix/tsconfig.json --pretty false` con cache separata nello scratchpad, verde. La configurazione mirata del primo correttivo comprende entrambi i file TS/TSX modificati.
- Vitest sugli otto file collegati, 118 verdi (`gmSessionLogic`, `gmSessionStorageQuota`, `gmSessionClose`, `SessionSheetSwitch`, `DeleteSessionControl`, `GMSessionPage.personaggioEliminato`, `importCycles`, `bugRegistryAreas`). Con `vitest.isolated.config.ts`, 44 verdi in `gmSessionRemoved` e `gmSessionDeleted`. Tutti i comandi in sequenza.
- `npm.cmd run check:delegato -- --base 9ff9eb5c7 --no-tsc --allow "src/services/gmSession.ts,src/pages/GMSessionPage.tavolo.dom.test.tsx,docs/report/seguiti-2-tavolo-codex.md,docs/BUG-REGISTRO.md"` verde con `flags.cjs` dello scratchpad per un solo fork e cache disabilitata. ESLint pulito su entrambi i file, fixture QA e due file di test completi verdi, incluso il tavolo già provato col filtro. `git diff --check` pulito. test:guardie non eseguito, nessuna PR prevista.

### Correttivo
- `npm.cmd run generate:pf2e-data`, dati invariati. Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`. Prima 24 fallimenti mirati, poi 52 verifiche verdi su ingresso, copie, bozze e danni in tre file, comprese le prove di connessione assente e conferma smarrita.
- Solo `src/audit/testoIt.audit.test.ts` con `vitest.audit.config.ts`, prima rosso all’inventario, poi verde (10 passati, 3 esclusi in modalità campione, 206,54 s). In `audit-verde/testoIt.json` il componente risulta montato nello scenario «bestiario illeggibile», zero errori.
- `QA_PORT=5195`, sonde `probe.mjs` ed `editor.mjs conferma` avviate dalla radice del worktree. Chromium ha scaricato e verificato entrambi i file in IT e EN, annullato Home dalla barra a 1440 e dal menu a 375, poi confermato sul telefono.
- `tsc -p <qa>/tsconfig.json --pretty false` sui sette file TS/TSX compresi dal progetto (l’audit è escluso da tsconfig). Primo giro rosso per il tipo dell’ID della ricevuta. Con il tipo comune `Registration` il controllo è verde.
- Vitest mirato, 231 test verdi in 15 file, inclusi i 9 di `importCycles.test.ts`, registro, stili, formule dell’editor, icone, triplo, evocazioni e resa italiana dei Colpi. Con la configurazione isolata, 74 verdi in tre file (`foundryCreatureToGMMonster`, `gmSessionRemoved`, `gmSessionDeleted`). I conteggi dei diversi giri si sovrappongono.
- `npm.cmd run check:delegato -- --base 20dba6e42 --no-tsc --allow …` sui 14 file del correttivo, senza `--audit`, con `flags.cjs` per il singolo fork e la cache disabilitata. Verde, inclusi ESLint sugli otto TS/TSX, parità delle chiavi, fixture QA e sette file di test collegati. `git diff --check` pulito. test:guardie non eseguito, nessuna PR nel brief.
- `node <qa>/creature.mjs prima` e `node <qa>/creature.mjs dopo` dalla radice del worktree, confronto con `git show e7e8a1ef0:src/utils/monsterDisplay.ts`. Convertite tutte le 6.121 creature dell’indice, 12.283 attacchi. Zero differenze in iniziale, persistente, spargimento e tipo sia sul testo di origine sia sulla resa italiana in entrambi i giri.

### Lotto iniziale
- `QA_PORT=5195 node <scratchpad>/seguiti2/probe.mjs` nelle fasi prima, dopo e finale. Chromium e Vite chiusi in ogni giro. Nessun ascolto residuo su 5195.
- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. 513 test verdi in 18 file in 242 s, inclusi i 268 del tavolo, i nove di `importCycles.test.ts`, i controlli del registro e degli stili, le prove di formule, tipo e triplo dello statblock e quelle della libreria incontri. Le prove precedenti sui singoli difetti si sovrappongono a queste e non si sommano.
- `tsc -p <scratchpad>/seguiti2/tsconfig.json --pretty false` sui 14 file TS/TSX, con configurazione del progetto, dichiarazioni e prova del manifest. Verde. Senza la prova del manifest mancavano le dichiarazioni ES2022 usate dalle dipendenze.
- `npm run check:delegato -- --base e7e8a1ef0 --no-tsc --allow …` sui 21 file del lotto, senza audit. Verde, inclusi ESLint sui 14 file TS/TSX, parità IT/EN, fixture QA e 13 file di test collegati. Il precaricamento di `flags.cjs` dallo scratchpad applica anche qui il limite di due processi Vitest e disabilita la cache. TypeScript mirato eseguito separatamente.
- test:guardie non eseguito. Nessuna PR prevista dal brief. Import e controlli mirati eseguiti separatamente.

## Non verificato
Ultimo correttivo B1323 provato sul modulo in happy-dom con Firestore finto. Nessun browser esterno, emulatore, backend reale, build, suite completa, audit o `tsc -b` completo. I test simulano le scadenze. Non misurano la latenza reale.

Nessun login, backend reale, telefono fisico, build, suite completa, altri audit o tsc -b completo. Le gare fra scritture sono provate con Firestore finto. Le prove Chromium usano misure e scatti mirati del kit. La protezione della bozza copre i collegamenti e la chiusura della pagina. Il pulsante Indietro per cambi interni alla cronologia SPA non è coperto.

## Decisioni richieste
Nessuna. I dieci nomi limitano la dimensione del documento del membro. Il recupero dei tiri senza ID richiede che la rinomina sia pubblicata dal client aggiornato.

## Candidato strumento
Nel controllo degli avvisi, confrontare anche le coordinate dei pulsanti prima, durante e dopo la scadenza, in cima e in fondo. Ripristinare la posizione di scorrimento tra i messaggi perché il clic sulla × può riportare la pagina in cima.

Candidato hook: errore EPERM su `audit-out/testoIt.json` → impostare `AUDIT_OUT` nello scratchpad prima del giro, come già indicato nelle lezioni.
