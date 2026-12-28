# QA 28, gruppo C — sessione e cloud

## Esito

27 dicembre 2026. Corretti i nove difetti B1161–B1169 su `claude/codex-qa28-c`, senza commit, push o PR. Nessun accesso reale.

## Quarto giro

Corretti B1181–B1184 sulla base `7581239d2`, ramo `claude/codex-qa28-c`. Solo Firestore simulato ed emulatore locale.

### B1181

Regressione di B1176. In `gmSession` il cambio di personaggio al tavolo già attivo aggiorna il membro locale e accoda la pubblicazione delle statistiche con il relativo identificativo. Vale sia per `SessionSheetSwitch` sia per «Usa questo personaggio». Le conferme non riattivano la sessione. Il primo ingresso continua ad attendere la registrazione. `SessionQueue` ricontrolla il membro dopo il calcolo per scartare pubblicazioni superate da un cambio in un'altra scheda.

### B1182

`GMSessionPage` conserva il codice digitato durante ingresso e disconnessione. Azzera la digitazione al cambio di invito o account. Il codice generato resta nel promemoria e sparisce dopo l'ingresso riuscito.

### B1183

Nella stessa pagina una frase spiega perché c'è un codice in attesa. Il comando è «Scarta il codice» o «Discard code». Testi in `it.ts` e `en.ts`.

### B1184

`discardMissingGmless` in `gmSession` riusa la verifica del server quando viene mostrato o riutilizzato un codice in attesa. «Crea sessione senza GM» può così creare subito il nuovo tavolo. Anche «Entra nella sessione» scarta un codice in sospeso se il server conferma che il tavolo manca.

Altri lettori controllati: `MainMenu`, `GMSessionManager`, `SessionSheetSwitch`, `useSessionCharacterRole`, `SessionQueue`, `sessionMemberStorage`, `pendingGmless`, `shareSessionRoll` e gli ascolti in `gmSession`. Aggiornata MAPPA-APP §2.10.

### Test visti rossi prima del fix del quarto giro

In `GMSessionPage.tavolo.dom.test.tsx`, gruppo «QA28 quarto», la pubblicazione ordinaria lasciava il vecchio identificativo, entrambi i pulsanti lasciavano Valeros sul dispositivo e una modifica produceva una riga con nome Valeros e id di Kyra. A → B → A lasciava B al tavolo, anche con uscita prima della conferma. Tutte e cinque le prove sono passate dopo la modifica.

B1182 · «dopo Disconnetti resta il codice digitato» trovava il campo vuoto. B1183 · le due prove «QA28 ter» sul recupero del codice e sullo scarto durante la registrazione fallivano per frase e comando mancanti. Aggiornata l'etichetta attesa come da brief. Sette prove superate, inclusi gli inviti.

B1184 · «tavolo in sospeso sparito dal server» falliva nei tre percorsi, ricarica, creazione e ingresso. Rimaneva il codice precedente e la seconda transazione non partiva. Aggiunta dopo il fix la controprova senza rete, che conserva il codice. Le 13 prove mirate sono passate.

Giro di critica. Ho lasciato sul server una CD di Percezione 31 che mancava in locale e ho ripetuto i cambi da Menu e da /join. La CD restava anche su Kyra. Al cambio di personaggio ora si cancellano tutte le CD facoltative assenti nella nuova scheda. Anche «creare un altro tavolo e uscire conserva il codice digitato prima» era rosso. Ho rimosso la scrittura automatica nel campo alla creazione, lasciando al giocatore «Usa codice» se ha già digitato o ricevuto un altro codice.

### Verifiche del quarto giro

Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta con limite di tempo. In questo worktree manca `fast-check`. Come nei giri precedenti, configurazioni temporanee per leggere in sola lettura la versione 5.0.1 dal worktree vicino.

- Prima del giro di critica, 31 file della sessione con 623 prove superate. Poi 34 file con 3.771 superate e 32 saltate da `qaFixtures`, compresi i dizionari, le guardie dei testi in `src/i18n`, `italianLiteralPropsScan`, `archetypeLabels`, `importCycles`, `storageWritesScan` e `bugRegistryAreas`.
- Dopo le ultime modifiche, `tsc -p` mirato ai sei file TS e TSX, alle dipendenze e alle dichiarazioni del progetto (ES2022, DOM, DOM.Iterable) ed ESLint degli stessi sei file senza errori o avvisi.
- Ripetuti i 31 file della sessione e `importCycles`, 633 prove superate in 169 s. Inclusi i 232 casi di `GMSessionPage.tavolo.dom.test.tsx`. Altri 402 file fra importatori e percorsi collegati, 7.771 superate e una saltata da `classFeatureDescriptionsIt` in 284 s.
- Altri 159 file DOM, 1.809 superate e una fallita in `AuthContext.app.dom.test.tsx` › «un dono e una pubblicazione in ritardo non usano il personaggio omonimo di Bruno». Avevo passato l'id come secondo argomento a `publishSessionCharacter`. Ho mantenuto la firma originale, spostando il controllo della selezione in `SessionQueue`. Prova invariata. Ripetuti insieme i 31 file della sessione, `importCycles` e l'intero file di `AuthContext` (106 prove). Tutte le 739 prove superate in 166 s.

- Pagine della scheda, elenco e GM, 40 file e 798 prove superate. Con `-c vitest.isolated.config.ts` otto file mirati, 98 superate. Con `-c vitest.audit.config.ts` le sole guardie `testoItLib`, `testoIt` e `testoItEn` in modalità normale, 83 superate e quattro saltate in 165 s.
- Con `-c vitest.emulator.config.ts gmSessionDelete.emulator.test.ts` 12 superate, Java 25 su 127.0.0.1 e progetto demo. Emulatore fermato. Ripetuti TypeScript ed ESLint dopo la modifica alla coda, entrambi puliti.
- Ultimo esito per file, senza contare due volte le ripetizioni, **678 file, 14.967 prove superate, 37 saltate, nessun fallimento**. Rimosse le due configurazioni temporanee. `git diff --check` pulito.

### Non verificato nel quarto giro

Nessun browser, login, sito pubblicato o backend reale. Nessuna suite completa, build, certificazione, CI, verifica globale dei tipi o audit completi. Esclusi gli audit K9 e del selettore dei talenti, il banco di certificazione e `monsterRowsItScan` che cita il blocco del mostro in un commento. Come nei giri precedenti, `test:guardie` e `check:delegato` non eseguiti come script (durata n.a.) per rispettare la selezione mirata e `--no-cache`. Nessun commit, push o PR. Nessuna decisione richiesta.

La scelta sul tavolo attivo è immediata sul dispositivo. La consegna richiede che torni la rete e che il server accetti la scrittura. Un rifiuto segue la segnalazione già usata per gli aggiornamenti della scheda. Il controllo del codice in sospeso avviene quando compare il promemoria e ai tentativi di ingresso o creazione.

Candidato strumento per le prove di rete. Far variare in modo indipendente il membro sul dispositivo e sul server, includendo campi facoltativi residui, poi verificare la riga intera alla riconnessione.

### Checklist del quarto giro

1. Sì, test rossi per i quattro difetti, compresi i casi trovati al riesame.
2. Sì, due chiavi in italiano e inglese, testo italiano provato nel DOM.
3. Sì, messaggi localizzati senza nomi tecnici.
4. Non applicabile, nessun talento o oggetto.
5. Non applicabile, nessuna soglia di livello.
6. Non applicabile, nessuna modifica al pannello situazionale.
7. Non applicabile, nessuna modifica all'inventario.
8. Sì per i percorsi comuni. Verifica visiva indicata sotto.
9. Sì, nessuna riattivazione alla conferma tardiva, una sola creazione se il codice è valido.
10. Sì, esiti separati per gruppo e per ripetizione.
11. Non applicabile, nessuna regola di gioco.
12. Sì, provati anche campi facoltativi presenti solo sul server e digitazione prima della creazione.
13. Non applicabile, nessuna estensione del catalogo.
14. Sì, ricerca dei moduli e degli importatori, con esclusioni indicate sotto.
15. Sì, lettori elencati sopra.
16. Sì, verificati A → B → A, uscita prima della conferma, cambio di account e invito.

### Da ricontrollare nel browser per il quarto giro

Solo ambiente di prova con rete controllata a 1440 e 375 px. Letta CSS-MAPPA. Nessun CSS modificato. La frase usa la riga esistente `gm-actions-row`.

- Con `O3S1-guerriero-armi-L8` al tavolo, aprire `QFA-14-bardo-spenti-L10`, togliere la rete e scegliere Menu → Usa questa scheda in sessione. Ripristinare la rete dopo 20 s. In Sessione remota → Apri scheda deve aprirsi il bardo di livello 10. Ripetere alternando le due schede e disconnettersi prima di ripristinare la rete. Il Menu deve offrire «Collegati a sessione».
- Con il guerriero, Sessione remota → digitare il codice di un tavolo di prova → Entra nella sessione → Disconnetti. Verificare che il campo contenga lo stesso codice.
- Con il guerriero, Sessione remota → Crea sessione senza GM. Rifiutare la registrazione nel simulatore e ricaricare. Accanto al codice controllare «Hai creato questa sessione ma non sei ancora entrato.» e «Scarta il codice». In inglese controllare «You created this session but haven’t joined it yet.» e «Discard code». Togliere il tavolo dal simulatore, consentire la registrazione e premere «Crea sessione senza GM». Atteso ingresso con codice diverso.

## Terzo giro

Corretti B1176–B1180 sulla base `e93b706ee`, ramo `claude/codex-qa28-c`. Solo prove locali con dati fittizi.

### B1176

Regressione di B1174. `gmSession` limita a 20 secondi l'attesa di ciascuna risposta di ingresso e creazione, come per l'eliminazione. La scadenza libera `useSessionEntry` e `sessionFeedback` mostra «Errore di connessione alla sessione». Le quattro vie per cambiare pannello restano attive. I comandi del GM hanno etichette di attesa indipendenti da quelli del giocatore.

I tentativi di creazione condividono la transazione per account e modalità. Per il membro la scrittura in corso è condivisa per tavolo, account e personaggio. Se si perde la conferma, il nuovo tentativo può verificare il membro sul server. L'attivazione dipende dalla scelta più recente, anche se nel frattempo si è entrati e usciti. Il membro locale si salva in `joinSession` subito prima dell'attivazione, così il fallimento di una richiesta vecchia non ripristina il personaggio sbagliato.

### B1177

`pendingGmless` registra il codice per account alla conferma della creazione. `GMSessionPage` lo mostra al giocatore anche durante la registrazione e alla ricarica. Con un invito diverso resta «Usa codice». Ripetere la creazione recupera il tavolo. «Chiudi» scarta il promemoria e impedisce l'attivazione tardiva. L'ingresso nello stesso tavolo lo toglie anche dal Menu.

### B1178

In `gmSession` una marcatura rifiutata con tavolo confermato intatto porta `confirmedIntact`. In `gmSessionDeletionStatus` questo azzera «Riprendi eliminazione» anche al secondo tentativo. Una lettura senza risposta conserva il valore precedente.

### B1179

In `GMSessionPage` l'avviso del rifiuto riguarda solo la parte giocatore e il codice ancora in attesa. L'errore originale va in console. La scadenza mostra l'errore di connessione accanto al codice.

### B1180

`finishDeletion` trasmette il motivo della disconnessione alle altre schede del GM tramite lo stesso segnale transitorio usato per i giocatori. La scheda che elimina riceve la conferma con il codice. Nessun segnale per un codice diverso dal tavolo attivo.

Altri lettori controllati: `GMSessionManager`, `MainMenu`, `SessionSheetSwitch`, `useSessionCharacterRole`, `SessionQueue`, `SessionRemovedNotice`, `DeleteSessionControl`, `sessionMemberStorage` e gli ascolti di `gmSession`. Aggiornata MAPPA-APP §2.10.

## Test visti rossi prima del fix del terzo giro

- B1176 · `GMSessionPage.tavolo.dom.test.tsx` › ingresso sospeso, cambio pannello immediato e nuovo tentativo dopo 20 secondi. Pannello disabilitato. Nello stesso file › cambiare tavolo e uscire prima della risposta impedisce il rientro tardivo, tornava ABCD1234. In `MainMenu.ingresso.dom.test.tsx` › il menu si sblocca e la risposta tardiva non annulla il cambio di tavolo e la disconnessione, mancava l'errore.
- B1177 · `GMSessionPage.tavolo.dom.test.tsx` › senza GM mostra subito il codice e lo recupera dopo la ricarica fino alla chiusura, il codice era assente. Nello stesso file › senza GM riprovare dopo la scadenza usa lo stesso tavolo e un solo membro, la richiesta non scadeva.
- B1178 · `DeleteSessionControl.dom.test.tsx` › dopo la risposta persa, il server conferma il tavolo intatto, mancava «Elimina sessione». In `gmSessionDeleted.test.ts` › marcatura rifiutata e tavolo ancora intatto, aggiunta la verifica della conferma esplicita, prima assente.
- B1179 · `GMSessionPage.tavolo.dom.test.tsx` › il rifiuto dopo la creazione resta al giocatore e registra la causa. Zero chiamate a console.error e avviso anche nel pannello GM.
- B1180 · `gmSessionDeleted.test.ts` › comunica la cancellazione alla seconda scheda del GM una sola volta. Zero segnali trasmessi. La prova DOM aggiunta dopo la correzione riproduce nella seconda scheda il segnale catturato nella prima e verifica il testo anche dopo la chiusura. Per intercettare la scrittura in happy-dom serve la spia su `localStorage`, perché il metodo è già legato all'istanza.

Giro di critica. Ho riprovato dopo il riavvio sia con scrittura sospesa sia con risposta persa, e ho chiuso il promemoria con una registrazione ancora in attesa. Tutte e tre le prove aggiunte in `GMSessionPage.tavolo.dom.test.tsx` erano rosse prima del controllo del membro confermato e della chiusura. Le due prove sulla transazione di creazione lenta sono state aggiunte dopo la correzione.

## Verifiche del terzo giro

Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta con limite di tempo. Configurazioni temporanee per leggere in sola lettura `fast-check` 5.0.1 dal worktree vicino, come nel secondo giro.

- Primo gruppo di 23 file, 491 prove superate e quattro fallite in `GMSessionPage.personaggioEliminato.dom.test.tsx`. La pagina consultava il promemoria anche a sessione attiva e il modulo simulato non esponeva lo slot. Lettura limitata al modulo di ingresso. Le quattro prove sono passate nel secondo gruppo senza cambiare il test.
- Altri importatori, guardie e ripetizione del file sopra, 151 file con 5.189 prove superate e 32 saltate da `qaFixtures`. Inclusi `importCycles`, `storageWritesScan`, `bugRegistryAreas`, `glossarioVietati`, `formeTestiIt`, `scansioneIt`, `archetypeLabels`, `itDictionaryEnglishScan`, `i18nParity` e `italianLiteralPropsScan`. Terzo gruppo, 18 file e 486 superate.
- Con `-c vitest.isolated.config.ts` otto file, 96 superate. `tsc -p` mirato ai 12 file TS/TSX, dipendenze e dichiarazioni del progetto (ES2022, DOM, DOM.Iterable) ed ESLint degli stessi file senza errori o avvisi.
- Dopo l'ultimo intervento, ripetuti i quattro file `GMSessionPage.*`, 271 prove superate. Con `-c vitest.audit.config.ts` le sole guardie `testoItLib`, `testoIt` e `testoItEn` in modalità normale, 83 superate e quattro saltate in 193 s. Con `-c vitest.emulator.config.ts gmSessionDelete.emulator.test.ts` 12 superate su Java 25, progetto demo e indirizzo di loopback.
- Totale per ultimo esito di ciascuno dei 203 file, 6.359 superate e 36 saltate, nessun fallimento. `git diff --check` pulito. Rimosse le due configurazioni temporanee.

## Checklist del terzo giro

1. Sì, almeno una prova fallita prima della correzione per ciascuno dei cinque punti.
2. Sì, riusati i testi bilingui per connessione, chiusura e recupero del codice. Provato il testo italiano.
3. Sì, nessuna chiave interna o diagnostica tecnica aggiunta all'interfaccia.
4. Non applicabile, nessun talento o oggetto modificato.
5. Non applicabile, nessuna soglia di livello.
6. Non applicabile, nessuna modifica al pannello situazionale.
7. Non applicabile, nessun dato d'inventario.
8. Sì, percorsi comuni e prove DOM. Verifiche visive indicate sotto.
9. Sì, controllati il numero di scritture e le notifiche su entrambe le schede.
10. Sì, verificati i risultati per gruppo e le ripetizioni.
11. Non applicabile, nessuna modifica a regole di gioco.
12. Sì, ricarica, risposta persa e chiusura durante l'ingresso riprodotte e corrette.
13. Non applicabile, nessuna estensione del catalogo.
14. Sì, file toccati e prove degli importatori cercate con grep.
15. Sì, lettori della sessione e del membro locale elencati sopra.
16. Sì, il codice provvisorio è separato per account e dal codice GM. Gli avvisi ricevuti non generano un nuovo segnale.

## Non verificato nel terzo giro

Nessun browser, login, sito pubblicato o backend reale. Nessuna suite completa, build, certificazione, CI, verifica globale dei tipi o audit completi. Esclusi `k9Stats` e `misuraScheda.cert` fra gli importatori indiretti e `monsterRowsItScan` che cita il blocco del mostro solo in un commento. Niente commit, push o PR. Come nel secondo giro, `test:guardie` e `check:delegato` non eseguiti come script (durata n.a.) per rispettare i limiti e la selezione mirata con `--no-cache`. Nessuna decisione richiesta.

Una registrazione già consegnata a Firestore può completarsi dopo la scadenza. Resta vincolata allo stesso documento membro per codice e account. Non riattiva il tavolo. Con lo storage del browser pieno o bloccato il codice resta in memoria solo fino alla ricarica, come gli altri dati di sessione.

Candidato strumento per le prove di rete. Far seguire automaticamente a ogni scrittura sospesa una ricarica e un nuovo tentativo, verificando sia il numero di documenti sia il tavolo effettivamente aperto.

## Da ricontrollare nel browser per il terzo giro

Solo ambiente di prova con rete controllata, fixture `O3S1-guerriero-armi-L8` a 1440 e 375 px. Letta CSS-MAPPA. Nessun CSS modificato. La riga in `GMSessionPage` riusa `gm-actions-row` e `gm-code-badge` del pannello.

- Sessione remota → Crea sessione senza GM. Sospendere la scrittura del membro. Leggere il codice, passare a Pannello Game Master e tornare con Partecipa come Giocatore. Dopo 20 s controllare «Errore di connessione alla sessione». Ricaricare e riprovare con Entra nella sessione. Attesi stesso codice e una sola riga del PG. Dopo Disconnetti e ricarica il codice è sparito. Ripetere con Chiudi durante l'attesa, ripristinare la rete e verificare che la pagina resti fuori dal tavolo.
- Ripetere con registrazione rifiutata. «Sessione … creata. Non sei riuscito a entrare. Riprova con questo codice.» deve comparire solo in Partecipa come Giocatore.
- Menu → Collegati a sessione. Sospendere la registrazione, attendere 20 s e controllare lo stesso errore di connessione. Entrare in un altro tavolo e scegliere Disconnetti. Ripristinare la prima risposta. Il Menu deve offrire Collegati a sessione.
- Pannello Game Master → Elimina sessione → Sì, elimina per sempre. Dopo una risposta persa scegliere Riprendi eliminazione. Con lettura senza rete resta Riprendi eliminazione. Con marcatura rifiutata e tavolo confermato intatto torna Elimina sessione. Ripetere con due schede GM e conferma riuscita. Una mostra «Sessione … eliminata.», l'altra «La sessione è stata eliminata: non sei più collegato.», una volta ciascuna.

## Secondo giro

Corretti B1170–B1175 su `claude/codex-qa28-c`, base `ef085ef02`. Nessun commit, push o PR. Solo Firestore simulato ed emulatore locale. Le sezioni dal titolo «File e comportamento» in poi descrivono il primo giro.

### B1170

Regressione di B1163. In `gmSession` la scheda che determina il motivo dell'uscita lo trasmette con un evento di storage transitorio. La chiave viene subito rimossa. L'altra scheda ricorda in memoria l'ultimo tavolo e verifica codice e account anche se ha già fermato l'ascolto. Uscita e cambio volontari non inviano il motivo. Il controllo sulle risposte tardive impedisce di avvisare sul nuovo tavolo. `SessionRemovedNotice` chiude anche l'avviso già aperto quando si entra di nuovo. La conferma esplicita di eliminazione del GM resta visibile.

### B1171

Regressione di B1166. `gmSessionDeletionStatus` conserva la possibilità di ripresa per codice quando il nuovo tentativo fallisce prima di scrivere. Restano distinti il primo tentativo senza rete, il tavolo mancante, il proprietario diverso e la riuscita.

### B1172

`MainMenu` conserva la causa dell'errore e usa `sessionErrorKey`, come gli ingressi da giocatore e da GM in `GMSessionPage` e da GM in `GMSessionManager`. La prova del codice errato nel Menu ora richiede il testo specifico e l'assenza del messaggio tecnico. Il caso senza rete continua a richiedere l'errore di connessione.

### B1173

`reportSessionListenerFailure` controlla il diniego prima del messaggio in console anche per `MobileInitiativePanel`, `SheetInitiativePanel`, `SessionQueue`, `GearSellSection`, `TacticSignalNotices`, `useTurnEffects` e `allyOffersStore`. Per i gestori con recupero proprio, `unlessSessionRemoved` in `gmSession` filtra il diniego spiegato dalla rimozione. Vale per abilità e statistiche dei mostri, segreti dei tiri, indicatore di chiusura, `GMEncounterNotes` e `criticalDeckTable`. I dati locali dei mostri e i tiri restano disponibili durante la verifica. Il mazzo usa il modulo già caricato per conservare l'avvio leggero.

### B1174

`useSessionEntry` blocca subito un secondo clic, anche prima che React aggiorni il pulsante. Le due pagine di creazione e il Menu mostrano «Creazione in corso…» o «Ingresso in corso…» e riabilitano i comandi alla fine. Per il tavolo senza GM l'attesa comprende l'ingresso. Testi in `en.ts` e `it.ts`.

### B1175

Se il tavolo senza GM è stato creato ma il membro non è stato registrato, `GMSessionPage` mostra il codice nell'avviso e lo precompila per «Entra nella sessione». Resta un codice del giocatore, senza modificare il suggerimento del GM. Riprovando si registra il membro sul primo tavolo.

Altri lettori controllati: oltre ai precedenti, `useSessionConnection`, `useSessionClosed`, `SessionSheetSwitch`, `GMMonstersPage`, `SessionRemovedNotice`, `DeleteSessionControl` e gli ascolti in `tableDeck` e `gmSessionNotesCloud`. Aggiornata MAPPA-APP §2.10.

## Test visti rossi prima del fix del secondo giro

- B1170 · `GMSessionPage.tavolo.dom.test.tsx` › due schede, removed/deleted prima o dopo la notifica di uscita. Mancava il testo quando arrivava prima storage. `gmSessionDeleted.test.ts` › comunica removed/deleted e verifica tardiva del membro. Mancavano gli eventi e compariva un avviso sul tavolo successivo.
- B1171 · `DeleteSessionControl.dom.test.tsx` › risposta persa e poi senza rete. Al rimontaggio mancava «Riprendi eliminazione».
- B1172 · `MainMenu.ingresso.dom.test.tsx` › un codice sbagliato. Mostrava l'errore tecnico di Firestore.
- B1173 · `MobileInitiativePanel.tiebreak.dom.test.tsx` › il diniego dopo la rimozione. Una chiamata a console.error invece di zero.
- B1174 · `GMSessionPage.tavolo.dom.test.tsx` › blocca il doppio clic (con e senza GM, ingresso) e `DeleteSessionControl.dom.test.tsx` › il pannello GM mostra il lavoro in corso. Pulsanti attivi e due richieste.
- B1175 · `GMSessionPage.tavolo.dom.test.tsx` › senza GM, se il primo ingresso fallisce. Il campo era vuoto nonostante la creazione verificata sul server simulato.

## Verifiche del secondo giro

Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta, con limite di tempo. Configurazioni temporanee per selezionare i file e leggere `fast-check` 5.0.1 dal worktree vicino, come nel primo giro.

- Il primo gruppo di 177 file ha raggiunto il limite di 600 s senza riepilogo. Ripetizione per gruppi. Fra i primi 141 file, 5.169 prove superate, 32 saltate da `qaFixtures` e una fallita, `gmSession.test.ts` › F6 L17-5. Include i controlli statici sui testi, dizionari, cicli, storage e registro.
- Giro di critica. Ho verificato la notifica di uscita prima e dopo il motivo, il cambio di account e il passaggio immediato a un nuovo tavolo. La prova «il motivo arriva prima di storage» ha trovato l'avviso precedente ancora aperto. Corretta la chiusura, superati tutti i 260 casi dei quattro file `GMSessionPage.*`. Verificato anche il rientro GM con codice inesistente dopo il fallimento della creazione.
- F6 L17-5 ha rilevato che il primo filtro ritardava il recupero dei contatori locali. Dopo la correzione, 125 prove superate in `gmSession`, `importCycles`, `SessionRemovedNotice`, `DeleteSessionControl` e `bugRegistryAreas`. Nessun cambio all'atteso. Con `-c vitest.isolated.config.ts` sei file mirati, 62 superate, compresa la verifica aggiuntiva sui tre ascolti privati del GM, scritta dopo la correzione.
- `tsc -p` mirato ai 24 file TS/TSX, dipendenze e dichiarazioni del progetto (ES2022, DOM, DOM.Iterable) ed ESLint degli stessi file senza errori o avvisi.
- `CharacterSheetPage.*`, 33 file e 759 prove superate. Altri importatori dei dizionari, 364 file e 6.749 superate, una saltata da `classFeatureDescriptionsIt`.
- `-c vitest.audit.config.ts` per le sole guardie `testoItLib`, `testoIt` e `testoItEn` in modalità normale, 83 superate e 4 saltate in 178 s. `-c vitest.emulator.config.ts gmSessionDelete.emulator.test.ts`, 12 superate con Java 25 su 127.0.0.1 e progetto demo.
- Totale per ultimo esito di ciascuno dei 552 file, senza sommare le ripetizioni, 13.095 superate e 37 saltate. Dopo il recupero dei contatori ho ripetuto i file pertinenti. Configurazioni temporanee rimosse.

## Checklist del secondo giro

1. Sì, riprodotti tutti i sei difetti prima delle correzioni.
2. Sì, tre chiavi in italiano e inglese, prove dei pulsanti e dell'avviso in italiano.
3. Sì, nessuna chiave grezza e nessun dettaglio tecnico per il codice assente.
4. Non applicabile, nessun identificativo di gioco modificato.
5. Non applicabile, nessuna soglia di livello.
6. Non applicabile, nessuna nuova azione situazionale.
7. Non applicabile, nessun dato d'inventario modificato.
8. Sì, percorsi desktop e mobile verificati con DOM simulato. Restano le misure visive.
9. Sì, un solo tavolo e un solo ingresso anche con due clic nello stesso aggiornamento.
10. Sì, conteggi verificati per file sui risultati dei comandi.
11. Non applicabile, nessuna regola di gioco cambiata.
12. Sì, controllo aggiuntivo sul cambio rapido di tavolo e sul recupero locale del GM descritto sopra.
13. Non applicabile, nessun oggetto o talento modificato.
14. Sì, test pertinenti e importatori, con i limiti indicati sotto.
15. Sì, verificati i tre moduli di ingresso con codice e gli altri ascolti.
16. Sì, segnale di uscita per codice e account, senza reinvio alla ricezione. Provati chiusura, ricarica ed eventi ripetuti.

## Non verificato nel secondo giro

Nessun browser, login, sito pubblicato o backend reale. Nessuna suite completa, build, certificazione, CI, verifica globale dei tipi o audit completi. Esclusi gli audit K9 e del selettore dei talenti e il banco di certificazione che importano i dizionari. `test:guardie` come script e `check:delegato` non eseguiti (durata n.a.), come nel primo giro, per rispettare la selezione mirata e `--no-cache`. Nessuna decisione richiesta.

Candidato strumento per i test tra schede. Riprodurre automaticamente nell'altra pagina le coppie di eventi di storage con valore e cancellazione, alternandone la consegna rispetto alla risposta del server.

## Da ricontrollare nel browser per il secondo giro

Solo ambiente di prova, con `O3S1-guerriero-armi-L8` a 1440 e 375 px. Letta CSS-MAPPA, nessun CSS toccato.

- Aprire la scheda in due linguette sullo stesso tavolo, una con Iniziativa aperta. Dal pannello GM rimuovere il giocatore. Entrambe mostrano «Il GM ti ha rimosso dalla sessione.» e perdono codice e round. Chiudere e ricaricare, nessun avviso. Rientrare, eliminare il tavolo dal GM. Entrambe mostrano «La sessione è stata eliminata: non sei più collegato.» senza errori degli ascolti. Con Disconnetti nessun avviso.
- Menu → Collegati a sessione e Sessione remota → Entra nella sessione, poi Pannello Game Master → Entra come GM. Inserire in ciascuno il codice appena eliminato. Attesi «Ingresso in corso…» durante l'attesa e «Non c'è nessuna sessione con questo codice.» al termine.
- Sessione remota → Crea sessione senza GM, doppio clic a rete lenta. Attesi «Creazione in corso…» e un solo tavolo. Con la registrazione del membro rifiutata, leggere il codice anche nel campo e riprovare con Entra nella sessione. Ripetere il doppio clic su Crea sessione nel pannello GM. Interrompere la rete dopo la marcatura per eliminazione e riprovare senza rete. Resta «Riprendi eliminazione».

## File e comportamento

### B1161 · Fuori lista 2

Difetto del client già presente in `becd2811d`. In quella revisione e nel QA, `GMSessionPage` crea il tavolo senza GM e poi chiama `joinSession`. In mezzo, `gmSession.createSession` attivava il giocatore. Partivano sia l'ascolto del proprio membro (assenza confermata interpretata come espulsione) sia la pubblicazione di `SessionQueue` (aggiornamento prima della creazione). L'ingresso successivo riusciva, lasciando a schermo il falso avviso. Il confronto delle due versioni di `firestore.rules` mostra la stessa lettura del proprio documento anche se manca e gli stessi requisiti di uid e timbri. Il nuovo controllo `live` sulla creazione è soddisfatto dal tavolo appena creato. Regole invariate nel worktree.

Ora solo il GM si attiva alla creazione. Il giocatore si attiva dopo la scrittura del membro. La prova in `gmSessionRemoved.test.ts` anticipa la risposta del server e controlla evento e ascolto. In `gmSessionDelete.emulator.test.ts` la stessa prova è passata sia con le regole di `becd2811d` estratte in un file temporaneo, sia con quelle attuali. Prima della registrazione la lettura restituisce un documento assente e la pubblicazione riceve `permission-denied`. Dopo la registrazione la pubblicazione riesce. Il confronto riguarda codice e regole locali, senza riprodurre l'incidente sul sito.

### B1162 · G19

`firebaseSync.assertNoUnsettledCloudSave` bloccava correttamente l'uscita ma passava solo gli identificativi nella causa dell'errore. `LogoutCloudSaveError.inFlight` porta ora i nomi locali, separati da rifiuti e divergenze. `useLogoutConfirm` offre Annulla, Esporta i personaggi e Riprova. L'esportazione lascia aperta la finestra, il nuovo tentativo ripete il controllo normale. Nessun comando per scartare mentre una scrittura è in corso (B643). Messaggio dedicato in `it.ts` e `en.ts`. Aggiornare l'atteso di G19 nella prossima ricetta.

### B1163 · Fuori lista 6

`storage` invalidava lo slot ma i lettori della sessione attendevano `pf2e-session`. In `gmSession` un cambio della chiave attiva o lo svuotamento dell'archivio invalida prima la copia in memoria, poi manda l'evento locale. Non riscrive il valore condiviso. La prova passa da un tavolo al round 6 a uno al round 2 e poi esce, con la scheda aperta.

### B1164 · Fuori lista 7

La cache di `characterStorage` si aggiornava già. `CharacterListPage` rilegge ora anche dopo la notifica esterna dei personaggi (o lo svuotamento dell'archivio), con lo stesso percorso di migrazione dell'apertura e della sincronizzazione. Nessun nuovo salvataggio o ascolto cloud.

### B1165 · Fuori lista 8

Il documento del tavolo consente la lettura puntuale a chi ha effettuato l'accesso. Il servizio segnalava già `missing`, ma `GMSessionPage` e `GMSessionManager` riducevano ogni errore a un sì/no. `sessionFeedback` seleziona il testo bilingue già usato per il codice assente. Non si può distinguere un codice mai esistito da un tavolo rimosso. I guasti di connessione restano distinti.

### B1166 · Fuori lista 9

Il pulsante equiparava ogni guasto generico a un lavoro da riprendere. `runDeletion` distingue ora un errore prima della marcatura e una transazione rifiutata con tavolo confermato intatto. `gmSessionDeletionStatus` passa l'informazione a `DeleteSessionControl` anche al rimontaggio. Il tavolo marcato per l'eliminazione e un esito ancora incerto continuano a consentire la ripresa.

### B1167 · Fuori lista 11

Creazione e ingresso salvavano qualsiasi codice come recente. In `gmSession` ora lo salvano solo la creazione da GM e gli ingressi da proprietario. `sessionMemberStorage` conserva il proprietario per evitare di suggerire quel codice ad altri account nello stesso browser. La prova riapre il pannello GM dopo essere entrati da giocatore in un tavolo senza GM e verifica che sia rimasto il codice precedente. Compatibilità con i vecchi codici senza proprietario, eliminati quando si entra come giocatore nello stesso tavolo.

### B1168 · Fuori lista 12

`MyAllyOffersSection` mostrava la durata base del catalogo anche quando la conferma usava la durata scelta. Il riepilogo usa ora la stessa scelta della conferma quando il selettore è disponibile. Verificata la sequenza 4, 1, 3, 4 e l'offerta salvata. È una correzione di visualizzazione, senza cambi alle regole del Bardo.

### B1169 · Fuori lista 16

`GMSessionPage`, `GMSessionManager` e `GMMonstersPage` segnalavano in console la perdita dei permessi prima di distinguere una rimozione. Ora passano da `reportSessionListenerFailure`. Anche `publishSessionCharacter` attende il controllo di `isRemovalFailure`. Un diniego sul tavolo ancora presente con il membro attivo resta un errore. Gli altri tipi di errore restano in console.

### G11, G12, G17

- `GearSellSection.rete.dom.test.tsx` › QA28: una spada, 50 mr in tre, una quota sola. Vendita in linea, senza rete con Riprova e con risposta persa dopo la scrittura. Da due spade a una, +18 mr al venditore, un dono da 16 mr per ciascun compagno. Applicare due volte lo stesso dono lascia 16 mr. Nessuna vendita sospesa alla fine.
- `GMSessionPage.tavolo.dom.test.tsx` › Tesoro del GM › QA28: Tesoro, 3 mo a testa, 6 nel registro e un solo accredito per ciascun membro. Per entrambi 15 → 18 mo, ancora 18 dopo la riapertura, nessun dono residuo. Nello stesso file «la conferma tardiva aggiorna il registro una volta anche riaprendo il pannello» e «risposta persa dopo la consegna, il nuovo tentativo usa gli stessi doni» coprono i due invii da 300 mr con 6 mo nel registro.
- Nello stesso file «la seconda scheda aspetta la %s della prima» verifica anche l'invio da schede concorrenti. Queste prove aggiungono copertura a comportamenti funzionanti. Non hanno richiesto interventi su vendite o tesoro.

Altri lettori controllati: `SessionQueueGate`, `SessionQueue`, `SessionLink`, `SheetInitiativePanel`, `useSessionConnection`, `MobileInitiativePanel`, `useSessionCharacterRole`, `sessionLazy`, `GearSellSection`, `SessionSheetSwitch`, `AuthContext`, `characterStorage`, `SessionRemovedNotice` e i due ingressi da GM.


## Comandi eseguiti

Un comando per volta, con limite di tempo. Vitest 2.1.9 via `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, selezione per file e, nei riscontri, per nome.

- File toccati, importatori e percorsi vicini. Su 149 file, 1.943 prove superate su 1.946. Le tre rimaste attendevano i testi precedenti di G19 e del codice mancante. Dopo l'aggiornamento degli attesi e la correzione per il cambio di account, 39 prove mirate superate su 5 file, incluse tutte e tre. Nessuna ripetizione integrale dei 149 file.
- `GearSellSection.divisa.dom.test.tsx` e `CharacterSheetPage.archivi.dom.test.tsx`, 95 superate. Qui manca `fast-check`. La lettura della cache npm ha dato EPERM e la richiesta di autorizzazione non è riuscita. Usata in sola lettura la versione 5.0.1 del lockfile già presente nel worktree vicino, tramite alias Vitest temporaneo. Nessuna installazione.
- Con `-c vitest.isolated.config.ts` solo cinque file. 54 su 55 al primo giro, compresi `App.gameDataGate`, `data/i18n/index` e `gmSessionCoinGifts`. Dopo la correzione del caso «marcatura rifiutata», 35 su 35 fra `gmSessionDeleted` e `gmSessionRemoved`.
- `-c vitest.emulator.config.ts gmSessionDelete.emulator.test.ts` con Java 25 e progetto demo su loopback. 12 su 12 con le regole attuali, inclusi i quattro casi di eliminazione inizialmente scaduti. Con le vecchie regole solo la prova del punto 1, superata.
- `importCycles`, `storageWritesScan`, `glossarioVietati`, `formeTestiIt`, `archetypeLabels`, `qaFixtures`, `itDictionaryEnglishScan`, `i18nParity`, `bugRegistryAreas` e `italianLiteralPropsScan`. 3.637 superate e 32 saltate da `qaFixtures`.
- `sessionMemberStorage.tabSlot.dom.test.ts`, 4 su 4. Con `-c vitest.audit.config.ts` solo le guardie `testoIt` e `testoItEn` in modalità normale, 17 superate e 4 saltate in 166 s. `git diff --check` pulito.
- `tsc -p` mirato ai 26 file TS/TSX e dipendenze con configurazione temporanea estesa dal progetto, librerie ES2022, DOM, DOM.Iterable. Nessun errore. ESLint sugli stessi 26 file, nessun errore e quattro avvisi preesistenti `react-refresh/only-export-components` nelle esportazioni di `MyAllyOffersSection.tsx`.

## Checklist

1. Sì. Prove rosse per i nove difetti, elencate sotto. Le prove aggiuntive di monete e regole documentano il comportamento atteso.
2. Sì. Testo di uscita in entrambe le lingue, lingua italiana in DOM. Per il tavolo assente riusata una chiave bilingue.
3. Sì. Nomi dei PG dal salvataggio, con la dicitura localizzata per quelli senza nome.
4. N.a. Nessun rilevatore di talenti cambiato.
5. N.a. Nessuna soglia di livello cambiata. Verificato il passaggio 7 → 8 nell'elenco.
6. Sì. La durata è quella che si conferma nel modulo esistente. Nessuna riga aggiunta.
7. N.a. Nessun dato di inventario nuovo.
8. Sì per i percorsi comuni. Verifica visiva a entrambe le larghezze demandata al QA.
9. Sì. Una sola attivazione del tavolo e un solo accredito per ricevuta.
10. Sì. File, prove e limiti sono riportati qui.
11. N.a. Non cambiano durata di gioco, talenti o formule.
12. Sì. Ripetuti ingresso, cambio tavolo, uscita, riconnessione, ricarica e variazioni di durata. Verificati anche i dinieghi reali a tavolo ancora presente.
13. N.a. Nessuna estensione del catalogo.
14. Sì. Prove mirate sui moduli e sugli importatori. Tre aspettative testuali precedenti aggiornate per G19 e per il punto 8, come richiesto dal brief. Conservati i controlli sui dati e sull'accesso.
15. Sì. Lettori indicati sopra, percorsi annotati in MAPPA-APP §2.10.
16. Sì. Controllati chiavi condivise, conferme perse e ricevute duplicate.

## Test visti rossi prima del fix

- B1161 · `gmSessionRemoved.test.ts` › senza GM annuncia la sessione e ascolta il membro solo dopo averlo creato. Prima tre attivazioni/disattivazioni e un avviso di espulsione, poi un solo evento.
- B1162 · `firebaseSync.test.ts` › logout con un SALVATAGGIO in volo e `useLogoutConfirm.dom.test.tsx` › in volo indica il nome, esporta e permette solo di riprovare o annullare. Mancavano i nomi. In `AuthContext.app.dom.test.tsx` › senza rete non si esce ho aggiornato l'atteso per G19 e verificato pulsanti e ritorno della rete.
- B1163 · `GMSessionPage.tavolo.dom.test.tsx` › QA28: la testata e il round seguono cambio e uscita in un’altra scheda. Restava il codice precedente.
- B1164 · `CharacterListPage.cloud.dom.test.tsx` › aggiorna il livello e la rimozione da un’altra scheda senza risalvare. Restava il livello 7.
- B1165 · `GMSessionPage.tavolo.dom.test.tsx` › QA28: il codice di un tavolo eliminato spiega che manca la sessione. Prima messaggio tecnico. Aggiornati anche i due casi «un tavolo che %s non si apre» nello stesso file, errore specifico anche digitando il codice.
- B1166 · `gmSessionDeleted.test.ts` › senza rete non parte nulla e `DeleteSessionControl.dom.test.tsx` › QA28: se il server non ha nemmeno risposto alla lettura iniziale resta «Elimina sessione». Mancava la distinzione prima della scrittura. Anche «QA28: marcatura rifiutata e tavolo ancora intatto» è fallito finché non ho distinto una transazione rifiutata dal caso in cui possa ancora arrivare la conferma.
- B1167 · `GMSessionPage.tavolo.dom.test.tsx` › QA28: dopo un ingresso da giocatore il GM ritrova solo il proprio codice. Prima risultava il tavolo senza GM. La prova «QA28: il codice recente di un altro account non viene proposto come proprio» ha poi rilevato il passaggio del suggerimento fra account sullo stesso browser.
- B1168 · `SituationalEffectsPanel.myOffers.test.tsx` › Composizione Prolungata: la durata sotto il selettore segue la scelta fino alla conferma. La riga sotto il selettore non riportava 4.
- B1169 · `DeleteSessionControl.dom.test.tsx` › QA28: registra solo i rifiuti degli ascolti non spiegati dalla rimozione e `gmSessionDeleted.test.ts` › QA28: pubblicazione rifiutata, tace solo se il tavolo è sparito. Prima si registravano entrambi i dinieghi.

## Da ricontrollare nel browser

Solo in ambiente di prova, con dati fittizi, sia a 1440 sia a 375 px. Nessun CSS modificato. Letta la lista finale di CSS-MAPPA.

- `O3S1-guerriero-armi-L8`, Sessione remota → Crea sessione senza GM. Nessuna espulsione. Apri scheda, poi in un'altra scheda Disconnetti e cambia tavolo. Verificare che spariscano codice e round vecchi. Nel Pannello Game Master nessun suggerimento del tavolo creato senza GM.
- Stessa fixture, elenco aperto in un'altra scheda. Passare al 7° livello, tornare all'8° e verificare entrambi i numeri nell'elenco. Interrompere la rete della pagina, modificare il livello e dopo 4 s scegliere Menu → Esci → Esci. Dopo 10 s controllare nome del PG, Annulla, Esporta i personaggi e Riprova. Assente Esci senza salvare.
- Tavolo fittizio del GM, disattivare la rete prima della conferma di Elimina sessione. Resta Elimina sessione accanto a Chiudi sessione. Ripristinare la rete ed eliminare il tavolo. Sugli altri dispositivi verificare avviso di eliminazione e assenza dei tre errori del punto 16. In Sessione remota digitare il vecchio codice e premere Entra nella sessione. Atteso «Non c'è nessuna sessione con questo codice.»
- `QFA-14-bardo-spenti-L10` collegato, pannello situazionale → Offri agli alleati → Inno di Coraggio → Durata di 4 round. La riga sottostante dice «Durata: 4 round». Confermare con Offri e verificare «4 round rimasti».

## Non verificato

Nessun browser, accesso a servizi reali, login o verifica sull'app pubblicata. Nessuna misura a 1440 e 375 px. Suite completa, build, audit completi, `tsc -b` e CI lasciati all'integrazione.

test:guardie: non eseguito come script, durata n.a. Eseguite le guardie mirate del brief con `--no-cache`. Nessuna PR prevista. Saltato anche `check:delegato` perché la sua selezione automatica non rispetta i limiti richiesti dal brief.

I codici precedenti al cambio di formato non contengono l'account. Finché il codice resta in quel formato e il ruolo è ignoto, può ancora essere suggerito. Viene tolto all'ingresso da giocatore nello stesso tavolo o sostituito al primo ingresso da GM.

## Decisioni richieste

Nessuna. Per l'uscita in corso ho scelto «Riprova» per distinguere il nuovo tentativo dalla conferma iniziale.

## Lezione nuova e candidato strumento

Lezione nuova: `docs/lezioni/test-tipi-lint.md` — con Java in italiano l'emulatore 1.22.0 falliva durante `Listen` per l'assenza del pacchetto di messaggi `it_IT`. Risolto passando `-Duser.language=en -Duser.country=US` al solo emulatore.

Nelle prove dei pannelli con stato condiviso, cambiare lo slot in un'altra scheda simulata e inviare solo `storage`. Questo controllo avrebbe rilevato sia la testata ferma sia l'elenco obsoleto.
