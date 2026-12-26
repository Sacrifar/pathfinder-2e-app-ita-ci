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
