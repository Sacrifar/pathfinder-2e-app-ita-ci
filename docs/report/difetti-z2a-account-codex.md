# Isolamento dei dati degli account

## Esito
Implementati i cinque punti su `claude/codex-z2acc`, senza commit, push o PR.

## File e comportamento
- `AuthContext`, `App`, `CharacterSheetPage`, `archiveSession` e `accountArchive` separano gli account prima della sincronizzazione. Al cambio si chiudono i pannelli, dalla scheda si torna all’elenco e si aggiorna la pagina anche senza trasferimenti. Nessun UID sul lavoro senza account fino al primo accesso.
- `characterStorage` e `firebaseSync` tengono gli ID in attesa fino alla conferma. La sincronizzazione in corso e il limite dei 30 secondi riguardano un solo utente. Una risposta tardiva non può togliere dalla coda un ID omonimo di un altro account.
- `logoutCloudSaveError`, `useLogoutConfirm`, dizionari EN e IT. Uscita annullata anche dopo un rifiuto. Si vedono i nomi e si può riprovare, esportare o uscire esplicitamente senza salvare. In quest’ultimo caso il browser conserva comunque le modifiche per il rientro dello stesso UID se c’è spazio.
- `gmItemLibrary`, `gmMonsterStorage`, `gmEncounterLibrary` e i relativi servizi cloud con `cloudSyncEngine` distinguono le raccolte confermate da quelle da recuperare, comprese le cancellazioni. Al rientro si riusano le fusioni per ID e data. Se la copia di sicurezza non entra, si mantiene l’originale e si blocca l’accesso all’archivio con avviso.

Altri lettori controllati: elenco, creazione, stampa, importazione file (`characterExport`) e link, `SessionQueue` (pubblicazione e doni), `sessionSale`, archivi GM e importazione del bestiario, avviso di errore dello storage. Percorso aggiunto alla mappa §2.10.

## Test visti rossi prima del fix
`AuthContext.app.dom.test.tsx` › isolamento degli archivi. Rosse le prime otto prove (uscita qui e altrove, file letto dopo il cambio, rifiuto, scadenza alla riapertura, accesso offline, invio appeso e cambio diretto), verdi le 14 precedenti.

Giro di critica nello stesso file. Rossi il recupero dei tre punti dopo scadenza e rifiuto, il salvataggio ritardato quando l’altra scheda ha già cambiato archivio e la copia più recente al ritorno della rete. Quest’ultima appariva in elenco ma l’invio in attesa rimetteva il vecchio nome nel cloud. Le prove aggiuntive per uso senza account e rifiuto persistente sono state eseguite dopo il fix. Per la quota il primo rosso dipendeva dalla simulazione dello storage, corretta sull’istanza come in `GMMonstersPage.saveError.dom.test.tsx`.

## Comandi eseguiti
- Vitest mirato con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` (cache risultati non scrivibile). Verdi le 28 prove di accesso nell’app, 14 nuove. Due attese sullo stato prima dell’autosalvataggio non erano rispettate sotto carico, entrambe verdi al rilancio senza cambiare i test.
- Verdi anche le prove vicine su accesso differito, conferma di uscita, sincronizzazione e due dispositivi, storage e code, importazione, raccolte GM, doni, iniziativa, cicli di importazione e `storageWritesScan` (24). `qaFixtures` verde con 32 skip previsti. Tre file con config isolata (cloud bestiario e oggetti, avvio senza dati) verdi, 38 test.
- TypeScript mirato con configurazione temporanea estesa da quella del repo, sui 22 file TS/TSX. Con la sola libreria ES2020 mancano dichiarazioni usate dal codice preesistente (`Error.cause`, `replaceAll`, `Object.hasOwn`, `at`). Verde con `--lib ES2022,DOM,DOM.Iterable`. ESLint sugli stessi file senza errori, avviso Fast Refresh sull’export di `useAuth`. `git diff --check` pulito.
- test:guardie: non eseguito (nessuna PR, controlli mirati da brief). Saltato `check:delegato` perché lancia `tsc -b` completo e fino a tre fork.

## Checklist
1. Rosso prima del fix — sì per i cinque difetti, dettagli sopra.
2. Testi EN/IT — sì, avvisi provati in italiano per rifiuto e quota.
3. Nomi a schermo — sì, nome del personaggio o testo localizzato.
4. Slug e ID Foundry — n.a., qui si usano UID degli account e ID dei PG.
5. Livello — n.a., nessuna progressione.
6. Pannello situazionale — n.a., invariato.
7. Inventario — n.a., nessun nuovo valore derivato.
8. Desktop e mobile — codice comune, dimensioni non misurate.
9. Doppia applicazione — n.a., nessuna regola di gioco.
10. Report — sì, verificato sul diff e sugli esiti.
11. Manuali — n.a., persistenza.
12. Critica — sì, ricarica, due schede, risposta tardiva, rifiuto e quota.
13. Altri oggetti — n.a., nessun oggetto modificato.
14. Area — parziale, manca la prova delle vendite indicata sotto.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, stesso ID tra account e fusione al rientro.

## Da ricontrollare nel browser
Con la rete finta a 1440 e 375 px, dalla scheda `Cbis-guerriero-buckler-pulito.json` di Anna aprire il menu, scegliere «Esci» e confermare. Atteso l’elenco con «Nessun personaggio». Ripetere dopo «Punto eroe 3 di 3» con rifiuto della scrittura. Verificare che «Guerriero Buckler (pulito)», «Esporta i personaggi» ed «Esci senza salvare» siano leggibili e raggiungibili.

## Non verificato
`GearSellSection.divisa.dom.test.tsx` non parte perché manca `fast-check` in `node_modules`. La sandbox nega la lettura della cache npm e la richiesta di autorizzazione è fallita. Nessuna installazione. Nessuna suite completa, build, browser o Firebase vero. Due schede simulate tramite eventi. Nessuna prova del mancato download del modulo di accesso.

## Decisioni richieste
Nessuna.

## Candidato strumento
Iniettare un orologio controllabile nelle prove dei salvataggi differiti per renderle indipendenti dal carico del PC.

## Secondo giro

Base `98c53597f`, ramo `claude/codex-z2acc`. Nessun commit, push o PR.

### Test visti rossi prima del fix
- Punto 10. `gameDataModuleScan.test.ts` ha elencato esattamente i tre import dinamici obsoleti da AuthContext. Tolte le tre voci e aggiunta una prova sulla chiusura statica di avvio, comprese home e 404. I tre servizi GM e Firebase restano fuori. Verdi tutte e tre le prove con la configurazione isolata.
- Punti 1–9. In `AuthContext.app.dom.test.tsx`, le 17 prove iniziali di «secondo giro» sono fallite. Coprono avvio in attesa, errore di inizializzazione dell’accesso, migrazione con e senza proprietario, vecchia uscita e promemoria assente o rotto, 2,8 milioni di caratteri di PG o mostri, esportazione e conferma del ripristino, rientro rapido, copia troncata, scritture negate, scadenza, divergenza e assenza di invii identici.
- Punto 11. Anticipando i due timer di salvataggio, «l’ultima modifica arriva nel cloud» e «una modifica fatta qui» hanno letto 3 invece di 1. Ora nelle due prove si sospendono solo i timer da 400 e 1000 ms, mantenendo tutte le verifiche sia prima sia dopo il salvataggio esplicito.
- Primo rilancio con 44/45 verdi. Il rientro rapido mostrava ancora Valeros anziché Kyra. Dopo aver invalidato anche la cache della scheda interrotta passano tutte le 45. Verdi al primo giro anche i controlli aggiuntivi su dono e pubblicazione ritardati, vendita confermata in ritardo con lo stesso ID e fallimento a metà spostamento.
- Critica. Rossi il cambio utente con ogni scrittura negata e la seconda ricarica offline dopo la scadenza. La prova in `firebaseSync.test.ts` sull’invio appeso al passo 3 usava una copia identica, che il punto 9 impone di non inviare. Ora la modifica arriva durante un altro invio del passo 1, con la stessa attesa sull’ID in volo. Aggiunto LanguageProvider al montaggio di `AuthContext.lazy.dom.test.tsx` perché l’attesa ha un testo tradotto.
- Ancora rossi prima delle correzioni «con le scritture negate riapre il cloud senza perdere la copia messa da parte» e «cambio altrove prima della prima risposta di Firebase». Il secondo inviava Valeros nuovo a Bruno. Ora la scheda conserva l’UID con cui ha aperto la cache e la copia modificata fino alla presa in carico del sincronizzatore. Verdi al primo tentativo le prove aggiuntive per home, catalogo e passaggio diretto da un vecchio accesso di Bruno ad Anna.

### File e comportamento
- `AuthContext`, `authHint`, `archiveSession`, `characterStorage`. Prima di avviare Firebase o mostrare le pagine, il promemoria valido prevale sul proprietario. Se cambia, tutti i PG entrano in coda, si invalidano le tre conferme GM e il proprietario specifico degli incontri. Con UID valido l’archivio è usabile anche a rete ferma. Modifiche e cancellazioni entrano in coda subito. Se manca un promemoria affidabile si vede l’attesa.
- `accountArchive` trasferisce una raccolta per volta. Le stringhe originali restano in memoria durante l’operazione, così si può annullare anche uno spostamento già iniziato. Un tentativo a parità di spazio protegge dal caso in cui il browser consenta di togliere chiavi ma rifiuti ogni scrittura. La copia troncata viene conservata con suffisso `:damaged:<timestamp>`. Con scritture negate i PG del cloud e della copia accantonata si possono leggere in memoria.
- `CharacterListPage`, `StorageErrorNotice`, `AuthContext`. Alla scadenza in avvio si mettono da parte anche i PG confermati per consentirne l’esportazione offline, pure dopo una ricarica. `pf2e-expired-archive` indica quale archivio esportare fino al successivo accesso. Se lo spazio del sito non basta si può rientrare con il proprietario, esportare o accettare esplicitamente la rimozione dell’archivio locale. L’esportazione riguarda i PG, non le raccolte GM.
- `firebaseSync`, `logoutCloudSaveError`, `useLogoutConfirm`, dizionari EN e IT. Il confronto con il server conferma le copie identiche. Le copie divergenti restano separate e l’avviso spiega come ritrovare quella locale. Al rientro rapido nella stessa identità la scheda riapre la cache e riparte la sincronizzazione anche senza una seconda notifica di Firebase.

Altri lettori controllati: elenco e scheda, home e catalogo, esportazione JSON, avviso di errore dello storage, librerie GM, coda delle cancellazioni, `SessionQueue` (doni e pubblicazione), `sessionSale` (vendita con conferma tardiva). Aggiornata la mappa §2.10.

### Checklist
1. Rosso prima del fix — sì per i difetti del brief. I controlli integrativi già verdi sono distinti sopra.
2. EN e IT — sì, testi del recupero in entrambe le lingue, prove a schermo in italiano.
3. Nomi a schermo — sì, nessun identificatore tecnico nuovo.
4. Slug e ID Foundry — n.a., si usano UID e ID dei PG.
5. Livello — n.a., nessuna progressione.
6. Pannello situazionale — n.a., invariato.
7. Inventario — n.a., nessun dato calcolato nuovo.
8. Desktop e mobile — stessa interfaccia di accesso, dimensioni da verificare.
9. Doppia applicazione — n.a., nessuna regola di gioco.
10. Report — sì, controllato con diff e risultati.
11. Manuali — n.a., archiviazione e accesso.
12. Critica — sì, ricariche, operazioni tardive, rollback parziale e scritture negate.
13. Altri oggetti — n.a., nessuna regola estesa.
14. Area — parziale, una suite vicina non parte per dipendenza mancante.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, stesso ID tra account, cambio rapido e promemoria di una versione precedente.

### Da ricontrollare nel browser
Con rete simulata, a 1440 e 375 px, dalla scheda `Cbis-guerriero-buckler-pulito.json` di Anna.
- A sessione scaduta ricaricare offline. Nell’elenco verificare «Accesso scaduto: accedi per ritrovare i tuoi personaggi.» e «Esporta i personaggi». Premere e verificare il JSON di Guerriero Buckler (pulito).
- Con scritture rifiutate e quota simulata insufficiente, premere «Punto eroe 3 di 3» e cambiare account nell’altra scheda. Sul blocco verificare la leggibilità dei tre pulsanti. Premere «Rimuovi i dati locali e continua», annullare, poi «Accedi con Google» come Anna e verificare che la scheda abbia 3 punti.
- Con copie divergenti di pari data, aprire menu → «Esci» → «Esci». Leggere il nome e il messaggio «Al rientro», verificare che siano raggiungibili «Annulla», «Esporta i personaggi» ed «Esci senza salvare».

### Decisioni richieste
Nessuna. Nessun CSS modificato. Letta la lista finale di CSS-MAPPA e riusate le classi dei pulsanti e della pagina vuota.

### Comandi eseguiti
- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Ultimo giro su accesso, conferma di uscita, sincronizzazione anche fra due dispositivi, storage, avviso e `storageWritesScan` verde con 233 prove in 10 file. Comprende le 55 prove sull’app montata, 27 aggiunte.
- Quattro file mirati con `--config vitest.isolated.config.ts`, 41 prove verdi su `gameDataModuleScan`, `App.gameDataGate`, cloud oggetti e mostri del GM.
- Giro vicino su elenco, esportazione, storage, doni, coda al tavolo, librerie, cicli e fixture QA. 34 file verdi con 3.776 prove e 32 esclusioni previste. Un file non raccolto, vedi sotto. I conteggi dei giri si sovrappongono.
- TypeScript mirato sui 16 file TS/TSX, `tsc -p tsconfig.account-check.json` con configurazione temporanea estesa da quella del progetto e librerie ES2022, DOM, DOM.Iterable. Verde, configurazione rimossa. ESLint sugli stessi file verde con 7 avvisi Fast Refresh in StorageErrorNotice e AuthContext. `git diff --check` pulito.
- test:guardie: non eseguito, nessuna PR e verifiche mirate da brief. Non eseguito `check:delegato` perché prevede fino a tre fork e di norma il controllo tipi completo.

### Non verificato
`GearSellSection.divisa.dom.test.tsx` non parte perché manca `fast-check` in node_modules. Nessuna installazione. La nuova prova di vendita nell’app usa il servizio reale con Firestore finto. Nessuna suite completa, build, browser o Firebase vero. Verificata la chiusura degli import statici, non il peso del pacchetto compilato. Simulati eventi tra schede, quota, avvio senza risposta ed errore all’iscrizione nel percorso di caricamento di Firebase. Non simulato un errore HTTP del download vero e proprio.

## Terzo giro

Fatto sui quattro punti del brief. Base `7e9ca65fa`, ramo `claude/codex-z2cloud`. Nessun commit, push o PR.

### Test visti rossi prima del fix

In fondo a `AuthContext.app.dom.test.tsx`, gruppo «terzo giro», app montata con rete simulata.

- «crea dalla home», «aprire soltanto la scheda» e «due dispositivi con ricalcoli diversi» lasciavano un PG in coda e Anna collegata. Le prime due prove sono diventate verdi al primo rilancio. Per la terza ho completato la fixture con la stirpe umana perché senza stirpe la scheda conserva la velocità salvata. I tre controlli di conservazione del conflitto per nota, PF correnti e talento erano già verdi.
- «accesso scaduto in due schede» mostrava la pagina vuota senza spiegazione.
- «distingue Kyra divergente da Valeros rifiutato» mostrava un solo messaggio di conflitto per entrambi.
- «con spazio per due copie» ha rilevato un intervallo senza copia locale per ognuna delle quattro raccolte, sia in accantonamento sia in ripristino.
- Giro di critica. Aprire la scheda durante il confronto sostituiva l’oggetto in memoria e il recupero della coda sovrascriveva la nota del cloud. Aprirla subito dopo trasformava l’avviso di conflitto in un rifiuto ripetibile. Entrambe le prove sono passate dopo aver riletto il PG alla fine dell’attesa e associato il conflitto a ID e data. Una modifica del giocatore fa avanzare la data.
- «se una raccolta successiva fallisce» ha mostrato che anche annullando uno spostamento già riuscito si poteva togliere l’unica copia di Valeros prima di riscriverla. Ora l’annullamento prova prima a riscrivere la sorgente.

### File e comportamento

- `firebaseSync.ts` usa il confronto rapido e solo a pari data e contenuto diverso prepara due copie indipendenti con `prepareStoredCharacter`. I dati e la preparazione si caricano su richiesta. Se la preparazione fallisce resta il conflitto.
- `AuthContext.tsx` conserva il riferimento all’archivio scaduto anche quando il proprietario è già stato tolto altrove. Ascolta i cambi della chiave condivisa.
- `firebaseSync.ts`, `logoutCloudSaveError.ts`, `useLogoutConfirm.tsx`, `it.ts` ed `en.ts` distinguono i due gruppi per ID. Con entrambi i gruppi il pulsante «Riprova» avvia una nuova sincronizzazione. Se rimane solo la divergenza non viene più offerto.
- `accountArchive.ts` prova a scrivere la destinazione prima di liberare la sorgente anche per le raccolte GM. Se lo spazio non basta verifica che il browser accetti ancora scritture, libera la raccolta e riprova.

Altri lettori controllati: `HomePage`, `CharacterSheetPage`, `CharacterListPage`, `characterStorage` (data, cache e coda), `archiveSession`, `StorageErrorNotice`, sincronizzatori delle raccolte GM. Aggiornata la mappa §2.10.

### Checklist

1. Rosso prima del fix — sì per i difetti riprodotti. I tre controlli già verdi sono indicati sopra.
2. EN e IT — sì, «Retry» e «Riprova», prova a schermo in italiano.
3. Nomi a schermo — sì, nomi dei PG e testo tradotto per quelli senza nome.
4. Slug e ID Foundry — n.a., nessun rilevatore di talenti.
5. Livello — n.a., nessun cambio alle progressioni.
6. Pannello situazionale — n.a., invariato.
7. Inventario — n.a., il confronto opera su copie temporanee.
8. Desktop e mobile — dialogo comune, dimensioni da verificare.
9. Doppia applicazione — n.a., nessuna nuova regola.
10. Report — sì, verificato sul diff e sugli esiti dei test.
11. Manuali — n.a., solo accesso e persistenza.
12. Critica — sì, apertura durante e dopo il confronto e annullamento di un trasferimento parziale.
13. Altri oggetti — n.a., nessuna estensione di regole.
14. Area — test mirati e vicini elencati sotto.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, chiave condivisa fra schede, stesso ID e data fra dispositivi, gruppi distinti per ID.

### Da ricontrollare nel browser

Con rete simulata, a 1440 e 375 px, dalla scheda di `Cbis-guerriero-buckler-pulito.json` di Anna in conflitto con una copia di pari data e con `FL3-guerriero-archetipo-qi-L6.json` rifiutato dal cloud. Aprire menu → «Esci» → «Esci». Verificare che il conflitto nomini solo Guerriero Buckler (pulito), che il rifiuto nomini solo QA Guerriero Qi L6 e che siano raggiungibili «Annulla», «Esporta i personaggi», «Esci senza salvare» e «Riprova». Far accettare il secondo PG e premere «Riprova». Deve restare solo l’avviso per Guerriero Buckler (pulito), senza «Riprova». Nessun CSS modificato, lette le indicazioni di CSS-MAPPA e riusata la classe dell’avviso.

### Decisioni richieste

Nessuna.

### Comandi eseguiti

- Vitest con `--no-cache --silent --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Verdi 262 prove in 12 file su accesso, conferma di uscita, sincronizzazione, coda e archivio, avvisi, scritture e parità EN/IT prima dell’ultima prova di annullamento.
- Vitest con `--config vitest.isolated.config.ts` sugli stessi limiti. Verdi 42 prove in 4 file, compresi `gameDataModuleScan`, `App.gameDataGate`, cloud oggetti e mostri del GM.
- Ultimo giro su app montata, elenco, layout, raccolte GM, etichette e fixture QA. Verdi 3.649 prove in 13 file, 32 esclusioni previste nelle fixture. Comprende tutte le 79 prove dell’app montata, di cui 13 nuove. Le 78 precedenti si sovrappongono al giro da 262.
- TypeScript mirato con `tsc -p tsconfig.account-check.json` sugli otto file TS/TSX, verde. Al primo giro la configurazione temporanea non includeva le dichiarazioni di Dice Box. Incluse quelle esistenti in `src/types/@3d-dice` e rimossa la configurazione a verifica finita. `git diff --check` pulito.
- ESLint sugli otto file TS/TSX, zero errori e un avviso Fast Refresh preesistente su `useAuth` in `AuthContext.tsx`.

### Non verificato

test:guardie: non eseguito, solo prove mirate da brief e nessuna PR. `check:delegato` imposta tre fork, oltre il limite di due. Nessuna suite completa, build, browser o Firebase vero. Schede, dispositivi, versioni del ricalcolo e quota simulati. Se lo spazio non consente due copie, tra rimozione e riscrittura resta una finestra in cui i dati sono solo in memoria.

### Candidato strumento

Una verifica della presenza di ogni raccolta dopo ciascuna operazione di storage, anche in caso di errore a metà, intercetta intervalli di perdita invisibili alla sola lettura finale.
