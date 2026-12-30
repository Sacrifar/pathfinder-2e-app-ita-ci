# Strumenti del GM · difetti Z3
## Esito
Completati gli 11 punti su `claude/codex-z3gm`, senza commit, push o PR. Registrati B920–B931 e rimosso il seguito risolto.
## File e comportamento
- B920–B925. GMMonsterEditor conserva una bozza per attacco, ammette la guida solo se la formula è riproducibile, mantiene lingua e tipi originali, gestisce campi transitori e chiavi locali. GMMonstersPage separa i mostri. monsterDisplay riconosce il persistente IT.
- B926. SharedInitiativeTable usa readPlayerConditions sulle righe PG. B927. formatMessage interpola in un passaggio anche nomi, conferme e ricerche nel resto dell’app.
- B928–B931. Bestiario, incontri e libreria oggetti bloccano le scritture su raccolte illeggibili. L’importazione ripristina i byte originali se la seconda scrittura fallisce. Notifiche e sincronizzazione seguono il successo locale.
- Altri lettori controllati: conversione dell'archivio, monsterTextIt, attackDamageRolls, SessionPanel, SheetInitiativePanel, GMItemLibrary, servizi cloud e accountArchive. Player Core pp. 445–446, il persistente si tira separatamente a fine turno. Qui cambia il riconoscimento del testo italiano.
## Test visti rossi prima del fix
- GMMonsterEditor.formula.dom.test.tsx, prove su formule alternative, lingua e tiro persistente, tipo personalizzato, spazi, effetto senza dadi, meno e vuoto, rimozioni, andata e ritorno su Augnagar, Aapoph Granitescale, Diabolic Dragon Adult, Yeti e Orc Hunter. Esclusa First Class Infantry priva di Colpi.
- GMStrumenti.archivi.dom.test.tsx, GM e Valeros su /join, Duplica e Avvia, Crea mostro dopo apertura, incontri e oggetti illeggibili, cambio account, importazione con quota esaurita e nuovo tentativo. Firestore finto.
- gmLibrariesRetry.test.ts, Riprova sulle tre raccolte. La prova aggiuntiva sulla chiave assente e la modifica pendente era già verde dopo la correzione della doppia scrittura.
## Comandi eseguiti
- Vitest mirato con --no-cache e massimo 2 fork, editor e vicini 79/79.
- Giro integrato dei vicini, 159 file verdi, 5439 prove superate e 32 già saltate da qaFixtures. Verdi featLevelReaders.audit, storageWritesScan e i 24 casi DOM nuovi. RestModal.risorse.dom.test.tsx non raccolto al primo giro per fast-check assente.
- Ripetizione con RestModal e i 28 casi nuovi, 216/216 su 16 file. Usato fast-check 5.0.1 come da lockfile, in sola lettura dal worktree doppio-6-codex tramite configurazione temporanea poi rimossa.
- testoIt e testoItEn, 17 superate e 4 saltate. Servizi cloud di bestiario e oggetti in isolamento, 30/30. Nei quattro giri (vicini, ripetizione, audit testi e cloud) 5492 prove superate su 165 file distinti, contando ogni file una volta.
- TypeScript mirato sui 62 file TS/TSX e dipendenze, verde con librerie ES2022 e DOM. Con ES2020 risultavano 11 errori nelle dipendenze invariate. ESLint sui 62 file, zero errori e 11 avvisi confermati anche su HEAD. git diff --check pulito.
## Checklist
1. Rosso prima del fix, sì per i difetti. Eccezione di copertura indicata sopra.
2. IT ed EN, sì per messaggi ed editor.
3. Nomi, sì. Le formule salvate mantengono la lingua del GM o dell'archivio.
4. Slug e id, n.a. Nessun rilevatore nuovo.
5. Livello, n.a. Nessuna progressione.
6. Situazionali, n.a. Solo interpolazione degli avvisi.
7. Inventario, n.a. Nessun valore derivato salvato.
8. Desktop e mobile, componenti comuni. Verifica visiva sotto.
9. Doppia applicazione, sì. Tiro persistente separato da quello iniziale.
10. Riscontro sul diff, sì. Controlli e limiti indicati.
11. Manuale, riferimento sopra. Nessuna regola di gioco nuova.
12. Giro di critica, sì. Formula alternativa nell'extra, account e Riprova erano ancora vulnerabili.
13. Estensioni a talenti e oggetti, n.a. Nessuna meccanica modificata.
14. Test vicini, esiti sopra.
15. Lettori, sì. Vedi anche MAPPA-APP.
16. Collisioni, sì. Rimozioni, righe con nomi uguali, testo con $& e {creatures}, ripristino delle chiavi.
## Da ricontrollare nel browser
A 1440 e 375 px senza PG. In Bestiario crea un mostro, aggiungi un attacco, scrivi a mano «2d6+5 tagliente (3d6+5 in carica)» e premi Modalità guidata. Verificare che l'avviso sia leggibile e il campo resti intero. Su /join con Kyra e Valeros, assegnare Spaventato 1 a Kyra e controllare da Valeros che la riga resti leggibile. Negli incontri creare «A $&», duplicare e verificare «A $& (copia)».
## Non verificato
Nessun browser, CSS, Firebase reale, sito pubblicato, suite intera, build o CI. L'importazione copre gli errori sincroni di scrittura locale. localStorage non offre una transazione contro la chiusura del processo tra due scritture.
Eseguiti i controlli mirati del brief separatamente. Saltati check:delegato con tsc completo e test:guardie prima della PR. Nessuna PR prevista. Il sandbox ha bloccato i controlli preliminari dei processi e della cache npm, con richiesta di autorizzazione non riuscita.
## Decisioni richieste
Nessuna. D12 non è numerata nel file delle decisioni di questo ramo. Seguita la visibilità del pannello scheda indicata nel brief.
## Candidato strumento
Segnalare le sostituzioni di segnaposto nelle traduzioni con testo variabile, da verificare con nomi contenenti dollari e parentesi graffe.
## Candidato hook
Per le configurazioni temporanee di Vitest, ricordare che nello scratchpad la risoluzione dei moduli può fallire. In questo giro ha funzionato la radice del worktree.

# Secondo giro
## Esito
Completati i nove punti su `claude/codex-z3gm`, base 5fa864fdc, senza commit, push o PR. Registrati B957–B966.
## File e comportamento
B957. accountArchive trasferisce testo e lapidi delle raccolte illeggibili con chiavi per account. Se una copia è leggibile, quella danneggiata resta separata. Il flush salta la raccolta illeggibile.
B958. GMArchiveWarning offre Riprova caricamento, Recupera dal cloud con account e Ricomincia da vuoto con conferma. La lettura riusa i parser dei tre servizi, senza invii. La ripartenza è locale e non crea cancellazioni nel cloud.
B959–B960 e B965. GMMonsterEditor seleziona il valore al fuoco, gestisce meno e frecce nei campi con segno e usa la tastiera testuale su telefono. La bozza conserva il tipo personalizzato dei danni principali e secondari e gli spazi attorno al modificatore. Le chiavi delle righe seguono anche gli aggiornamenti esterni.
B961–B962. Player Core p. 409 e pp. 445–446. Il sanguinamento è persistente anche se manca l’aggettivo. Si tira a fine turno, separatamente dal Colpo. Rimangono al tavolo l’applicazione della condizione, la durata, il recupero e il confronto tra fonti dello stesso tipo. Un valore fisso senza dadi resta scritto e non entra nel totale del Colpo. Il glossario riconosce le sette manovre di Colpo in entrambe le lingue.
B963–B964. GMEncounterLibrary e GMDeleteConfirm aggiornano il nome mantenendo il resto della bozza, avvisano se ci sono modifiche prima di chiuderla con Elimina e chiedono conferma per la creatura ancora selezionata.
B966. SkillActionsModal usa formatMessage sia per Ricordare Conoscenze sia per la nota delle tattiche.

Altri lettori controllati: AuthContext, firebaseSync anche senza osservatore, characterStorage (cache PG e coda separata delle cancellazioni), archiveSession, safeStorage, tre servizi cloud, GMEncounterLibraryBackup, CustomItemModal, GMMonstersPage, GMMonsterStatBlock, monsterTextIt e conversione dall’archivio. I testi di recupero hanno uno scenario dedicato in testoItComponenti.

## Confronto dei danni
Prova temporanea con la funzione della base 5fa864fdc e quella nuova sugli stessi testi, dopo il caricamento delle traduzioni. 6.121 creature, 12.283 attacchi, 24.566 rese EN e IT, 9.246 testi distinti. Confrontate le tre formule, Colpo, persistente e spargimento. Le coppie distinte EN/IT discordanti passano da 216 a zero.

| Motivo della differenza | Testi distinti | Occorrenze | Prima e dopo |
|---|---:|---:|---|
| Sanguinamento implicito | 168 | 196 | Il dado esce dal Colpo ed entra nel persistente. Il punto fisso esce dal Colpo. |
| Spargimento IT | 9 | 9 | I dadi passano dal totale iniziale al pulsante dello spargimento. |
| Spazi sul segno | 201 | 275 | Il modificatore torna accanto ai dadi. Dove il numero era già contato come danno fisso in fondo cambia solo l’ordine. |
| Danno fisso tipizzato IT | 28 | 34 | Come in inglese il numero di un tipo ordinario si somma ai dadi, anche se precede la parte tirata. |
| Altre variazioni | 0 | 0 | Nessuna. |

Totale 406 testi e 514 occorrenze. La prova permanente in monsterTextItScan verifica la parità delle formule su ogni riga distinta.
## Test visti rossi prima del fix
AuthContext.app.dom › raccolte illeggibili (uscita, scadenza, locale, ogni raccolta e tutte insieme) e prevalenza della copia leggibile nei due sensi. GMStrumenti.archivi.dom › cambio di account. Aggiornata l'attesa precedente che imponeva il blocco, ora vietato dal brief. 15 rossi poi 15 verdi con verifica di Valeros, Seoni e dei byte.
GMStrumenti.archivi.dom › recupero senza invii e ripartenza confermata ×3, senza account in Archivio, rinomina ed elimina, avviso sulla creatura scelta. Sei rossi poi verdi.
GMMonsterEditor.formula.dom › seleziona lo zero, ritrova i tipi fuori elenco, guida con spazi, righe sincronizzate. SkillActionsModal.enigmasKnowledge.dom › nome letterale della Sapienza. monsterAbilityGlossary › stessa spiegazione. monsterDisplay › sanguinamento implicito e fisso. Aggiornata l’attesa su «1 bleed» in base al manuale e al brief.
Giro di critica. Visti rossi anche monsterTextIt › testo già italiano, GMStrumenti.archivi.dom › Copia di sicurezza, firebaseSync › uscita senza osservatore e AuthContext.app.dom › raccolta rovinata dentro la copia. L’avviso React sulle chiavi risultava ancora dopo il primo intervento e ora è risolto. Prove aggiuntive già verdi alla prima esecuzione per ritardo del recupero, quota sulle lapidi e clic sui tre tiri in GMMonsterStatBlock.triplo.dom.
firebaseSync › se una raccolta diventa illeggibile durante il primo invio. Prima partiva anche il secondo documento in tutte e tre le raccolte. Ora i tre servizi ricontrollano i dati e le cancellazioni prima di ogni invio. Non si può ritirare la richiesta già partita.

## Comandi eseguiti
- Vitest mirato sempre con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Archivi, servizi, pannelli e controlli vicini inclusi storageWritesScan e qaFixtures, 21 file, 3.816 superati e 32 già esclusi da qaFixtures. Ripetuti i quattro file di accesso e sincronizzazione con il caso degli invii multipli, 199/199.
- `--config vitest.isolated.config.ts` per gmItemLibraryCloud, gmMonstersCloud e foundryCreatureToGMMonster, 60/60. Ripetuti i due servizi dopo la modifica agli invii, 30/30.
- `--config vitest.audit.config.ts` per testoIt e testoItEn, 17 superati e 4 già esclusi.
- Editor, scheda mostro, abilità, glossario, danni, conversione in italiano e registro bug, 151/151 su 15 file. Confronto temporaneo prima/dopo, 1/1 aggiuntivo, poi rimosso.
- Ripetuto AuthContext.app.dom con una copia valida nel cloud di Anna per tutte le 12 combinazioni. Dopo il rientro e il recupero, verificati i byte conservati, le raccolte cloud invariate e Valeros nell’elenco. Estensione già verde alla prima esecuzione, 104/104 nel file.
- Totale contando una volta ogni file permanente, 4.045 prove superate su 41 file e 36 già escluse. `git diff --check` pulito.
- ESLint sui 31 file TS/TSX, zero errori e tre avvisi react-refresh sulle esportazioni già presenti di GMMonsterEditor.
- TypeScript mirato con librerie ES2022, DOM e DOM.Iterable, verde sui 30 file del progetto dopo la correzione di un tipo nel test nuovo. Forzando anche src/audit, escluso dal progetto, sono emersi due errori nelle dipendenze invariate di testoItComponenti. In testoItHarness.ts:324 manca children nelle proprietà e in testoItLib.ts:13 manca la dichiarazione di lingua-regole.mjs. Nessuna modifica a questi file.
- test:guardie: non eseguito, durata n.a. Nessuna PR prevista.

## Checklist
1. Rosso prima del fix, sì per i difetti. Eccezioni di copertura indicate sopra.
2. IT ed EN, sì. Sei nuove chiavi in entrambe le lingue.
3. Nomi, sì. Il glossario legge anche i nomi italiani. Formule e Sapienze conservano il testo inserito.
4. Slug e id, n.a. Nessun talento rilevato.
5. Livello, n.a. Nessuna progressione.
6. Situazionali, n.a. Nessun bonus.
7. Inventario, n.a. La libreria del GM non modifica l’equipaggiamento del PG.
8. Desktop e mobile, componenti comuni. Resta la prova visiva sotto.
9. Doppia applicazione, sì. I dadi del sanguinamento escono dal Colpo.
10. Riscontro sul diff, sì. Verifiche e limiti indicati.
11. Manuale, sì. Player Core sopra. Nessun cambiamento ai gradi di successo e al recupero.
12. Giro di critica, sì. Segnalati sopra i casi aggiuntivi di sincronizzazione, backup e ritorno all’account.
13. Estensione ad altri oggetti, n.a. Nessun talento o oggetto modificato.
14. Test vicini, sì. Le due attese cambiate sono motivate sopra.
15. Lettori, sì. Vedi elenco e MAPPA-APP.
16. Collisioni, sì. Account diversi con gli stessi byte, modifica dopo la richiesta, copie leggibili e illeggibili, nomi con dollari e segnaposto.

## Da ricontrollare nel browser
Prove a 1440 e 375 px. Nessun CSS modificato. L’avviso condivide le classi esistenti gm-encounter-warning e btn btn-secondary.
- /gm/monsters, senza PG, Crea mostro e Aggiungi attacco. In Mod., Bonus e Intelligenza verificare selezione dello zero, 5, -3, frecce e accesso al meno dalla tastiera del telefono.
- Nello stesso editor, Scrivi a mano «2d8 + 13 slashing plus 2d6 persistent bleed», Modalità guidata, cambiare e riselezionare il tipo fuori elenco. Controllare spazi, tipo e due tiri. Provare anche «1d8+4 tagliente più 1d6 Sanguinamento più Afferrare» e aprire la spiegazione.
- /join come GM, Incontri, Nuovo incontro, Modifica e Appunti. Rinominare dall’elenco, salvare, riaprire, modificare ed eliminare. Verificare nome, avviso e chiusura. Scegliere un Orco senza aggiungerlo e annullare il salvataggio nell’avviso.
- Con dati di prova illeggibili controllare i pulsanti e il ritorno all’elenco in tutte le schede di /gm/monsters e in /join, Incontri, Copia di sicurezza, libreria oggetti e finestra dell’oggetto personalizzato. La UI normale non produce quella corruzione.
- Nella scheda di un PG con Sapienza personalizzata, aprire Azioni di abilità, Ricordare Conoscenze e la nota delle tattiche. Verificare un nome contenente $& e parentesi graffe.

## Non verificato
Nessun browser, telefono, Firestore reale, sito pubblicato, suite intera, build, tsc -b completo o CI. Controlli mirati separati al posto di check:delegato, che imporrebbe tre fork ai vicini e non passa --no-cache. Il test DOM delle Sapienze copre Ricordare Conoscenze. La nota delle tattiche usa lo stesso interpolatore ma non ha una prova DOM dedicata.
localStorage non offre una transazione se il processo si chiude fra due scritture. Se il cloud non restituisce né righe valide né cancellazioni, il recupero lascia intatto l’originale. Rimane possibile ricominciare con conferma.
## Decisioni richieste
Nessuna.
## Candidato strumento
Rendere configurabili in check:delegato il limite di due fork e la disattivazione della cache anche per qaFixtures.

# Terzo giro
## Esito
Completati B973–B978 su `claude/codex-z3gm`, base efd31a243, senza commit, push o PR.
## File e comportamento
- B973–B975. accountArchive separa le raccolte guaste dentro il trasferimento. La copia illeggibile per intero resta in forma originale. characterStorage rilegge il disco mantenendo le modifiche locali in attesa. La coda degli invii chiude il trasferimento. AuthContext avvisa anche i tre pannelli GM senza attendere la rete.
- GMMonstersPage, GMItemLibrary e GMEncounterLibrary applicano la modifica all’ultima raccolta disponibile. safeStorage distingue quota esaurita da scritture negate. In sola lettura resta la copia da parte.
- B976–B977. monsterDisplay distingue il danno successivo da una distanza o un effetto e lascia fuori dal tiro le alternative fra parentesi. GMMonsterStatBlock usa il tipo del Colpo per tiro, critico e triplo. Player Core pp. 292, 409, 445–446. Il sanguinamento è persistente, si tira a fine turno. Lo spargimento non si moltiplica sul critico.
- B978. gmArchiveRecovery e GMArchiveWarning distinguono una risposta vuota da un errore, senza cancellare i dati. In GMEncounterLibrary anche nome, livello o tipo complesso lasciati nel modulo richiedono conferma. Dopo Aggiungi pericolo i campi tornano allo stato iniziale. Due stringhe EN e IT.
- Altri lettori controllati: esportazione a sessione scaduta, firebaseSync, GMSessionManager, avvisi delle tre raccolte, pulsanti e registro dei tiri, monsterDamageTextIt, monsterTextItScan. Aggiornata MAPPA-APP.
## Confronto dei danni
Confronto temporaneo con efd31a243, 6.121 creature, 12.283 Colpi, 4.625 testi distinti per lingua incluso il vuoto. Nessuna delle 24.566 rese cambia formula. La prova permanente confronta anche il tipo EN e IT.
- Inglese. Fra i Colpi tirabili 97 righe iniziano con persistente, sanguinamento o spargimento. Il tipo cambia in 70 occorrenze (60 testi distinti), coincide nelle altre 27. I 92 testi del brief non risultano con questo criterio. Altre 23 righe (18 testi) perdono un tipo senza tiro iniziale disponibile, per esempio solo persistente, «spirit web trap» e «1dd10+3 slashing».
- Italiano. Passando direttamente al parser i testi tradotti, 12.060 righe (4.518 testi) acquistano il tipo prima cercato solo in inglese. In due righe «perforante» prevale su «persistent poison and Crisis of Faith» e «cold iron bolts». Altre 51 (30 testi) hanno una variazione senza tiro iniziale. Nella UI dell’archivio il parser riceve l’originale, l’italiano diretto serve anche ai Colpi scritti a mano.
## Test visti rossi prima del fix
- accountArchive.sequenze, copia mista, due schede, quota alla coda e simulatore con seme 973. AuthContext.app.dom, elenco alla risposta di Firebase, bestiario aperto e copia mista. Aggiornata l’attesa precedente che imponeva di duplicare anche i PG sani, in conflitto con il brief.
- Giro di critica. Esaurimento alla scrittura 12, la chiave del nuovo proprietario sottraeva spazio al ripristino. Inclusa nell’annullamento, simulatore verde.
- accountArchive.sequenze, due salvataggi prima dell’evento storage, PG ancora nel timer e riga guasta nella stessa lista. GMStrumenti.archivi.dom, Crea mostro, Salva incontro e Duplica oggetto prima dell’evento, recupero vuoto e pericolo non aggiunto.
- GMMonsterStatBlock.damageIcon.dom, tre casi «il Colpo tira e mostra il tipo del danno iniziale». La prova unitaria aggiuntiva monsterDisplay è stata osservata verde dopo la modifica.
- Ulteriore caso rosso nel simulatore. Alla scadenza Valeros era confermato nel cloud finto, Kyra salvata offline nell’altra scheda mancava dalla copia. Ora la scadenza rilegge l’elenco anche se non è ancora arrivato l’evento del browser.
## Comandi eseguiti
- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Vicini di archivi, pannelli, tiri, traduzioni e controlli, incluse qaFixtures. Su 46 file il primo giro ha segnalato l’accesso alla chiave di coda fuori da characterStorage. Riportato lì e ripetuti 8 file, compresa la nuova prova di scadenza, 265/265. Contando l’ultimo esito di ciascun test, 4.156 verdi e 32 già esclusi.
- Con `vitest.isolated.config.ts` i due servizi GM e foundryCreatureToGMMonster danno 60/60. Candidato hook: più file isolati in singleFork esauriscono la memoria dopo il caricamento delle creature, eseguirli separatamente come nella ripetizione.
- Con `vitest.audit.config.ts` tipiDanno, testoIt e testoItEn in modalità normale, 31 verdi e 4 già esclusi. Totale 4.247 verdi su 52 file, 36 esclusi.
- TypeScript mirato sui 19 file TS/TSX con tsconfig temporaneo esteso dal progetto e librerie ES2022, DOM, DOM.Iterable. Verde. ESLint sugli stessi file, zero errori e due avvisi react-refresh preesistenti in AuthContext e GMMonsterStatBlock. `git diff --check` pulito.
- test:guardie: non eseguito, durata n.a., nessuna PR. Controlli mirati separati perché check:delegato impone tre fork ai vicini e omette --no-cache.
## Checklist
1. Rosso prima del fix, sì per i difetti sopra.
2. IT ed EN, sì, due chiavi per lingua.
3. Nomi italiani, sì, anche nelle parti dell’etichetta del registro.
4. Slug e id dei talenti, n.a.
5. Soglie di livello, n.a.
6. Situazionali, n.a.
7. Inventario PG, n.a.
8. Desktop e mobile, componenti comuni, verifica visiva da fare.
9. Doppia applicazione, provati i tre tiri distinti.
10. Conteggi, confronto con la base e verifiche sotto.
11. Manuale, pagine sopra. Nessun talento o incantesimo modificato.
12. Giro di critica, quota, scadenza e modifiche prima delle notifiche.
13. Estensione ad altri oggetti, n.a.
14. Vicini, elenco delle aree sotto.
15. Lettori, sopra e in MAPPA-APP.
16. Collisioni, due schede, due account, testo conservato una volta e spazio stabile a parità di stato.
## Da ricontrollare nel browser
A 1440 e 375 px, senza PG. In /gm/monsters creare un attacco con «2d6+3 tagliente e 1d6 sanguinamento». Verificare Tira danno 2d6+3 (tagliente) e persistente 1d6. In /join come GM, Incontri, Nuovo incontro, scrivere un nome e «Fossa» tra i pericoli. Salva deve chiedere conferma. Annullare, inserire livello 0, Aggiungi pericolo, Salva senza un altro avviso.
## Non verificato
Nessun browser, Firestore reale, sito pubblicato, CI, suite completa, build o tsc -b. La quota simulata consente di ripristinare lo stato iniziale. localStorage non offre atomicità fra processi in caso di arresto improvviso o scritture simultanee.
## Decisioni richieste
Nessuna.

# Quarto giro
## Esito
Completati B991–B996 su `claude/codex-z3gm`, base 82ee1c531, senza commit, push o PR.
## File e comportamento
- B991–B992. characterStorage confronta le date alla modifica e al recupero del timer, anche dopo quota esaurita. A parità prevale il disco se la riga è cambiata. Una cancellazione prevale sulle modifiche già in attesa, salvo un nuovo intervento. CharacterSheetPage adotta la copia vincente o mostra il personaggio mancante.
- B993–B995. gmArchiveEditor ascolta le notifiche e unisce solo i campi cambiati. GMMonstersPage confronta ogni battuta con il modulo precedente, GMItemLibrary e GMEncounterLibrary confrontano il modulo inviato con quello iniziale. Ogni lista è un campo. In caso di cancellazione la bozza rimane aperta e «Salva come nuovo» cambia id.
- B996. monsterDisplay accetta il tipo fra parentesi e il dado a inizio voce, esclude alternative e note. Player Core pp. 292, 409, 445–446. Il sanguinamento è persistente e si tira a fine turno, lo spargimento non si moltiplica sul critico.
- Altri lettori controllati: CharacterSheetPage, code di firebaseSync, passaggi in accountArchive e AuthContext, bestiario in GMSessionManager, GMMonsterStatBlock, monsterDamageTextIt e monsterTextItScan. Aggiornata MAPPA-APP.
## Test visti rossi prima del fix
- accountArchive.sequenze, timer, quota, eliminazione, parità e data non valida. CharacterSheetPage.statActions, copia vincente prima della notifica. Il caso aggiunto di modifica successiva alla cancellazione era già verde. Verificato che l’invio immediato precedente alla seconda modifica non si ripeta al nuovo tentativo.
- GMStrumenti.archivi, 12 casi di modifiche concorrenti ed eliminazione nei tre editor con e senza notifica. GMItemLibrary.dom, controllo inglese aggiunto dopo il fix.
- monsterDisplay, tipi e formule fra parentesi. GMMonsterStatBlock.damageIcon, tre Colpi con critico e triplo.
- Giro di critica, altri cinque rossi. accountArchive.sequenze, copia restituita dalla riprova, cancellazione a orologio indietro e cambio account prima della risposta Firebase. GMStrumenti.archivi, riprova del bestiario dopo quota e rinomina di un incontro cancellato. Il caso del timer usa ora `tickTurnEffects` per Spaventato 3 → 2.
## Comandi eseguiti
- Vitest mirato con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`. Su 46 file 4.227 verdi e 32 esclusi. Dopo l’ultimo fix, 336/336 in 11 file, inclusi il nuovo caso di cambio account e tre file aggiuntivi. Altri 60/60 con vitest.isolated.config.ts per i due servizi GM e foundryCreatureToGMMonster. Con gli audit, contando ogni test una sola volta, 4.361 verdi e 36 esclusi. `git diff --check` pulito.
- Confronto temporaneo con il parser di `git show 82ee1c531:src/utils/monsterDisplay.ts`, su 6.121 creature, 12.283 Colpi, 24.566 rese EN e IT. Zero formule e zero tipi cambiati.
- Audit tipiDanno, testoIt, testoItEn in modalità normale, 31 verdi e 4 esclusi. TypeScript mirato con configurazione temporanea ES2022, DOM, DOM.Iterable e ESLint sui 18 file TS/TSX, zero errori e avvisi. Candidato hook: cache incrementale negata in node_modules, usare tsc mirato senza cache.
- test:guardie: non eseguito, durata n.a., nessuna PR. Controlli mirati separati perché check:delegato usa tre fork senza --no-cache.
## Checklist
1. Rosso prima del fix, sì, eccezioni sopra.
2. IT ed EN, due stringhe provate.
3. Nomi italiani, sì.
4. Slug dei talenti, n.a.
5. Livello, n.a.
6. Situazionali, n.a.
7. Inventario PG, n.a.
8. Desktop e mobile, componenti comuni, verifica visiva da fare.
9. Doppia applicazione, provati i tre tiri.
10. Conteggi, confronto con la base.
11. Manuale, pagine sopra, nessuna modifica a contenuti di gioco.
12. Giro di critica, cinque casi sopra.
13. Estensione ad altri oggetti, n.a.
14. Vicini, incluse fixture QA.
15. Lettori, sopra.
16. Collisioni, due schede, nuovo id e parità di data.
## Da ricontrollare nel browser
A 1440 e 375 px in due schede.
- Aprire A-guerriero-unicorn-rider-L2 in entrambe, portare i Punti Eroe da 1 a 3 nella prima e verificarne 3 nella seconda. Eliminarlo dall’elenco nella prima. Nella seconda deve comparire «Personaggio non trovato».
- Senza PG, in /gm/monsters → Editor Bestiario creare un mostro nella prima, aprirlo nella seconda. Cambiare CA da 10 a 33 nella prima e nome in «Orco» nella seconda. Riaprire e verificare «Orco» con CA 33. Eliminarlo nella prima e scrivere «Bosco» nella seconda. Attesi avviso e «Salva come nuovo», poi una sola voce «Bosco». Ripetere l’eliminazione in /join come GM con «Modifica» in Libreria oggetti e Incontri preparati, premendo «Salva» prima di «Salva come nuovo». Verificare anche «Rinomina» in Incontri preparati.
- In un attacco con «2d6+3 tagliente più 1d6 fuoco (persistente)» verificare Colpo 2d6+3 e persistente 1d6.
## Non verificato
Nessun browser, Firebase reale, sito pubblicato, CI, suite completa, build o tsc -b. localStorage non garantisce atomicità fra lettura e scrittura in processi simultanei.
## Decisioni richieste
Nessuna.

# Quinto giro
## Esito
Completato su `claude/codex-z3gm`, base `d777e726f`, senza commit.
## File e comportamento
- B999. CharacterSheetPage ricorda l’id dal primo salvataggio in archivio. Mantiene URL, cronologia e stato della pagina. Scarta notifiche differite della pagina precedente.
- B1000. GMMonstersPage tiene la bozza dalla prima modifica fino a «Salva», poi mostra i campi uniti. Stesso difetto confermato in GMItemLibrary con CustomItemModal e GMEncounterLibrary, compresa la rinomina. Alla cancellazione il Bestiario passa alla prima voce rimasta, gli altri moduli intatti si chiudono.
- B1001. monsterDisplay legge il tipo nella parentesi e separa i dadi dopo «ed», «con», «e altri» e «and an additional». Player Core pp. 292, 409, 445–446. Il sanguinamento è persistente, si tira a fine turno. Lo spargimento non si moltiplica sul critico.
- Altri lettori controllati: characterUpdate, characterStorage (invariato), storedCopyAdoption, DesktopCharacterLayout, GMMonsterEditor, GMMonsterStatBlock, monsterDamageTextIt e monsterTextItScan. Aggiornata MAPPA-APP.
## Test visti rossi prima del fix
- GMStrumenti.archivi, i due casi «/sheet dopo il primo salvataggio». Prima mancavano nome, note e pagina di PG eliminato. Ora entrambi verdi, anche con scelta aperta prima del salvataggio e linguetta Equipaggiamento dopo.
- GMStrumenti.archivi, tre «modulo intatto», due «modifiche concorrenti» del Bestiario e «Bestiario intatto anche dopo Salva». I test precedenti per la bozza ora iniziano a scrivere prima della notifica, in accordo con il brief. 51 prove verdi in 5 file.
- monsterDisplay, due prove su parentesi e congiunzioni. GMMonsterStatBlock.damageIcon, tre Colpi con critico e triplo. Giro di critica, altri due casi rossi poi corretti («ends on a DC 15 flat check», «solo sul critico»). Aggiunti già verdi Indietro con scelta aperta durante la sincronizzazione e rinomina intatta.
## Comandi eseguiti
- Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, 44 file, 3.974 verdi e 32 esclusi nelle fixture QA. Inclusa prova temporanea contro `git show d777e726f:src/utils/monsterDisplay.ts`, 6.121 creature, 12.283 Colpi, 24.566 rese EN e IT, zero formule e zero tipi cambiati.
- Altri 16 file di CharacterSheetPage e del registro 245/245, audit tipiDanno 14/14. Totale 4.233 verdi e 32 esclusi. TypeScript mirato con configurazione temporanea ES2022, DOM, DOM.Iterable ed ESLint sui 9 file TS/TSX, zero errori e avvisi. `git diff --check` pulito.
- test:guardie: non eseguito, durata n.a., nessuna PR. Controlli mirati separati perché check:delegato avvia Vitest con tre fork e senza --no-cache.
## Checklist
1. Rosso prima del fix, sì, dettagli sopra.
2. IT ed EN, sì, formule provate.
3. Nomi a schermo, nessun testo nuovo.
4. Slug dei talenti, n.a.
5. Soglie di livello, n.a.
6. Situazionali, n.a.
7. Inventario PG, n.a.
8. Desktop e mobile, pagina comune, DOM desktop.
9. Doppia applicazione, sì, controllate le formule dei sette tiri.
10. Conteggi, sì, verificati sul confronto.
11. Manuale, sì, pagine sopra, nessun contenuto di gioco modificato.
12. Giro di critica, sì, due casi corretti.
13. Estensione ad altri oggetti di gioco, n.a.
14. Test vicini, sì.
15. Lettori, sì, elenco sopra.
16. Collisioni, sì, due schede e id dopo cancellazione.
## Da ricontrollare nel browser
A 1440 e 375 px in due schede, partire da /sheet vuota. Scegliere Guerriero nella prima, aprirlo nella seconda e scrivere «Bosco» nelle Note. Nella prima portare i Punti Eroe a 3 e verificare «Bosco». In /gm/monsters creare «Orco», aprire l’editor nella seconda e portare la CA a 33 nella prima. Attesi 33 nel modulo e nel riquadro dadi della seconda.
## Non verificato
Pagine reali in happy-dom con Firestore finto. Nessun browser, servizio reale, sito pubblicato, suite completa, build, tsc -b o CI.
## Decisioni richieste
Nessuna.

# Sesto giro
- B1005. `monsterDisplay` distingue le note dalle etichette di danno. «Magical, bleed» lascia attivi Colpo, critico e triplo. Il sanguinamento è persistente e lo spargimento non raddoppia sul critico (Player Core pp. 292, 409, 445–446).
- B1006. `GMEncounterLibrary` mantiene il campo attivo e aggiorna i valori fino alla prima modifica. Provati due aggiornamenti, digitazione e salvataggio con una terza modifica esterna.
- Test visti rossi prima del fix in `GMMonsterStatBlock.damageIcon` (21 note), `monsterDisplay` (2 formule) e `GMStrumenti.archivi` («incontro intatto»). Giro di critica, corretti anche «Afferrare» prima del Colpo e «danni spirituali persistenti».
- Altri lettori controllati: `GMMonsterEditor`, `GMMonsterStatBlock`, `monsterDamageTextIt`, `monsterTextItScan` e `mergeGMFields`. Confronto temporaneo con `1df44d145` su 6.121 creature e 12.283 Colpi in EN e IT, zero formule e zero tipi cambiati.
- Vitest senza cache, massimo due fork, 3.863 prove verdi incluso il confronto e `tipiDanno` (14/14), 32 escluse nelle fixture QA. TypeScript mirato ed ESLint puliti sui cinque file TS/TSX. DOM simulato e Firestore finto.
- Senza PR, browser, suite completa o `test:guardie`. Controlli mirati separati perché `check:delegato` usa tre fork e non disattiva la cache.
