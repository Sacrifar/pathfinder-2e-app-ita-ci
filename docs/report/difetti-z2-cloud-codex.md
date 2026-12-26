# Personaggi con classe personalizzata e sincronizzazione

## Esito
Correzione nel worktree `claude/codex-z2cloud`, senza commit, push o PR. Registro B871 e mappa §2.10 aggiornati. Nessun accesso a Firebase reale.

## File e comportamento
Il Firestore finto controlla valori, aggiornamenti per campo, trasformazioni, gruppi e transazioni prima della coda. Un elenco di mappe con elenchi interni rimane valido.

`firestoreArrays.ts` separa in `_pf2eArraysV1` i campi che contengono elenchi annidati, a qualsiasi profondità. Il contenuto è una stringa con prefisso `pf2e:arrays:` e dati JSON. Se il PG aveva già la chiave di trasporto, anche quel valore entra nel JSON e riemerge intatto. Gli oggetti normali, anche simili alla forma convertita, non sono interpretati ricorsivamente. Come nell’esportazione, `undefined` sparisce da un oggetto e diventa `null` in un elenco. La conversione lavora sulla copia JSON. I timbri Firestore restano fuori.

`firebaseSync.ts` ricompone il documento prima di importare il pacchetto e confrontare il PG. `gmMonstersCloud.ts` fa lo stesso per i campi extra del vecchio archivio. Verificata in lettura la regola proprietario `users/{uid}/{allPaths=**}`, senza vincoli sulla struttura.

Il primo rifiuto per dati non validi (`invalid-argument`) lascia il PG in coda, anche nel ripristino sopra una cancellazione. Il secondo passaggio lo salta fino alla prossima sincronizzazione. Si contano solo le scritture riuscite. Un `permission-denied` su una scrittura è considerato individuale se nello stesso giro riesce un’altra scrittura di PG. Senza una conferma positiva si propaga il diniego come errore generale, anche se c’era un solo PG da caricare. Gli errori di rete e di lettura non producono avvisi per PG. L’uscita continua a usare il blocco e l’esportazione già esistenti.

`AuthContext.tsx` mostra per otto secondi i nomi dei PG in attesa, anche per dati non validi nel salvataggio automatico. Riutilizza la classe esistente di `action-notice.css`. La sincronizzazione manuale in `CharacterListPage.tsx` mostra l’avviso al posto della conferma. Testo condiviso in `logoutCloudSaveError.ts`, chiave `auth.syncRejected` in `en.ts` e `it.ts`.

### Altre scritture

| Percorso | Rischio osservato |
|---|---|
| PG, duplicati dall’elenco, importazioni e ripristini | Sì. Usano tutti il salvataggio del PG. Il documento cancellato contiene solo identificativo, flag e date. |
| Membro del tavolo | Nessuna tabella di slot. `joinSession` e `publishSessionCharacter` ricevono statistiche, offerte limitate e tirapiedi. Le CD sono elenchi di mappe. Un campo esplicitamente indefinito sarebbe rifiutato, nessuno emerso nelle prove eseguite. |
| Doni | Monete e dati dell’effetto sono scalari o mappe di scelte. L’oggetto di catalogo o della raccolta non incorpora classi. `sendSessionGift` fa solo una copia JSON dell’oggetto, quindi eventuali estensioni arbitrarie con matrici passate direttamente verrebbero rifiutate. I produttori attuali non le forniscono. Nessun file del tavolo modificato. |
| Raccolta oggetti | `sanitizeLibraryItem` e `sanitizeCustomItem` ricostruiscono i dati noti, comprese attivazioni ed effetti. Elenchi di mappe o stringhe, nessuna matrice. |
| Mostri | I gruppi di incantesimi sono mappe con numero di slot e lista di incantesimi. La normale importazione filtra gli extra. Un vecchio archivio locale può invece conservarli in `normalizeGMMonster`. Provato il rifiuto potenziale e corretta la scrittura e lettura. Il documento unico storico è solo letto. |
| Incontri, copie di mostri e storico | `sanitizeEncounter` salva riferimenti e pericoli. `addMonsterCopies` e `addMonsterBatch` trasferiscono solo dati del combattente. `sessionRollPayload` seleziona i campi dello storico, ogni gruppo di dadi contiene la propria lista di risultati. Nessuna matrice nei tipi pubblicati. |
| Link, copie di sicurezza ed esportazione | `shareCloud` scrive una stringa compressa. L’esportazione e il backup incontri sono JSON locali. L’archivio parcheggiato al cambio account resta locale. |

Altri lettori controllati: `absorbBundledCustomDefinitions`, `sanitizeCustomClass`, `customClassRegistry`, `calculateSpellSlots`, `updateSpellSlotsForLevel`, `SpellsPanel`, `SpellSlotCount`, `sameCharacterContent`, `parseCloudMonsterDocs`, `assertNoUnsettledCloudSave` e `useLogoutConfirm`.

Su un dispositivo con il client precedente e senza classe locale la scheda si apre, ma manca la definizione della classe e quindi la sua progressione. La versione precedente toglie `customPack` e lo ricostruisce dalla propria libreria. La parte separata sopravvive come campo sconosciuto della scheda e non si installa una classe con slot azzerati. Provati assorbimento e migrazione precedenti, apertura della scheda vera, clic sul terzo punto eroe, riscrittura integrale come nel vecchio client e nuovo download. Alla riapertura il nuovo client mostra 3 punti eroe e slot 4/4 e 2/2. Con la stessa classe già presente vale la definizione locale. Il nuovo client continua a rispettare le definizioni locali con lo stesso ID.

## Comandi eseguiti
Vitest mirato con uno o due processi, senza cache dopo EPERM in `node_modules/.vite/vitest/results.json`. Firestore finto 42/42.
Comando di base `node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` con i soli file interessati.

- Configurazione isolata limitata a `gmMonstersCloud` e `gmItemLibraryCloud`, 30/30.
- Accesso, cloud PG, convertitore, finto, elenco, logout, condivisione, incontri, pubblicazione dati, classi, localizzazione, registro e fixture QA in 19 file, 3.761 superati e 32 saltati nelle fixture.
- Sei file del tavolo, 105/105, inclusi iniziativa, doni, vendite con rete o più schede e rune. Il settimo file `GearSellSection.divisa.dom.test.tsx` non si carica, manca `fast-check`. Nessun rosso tra le prove avviate con il finto più severo.
- Ripetuto `AuthContext.app.dom.test.tsx` dopo aver esteso la prova di riscrittura precedente con la scheda vera, 66/66.
- `tsc --project` mirato ai 13 file TS e TSX più dichiarazioni dell’app, senza emissione, verde con libreria ES2022 e DOM. Il primo giro con ES2020 segnalava il cast del documento, corretto, e usi esistenti di `.at`, `replaceAll`, `Object.hasOwn` e `Error.cause` che richiedono librerie più recenti. Configurazione temporanea rimossa, tsconfig del repo invariato.
- ESLint sui 13 file, 0 errori. Resta l’avviso Fast Refresh sull’esportazione esistente di `useAuth`. `git diff --check` pulito.
- test:guardie: non eseguito (0 minuti). Il brief limita le prove a quelle pertinenti e vieta la PR. `check:delegato` usa fino a tre processi per Vitest e avvia anche `tsc -b` per impostazione predefinita. Eseguiti separatamente i controlli mirati con massimo due processi, comprese fixture e parità delle traduzioni.

## Test visti rossi prima del fix
`firestoreFintoTestUtils.test.ts` › validazione locale prima della coda, tre rifiuti mancanti su tre.

`AuthContext.app.dom.test.tsx` › Valeros sale, Seoni scende e dopo l’uscita su un altro browser gli slot sono identici a schermo. Prima Valeros mancava nel cloud e Seoni nell’elenco. L’uscita era già annullata. Rossi anche elenco vuoto, righe vuote, righe valorizzate, lettura e riscrittura precedente, elenchi arbitrari, rifiuto isolato e rifiuto locale di un ripristino. Senza incantesimi e divieto generale erano controlli verdi di compatibilità.

`gmMonstersCloud.test.ts` › campi aggiuntivi nel vecchio archivio locale non mandano elenchi annidati al server.

`AuthContext.app.dom.test.tsx` › la sincronizzazione manuale e il salvataggio automatico avvisano del dato non valido. Al giro di critica, l’avviso restava visibile dopo la sincronizzazione manuale riuscita. Ora viene tolto.

`firestoreArrays.test.ts` › non interpreta un vecchio campo di testo che contiene JSON e anche una copia esatta del campo di trasporto è un dato. Al giro di critica il JSON semplice si confondeva con il trasporto e un campo chiamato `toString` impediva la lettura. Aggiunto il prefisso e limitato il controllo alle chiavi proprie.

## Checklist

1. Sì, rossi osservati prima delle correzioni ed eccezioni di compatibilità indicate sopra.
2. Sì, nuova chiave in inglese e italiano, testo italiano osservato nell’app.
3. Sì, nome del PG o traduzione di `character.unnamed`.
4. Non applicabile, nessun rilevatore di talenti od oggetti.
5. Non applicabile, nessun cambio alle regole di livello.
6. Non applicabile, pannello situazionale invariato.
7. Sì, nessun dato derivato aggiunto all’inventario.
8. Parziale, avviso globale condiviso. Prove DOM e limiti visivi sotto.
9. Non applicabile, nessun effetto di gioco aggiunto.
10. Sì, esiti confrontati con le esecuzioni e il diff.
11. Non applicabile, serializzazione senza modifiche a regole di gioco.
12. Sì, ripetizione del salvataggio, vecchio client, chiavi simili e avviso dopo il recupero.
13. Non applicabile, nessuna estensione di regole.
14. Parziale, tutti i file che usano il finto richiesti a Vitest. Uno non si è caricato.
15. Sì, percorsi e lettori nella tabella e nel paragrafo dedicato.
16. Sì, chiave già presente, proprietà ereditate, confronto identico, coda e cambio account.

## Da ricontrollare nel browser

Solo in un ambiente di prova con rete finta configurata per restituire `invalid-argument` sulla scrittura del PG. A 1440 e 375 px, dalla scheda di `scripts/qa/fixtures/BP4-guerriero-senza-talento-L5.json` con account di prova, premere «Punto eroe 3 di 3». Atteso per otto secondi «Salvataggio nel cloud in attesa per Guerriero Oggetti QA L5. Le modifiche restano su questo dispositivo. Riprova a sincronizzare.» Verificare che il testo sia leggibile. Dall’elenco premere «Sincronizza» e verificare lo stesso messaggio. Nessun CSS modificato.

## Non verificato

Nessun browser reale, binario precedente, Firebase remoto, emulatore, suite completa, build o audit. La prova della versione precedente riproduce le sue operazioni con la rete finta. Non cambia la risoluzione di due classi locali e remote diverse con lo stesso identificativo. Nessuna garanzia aggiunta sui limiti di dimensione del documento.

Il sandbox ha negato la lettura della cache npm (`EPERM` su `npm-cache/_cacache`), la richiesta di autorizzazione per verificarvi `fast-check` è fallita. Dipendenze invariate. Git avverte che non può leggere il file globale degli ignore, ma restituisce stato e diff.

## Decisioni richieste

Nessuna. Per un diniego senza altri caricamenti riusciti resta il trattamento generale.

## Candidato strumento

Allineare il limite di processi di `check:delegato` alle istruzioni locali e verificare all’avvio le dipendenze dei test mirati.

## Secondo giro

### Compatibilità fra dispositivi

In `AuthContext.app.dom.test.tsx` l'app montata usa la rete finta. `firebaseSyncLegacyTestUtils.ts` contiene le funzioni di lettura e scrittura e la serializzazione originali di `832287b03:src/services/firebaseSync.ts`, estratte senza riscriverle. Non simula un secondo backend. La scheda su cui si cambiano i punti eroe è quella del worktree, con la sincronizzazione automatica nuova spenta durante la prova del client precedente.

Quando una raccolta richiede JSON, `firestoreArrays.ts` sposta nel trasporto l'intero pacchetto di definizioni, compresi eventuali metadati. In lettura ogni sezione in chiaro introdotta dal vecchio client ha precedenza per id, e si recuperano le voci mancanti. La libreria già installata mantiene la precedenza consueta. Se la vecchia app non ha già le definizioni nascoste nella propria libreria, le conserva senza poterle usare.

`readBundledCharacter` in `customPack.ts` decodifica prima di installare le definizioni. Ingressi verificati nell'app con il campo della versione precedente in memoria locale, nel ripristino di un archivio messo da parte e in un file importato. La lettura non aggiorna la data né riscrive il documento. La copia locale in memoria è pulita, i byte del browser vengono sostituiti al prossimo salvataggio normale.

### Test visti rossi prima del fix

In `AuthContext.app.dom.test.tsx`, sei rossi. «Fabbro scelto dopo» mostrava «Nessuna classe» oppure «Custode» a parità di id. «Trama e i riferimenti della sola classe» perdeva capacità, incantesimo, materiale e arma. «Aggiornamento dalla versione precedente» lasciava il campo nei tre ingressi e impediva l'uscita nei due con account. Dopo la correzione 7/7, compresa la prova già esistente sui punti eroe. Dopo tre salvataggi (vecchia, nuova, vecchia) le definizioni sono identiche e il documento non cresce.

Altri due rossi nello stesso file. «Con permesso negato e dati non validi» perdeva l'avviso su Valeros e la carta di Merisiel dopo la sincronizzazione manuale. «Un avviso per elenco di rifiuti» ripeteva il messaggio al ritorno in primo piano, al salvataggio e alla riconnessione, poi non mostrava il nuovo elenco ridotto. Entrambi verdi nell'app montata.

Giro di critica con altri due rossi. In `firestoreArrays.test.ts` «Una classe con slot porta con sé tutto il pacchetto» perdeva il campo aggiuntivo `versione` alla riscrittura. In `AuthContext.app.dom.test.tsx` «Eliminare il personaggio rifiutato» lasciava il nome di Valeros nell'avviso per Seoni. Ora la cancellazione locale rimuove subito l'id dall'avviso.

### Dinieghi e avvisi

`firebaseSync.ts` mantiene l'errore generale con codice `permission-denied` e la causa originale. Nell'esito parziale separa i documenti non validi dal diniego generale. `AuthContext.tsx` notifica anche i download e le rimozioni già avvenuti. Ricorda gli id dei rifiuti per pagina e account, indipendentemente dagli otto secondi di visibilità. Aggiorna il messaggio se cambia l'insieme, dimentica il rifiuto al salvataggio riuscito e lascia alla lista il messaggio manuale. Se la sincronizzazione manuale fallisce per tutti rimangono visibili sia l'errore generale sia l'avviso individuale per i dati non validi. L'uscita usa ancora la coda e il proprio avviso.

Altri lettori controllati: `characterStorage.readFromStorage`, `accountArchive.restore`, `AuthContext.expiredExport`, `characterExport.importCharacterFromJSON`, `shareLink.decodeSharePayload`, `loadCharactersFromCloud`, `CharacterListPage`, `useLogoutConfirm` e `gmMonstersCloud`. Le letture dirette in `sessionGiftDelivery` e `sessionSale` verificano le ricevute. Le schede che modificano passano da `characterStorage`. Mappa §2.10 aggiornata.

### Limiti e verifiche

Nessun Firebase vero, browser esterno, build, suite completa, audit, commit, push o PR. Le prove specifiche col vecchio campo usano il browser simulato, il cloud finto, il ripristino e l'importazione JSON. Per i link e l'esportazione della sessione scaduta verificati il percorso comune e le prove vicine, senza prova dedicata col vecchio campo. Nessun CSS o testo nuovo.

test:guardie: non eseguito (0 minuti). Il brief richiede solo i controlli pertinenti. `check:delegato` prevede tre processi e non passa `--no-cache`, perciò i controlli mirati sono separati. Git segnala l'accesso negato al file globale degli ignore ma restituisce stato e diff.

Con `node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`:

- 27 file di accesso, sincronizzazione, archivio, avvisi, elenco, importazione, link, pacchetto, Firestore finto e fixture QA. 3.879 verdi, di cui 88 con l'app montata, 32 saltati nelle fixture QA.
- Configurazione isolata limitata a `gameDataModuleScan`, `gmMonstersCloud` e `gmItemLibraryCloud`. 33/33 verdi.

`tsc --project` mirato agli 11 file TS/TSX e alle dichiarazioni dell'app, senza emissione, librerie ES2022 e DOM, zero errori. Configurazione temporanea rimossa. ESLint sugli stessi file, zero errori e il solo avviso Fast Refresh già presente su `useAuth`. `git diff --check` pulito.

### Checklist

1. Sì, dieci casi visti rossi prima delle rispettive correzioni.
2. N.a., testi esistenti, provati in italiano.
3. Sì, l'avviso mantiene i nomi inseriti.
4. N.a., nessun rilevatore di talenti.
5. N.a., nessuna soglia di livello.
6. N.a., nessun pannello situazionale.
7. Sì, nessun dato di trasporto aggiunto all'inventario.
8. Parziale, percorso condiviso verificato nel DOM, nessuna misura visiva.
9. Sì, dopo i salvataggi alternati nessun accumulo di definizioni.
10. Sì, controllati risultati e diff, confrontate con Git anche le tre funzioni precedenti.
11. N.a., nessuna regola di gioco.
12. Sì, aggiunti i casi dei metadati e della cancellazione.
13. N.a., nessuna estensione di regole.
14. Sì, file pertinenti e vicini indicati sopra.
15. Sì, ingressi e altri lettori elencati sopra.
16. Sì, precedenza per id, niente sovrapposizione delle raccolte e memoria degli avvisi separata per account.

## Terzo giro

In `firebaseSync.ts` la pagina ricorda per account e personaggio solo le coppie risultate uguali dopo la preparazione. Controlla entrambe le copie JSON, date incluse, la revisione del pacchetto personalizzato e il contenuto della libreria di equipaggiamento. Dimentica il risultato alla cancellazione e al cambio di account. I conflitti restano in coda e si ricontrollano a ogni giro.

In `firebaseSync.test.ts` tre sincronizzazioni di due PG richiedevano 12 preparazioni, ora 4. Rosso anche il caso di cancellazione e ripristino. Provati cambi locali e remoti a pari data, classe modificata, passaggio di account e ritorno, conflitto ripetuto sui punti eroe. Al giro di critica un terzo rosso ha mostrato che cambiare un’armatura personalizzata lasciava valido il confronto. Ora lo invalida, mentre rileggere la stessa armatura inclusa nel pacchetto conserva il risultato.

Altri lettori controllati: `AuthContext`, `characterStorage`, `prepareStoredCharacter`, `recalcDefenses` e `planRecalc`.

Limite accettato di `mergePack`. Una classe cancellata nell’app vecchia può riapparire nella libreria dell’app nuova perché il recupero conserva le voci che mancano nei dati in chiaro e che l’app vecchia non sa ricostruire. Il personaggio resta corretto. Il recupero termina al primo salvataggio con l’app nuova. Se la classe è già ricomparsa, va cancellata a mano.

Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` su 14 file di sincronizzazione, accesso, elenco, archivio, librerie e fixture QA. 3.735 verdi e 32 saltati nelle fixture. TypeScript mirato con ES2022 e DOM, ESLint sui due file e `git diff --check` puliti. Come nel secondo giro, controlli mirati separati senza `check:delegato`, `test:guardie`, suite completa o Firebase reale.
