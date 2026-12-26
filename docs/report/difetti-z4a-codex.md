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

## Secondo giro

### Esito
Corretti i sette punti B1029–B1034 sul ramo `claude/codex-z4a`, senza commit, push o PR. Il punto 7 rientra in B1034.

### File e comportamento

- B1029. `CharacterSheetPage` prepara la scheda in memoria all’apertura e all’arrivo di un’altra copia. Prima rilegge le tre raccolte. Una modifica esterna alla sola libreria aggiorna anche la scheda già aperta.
- B1030. `syncCustomDefenses` sospende il limite dei PF se manca la definizione del materiale. Nessuna modifica alle funzioni per zaino e contenitori.
- B1031. `isSuspendedFeatGrant` raccoglie i due casi di concessione sospesa per possesso, indici, scelte e conteggi. La riga usa il contrassegno esistente in Talenti, piano e stampa. Il ritorno della concessione usa la deduplica dei talenti non ripetibili.
- B1032. `CustomItemModal` controlla i valori prima del salvataggio e verifica il tipo col normalizzatore già in uso.
- B1033. `CustomPetEditor` distingue le due serie di valori iniziali dei tipi di eidolon. Una riga senza nome con modifiche richiede il nome. Controllate anche righe di attacchi, capacità, privilegi, concessioni, attivazioni, effetti, requisiti e incantesimi.
- B1034. `useCustomArchives` aggiorna le liste dal contenuto corrente, `useDraftConflict` protegge la voce che si sta modificando. Conferma irreversibile EN/IT, avviso specifico in `StorageErrorNotice`, Riprova da `safeStorage` ripete l’unione di `customArchive` e aggiorna la memoria.

### Test visti rossi prima del fix
- `CharacterSheetPage.archivi.dom` › B adotta CA e PF (entrambi gli ordini degli avvisi), download cloud e riapertura. Prima CA 14 e PF 11 anziché 18 e 18, copia riscritta anche senza gesto. Dopo nessuna differenza sul disco.
- `ShieldSameNumbers.dom` › materiale mancante. Prima 20/90 e 20 sulla copia riposta, dopo 90/90 e 55.
- `CharacterSheetPage.archivi.dom` › background sospeso, sia sostituzione con Fleet sia rimozione. Il primo passaggio lasciava ancora la riga fuori dalla stampa. Corretto anche l’instradamento tra righe del background e talenti senza slot.
- `CustomEditors.dom` › modificatore con valore non valido (sette casi), resistenza e debolezza senza tipo valido, secondo tipo dell’eidolon, conferma di rimozione.
- `CustomEditors.dom` › cinque linguette dopo rimozione e avviso esterno, bozza modificata altrove, avviso generale, Riprova con id diversi. Per Importa aggiunto in seguito il controllo sul nome diverso.
- Al giro di critica il totale di Talenti era ancora 3 anziché 2, oppure 2 anziché 1 senza definizione. Ora i contatori leggono le voci possedute, mantenendo visibili anche i gruppi di sole concessioni sospese.

### Comandi eseguiti
- `node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` su 127 file vicini in 333 s. Prima esecuzione con 5.393 verdi, 32 casi saltati in `qaFixtures` e 5 rossi in due file che si aspettavano il salvataggio automatico all’apertura.
- In `CharacterSheetPage.featActions.dom` un «Rimuovi» senza effetto deve lasciare intatti sia la scheda visibile sia il salvataggio originale, comprese le scelte precedenti alla migrazione. Ora ciascuno viene confrontato col proprio stato iniziale. In `CharacterSheetPage.seguitiG4.dom` i PG di partenza con spunte attive passano da `prepareCharacterUpdate` prima del salvataggio. Restano i confronti su stampa e danni. Aggiunto anche il controllo della CA visibile prima e dopo il riposo.
- Rafforzata la prova di B1029 dopo il primo verde. Contati i salvataggi anche a parità di contenuto. Con Firestore finto, un download, zero scritture del PG alla riapertura, nessun invio o conflitto al secondo giro.
- Stesso comando sui due file aggiornati, `CharacterSheetPage.archivi.dom`, `CustomEditors.dom`, `ShieldSameNumbers.dom` e `importCycles`, 144/144 in 94 s. Altri tre file `i18nParity`, `dictionaries` e `itDictionaryEnglishScan`, 11/11 in 18 s. Bilancio dopo i rilanci, **5.409 superati e 32 saltati su 130 file**, senza contare due volte le ripetizioni.
- `node node_modules/typescript/bin/tsc -p tsconfig.z4a.local.json --pretty false` sui 45 file TS/TSX modificati, con dichiarazioni Vite e dadi 3D e lib ES2022, senza cache incrementale. Nessun errore. Configurazione temporanea rimossa. `node node_modules/eslint/bin/eslint.js` sugli stessi 45 file, 0 errori e 6 avvisi Fast Refresh sugli export di `StorageErrorNotice.tsx`. `git diff --check` pulito.
- `test:guardie` e `check:delegato` non eseguiti. Il brief limita le prove ai file vicini con i parametri sopra e ai controlli statici sui file toccati. Nessuna PR.

### Checklist
1. Rosso prima — sì per i difetti. Integrazioni successive indicate sopra.
2. Lingue — sì, testi EN/IT, prove DOM e controllo dei dizionari.
3. Nomi — sì, avvisi tradotti e conversione in metri conservata.
4. Slug e id — sì, Robustezza concessa per slug e scelta manualmente per id Foundry.
5. Livello — sì, scelta generale al 3° e prove vicine di discesa e risalita. Nessuna nuova soglia.
6. Situazionali — n.a., nessun nuovo effetto.
7. Inventario — sì, PF correnti conservati sulla copia in mano e su quella riposta.
8. Desktop e mobile — parziale, pagina e lettori condivisi, verifica visiva alle due larghezze da fare.
9. Doppia applicazione — sì, al ritorno del background una sola Robustezza efficace e PF invariati.
10. Riscontro — sì, confrontati diff, conteggi e risultati dopo i rilanci.
11. Manuale — n.a., nessuna nuova regola di gioco.
12. Giro di critica — sì, emersi conteggi, stampa e dipendenza dei cinque test dal vecchio salvataggio.
13. Altri oggetti — n.a., nessuna estensione di regole di gioco.
14. Area — sì, prove vicine incluse persistenza, sincronizzazione finta, concessioni sospese e controlli sulle letture dirette. Adeguamenti ai due test documentati sopra.
15. Lettori — sì, seguiti `characterStorage`, `firebaseSync`, cache delle tre raccolte, `syncCustomDefenses`, statistiche scudo, `getOwnedFeatEntries`, `getOwnedFeatIds`, `isFeatTaken`, prerequisiti personalizzati, `getActiveFeats`, `getEffectiveFeats`, scelte e indici nel piano, aggiornamenti mobile, `FeatsPanel`, `levelSections` e `printLevels`.
16. Collisioni — sì, due ordini degli avvisi, stessa voce, voci diverse e memoria piena con Riprova.

### Misure CSS
Letta CSS-MAPPA. Nessun CSS toccato.

### Da ricontrollare nel browser
In locale a 1440 e 375 px, profilo di prova, con `scripts/qa/fixtures/QFA-01-guerriero-archetipi-spenti-L10.json`.
- Aprire lo stesso PG in due schede. Indossare un’armatura personale +4 e scegliere un talento con bonus ai PF. Confrontare CA e PF anche dopo il cambio di scheda. Nessun salvataggio ripetuto.
- Difesa e zaino, scudo d’acciaio con materiale da 60 PF, copia riposta a 55. Rimuovere e reimportare il pacchetto. Attesi 60/60 e 55.
- Talenti, piano e anteprima di stampa. Cambiare il bonus del background da Robustezza ad Agile. Verificare la nota di sospensione e scegliere Robustezza al 3° livello. Ripristinare il bonus e confrontare i PF.
- Zaino, oggetto personalizzato, modificatori. Svuotare il tipo di resistenza, poi provare bonus e velocità a zero. Motivo leggibile vicino alla riga e Salva disabilitato.
- Pacchetto, Compagni, eidolon. Aggiungere un secondo tipo vuoto, salvare e riaprire. Rimane il primo. Modificare un attributo del secondo senza nome per vedere l’avviso.
- Pacchetto, Compagni, Materiali, Stirpi, Classi e Incantesimi. Esportare, rimuovere e reimportare, controllando conferma e nomi. Con una bozza aperta modificare la stessa voce altrove. Testo conservato e avviso visibile anche nei moduli di equipaggiamento. Verificare la leggibilità dell’avviso generale di conflitto in EN e IT.

### Non verificato
Nessun browser reale, servizio remoto, app pubblicata, suite completa, build o controllo TypeScript globale. La prova a due schede riproduce le scritture di A e monta la pagina reale di B in happy-dom con memoria condivisa. Le tre chiavi di localStorage restano indipendenti. La prova automatica dello scudo usa il materiale da 90 PF già presente nei test e la copia a 55.

### Decisioni richieste
Nessuna. Per l’integrazione con lo zaino, sovrapposizioni limitate alla validazione in `CustomItemModal.tsx` e al limite dei PF in `syncCustomDefenses` di `defenseEquip.ts`.

## Terzo giro

Base `9578e31db`, ramo `claude/codex-z4a`, senza commit, push o PR.

### Altri lettori controllati

- **B1035.** `customEffectCondition` è condiviso dall’editor e dalla raccolta degli effetti attivi. A livello 1 il guerriero umano resta a 19 PF. La condizione salvata resta visibile con avviso e pulsante per toglierla. Controllati anche modelli di bonus e pausa, materiali, oggetti indossati, `applyCustomBuffs`, `getCustomMaxHpBonus`, `applyCustomDefenseAndSenses`, `recalculateSpeed`, chiavi degli innati e modificatori opzionali. Una velocità condizionata poteva persino influenzare i fatti di nuoto in `activeRules`.
- **B1036.** Il lettore condiviso `customTerms` ignora maiuscole e minuscole. Background, classe ed eidolon convertono le abilità in lettura e deduplicano le chiavi. Acrobazia arriva a +4 da +1 tramite `recalculateSkills` e `calculateSkills`. Per gli effetti e i prerequisiti con selettore di abilità la normalizzazione avviene anche in `sanitizeCustomEffect` e `sanitizeRequirement`. Una terza abilità dell’eidolon viene segnalata prima del salvataggio.
- **B1037.** `CustomPetEditor` usa `DistanceInput` per terra, nuoto, scalata, volo e scavo dove previsti. In IT 15 m e 1,5 m salvano 50 e 5 piedi, in EN si digitano piedi. Nessuna migrazione. Ricontrollati gittata arma, penalità di armatura e scudo, velocità della stirpe, velocità e raggio sensi di oggetti ed effetti. Corretto anche il bonus numerico di velocità, inclusa l’anteprima. Le formule e il riferimento alla velocità a terra mantengono il significato salvato. Gli incantesimi usano i convertitori di testo per gittata e area.
- **B1038.** `customEidolonToTemplate` espone entrambe le taglie se consentite. Piccolo resta la prima per compatibilità. Provati `EidolonOptions` e `calculateEidolonStats` con Medio.
- **B1039–1040.** Conferme allineate alle liste di pacchetto, compagni, classi, materiali, equipaggiamento, stirpi e incantesimi. `SpellPicker` e le ricerche oggetto condividono il caricamento differito dei nomi italiani. `describeCustomEffect` riceve la lingua da pacchetto, armi, classi, stirpi, editor e catalogo dei bonus. Uno speciale orfano o un incantesimo mancante è rimovibile. In `MissingCustomChoices` si distinguono classe secondaria, posizione e livello dei talenti e posizione degli speciali.
- **Punto 7.** Nessun B1041. Prima di ulteriori modifiche erano già verdi le scritture di voci diverse nello stesso elenco per ciascuna delle tre raccolte e il meno digitato un tasto alla volta. Verificati CAR, bonus oggetto, modificatore di attributo, modifica del limite DES, penalità alle prove e di velocità. Il limite base di armature ed eidolon ammette solo valori da 0 a 10.

### Bersagli delle condizioni

| Bersaglio | Comportamento |
|---|---|
| Abilità singola o tutte, TS singolo o tutti, Percezione, Iniziativa, attacco, danno, attacco con incantesimo | Spunta sul tiro tramite `getOptionalRollModifiers` |
| CA | Spunta di difesa letta da `DesktopCharacterLayout` e `MobileCharacterSheet` |
| Dadi di danno aggiuntivo | Spunta al danno del Colpo con l’eventuale filtro dei tratti |
| Bonus ad attributo, Velocità, PF massimi o CD degli incantesimi | Nessun campo e vecchia condizione inattiva |
| Resistenza, debolezza, immunità, senso, concessione di velocità | Nessun campo e vecchia condizione inattiva |
| PF temporanei, competenza, taglia, modificatore di attributo, limite DES, punto e incantesimo di focalizzazione, incantesimo innato, lingua e abilità addestrata | Nessun campo |

### Campi con vocabolario

- Le abilità del background, della classe e dell’eidolon richiedono un nome EN o IT. Le Sapienze si scrivono liberamente a parte. L’abilità del compagno animale e quelle di effetti e requisiti si scelgono da elenco.
- Tratti, sensi e lingue riconosciuti restano bilingui. Per i termini propri vale la decisione del [quinto giro](#quinto-giro).
- Tipo di danno di resistenza e debolezza dell’oggetto da `DAMAGE_TYPES`, compresi i gruppi Fisico e Tutto. Gli altri tipi di danno usano selettori. L’immunità è un testo libero che può riguardare anche altro.
- Lingue della stirpe e lingua concessa dagli effetti dal registro EN/IT. Sensi degli effetti verificati sui nomi dei dizionari, quelli degli oggetti a scelta. I sensi descrittivi dei compagni possono includere distanze e precisazioni come previsto da `types/customPets.ts`.

### Test visti rossi prima del fix
- `customEffects` › contro i draghi e Acrobazia da classe e background. `customPets` › calcolo con Medio. `CustomEditors.dom` › condizione per bersaglio, velocità compagno, bonus di velocità, abilità miste, tratti, lingue, sensi, tipi di danno, sette conferme, speciale eliminato, scelta e anteprima dell’incantesimo.
- `customEffects`, `customEffectsLotto1b` e `customMaterials` aspettavano ancora righe condizionali senza spunta. Ora verificano l’assenza e mantengono le prove incondizionate, compreso il mezzo livello. In `speedPenalties` la vecchia concessione personalizzata è sostituita da una regola di volo situazionale `BaseSpeed` nella prova. Restano gli stessi risultati attesi per postura, Ingombrato e scudo.
- Controlli aggiuntivi già verdi al primo passaggio o aggiunti dopo la correzione includono scritture indipendenti, meno, ricerca di Heal con dizionari già caricati dal setup, elenco delle spunte, selettore di taglia e confronto dei sensi con i dizionari. `startupClosure` ha rilevato l’importazione statica dei dizionari durante il lavoro, poi rimossa.
- `classiCondiviseModali` segnalava `.cpm-list`. `testoIt.audit` segnalava solo `MissingCustomChoices`, ora montato con un background mancante in `testoItComponenti.ts`.
- `strikeDamageCaratterizzazione` perdeva solo `1:ShBashCoreRu1e0` da `C-ranger-compagno-custom.json`. La scheda ha `custom:test-scudo` in inventario e in mano, senza definizione allegata. Tolta solo quella voce dall’istantanea.
- Dopo il primo intervento l’audit ha visto anche `custom:origine` nella nuova riga montata. Il test di importazione del limite DES ha rilevato +2 anziché 0. Oltre al caso ordinario copriamo così anche una condizione importata dove l’editor non l’ha mai offerta.
- `CustomEditors.dom` › il riconoscimento dei parametri dipende dal tratto. La prova copre A due mani d8, Versatile T e `thrown-20`. Per `agile-5` vale l’avviso del quinto giro.

### Checklist

1. Sì per le riproduzioni dei difetti. Prove aggiuntive e casi già risolti indicati sopra.
2. Sì, chiavi EN e IT per avvisi e convalida.
3. Sì, nomi come nelle liste, unità e rimozione dei codici nei casi segnalati.
4. N.a. per i rilevatori Foundry. Le definizioni usano gli id del pacchetto.
5. Sì, prove degli effetti sopra e sotto soglia in `customEffects`. Nessuna cancellazione in base al livello.
6. Sì, confermati i selettori attivabili, nessuna nuova riga nel pannello.
7. Sì, restano salvate definizioni e distanze in piedi. Il ricalcolo ricostruisce i totali.
8. Parziale. Controllati i lettori comuni e i modali in DOM. Misure da fare nel browser.
9. Sì, nessun secondo calcolo nel componente. Verificati voci, bonus, difese e velocità.
10. Sì, riscontri e limiti separati.
11. N.a. per il manuale. Corretto il funzionamento degli editor su dati dell’utente.
12. Sì, rivisti formule, importazioni, caricamento dei dizionari, tratti dei materiali e vecchi test.
13. N.a. per oggetti ufficiali. Nessuna modifica alle loro regole.
14. Sì, prove dell’area e guardie pertinenti. Modifiche alle vecchie aspettative descritte sopra.
15. Sì, lettori dalle definizioni alla scheda, alle opzioni e alle anteprime elencati sopra.
16. Sì, deduplica delle abilità, indici degli innati e scritture indipendenti in memoria condivisa.

### Misure CSS
Letta CSS-MAPPA. In `custom-pack-modal.css` la lista `.missing-custom-choices` condivide le dichiarazioni esistenti di `.cpm-list` solo dentro `.custom-pack-modal`. A 1440 e 375 px prima e dopo, non misurato per assenza di browser nel brief.

### Da ricontrollare nel browser

A 1440 e 375 px, con `QFA-01-guerriero-archetipi-spenti-L10.json` in locale, aprire Pacchetto e creare un talento con bonus ai PF. Cambiare da attacco condizionato a PF e controllare avviso e rimozione. In IT ed EN controllare elenco delle scelte mancanti, conferme e ricerca nome. Provare 15 m, 1,5 m e CAR −2 nell’editor dei compagni, poi le due taglie in scheda. Aprire due schede, salvare due voci diverse e riaprire ciascun elenco.

### Decisioni richieste

Nessuna. Per l’integrazione con lo zaino sono in comune solo `customItems.ts` e `CustomItemModal.tsx` per tratti, danni e ricerca bilingue. Nessuna modifica al volume.

### Non verificato

Nessun browser reale, servizio remoto, app pubblicata, build, suite completa o `tsc -b`. La concorrenza è simulata in happy-dom con due scritture intercalate su localStorage.

### Comandi eseguiti

- Vitest locale con `--run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta. `testoIt.audit.test.ts --config vitest.audit.config.ts` verde in 169,71 s, 10 passati e 3 saltati dal file. Nessuna eccezione aggiunta all’audit.
- `fast-check` non è installato qui. La richiesta di autorizzazione per npm non è andata a buon fine. Risolta la versione 5.0.1 già presente in `../doppio-1-codex/node_modules` con un alias temporaneo in sola lettura come nel primo giro, senza installazioni.
- `test:guardie` completo non eseguito perché include il banco escluso dal brief. `check:delegato` non eseguito perché avvia Vitest con tre processi e senza i parametri del brief. Eseguiti i controlli mirati.
- Guardia CSS e componenti, `strikeDamageCaratterizzazione`, `importCycles`, `startupClosure`, `chunkCycles`, `loadSites`, dizionari e scansioni IT, identificatori, letture dei talenti, scritture, icone, fixture e registro bug. 71 file verdi, 4286 prove passate e 32 saltate in 199,73 s. `gameDataModuleScan.test.ts --config vitest.isolated.config.ts` verde, 3 prove in 23,64 s.
- Test vicini su `src/components/desktop/Custom`, `src/utils/custom`, distanze, tratti e tipi di danno, archivi della scheda, scudi, penalità e volo, lingue, PF temporanei, abilità, innati, iniziativa e memoria locale. 46 file e 713 prove verdi in 107,31 s.
- `node node_modules/typescript/bin/tsc -p tsconfig.z4a.local.json --pretty false` sui 33 file TS/TSX, lib ES2022 e dichiarazioni Vite e dadi 3D. Nessun errore nei file toccati. Includendo lo scenario di audit, normalmente escluso dal progetto, il comando esce con due errori esterni all’incarico. `testoItHarness.ts:324` richiede children nelle props di createElement (TS2769) e `testoItLib.ts:13` importa `lingua-regole.mjs` senza dichiarazione (TS7016). Entrambi i file sono invariati.
- Dopo il controllo dei parametri dei tratti, 11 file ripetuti con 215 prove verdi in 63,16 s, inclusi editor, oggetti, compagni, materiali, effetti, avvio e cicli di importazione. TypeScript verde sui 32 file dell’app e dei test con le esclusioni del progetto. `node node_modules/eslint/bin/eslint.js` sui 33 file, nessun errore e 7 avvisi (6 Fast Refresh e un import inutilizzato in `BuffBrowser`). Configurazioni temporanee rimosse. `git diff --check` pulito.

## Quarto giro

### Esito

Ramo `claude/codex-z4a`, base `bfa054cb6`, senza commit, push o PR.

### File e comportamento

- B1044. `sessionSale` rilegge l'inventario aggiornato e prepara il venditore prima dell'invio e della chiusura. Verifica chiavi e quantità prima di inviare la prima quota. Resta la regola di una vendita già inviata, che alla conferma ritira il residuo senza cambiare la quota concordata.
- B1045. `SessionQueue` pubblica la copia preparata anche senza aprire il PG. Ascolta le tre raccolte e gli aggiornamenti del personaggio.
- B1046. `CharacterSheetPage` rilegge le raccolte, controlla il disco anche se l'avviso è ancora in coda e salva la preparazione solo se diversa, a data invariata, senza invio. `migrateCharacter` assegna id ripetibili alle vecchie copie senza id. La disponibilità delle definizioni si verifica prima di sostituire i numeri salvati. Il commento di `firebaseSync` documenta il confronto a parità di data.
- B1047. Con il materiale assente, Difesa e Opzioni mostrano i PF attuali e «?» al posto del massimo. Restano disponibili danno e riparazione di 5 PF. La riparazione completa attende il massimo vero. Anche il passaggio da zaino a scudo equipaggiato conserva i PF.
- B1048. L'editor offre di nuovo il campo su resistenza, debolezza, immunità, senso e Velocità concessa. La scheda mostra la condizione ed esclude queste voci dai calcoli. I bonus alla Velocità, agli attributi, ai PF massimi e alle CD con una vecchia condizione restano inattivi. Gli aiuti EN e IT distinguono le voci situazionali dai modificatori a spunta e dai bersagli senza campo.

### Altri lettori controllati

- `characterStorage`, `customArchive`, `customPack`, `characterUpdate`, `equipmentInstance`, `types/character`, `sessionGiftDelivery`. Con una raccolta illeggibile, assente per un riferimento o in conflitto, la vista e il GM escludono gli effetti indisponibili. Sul disco la sola apertura può fissare gli id, preservando i numeri completi. Per un gesto si confronta il risultato con la vista precedente, conservando i campi invariati dell'originale e distinguendo i PF attuali dal massimo. Cambiare armatura aggiorna anche la CA. Le nuove acquisizioni mantengono gli id casuali. `wizardSpellbook` omette la data facoltativa sulle sole voci automatiche ricostruite dal curriculum.
- `customMaterials`, `shieldStats`, `blessedShieldHp`, `defenseEquip`, `DefensePanel`, `ShieldOptionsModal`. Controllati anche correzione iniziale, benedizione, rune di base, scudo riposto e ritorno del materiale. Nessun intervento su `sellItems` o `grantedItems`.
- `customEffectCondition`, `CustomEffectEditor`, `customEffects`, `recalcMovementSenses`, `activeRules`, `conditionModifiers`. Le difese e i sensi hanno il flag condizionale. La Velocità concessa resta in `conditionalSpeeds`. Il nuoto con testo libero non evita Impreparato in Combattimento Acquatico. `sourceNameLabel`, `TopBar`, `MobileSheetControls` e Difesa mostrano il testo. `printSheet` lo riporta sulle tre difese e conserva la selezione delle sole velocità e dei soli sensi permanenti.

### Test visti rossi prima del fix

- `CharacterSheetPage.archivi.dom` con scheda vera e Firestore finto. Prima vendita con spada rimasta e Worldscale a 0/60, avviso che svuotava la vendita, rifiuto con CA 28 e 200 PF, invio nonostante la rimozione, due armature dopo Salva, pubblicazione con CA 28 e mancato aggiornamento dopo modifica della definizione. Le prove protettive con archivio incompleto erano verdi anche prima.
- `prepareStoredCharacter.stability` ha riprodotto il cambio degli id e la data variabile del curriculum del mago FB1. Dei 359 JSON, uno fornisce le raccolte e 358 contengono personaggi, compresi gli array di stampa. Per ciascuno, anche privato degli id, il test verifica apertura, riapertura, nuova lettura da avviso e confronto con la preparazione dell'originale. Per B-mago-custom-pack il test iniziale confrontava anche il pacchetto allegato, che il lettore trasferisce nelle raccolte. Ora usa l'originale dopo quella lettura.
- `CharacterSheetPage.archivi.dom` › «senza definizioni fissa gli id della spada…». La rinomina perdeva il bonus 4. Nel controllo successivo togliere volontariamente l'armatura lo lasciava salvato. «scudo in acciaio senza materiale…» dava 15/60 dopo −5 e Opzioni mostrava 15/20. Anche il riequipaggiamento in `customMaterials` tagliava i PF a 20.
- `CharacterSheetPage.archivi.dom` › «le difese e i suggerimenti per sensi e velocità riportano la condizione libera» e `CustomEditors.dom` › «offre la condizione sulle cinque voci situazionali…» senza testo o campo. Ripristinati gli attesi di `customEffects`, `customEffectsLotto1b`, `customMaterials` e `speedPenalties` sulla base del brief. Visti rossi prima delle modifiche. I casi sui bonus senza campo restano invariati.
- In fase di verifica due prove di vendita con ricevuta già salvata hanno segnalato una sostituzione prematura della cache. Ora la ricevuta si controlla prima della rilettura che chiude la vendita. Nei due ordini degli avvisi l'atteso passa da zero scritture a una per la migrazione effettiva, poi zero.

### Checklist

1. Rosso prima del fix — sì per i difetti riprodotti sopra. I tre controlli di protezione con libreria incompleta erano già verdi.
2. Entrambe le lingue — sì, aiuti in `en.ts` e `it.ts`, scheda e stampa provate in italiano.
3. Nomi inglesi — sì, mantenuti i formattatori di fonte e distanza. Il testo libero resta quello del giocatore.
4. Slug e id Foundry — non applicabile, nessun nuovo rilevatore. Gli id di copia distinguono gli esemplari.
5. Livello — non applicabile, nessuna nuova soglia.
6. Righe inerti — sì, nessuna nuova riga nel pannello situazionale.
7. Inventario — sì, memorizzati id e PF correnti, nessun massimo provvisorio aggiunto.
8. Desktop e mobile — sì nel codice, prova DOM desktop. Verifica visiva mobile da fare.
9. Doppia applicazione — sì, separati i promemoria dai valori permanenti e dalle spunte. Provato il caso acquatico.
10. Corrispondenza report — sì, verificati diff, file e risultati delle prove.
11. Manuale — non applicabile, ripristino di comportamenti espliciti del brief senza nuove regole di gioco.
12. Giro di critica — sì, riapertura dopo rimozione dell'armatura, ricevute anticipate e curriculum hanno evidenziato i problemi descritti sopra.
13. Estensione ad altri oggetti — non applicabile, nessuna nuova eccezione per oggetto.
14. Area — sì per i test mirati elencati sotto. Nessuna suite completa.
15. Lettori — sì, percorsi descritti in «Altri lettori controllati».
16. Collisioni — sì, id occupati evitati, chiavi di vendita duplicate rifiutate, avvisi ripetuti e invertiti, copie in due finestre simulate.

### Da ricontrollare nel browser

In locale a 1440 e 375 px controllare Difesa e Opzioni su acciaio 60/60, rimuovere il materiale, premere −5 e reimportare per trovare 55/60. Verificare «solo di notte» su tre difese, sensi e nuoto nel profilo e i testi dell'editor. Con H-guerriero-devout-magic-L16 verificare CA 30 e Percezione 22 al tavolo e la persistenza della selezione in Vendita dopo un avviso. Nessuna modifica CSS.

### Non verificato

Nessun browser reale, servizio remoto o sito pubblicato. Le finestre sono simulate con cache distinte in successione, localStorage condiviso e avvisi intercalati in happy-dom. Firestore è finto. Nessuna prova di scritture fisicamente simultanee fra processi. Nessuna decisione pendente.

### Comandi eseguiti

- Vitest locale con `run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta. Per le prove che lo richiedono, alias temporaneo in sola lettura a `fast-check` già presente in `../doppio-1-codex/node_modules`.
- Vendite divise, schede e rete, doni, coda, sincronizzazione anche su due dispositivi, statistiche del tavolo, archivio, adozione e fixture QA. 23 file, 3776 prove passate e 32 saltate. Con `vitest.isolated.config.ts`, `gmSessionCoinGifts` e `gameDataModuleScan`, 12 prove passate.
- Scheda vera, salvataggio, doni, stampa, scudi, fonti, inventario, regole attive, registro bug, avvio e `importCycles`. 17 file e 177 prove passate. Editor, pacchetti, condizioni, materiale, velocità, mago, slot e fixture QA insieme alla scheda. 20 file verdi, 3812 prove passate, 32 saltate e il confronto con l'allegato descritto sopra. Dopo la correzione della prova, stabilità verde in 58,10 s.
- `node node_modules/typescript/bin/tsc -p tsconfig.z4a.local.json --pretty false` sui 37 file TS/TSX, lib ES2022 e dichiarazioni Vite e dadi 3D, nessun errore. ESLint sugli stessi file, zero errori e sei avvisi Fast Refresh in `CustomEffectEditor`.
- Esclusi suite completa, build e `tsc -b`. `test:guardie` include il banco escluso dal brief. `check:delegato` avvierebbe tre processi senza i parametri richiesti. Eseguiti i controlli mirati.
- Sullo stato finale, ripetuti scheda vera inclusa la rimozione dell'armatura, stabilità di tutte le fixture, `importCycles`, salvataggi, vendite, doni, sincronizzazione e sessione. 29 file e 368 prove verdi in 168,33 s. Configurazioni temporanee rimosse e `git diff --check` pulito.

## Quinto giro

### Esito

B1036 sul ramo `claude/codex-z4a`, base `3e2d55a3a`. Nessun commit, push o PR.

### File e comportamento

- `CustomTermWarning` elenca i termini non riconosciuti e spiega in IT ed EN che rimangono testo senza effetti automatici. L'avviso si aggiorna durante la digitazione e non entra nel calcolo di Salva. Restano bloccanti i campi obbligatori vuoti, le abilità addestrate inesistenti di background, classe ed eidolon e i danni non validi di resistenze e debolezze.
- Coperti gli editor di pacchetto, classe, stirpe, incantesimo, materiale, compagno e attacchi, arma, armatura, scudo, oggetto e attivazioni. L'editor condiviso degli effetti copre sensi, lingue e filtri per attacco, danno e dadi extra. Le scelte da elenco restano tali.
- `customTerms` normalizza soltanto le voci riconosciute. Restano maiuscole, spazi interni e trattini del testo libero. `reach 10` e `reach-10` danno la stessa chiave. Nessuna migrazione o riscrittura in massa.
- `customEffects` usa le sole alternative note di un filtro misto. Se tutte sono ignote non concede bonus, dadi o spunte, anche quando il testo dell'arma coincide. `strikeData` conserva le etichette libere fuori dal calcolo del Colpo e `weaponCustomOptions` le unisce a quelle delle opzioni. `conditionModifiers` evita che `agile-5` soddisfi un filtro Agile.

### Altri lettori controllati

Sanificazione e rilettura di oggetti e attivazioni in `character`, `customItems`, pergamene, archivi di equipaggiamento, incantesimi, compagni e pacchetto. Conversioni in `customPackLoaded`, `customAncestryLoaded`, `customClassLoaded`. Filtri dei talenti in `featOffers` e dediche in `pf2e-loader` con i tratti dichiarati di stirpe e classe. Profilo desktop e mobile, lingue in `ancestryBackgroundEffects`, sensi in `customEffects`, carte e stampa dei compagni, dettagli di talenti, incantesimi, oggetti, materiali e relative attivazioni.

### Test visti rossi prima del fix

- `CustomEditors.dom` ha dato 17 rossi digitando un tasto alla volta. Aggiornate le attese del terzo giro per oggetto, talento, materiale, incantesimo, arma, lingue e sensi. Aggiunti armatura, scudo, vecchio talento da risalvare, attivazione EN riaperta, morso e senso del compagno, classe e filtri dei bonus. Poi 89 prove verdi.
- `customEffects` ha riprodotto i bonus, i dadi e le spunte indebiti con filtro ignoto e il falso positivo con filtro misto. `CharacterSheetPage.archivi.dom` ha mostrato la perdita della grafia di lingua, senso e tratti. Entrambi verdi dopo.
- In revisione `customOrigins` ha mostrato che il filtro di classe prendeva `agile-5` e perdeva il tratto dichiarato Stella. `PetsPanel.customTraits` trasformava le scritte del compagno e del morso. `customHourlyUses.dom` mostrava «Agile 5» nell'attivazione e ometteva il tratto del materiale.
- Secondo controllo in `CustomEditors.dom` con «Voce degli Spiriti della Luna Nuova» troncato a 30 caratteri riaprendo l'attivazione, anteprima senza filtro e Opzioni arma senza avviso dopo Aggiungi. `weaponCustomOptions` manteneva `agile-5` attivo. Ora le attivazioni seguono l'elenco dell'oggetto, senza tagliare il singolo tratto a 30 caratteri o l'elenco a 12 voci. L'anteprima elenca il filtro. Le opzioni usano lo stesso riconoscimento del pacchetto.

### Checklist

1. Rosso prima della correzione — sì, casi sopra.
2. IT ed EN — sì, dizionari e avviso provato in entrambe le lingue.
3. Nomi inglesi — sì, chiavi note localizzate e testo libero intatto.
4. Slug e id Foundry — non applicabile, nessun nuovo rilevatore di talenti.
5. Livello — non applicabile, nessuna nuova soglia. Restano le prove di discesa e risalita degli effetti.
6. Righe inerti — sì, nessuna aggiunta al pannello situazionale.
7. Inventario — sì, il filtro attivo viene calcolato in lettura.
8. Desktop e mobile — editor condivisi, verificati nel DOM. Aspetto da verificare alle due larghezze.
9. Doppia applicazione — sì, filtro misto e parametri impropri provati su bonus, spunte e dadi.
10. Report — sì, riscontro con diff e risultati dei test.
11. Manuale — non applicabile, decisione del brief sui contenuti personalizzati.
12. Giro di critica — sì, carte, riapertura di testo lungo, filtri e opzioni arma hanno fatto emergere i casi sopra.
13. Estensione ad altri oggetti — non applicabile, nessuna eccezione relativa a un oggetto di gioco.
14. Area — sì, prove mirate degli editor, dei lettori, di avvio e dei cicli.
15. Lettori — sì, elencati sopra e aggiornati in `MAPPA-APP`.
16. Collisioni — sì, controllate le due forme di `reach-10`, le etichette ripetute fra arma e opzioni e la coincidenza di testo fra filtro e arma.

### Da ricontrollare nel browser

In locale a 1440 e 375 px con `QFA-01-guerriero-archetipi-spenti-L10.json`. Letta la lista di `CSS-MAPPA`, riutilizzate le classi esistenti, nessun CSS modificato.

- Pacchetto personalizzato → Talenti → nuova voce «Eco». In Tratti digitare «Fuoco, filo-di-Luna, agile-5». L'avviso elenca solo gli ultimi due. Aggiungere un bonus al danno con filtro «Accurata, agile-5». Salva resta attivo. Dopo Salva, ricarica e Modifica, controllare «fire, filo-di-Luna, agile-5» e «finesse, agile-5».
- Ripetere con nome «Eco» in Incantesimi, Materiali, Armi, Armature e Scudi. In Tratti scrivere «reach 10, filo-di-Luna». Atteso avviso solo per «filo-di-Luna» e campo «reach-10, filo-di-Luna» dopo Salva e Modifica. In Armi equipaggiare l'arma creata e controllare «filo-di-Luna» sulla carta. In Opzioni → Tratti aggiuntivi scrivere «agile-5», aggiungere e salvare senza pagare. La carta mostra «agile-5» e le penalità restano −5 e −10.
- Pacchetto → Compagni → nuovo compagno «Lupo». Primo attacco «Morso», tratti «Accurata, filo-di-Luna», sensi «eco della Luna». Controllare i due avvisi e la conservazione dei testi dopo Salva. In Stirpi usare «Comune, voci del Bosco» come lingue e in Classi «Fuoco, filo-di-Luna» come tratti aggiuntivi. Salva resta attivo. Un'abilità «acrobazai» lo disabilita.
- Inventario → oggetto personalizzato «Anello» → aggiungere l'attivazione «Luce» con tratto «Voce degli Spiriti della Luna Nuova». Salvare e riaprire il dettaglio dell'oggetto. Verificare che «Nuova» sia visibile anche sul telefono.

### Non verificato

Nessun browser reale, sito pubblicato o servizio remoto. Firestore finto nelle prove della pagina. Suite completa, build, certificazione e `tsc -b` esclusi. Nessuna decisione pendente.

### Candidato strumento

Ripetere per ogni campo a testo libero la sequenza digitazione, Salva, svuotamento cache, Modifica e lettura della scheda con maiuscole, trattini, spazi interni e un nome lungo. Individuerebbe trasformazioni successive all'editor.

### Comandi eseguiti

- Vitest locale con `run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta. Primo giro integrato con 51 file verdi, 4288 prove passate e 32 saltate nelle fixture. `customTempHp` non partiva per assenza di `fast-check`. Ripetuto con alias temporaneo in lettura a `../doppio-1-codex/node_modules/fast-check`, insieme al registro e ai due test dei dati personalizzati. Quattro file e 39 prove verdi.
- `test:guardie` non eseguito perché include il banco escluso dal brief. `check:delegato` usa parametri Vitest diversi e il controllo tipi completo. Eseguiti i controlli mirati, incluse fixture QA, parità dei dizionari, avvio e cicli d'importazione.
- Ultimo giro dopo la revisione su editor, opzioni arma, attivazioni, compagni, archivi, scheda, filtri, avvio, registro e `src/utils/importCycles.test.ts`. Verdi tutti i 35 file e le 466 prove in 169,44 s, incluse 91 prove di `CustomEditors.dom`.
- `node node_modules/typescript/bin/tsc -p tsconfig.z4a.local.json --pretty false` sui 46 file TS/TSX modificati, con lib ES2022, dichiarazioni Vite e dadi 3D. Nessun errore. `node node_modules/eslint/bin/eslint.js` sugli stessi file, zero errori e dieci avvisi preesistenti (sei Fast Refresh in `CustomEffectEditor`, una dipendenza di `useMemo` in `WeaponOptionsModal`, tre `any` in `pf2e-loader`). Configurazioni temporanee rimosse e `git diff --check` pulito.

## Sesto giro

### Esito

Completato su `claude/codex-z4a`, base `596515811`. Nessun commit, push o PR. Nei 53 file di prova, contando l'ultimo esito di ciascuno, 4121 prove superate e 36 saltate. ESLint pulito. Il controllo dei tipi segnala due errori preesistenti nelle dipendenze dell'audit.

### File e comportamento

- B1049. In `gmArchiveRecovery.ts` ho limitato la ricerca a 32 nomi per proprietario, raccolta e millisecondo, compreso il nome senza suffisso. Esauriti i tentativi, la ricerca solleva un errore come una lettura dello storage fallita. La ricerca avviene prima di scrivere o liberare spazio.
- Altri lettori controllati: `accountArchive.transfer` annulla il trasferimento sia nella separazione dell'archivio parcheggiato sia negli spostamenti di testo e cancellazioni. `recoverGMArchive` restituisce false prima di sostituire la coppia. `customArchive` passa dal controllo di `safeSetItem`, che mantiene la modifica in attesa di Riprova.
- `AuthContext.app.dom.test.tsx` assegna a Valeros di Anna una pila di quattro spade lunghe da 1 mo. La vendita della pila a metà prezzo produce 200 mr, di cui 100 per Kyra e 100 per Anna. La riga usa l'id della copia e la quantità effettiva. Attesi invariati.
- Cercati `deliverSale`, `sellerCp`, `pendingSale` e righe vuote nelle altre prove. In `GearSellSection.schede.dom` il secondo invio riprende la vendita creata dalla finestra. Le righe di corda in `CharacterListPage.cloud.dom` e `shareLink` servono a verificare la rimozione dei dati privati. `sellItems` usa le agate possedute. Nessun altro primo invio da correggere.
- `k9ParityLib.audit.test.ts` cerca una scuola per la quale il ricalcolo aggiunge davvero voci di curriculum. Per ogni Mago, partendo senza libro nel 2020 e nel 2030, richiede il curriculum, l'uguaglianza stretta dei libri e le stesse uscite di stampa (pagine 1 e 4), Colpi e blocco statistiche. Aggiornati i commenti in `backgroundHeritageLib.ts` e `k16OccorrenzeLib.ts`. I filtri restano invariati perché `wizardSpellbook.ts` conserva la data degli incantesimi imparati.
- In `testoItComponenti.ts` ho aggiunto al campione italiano e inglese l'avviso `CustomTermWarning` con il tratto libero `agile-5`. Lo scenario richiede che il testo compaia fra virgolette nel messaggio di stato. Nessuna aggiunta alle eccezioni.

### Test visti rossi prima del fix

- `accountArchive.sequenze.test.ts`, tre prove B1049. Il vecchio ciclo proseguiva fino al nome libero simulato alla lettura 101. Cambiavano i dati di account, GM e pacchetto. Dopo il limite tutte e tre verdi, compreso Riprova con la memoria di nuovo disponibile. Ogni prova ha un limite di un secondo e la memoria finta interrompe anche un ciclo sincrono.
- `RuneDowngradeCost.test.tsx` ha superato tutte le 26 prove con il solo limite. Memoria finta e attesi invariati.
- `AuthContext.app.dom.test.tsx › la conferma tardiva della vendita di Anna non accredita Bruno a parità di id` falliva prima del cambio di account, con vendita in attesa assente. Tramite una trasformazione temporanea di Vitest ho simulato la chiusura senza controllare il proprietario, mantenendo la risposta pending. La prova corretta è diventata rossa proprio sul saldo di Bruno, 1 mo invece di 0. Rimossa la simulazione, 106 prove verdi con Firestore finto.
- `k9ParityLib.audit.test.ts › lo stesso ricalcolo fatto in due momenti diversi` falliva nella ricerca della scuola perché richiedeva una data sulle voci generate.
- Nuovo rosso trovato nel giro mirato. In `testoIt.audit.test.ts › inventario: ogni componente è montato` mancava solo `src/components/desktop/CustomTermWarning.tsx`. L'apertura degli editor da sola non mostrava l'avviso.

### Comandi eseguiti

- Vitest locale con `run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta con limite esterno di tempo. Per la prova di vendita divisa manca `fast-check` nel worktree. Ho risolto l'importazione con un alias temporaneo in lettura alla stessa versione 5.0.1 in `../doppio-1-codex/node_modules`.
- Giro integrato con limite di 420 s, finito in 191,02 s. Verdi 45 file, 4016 prove superate e 32 saltate in `qaFixtures`. Seguono i nomi senza suffisso `.test.ts(x)`.
- Opzioni, rune, acquisto e difesa in `src/components/desktop` — `ArmorOptionsModal`, `ArmorOptionsModalEnergy.dom`, `ArmorOptionsModalSeal.dom`, `BuyAddsCopy`, `DefensePanel.stealDeath.dom`, `DefensePanelArmorItem`, `DefensePanelGrantedInactive`, `DefensePanelStoredName`, `EquipmentOptions`, `OptionsModalsIt`, `RuneDowngradeCost`, `WeaponOptionsModal.rune.dom`, `WeaponOptionsModalFunds`, `WeaponOptionsModalModes`, `WeaponOptionsModalName`, `WeaponOptionsModalPersistent`, `WeaponOptionsModalStriking`.
- Equipaggiamento nella stessa cartella — `GearPanelCarry`, `GearPanelGranted`, `GearPanelGrantedWeapon`, `GearPanelItemBulk.qaN260.dom`, `GearPanelSections.dom`, `GearPanelSpellOptions.dom`, `GearPanelWandDetail.qaN241.dom`, `GearSellNames.dom`, `GearSellSection.divisa.dom`, `GearSellSection.rete.dom`, `GearSellSection.schede.dom`, `GearSellSectionGranted`.
- Sottocartella `gear` — `ItemRuleChoices.augmentation.dom`, `SpellheartAffixSelect.dom`, `TalismanAffix.dom`, `WayfinderStoneSelect.dom`, `customHourlyUses.dom`, `usoDopoLaScelta.dom`.
- Altre prove in `src` — `contexts/AuthContext.app.dom`, `services/accountArchive.sequenze`, `pages/GMStrumenti.archivi.dom`, `utils/safeStorage`, `utils/bugRegistryAreas`, `utils/qaFixtures`, `utils/importCycles`, `utils/sellItems`, `pages/CharacterListPage.cloud.dom`, `utils/shareLink`.
- Audit con `--config vitest.audit.config.ts` su `k9ParityLib`, `ordineRicalcolo`, `sweep`, `k16OccorrenzeStabile`, `testoItLib`, `testoItOriginale`, `testoIt` e `testoItEn` (suffisso `.audit.test.ts`). `traitLabel` è letto da `testoItLib`. Nessun riferimento diretto a `customTerms` in `src/audit`.
- Primo giro audit con limite di 700 s, finito in 365,76 s. Sette file verdi, uno rosso, 104 prove superate, una fallita e quattro saltate.
- Ripetuti `testoIt` e `testoItEn` dopo l'aggiunta dell'avviso, con limite di 370 s. Entrambi verdi in 184,77 s, 17 prove superate e quattro saltate. Verificata anche la presenza di `CustomTermWarning` tra i componenti montati nel rapporto italiano.
- `node node_modules/typescript/bin/tsc -p tsconfig.z4a.local.json --pretty false` con lib ES2022 e dichiarazioni Vite e dadi 3D. Verde sui primi sei file TS/TSX. Sui sette file dopo l'aggiunta di `testoItComponenti.ts` il comando esce con codice 2. Nessun errore nei file modificati. Restano i due errori già documentati nel terzo giro in file invariati, esclusi dal progetto ordinario. In `testoItHarness.ts:324` manca la proprietà obbligatoria `children` per `createElement` (TS2769). In `testoItLib.ts:13` manca la dichiarazione per `lingua-regole.mjs` (TS7016).
- `node node_modules/eslint/bin/eslint.js` sui sette file TS/TSX senza errori o avvisi. Configurazioni temporanee rimosse e `git diff --check` pulito.
- Il rapporto di `sweep` copre tutti gli 8861 scenari e 37942 ricalcoli. Nessun rilievo su `conditionalSpeeds`. La prova ha esito verde anche quando registra differenze. Nei passaggi 20→1→20 ha segnalato 19 differenze in 11 scenari, fuori dall'incarico. Per Bloodrager e Way of the Spellshot differisce `spellcasting` al ritorno al 20°. Cambiano i talenti al 1° e al ritorno al 20° per Battle Creed, Archaeologist, Kartaji Epicurean, Library Dweller, Newcomer, Pathfinder Hopeful, Pillar e Returned. Per Order Explorer con Druido umano cambiano solo al 1°. Non verificata la causa di questi rilievi.

### Checklist

1. Rosso prima della correzione — sì, tre casi di B1049, vendita e K9 descritti sopra.
2. IT ed EN — non applicabile, nessuna nuova stringa nell'interfaccia.
3. Nomi inglesi — non applicabile, nessuna variazione ai nomi visibili.
4. Slug e id — non applicabile, nessun nuovo rilevatore. La vendita usa la copia in inventario.
5. Livello — non applicabile, nessuna modifica alle progressioni.
6. Righe inerti — non applicabile, nessuna voce situazionale aggiunta.
7. Inventario — sì, nessun valore derivato scritto nella scheda.
8. Desktop e mobile — sì, il controllo degli archivi è condiviso. Nessun cambiamento grafico.
9. Doppia applicazione — sì, controllate le monete e la ricevuta dopo il passaggio ad altro account.
10. Report — sì, verificati i nomi dei file e i risultati sui comandi eseguiti.
11. Manuale — non applicabile, nessuna regola di gioco modificata.
12. Giro di critica — sì, simulato l'accredito indebito lasciando invariato l'esito della promessa. Controllati anche Riprova e il trasferimento con memoria piena.
13. Estensione ad altri oggetti — non applicabile, nessuna eccezione per oggetto.
14. Area — sì, elencati i gruppi richiesti e i controlli sugli archivi.
15. Lettori — sì, controllati tutti i chiamanti di `damagedKey` e la gestione degli errori.
16. Collisioni — sì, provati nomi occupati e due proprietari con lo stesso id di personaggio.

### Non verificato

- `test:guardie` non eseguito perché include `src/certificazione/banco/piano.test.ts`, escluso dal brief. `check:delegato` usa tre processi senza `--no-cache`. Eseguiti i controlli mirati, inclusi registro, fixture e cicli.
- Esclusi suite completa, build, `tsc -b`, browser reale e servizi remoti. Nessuna schermata da ricontrollare nel browser e nessuna decisione richiesta.

### Candidato strumento

Segnalare nelle prove gli stub di `localStorage.getItem` che restituiscono una lingua per ogni chiave. Simulano anche archivi illeggibili e nomi di riserva già occupati.

## Settimo giro

### Esito

B1050 e B1051 corretti sul ramo `claude/codex-z4a`, base `9d5c91a31`, senza commit, push o PR.

### File e comportamento

- B1050. In `characterUpdate.ts`, `editedSnapshot` conserva i PF della copia completa quando il giocatore modifica solo i temporanei. Danno e cura spostano i PF della copia della differenza vista in scheda, fino a zero o al massimo. Dopo −5, `dormantLower` ricorda 28 nella vista a 33 PF mentre il salvataggio contiene 35/40. Così anche dopo un dono o una riapertura +5 ripristina 40/40. Quando cambiano massimo o Risucchiato, `settleHitPoints` calcola prima i due risultati. Resta da applicare solo l'eventuale cura o danno del gesto.
- Verificato Player Core pp. 410 e 443. I PF temporanei sono separati e assorbono per primi il danno. Risucchiato riduce massimo e attuali una volta, quando cala risale il massimo. La gestione delle copie incomplete segue la decisione del brief.
- B1051. `CharacterSheetPage.tsx` distingue l'apertura dalla ricezione di una copia. All'apertura e una volta per variazione delle raccolte rilevata dagli avvisi di storage può salvare la preparazione a data invariata. Ogni pagina ricorda l'ultima `customArchiveRevision` vista, anche se un altro lettore ha già aggiornato le cache. Per la sola adozione chiama `prepareStoredCharacter` in memoria. Aggiornati la mappa e il commento di `firebaseSync.ts`.
- Altri lettori controllati: `characterStorage`, `storedCopyAdoption`, `customArchive`, `customPack`, `useCustomArchives`, `equipmentInstance`, `prepareStoredCharacter`, `recalcDefenses`, `drainedHitPoints`, `longRest`, `sessionGiftDelivery`, `sessionSale`, `SessionQueue` e `firebaseSync`. Venditore e tavolo preparano autonomamente la scheda. I doni salvano tramite lo stesso `editedSnapshot` della pagina.

### Test visti rossi prima del fix

- `CharacterSheetPage.archivi.dom` › B1050. Nove rossi su dieci. I temporanei lasciavano 33/40 (sia da 40 che da 37) e 1/48. Con danno, dono, effetto e cura il primo −5 salvava 28 invece di 35 o 32. Dopo il livello si vedeva 33/44 e dopo il riposo 31/40. Con Risucchiato si tornava a 37/37 o 1/43 anziché 34/37 e 43/43. Il limite a zero era già verde. Dopo la correzione 10/10 verdi in 37,62 s e TypeScript mirato verde.
- `CharacterSheetPage.archivi.dom` › B1051. Sei rossi. Due e tre pagine con massimi diversi riscrivevano tutte la copia al primo giro di avvisi. Con un cambio di raccolta si arrivava a due o tre scritture per pagina. Anche adottare l'inventario senza id scriveva prima del primo gesto. La prova cloud del quarto giro ora richiede zero scritture dopo il download e una alla riapertura, come deciso nel brief. Dopo il fix 35/35 verdi in 56,76 s.
- Giro di critica. Risucchiato dopo −5 faceva rivedere 30/30 invece di 25/30 alla riapertura e il primo gesto con un archivio incompleto lasciava la spada senza id. Entrambe le prove viste rosse. Ripristinata la memoria del massimo inferiore dopo Risucchiato e assegnati gli id ripetibili all'inventario originale anche al primo gesto. Già verde la sequenza Risucchiato al minimo e temporanei senza riaprire.
- Secondo giro di critica. Dopo una riconsegna dello stesso dono appariva per errore la copia completa, 35/40 o 32/40 al posto di 28/33. Tolto il ritorno anticipato introdotto nella prima correzione, così la coda riprepara la vista anche con la ricevuta già salvata. Già verde la discesa di livello con 37 PF, aggiunta di temporanei, riapertura e risalita.

### Checklist

1. Rosso prima del fix, sì per entrambi i difetti e per i casi emersi in revisione. Controlli già verdi indicati sopra.
2. Testi EN/IT, n.a. Nessuna stringa nuova.
3. Nomi inglesi, n.a. Nessuna modifica delle etichette.
4. Slug e id Foundry, n.a. Nessun rilevatore nuovo.
5. Livello, sì. Dopo −5 e +5 senza il talento disponibile, riapertura e salita dal 3° al 4° danno 44/44.
6. Pannello situazionale, n.a.
7. Inventario, sì. Sulla copia originale incompleta si fissano gli id ripetibili senza sostituire i numeri salvati.
8. Desktop e mobile, percorso comune in `CharacterSheetPage`, prove DOM sulla pagina desktop. Nessun cambio di aspetto.
9. Doppia applicazione, sì. Verificati Risucchiato, cura, doni, avvisi ripetuti e salvataggi.
10. Riscontro sul codice, sì. Controllati diff e risultati dei comandi.
11. Manuale, sì per il contesto dei PF. Nessuna nuova regola o voce Foundry.
12. Giro di critica, sì. Le regressioni aggiuntive sono coperte dalla pagina e corrette.
13. Estensione ad altri oggetti, n.a.
14. Area, sì. Verifiche mirate elencate sotto.
15. Lettori, sì. Elencati in File e comportamento.
16. Collisioni, sì. Stesso localStorage, due e tre finestre, avvisi in entrambi gli ordini e prima modifica di una copia senza id.

### Da ricontrollare nel browser

Nessun cambiamento grafico. Le prove montano la pagina in happy-dom con Firestore finto. Le finestre sono radici React distinte con lo stesso archivio. Per simulare versioni diverse il test varia il massimo calcolato e consegna separatamente gli avvisi.

### Non verificato

Nessun browser reale, sito pubblicato o servizio remoto. Esclusi suite completa, build, certificazione e `tsc -b`. Nessuna decisione richiesta.

### Comandi eseguiti

- Vitest locale con `run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta. Limite di 240 s per le prove mirate e 420 s per i gruppi integrati. Alias temporaneo per leggere `fast-check` da `../doppio-1-codex/node_modules` come nel quarto giro.
- 29 file, 395 prove superate in 224,70 s. Scheda e archivio (38), stabilità su tutte le fixture con e senza id (359 JSON inclusa la raccolta), vendite divise anche senza rete e tra schede, doni, coda e statistiche di sessione, Firebase anche su due dispositivi, salvataggio, adozione, Risucchiato, registro bug e `importCycles`.
- 28 file, 4138 prove superate e 32 saltate da `qaFixtures` in 130,70 s. `CharacterSheetPage.featActions.dom`, `seguitiG4`, `finestraPf`, `condizioni`, `CustomEditors.dom`, `ShieldSameNumbers.dom`, pacchetti, PF temporanei, materiali, effetti, origini, velocità, equipaggiamento, riposo, scudi, sessione GM, archivio, avvio, scritture, dizionari e fixture QA.
- Dopo il secondo giro di critica, ripetuti i sei file interessati con la nuova prova di livello. 83/83 in 96,62 s, incluse le 39 prove della pagina, doni, coda, salvataggio e `importCycles`. Con `--config vitest.isolated.config.ts`, solo `gmSessionCoinGifts` e `gameDataModuleScan`, 12/12 in 24,20 s. Totale senza doppioni, **4546 superate e 32 saltate in 59 file**.
- `node node_modules/typescript/bin/tsc -p tsconfig.z4a.local.json --pretty false` sui quattro file TS/TSX, lib ES2022 e dichiarazioni Vite e dadi 3D. Nessun errore. `node node_modules/eslint/bin/eslint.js` sugli stessi file, zero errori e avvisi.
- `test:guardie` non eseguito perché include il banco escluso dal brief. `check:delegato` usa tre processi senza `--no-cache`. Eseguiti i controlli mirati.
- Configurazioni temporanee rimosse e `git diff --check` pulito.

### Candidato strumento

Per le prove tra finestre, contare le scritture per destinatario anche dopo avvisi duplicati, con una versione che calcola un massimo diverso. Il solo confronto della data non rileva il ciclo.
