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
