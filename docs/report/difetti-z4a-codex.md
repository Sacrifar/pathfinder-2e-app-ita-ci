# Z4a · Contenuti personalizzati

## Esito
B1019–B1026 implementati su `claude/codex-z4a`, senza commit né PR.

## File e comportamento
B1019. Ricalcolo e pannelli sospendono gli effetti se manca la definizione. Conservano riferimenti e scelte per la reimportazione. Difesa, Armi, Opzioni e la lista nel Pacchetto della scheda consentono la rimozione esplicita. Unica sovrapposizione con lo zaino, due righe in `src/types/character.ts` per l’origine facoltativa `customBackgroundGrant`. Serve a riconoscere la copia bonus quando non esiste più il background. Nessun altro file segnalato nel brief è stato toccato.

B1020–B1022. `CustomDraftInput` conserva la digitazione fino all’uscita e passa il valore interpretato al modulo anche per il salvataggio senza blur. Campi controllati negli editor Custom*
- Effect – valore o formula, tratti di bonus e danni extra, livello minimo, modificatori, focus, usi, rango, dadi, portata e velocità anche «land».
- Gear – livello, prezzo, dadi, gittata, CA, limite DES, penalità, Forza, Durezza e PF. Item – livello, prezzo, quantità, capacità, ranghi, modificatori, portata, velocità e frequenza.
- Class – PF, abilità, progressione CD, slot, livelli di privilegi e concessioni. Ancestry – PF e velocità. Pet – attributi, velocità, livello, PF, CA e DES. Material – campi numerici di gradi e attivazioni. Spell – intervallo di intensificazione. Pack – requisito, livello e ripetizioni. I testi liberi e le altre liste già conservavano la digitazione.

B1023. Classe, compagni, materiali e oggetti controllano le parti incomplete prima della normalizzazione.

B1024. La conferma conta i tipi presenti nelle tre raccolte, inclusi i modelli di bonus già esportati e rimossi dal pacchetto. Le copie di bonus applicate al PG restano autonome.
B1025. `syncCustomDefenses` limita anche i PF dello scudo riposto. Rialzare il massimo non ripara.
B1026. `customArchive` e `safeStorage` avvisano, copiano l’originale con `damagedKey` e bloccano la scrittura se la copia fallisce. Confronto al salvataggio per id, modifiche indipendenti unite, conflitti bloccati anche su Riprova. Rimozione annullata se cambia una raccolta durante la conferma.

Altri lettori controllati: inventario attivo e visibile, CA e competenza, PF, scudo, Colpi e stampa, materiali, punteggi, velocità, concessioni del background, effetti, piano livelli, esportazione e importazione.

## Test visti rossi prima del fix
- `ShieldSameNumbers.dom` › armatura mancante (+4), scudo mancante (+2 e Colpo), 30 → 10 → 30 (30/10).
- `customOrigins` › rimuovere origini e classe (42 PF anziché 3), background mancante (45 anziché 42).
- `CustomEditors.dom` › Dal livello, due tratti in entrambi i campi, gittata EN 30 e 100, prezzo svuotato, privilegio, attacco, effetto vuoto, attivazione, scelta mancante, numero vuoto distinto da zero, Rimuovi pacchetto, copia dei tre archivi, copia fallita, seconda scheda e conferma concorrente.
- Gittata IT già verde. Aggiunti dopo il fix per copertura gli altri usi IT/EN delle distanze, Riprova, reimportazione di arma e materiale, talento con soglia.

## Comandi eseguiti
- `node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` su 78 file vicini inclusi cicli di import, parità EN/IT, scritture e letture grezze. In 192 s, 4.914 verdi, 32 casi saltati in qaFixtures, un falso positivo su `pack.feats`. Separato il catalogo dalle scelte, rilanciati `rawFeatsReads.audit` e `CustomEditors.dom` in 45 s, 41/41 verdi. Esito complessivo dopo il rilancio, 4.915 verdi e 32 saltati.
- `fast-check` assente in questo worktree. Per `customTempHp` Vitest ha risolto la versione 5.0.1 del lockfile da `../doppio-1-codex/node_modules` con un alias temporaneo in sola lettura. Nessuna installazione.
- `node node_modules/typescript/bin/tsc -p tsconfig.z4a.local.json --pretty false` sui 45 file TS/TSX più vite-env, nessun errore. Config temporanea estesa dal progetto con lib ES2022 per le dipendenze, senza cache incrementale. `node node_modules/eslint/bin/eslint.js` sugli stessi 45 file, 0 errori e 8 avvisi (7 Fast Refresh, 1 dipendenza di useMemo). Config temporanee rimosse. `git diff --check` pulito.
- test:guardie: non eseguito, nessuna PR nel brief. Solo test vicini e controlli mirati, senza rigenerazione dei dati né `check:delegato` con parametri diversi da quelli richiesti.

## Checklist
1. Rosso prima — sì per i difetti, integrazioni sopra.
2. Lingue — sì, chiavi EN/IT e DOM italiano.
3. Nomi — sì, metri in IT. In mancanza del nome compare l’identificativo della definizione accanto all’avviso.
4. Slug e id — n.a. per gli id personali, concessioni tramite il risolutore esistente.
5. Livello — sì, discesa e risalita.
6. Situazionali — n.a., nessuna nuova riga.
7. Inventario — sì, si conserva lo stato dei PF senza copiare bonus.
8. Desktop e mobile — componenti condivisi, verifica visiva pendente.
9. Doppia applicazione — sì, reimportazione e ricalcolo.
10. Report — sì, riscontro con diff e test.
11. Manuali — n.a., gestione delle definizioni dell’utente.
12. Critica — sì, fallivano anche rimozione singola, valori vuoti e attivazioni. Ripristinati evento di modifica del rango e tastiera predefinita delle distanze dopo i test vicini.
13. Estensione ad altri oggetti ufficiali — n.a.
14. Area — sì, test vicini senza cambiare attese preesistenti.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, conferma, salvataggio e Riprova tra schede.

## Da ricontrollare nel browser
A 1440 e 375 px, con `scripts/qa/fixtures/QFA-01-guerriero-archetipi-spenti-L10.json` in un profilo di prova vuoto. Letta CSS-MAPPA, riuso delle classi di pannelli e modali, nessun CSS toccato.
- Menu → Pacchetto personalizzato → Talenti → Nuovo. Nome Prova, aggiungere bonus all’attacco, digitare 12 e «agile, finesse». Salvare e riaprire, verificare entrambe le voci e il 12. Ripetere per danno extra.
- Stesso menu → + Arma personalizzata → Arco a distanza. In EN salvare 30 e poi 100, riaprire in IT e leggere 30 m. Impugnare da Armi, esportare, eliminare la definizione. Attesi «Definizione mancante» e pulsanti per riporre e togliere, reimportando torna il Colpo.
- Creare Piastra con CA 4 e Scudo con 30 PF, equipaggiarli da Difesa. Modificare lo scudo a 10 poi 30, leggere 10/10 poi 10/30. Eliminare Piastra, verificare avviso e pulsante per toglierla. In Opzioni di arma, armatura e scudo selezionare un materiale personale, eliminarlo dal pacchetto e scegliere nessun materiale.
- Classi → Nuovo → Aggiungi privilegio di classe, compilare la sola descrizione. Compagni animali → Nuovo, cambiare solo il dado in d8. Zaino → Crea oggetto personalizzato → aggiungere un bonus, svuotarne il valore. Con il nome principale compilato, Salva deve restare spento col motivo fino alla correzione.
- Salvare una classe, una stirpe e un talento personali e sceglierli nel piano. Esporta pacchetto → Rimuovi pacchetto, verificare i conteggi e confermare. Piano e Talenti mostrano «Definizione mancante». Da Pacchetto togliere solo il talento, reimportare e verificare che tornino classe e stirpe.

## Non verificato
Nessun browser reale, cloud, suite completa, build o tsc globale. Concorrenza simulata su localStorage, che non offre una transazione tra le tre chiavi. Se una vecchia scheda arriva già senza la definizione del background e senza provenienza, non si può distinguere con certezza la copia bonus da una scelta manuale. Il ricalcolo la associa quando ritrova la definizione.

## Decisioni richieste
Nessuna.

## Candidato strumento
Controllo DOM riutilizzabile per digitare un carattere alla volta e confrontare testo, valore al blur e dato salvato nelle due lingue.
