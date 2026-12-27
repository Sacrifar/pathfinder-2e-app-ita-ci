# QA 28, gruppo C — sessione e cloud

## Esito

27 dicembre 2026. Corretti i nove difetti B1161–B1169 su `claude/codex-qa28-c`, senza commit, push o PR. Nessun accesso reale.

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
