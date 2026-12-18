# L10 – Salvataggio e browser

## Esito
Fatto per il formato di salvataggio attuale. Guardie verdi.
Branch `claude/cert-l10`, base 81dc30d63, senza commit. Il file dei rilievi è vuoto. La prova Chromium ha completato 20 livelli e la riapertura di rogue-01 (156 comandi) e bard-01 (197). Entrambi gli archivi coincidono. Nessun bug dell'app emerso.

## File e comportamento
`salvataggio.ts` legge il JSON dell'archivio a ogni livello prima di migrare, controlla il formato, migra e riapre due volte. Al 20° ripete le prove di esportazione e importazione di L8 con la stessa funzione estratta da `proprieta.ts`. I controlli di discesa, risalita, salti, rimozione e ordine rimangono in L8. Il formato di archivio attuale salva anche valori ricalcolati dichiarati da Character (es. PF massimi, competenze). Rimangono nel confronto. Esclusi dallo schema i dati delle sole viste, fra cui danni di regola sul Colpo e compagni derivati dalla classe. Nessuna aggiunta ai volatili o alle eccezioni.

Il copione di `banco/azioni.ts` alimenta `Sessione`. `copioneBrowser.ts` traduce le decisioni in gesti ripetibili, incluse le risposte delle caselle e i singoli incantesimi del repertorio. La dedizione automatica occupa già il posto, perciò il copione la verifica nella linguetta dei talenti. Controllato nel JSON di rogue-37 al 2° livello. La pagina della lista e i componenti desktop di piano, linguette, finestre e selettori ricevono esclusivamente attributi `data-testid`.

Il test di copertura controlla 22 tipi su 22 fra i piani e l'espansione del repertorio. La prova locale nel browser ne ha eseguiti 21, manca `sostituzioni`. A banco indiviso il test controlla anche l'insieme dei comandi prodotti. `matrice.mjs`, il test sintetico del riepilogo e `progresso.ts` registrano lo strato Vitest in due parti, come richiesto dal controllo sui file di strati. Nessun job browser aggiunto.

### Ripetere una parte

Con Node 24, indicare in `CERT_BROWSER` una directory di uscita e impostare `CERT_PARTI=37`, `CERT_PARTE=0` per il campione. Eseguire `npm run test:cert -- src/certificazione/strati/salvataggio.cert.test.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, poi `node scripts/qa/certificazione.mjs` con le stesse variabili. Il secondo comando controlla l'elenco degli ID in `browser-0-di-37.json`, riparte da un contesto vuoto per ogni PG e ritorna 1 se un PG fallisce. Con `QA_BUILD` si indica la directory della build già pronta, con `QA_PORT` la porta. Senza build esplicita usa il kit QA.

Altri lettori controllati: CharacterSheetPage, characterUpdate, characterStorage, prepareStoredCharacter, characterExport, Sessione, L8 e matrice del giro.

## Comandi eseguiti
- Vitest cert su salvataggio, parte 0/36, quattro prove verdi su rogue-01 e rogue-37 (48,62 s).
- Chromium desktop 1440 × 900 in inglese, vite preview su 5310. Usata la build temporanea di produzione del kit QA, senza cloud né service worker. Nessuna build di deploy locale.
- TypeScript mirato con configurazione nello scratchpad, opzioni del progetto e `--lib ES2022,DOM,DOM.Iterable`. Il primo tentativo con ES2020 non riconosceva Object.hasOwn, replaceAll ed Error con cause in dipendenze esistenti. Corretti gli errori locali di tipizzazione dei comandi e degli union nello schema.
- `npm run test:cert`, salvataggio, proprietà e volatili, parte 0/37. Verdi 20 test in 3 file, 74,56 s.
- `node --test scripts/giro-banco/finale.test.mjs`, 55 test verdi.
- `npm run test:cert`, salvataggio finale su 0/37, 5 prove verdi in 51,78 s. La prova in più verifica la concessione e l'ordine delle risposte sostitutive su dati sintetici.
- `npm test -- --run src/utils/localizedEntityTextScan.test.ts`, 5 prove verdi dopo la modifica ai selettori.
- `npm run check:delegato -- --no-tsc --base lavoro/migliorie-6 --allow …` con i 38 percorsi del lotto e VITEST_MAX_FORKS=2. Verde, 33 file controllati da ESLint, fixture QA e 61 file di test vicini verdi. TypeScript mirato ripetuto a parte, verde.
- I tre script mjs sono ignorati dalla configurazione ESLint. Passati `node --check` e la seconda esecuzione di ESLint con `--no-ignore` e le regole no-unused-vars, no-unreachable e no-dupe-keys.
- `node scripts/qa/certificazione.mjs` ripetuto sulla build QA aggiornata dopo il cambio dei selettori. Di nuovo 2 PG conformi su 2, 353 comandi totali.
- test:guardie: verde sullo stato finale in 650 s. Principale 96 file, audit 14, isolati 3. Totale 6.257 test superati e 35 saltati dalla configurazione delle prove. Prima esecuzione rossa nella corsa principale, 657 s totali.

## Checklist
1. Test rosso prima del fix — no per le prove nate con il banco. Dettagli sotto.
2. Stringhe in entrambe le lingue — n.a., nessun nuovo testo rivolto al giocatore.
3. Nomi inglesi nell'interfaccia italiana — n.a., i nomi tecnici compaiono solo negli attributi di test.
4. Slug e `_id` — sì, il passaggio da ID Foundry a slug avviene sulla riapertura vera. La normalizzazione di L8 resta condivisa.
5. Livello — sì, salvataggi da 1 a 20 per PG, controllati in sequenza. La discesa è in L8.
6. Righe inerti nel pannello situazionale — n.a., nessun effetto nuovo.
7. Dati calcolati nell'inventario — sì, prove negative su danno aggiuntivo, personalizzazione e rune virtuali.
8. Desktop e mobile — n.a. per la resa grafica, attributi solo sul percorso desktop richiesto da Chromium.
9. Doppia applicazione — sì, controllo della concessione automatica senza selezione manuale.
10. Corrispondenza fra report e codice — sì, distinti copertura dei piani, PG certificati localmente e comandi provati nel browser.
11. Regola dal manuale — n.a., nessuna regola di gioco modificata.
12. Advisor — n.a., strumento assente.
13. Estensione ad altri oggetti — n.a., nessun dato di gioco modificato.
14. Test di tutta l'area — sì per i test mirati del banco e della matrice. L'esecuzione di tutti i PG spetta alla CI.
15. Strade dello stesso dato — sì, controllate scrittura, apertura, migrazione, importazione e lettura browser.
16. Collisioni e doppioni — sì, controllo ID e ordine della parte, archivio isolato, numero di copia per talenti ripetibili.

## Test visti rossi prima del fix
Il file nuovo ha fallito inizialmente in raccolta per modulo salvataggio assente. Le prove negative dello schema sono nate insieme al codice. La prova dei 20 livelli è fallita su rogue-01 al livello 1 confrontando la migrazione isolata con l'apertura completa. La prima aggiunge liste vuote di incantesimi che l'inizializzazione della classe può ricostruire. Si confrontano i JSON grezzi, i migrati fra loro e i riaperti fra loro, senza eliminare campi. Prima prova browser interrotta per entrambi i PG al rientro nella lista perché la voce diretta era solo mobile. Risolto nello script con Indietro e ricarica.

Anche `src/utils/localizedEntityTextScan.test.ts` › «nessuna voce nuova fuori dalla whitelist, e la whitelist non ha voci morte» è stato visto rosso. Il template dell'attributo di prova usava il nome inglese del talento. Il copione e i due selettori dei talenti ora usano lo slug del loader. Nessuna modifica alla guardia o alla whitelist.

## Misure CSS
Nessun CSS toccato.

## Da ricontrollare nel browser
Per L11 ripetere su tutti i PG, in particolare le finestre di racket, divinità, compagno e formule, le sostituzioni di abilità e le dedizioni automatiche. Al livello 20 il controllo torna alla lista, ricarica, apre il PG e ricarica ancora per includere la scrittura silenziosa della scheda.

## Non verificato
Il giro intero, la suite completa e tsc -b restano in CI. Non provati i restanti copioni in Chromium, la scheda mobile, il cloud o il service worker.

Lo schema legge le dichiarazioni locali di `src/types/character.ts` e verifica anche i campi riservati alle viste all'interno di tipi esterni. Non espande i modelli importati da altri file.

## Decisioni richieste
Nessuna per l'esecuzione di L10. Escludere dall'archivio anche i dati ricalcolati previsti dal formato attuale richiederebbe una modifica separata del formato e dei lettori.

## Advisor
Nessuna consultazione, strumento assente.

ESITO: strato 4 sì, copione sì (azioni coperte 22/22), script browser provato su 2 PG sì, differenze test/browser 0 (bug app 0), guardie verdi sì

## Correttivo 1

Base `efa710a26` sul branch `claude/cert-l10`, nessun commit.

### Test visti rossi prima del fix

- R6 e R7, `salvataggio.cert.test.ts`. Tolta temporaneamente la guardia su `classSource`, il compagno completo creato con `createAnimalCompanion` passava anche col campo vietato. Ripristinata la guardia, il test passa. Nella seconda finestra dello stesso worker mancavano i tre ascoltatori. La chiusura con `vi.resetModules()` ha reso verde la prova.
- R1/C1 e D1. Cancellando l’aumento del livello 7 prima del ricalcolo, la vecchia certificazione accettava `rogue-01`. Anche i PF massimi aumentati di 100 in scheda e JSON passavano.
- R4/R5/C3. Lo schema lasciava passare sette valori di tipo errato e tutte e tre le chiavi invalide, compresa `03`.
- R3/C2. In `finale.test.mjs` erano rosse le sei prove che omettono a turno firma, racket, divinità, compagno, formula e sostituzioni da entrambe le parti.
- R2, R8 e C4. Le quattro prove di `certificazione.test.mjs` fallivano sul vecchio controllo. Si fermava alla prima lettura del livello 7 senza Arcana e accettava la parte ridotta insieme al piano, una punta diversa e un giro rosso.

### File e comportamento

- `salvataggio.ts` usa il checker TypeScript limitato ai sette file dei modelli e a lib.es5. I campi nominati prevalgono sugli indici. Le chiavi numeriche devono essere canoniche. Un tipo non risolto o `unknown` dà errore sul percorso, compresi gli usi giornalieri privi di una dichiarazione specifica.
- `volatiliJson.ts` confronta il prima e il dopo con gli ID di talento del catalogo e le quattro liste facoltative indicate nel §5. L’elenco dei volatili di L8 resta invariato. D1 confronta l’intero salvataggio col ricalcolo successivo alla prima apertura. Con quel controllo rimosso e l’apertura simulata che conserva i PF sbagliati del Ladro, il test sui PF è fallito.
- `progresso.ts` registra i tipi dei comandi realmente emessi per PG. `pacchetto.mjs` trasporta già le voci intere. `finale.mjs` controlla l’unione delle parti sui 26 tipi di `gestiBrowser.ts`, verificati staticamente contro `ComandoBrowser`. Le 22 azioni del piano hanno ancora un controllo distinto.
- `preparaParte` invalida il file all’avvio e lo pubblica alla chiusura solo con tutte le prove verdi. `certificazione.mjs` verifica SHA di HEAD, esito e piano ricalcolato con `scripts/giro-banco/piano.ts`. Ogni `salva` porta il JSON atteso normalizzato. Lo script attende la scrittura completa in localStorage e confronta anche il prima e il dopo della riapertura.

Altri lettori controllati: `Sessione` alla creazione, `CharacterSheetPage`, `characterUpdate`, `characterStorage`, `migrateCharacter`, `prepareStoredCharacter`, `recalculateCharacter`, L8, `pacchetto.mjs`, `progresso-banco.mjs` e `finale.mjs`.

### Comandi e risultati

- Vitest cert con `CERT_PARTE=0`, `CERT_PARTI=37`, `CERT_BROWSER` e `CERT_PROGRESSO` nello scratchpad, minimo 1 e massimo 2 fork. Salvataggio e volatili verdi (11 + 4 prove, 68,95 s). Dopo aver ampliato i casi di schema e aggiunto la prova su disco, salvataggio verde (12/12, 54,91 s). Nel JSON ho verificato SHA, piano di 57 PG e 20 salvataggi per ognuno dei 2 PG della parte.
- `node --test scripts/giro-banco/finale.test.mjs` verde, 61/61. `node --test scripts/qa/certificazione.test.mjs` verde, 5/5.
- `node scripts/qa/certificazione.mjs`, Chromium 1440 × 900 in inglese su 5334, build QA temporanea già pronta del worktree, senza cloud. Primo giro rosso al livello 1 su entrambi i PG. `Sessione` chiama subito `prepareStoredCharacter`, la pagina nuova usa `createEmptyCharacter`. Solo lato browser prima della riapertura, `completaNuovo` fornisce i sette valori iniziali della migrazione se assenti (§5). Provato anche che un valore diverso già presente resta visibile. Secondo giro verde, `rogue-01` 156 comandi, `bard-01` 197, 40 scritture e due riaperture conformi. Nel campione 21 tipi di comando su 26.
- TypeScript mirato sui 6 file TS modificati e dipendenze, con configurazione nello scratchpad che estende quella del progetto e lib ES2022, DOM, DOM.Iterable. Verde. ESLint verde sugli stessi file e sui 4 script mjs con `--no-ignore` e le regole no-unused-vars, no-unreachable, no-dupe-keys.
- test:guardie: verde in 645 s. Principale 96 file (6.048 prove superate), audit 14 (195), isolati 3 (14). Totale 6.257 superate, 35 saltate dalla configurazione. Dati di gioco invariati.
- `npm run check:delegato -- --no-tsc --base efa710a26 --allow …` verde sui 12 percorsi del correttivo con `VITEST_MAX_FORKS=2`. Fixture QA verde. Per i test vicini il comando passa due percorsi alla configurazione principale, che esclude i `.cert.test.ts`. Salvataggio eseguito separatamente con la configurazione cert, come sopra. TypeScript mirato eseguito a parte.
- Candidato hook: `Get-CimInstance` negato nel sandbox e richiesta di autorizzazione non riuscita → due letture di `Get-Process` come da `docs/lezioni/shell-comandi.md`. Prima delle guardie era presente un solo processo Node inattivo dal 13 dicembre, CPU invariata (0,25 s).

### Checklist del correttivo

1. Rosso prima del fix — sì per i difetti, con le prove indicate sopra. Aggiunte dopo il fix le verifiche di conferma sul file invalidato, le liste di magia, i tipi validi e le chiavi di rango.
2. EN e IT — n.a., nessun testo di interfaccia.
3. Inglese a schermo — n.a., nessun cambiamento visibile.
4. Slug e ID Foundry — sì, apertura reale e prova con mappa sintetica.
5. Livello — sì, dal 1° al 20° e perdita simulata al 7°.
6. Pannello situazionale — n.a., nessuna voce aggiunta.
7. Derivati — sì, nomi riservati e confronto D1 su tutto l’archivio.
8. Desktop e mobile — n.a. per la resa, Chromium desktop per i salvataggi.
9. Doppia applicazione — sì, controllo della seconda apertura invariato.
10. Report — sì, conteggi ricavati da JSON e risultati dei comandi.
11. Manuali — n.a., nessuna regola di gioco modificata.
12. Advisor — n.a., strumento assente, nessuna consultazione.
13. Estensioni — n.a., nessuna modifica a contenuti di gioco.
14. Test dell’area — sì, salvataggio, volatili, riepilogo e script browser.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, isolamento delle finestre e controllo di parte, piano e punta.

### Non verificato e QA residuo

Il giro completo delle due parti, la suite e `tsc -b` restano alla CI. Le prove sintetiche dimostrano che l’assenza di un comando rende rosso il finale. Restano da eseguire sui PG reali i cinque tipi assenti dal campione (racket, divinità, compagno, formula e sostituzioni). Per L11 ripetere i due comandi della sezione «Ripetere una parte» con `CERT_PARTI=2` e indici 0 e 1, usando una cartella nuova. L’esito atteso è un confronto conforme a ciascun livello e dopo la riapertura per ogni PG.

La punta identifica il commit, senza includere le modifiche locali. Il controllo riguarda il copione. Con `QA_BUILD` il percorso della build è scelto dal chiamante. L’invalidazione parte quando Vitest carica il file di salvataggio. Se si interrompe prima di caricarlo, utilizzare una cartella nuova come sopra.

### Esito del correttivo

Nessun rilievo rifiutato, nessuna decisione richiesta. D1 registrata nel §5 del progetto con data 2026-12-18. Nessuna modifica all’app, ai dati di gioco o a HANDOFF.

ESITO: rilievi chiusi 12 su 12 (rifiutati con prova 0), D1 fatto sì, differenze test/browser 0, guardie verdi sì

## Correttivo 2

R8, base `8b2371e74` su `claude/cert-l10`. Il correttivo 1 confrontava già l’esito, lo SHA di HEAD e l’elenco ordinato degli ID. La dicitura «piano ricalcolato» era imprecisa. `scripts/giro-banco/piano.ts` emette solo gli ID e il controllo sui comandi si limitava alla creazione e ai nomi e livelli dei salvataggi.

### Test visti rossi prima del fix

In `scripts/qa/certificazione.test.mjs` fallivano «rifiuta una scelta cambiata a parità di ID, numero di comandi e livelli» e «rifiuta un salvataggio alterato a parità di nome e livello». Passavano sia la classe cambiata da Rogue a Bard sia Nature al posto di Arcana al 7° livello. I due casi già coperti in memoria dal correttivo 1 ora passano anche dalla lettura di un file temporaneo. Lo script rifiuta il taglio simultaneo di piano e risultati a SHA corretto e il file con uno SHA diverso da HEAD.

### File e comportamento

`scripts/qa/certificazione.mjs` controlla esito, punta e parte prima della ricostruzione. In un processo vite-node senza `CERT_BROWSER`, `scripts/qa/piano-browser.mjs` ricava gli ID di tutto il piano da `pianoIntero()`. Per i soli PG della parte ripete `copione` con una nuova `Sessione` e un archivio vuoto per PG. Confronta prima di Chromium l’intera sequenza di `comandiBrowser`, compresi argomenti, ordine e JSON normalizzato dei venti salvataggi. La mappa riporta il nuovo passaggio. Il formato del file e il piano della CI restano invariati.

Altri lettori controllati: `salvataggio.cert.test.ts`, `salvataggio.ts`, `scheda.ts`, `copioneBrowser.ts`, `scripts/giro-banco/piano.ts`, `finale.mjs` e `giro-banco.yml`.

### Comandi e risultati

- `node --test scripts/qa/certificazione.test.mjs` verde, 9/9 in 45,43 s. La prova del file accorciato esegue il generatore reale sulla parte 0/37.
- ESLint verde sui tre file `.mjs` con `--no-ignore` e le regole `no-unused-vars`, `no-unreachable` e `no-dupe-keys`. La configurazione ordinaria esclude `scripts/`.
- Vitest con `vitest.cert.config.ts`, `salvataggio.cert.test.ts`, parte 0/37, da 1 a 2 fork e `CERT_BROWSER` nello scratchpad. Verdi 12/12 in 56,75 s. Chiamata diretta a `leggiParte` sul file prodotto da Vitest, con piano di 57 ID e 353 comandi conformi. Di questi, 156 per `rogue-01` e 197 per `bard-01`, con 20 salvataggi per PG.
- `npm run check:delegato -- --no-tsc --base 8b2371e74 --allow …` verde sui cinque percorsi, compresa la verifica delle fixture QA. `git diff --check` verde.

### Limiti e verifiche escluse

La ricostruzione richiede il tempo di eseguire le azioni della parte. È indipendente dal file ma usa le stesse funzioni del banco, quindi un difetto comune del generatore richiede una prova separata. Lo SHA identifica il commit e non le modifiche locali. Nessuna modifica alla riproduzione in Chromium. Browser, giro intero, suite completa e `tsc -b` non eseguiti. test:guardie: non ripetuto per questo correttivo dei soli script QA sulla PR già aperta. Advisor non disponibile. Nessun commit né push.

ESITO: R8 chiuso sì, prove verdi sì
