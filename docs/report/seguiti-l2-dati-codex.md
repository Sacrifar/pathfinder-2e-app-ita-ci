# Seguiti L2 — dati, contenuti personali e inventario

## Esito
### L2.7, B1426 — link di condivisione
Riprodotto e corretto il 28 dicembre 2026 sul ramo `claude/codex-seguiti-l2-link`. Nessuna voce rinviata. Nessun commit, push o PR.

`toShareableCharacter` scartava `customBackgroundGrantMigrated: true` perché coincideva con il valore di una scheda nuova. All'apertura, l'assenza del campo faceva adottare al background una copia manuale di Robustezza. In `src/utils/shareLink.ts` il campo ora rientra in `NEVER_REDUCED`. Il link conserva il valore vero e lascia assente il campo sulle vecchie schede. Nessun altro segno booleano di migrazione al primo livello di `createEmptyCharacter`. Nessun nuovo campo di Character.

Altri lettori controllati: `ShareLinkImport` e `shareCloud` usano la stessa decodifica. `migrateCharacter` conserva la distinzione tra vero e assente. `prepareStoredCharacter` chiama `adoptLegacyBackgroundGrant` prima del ricalcolo. `applyBackgroundSelection` rimuove la concessione al cambio di background. I link precedenti si aprono ancora. Se avevano già perso il campo, non è possibile distinguerli dalle schede mai esaminate.

### Correttivo precedente
Correttivo del 28 dicembre 2026, ramo `claude/codex-seguiti-l2-fix` da `74cc6680a`. Riprodotti e corretti i rilievi 1, 2 e 4, nessuno non riprodotto. Il rilievo 3, Sapienze della seconda classe personale, è escluso perché riguarda la Classe Doppia. Nessun commit, push o PR.

### Verifiche del correttivo
- L2.7, B1426. La sola corrispondenza del talento non distingue il vecchio dono da una scelta libera. In types/character le nuove schede nascono con `customBackgroundGrantMigrated: true`. La migrazione conserva l'assenza del campo sui vecchi file anche prima che il pacchetto sia disponibile. In prepareStoredCharacter, dopo la conversione degli ID e prima del ricalcolo, `adoptLegacyBackgroundGrant` di backgroundItemFeats adotta una sola voce bonus di livello 1 senza concedente e senza genitore, preferendo una voce con risposte. Risolve anche i nomi italiani. Se esiste già un segno, anche sospeso, le copie libere restano del giocatore. Se manca il pacchetto, attende la definizione. Una vecchia voce senza segno diversa dal talento attuale del pacchetto rimane del giocatore, perché manca la prova della sua origine.
- L2.5, B1424. Armi escludeva dal calcolo delle rune le voci presenti anche in Equipaggiamento. La scansione delle due liste trova una sola voce comune con rune comprese, Handwraps of Mighty Blows (GM Core p. 290, «These handwraps have weapon runes etched into them»). `withBaseRunes` in baseRunes e `buildGearEquipmentItem` in sheetCharacterActions ora consegnano il +1 e `baseRunesApplied` da entrambi i pannelli. In sellItems il prezzo segue la voce dopo questo passaggio. Per le vecchie copie senza segno e con rune assenti o vuote si ripristinano +1 e 35 mo. Un grado esplicito, anche 0, o il segno con rune vuote preservano la modifica. Una vecchia rimozione senza alcuna traccia è indistinguibile da un semplice salvataggio del nome.
- L2.4, B1423. L'audit tabelleMano legge il pulsante «Compra». Provava solo la prima opzione di ogni menu, ora spesso inclusa. Per ogni gruppo verifica adesso il costo nullo dei gradi compresi e confronta il primo grado a pagamento con un prezzo indipendente da runePrice. Il campione di cuoio +4 non poteva salire, quindi ho scelto nello stesso gruppo un'armatura senza potenziamento. Conservati i confronti sui materiali e sul catalogo delle rune. tabelleMano e k9Shield verdi, 35 prove. Nel riepilogo ci sono 165 offerte tra arma, scudo e sette gruppi di armature.
- Altri lettori controllati: openStoredSheet, migrateCharacter, applyBackgroundSelection, ensureBackgroundItemFeats, entryHasChoices, withUsedCustomDefinitions, importCharacterFromJSON, encodeFirestoreDocument e readBundledCharacter, getHandwrapsRunes, WeaponOptionsModal, getItemUnitPriceGp, applySale e GearSellSection.
- L2.9–10. Le prove DOM usavano ancora «Forza», il punteggio 16 e il limite 9999. Ho verificato i limiti dell'editor e della lettura in customGear e customPack. HomePage.pacchettoClasse usa il modificatore massimo 7. CharacterSheetPage.pacchetto conserva le soglie +5 e +4 e tutti i controlli numerici. HomePage.pacchettoArchivio verifica anche un talento già su disco con 9999 ripetizioni, aperto e risalvato con 20. Prima 3 rossi su 57, dopo 58 verdi nei tre file.
- Ricetta per la scheda in CharacterSheetPage.pacchetto, fixture `guerriero()` di schedaVeraTestUtils, Forza +4 e Des +1. Dal pacchetto creare Maglia Stellare media, CA +4, limite DES 0, prova −2, Velocità −3 m e Modificatore di Forza 5. Equipaggiarla da Difesa. CA 17, Acrobazia −1, Atletica +2 e 4,5 m. Modificare CA a +3, limite a 1 e Forza a 4. CA 17, Acrobazia +1, Atletica +4 e 6 m. Aggiungere effetto Limite Des armatura −1, CA 16. Per l'archivio riaprire Oath livello 3 con 9999 in timesTakable, modificare, salvare e riaprire. Rimangono livello 3 e 20 ripetizioni.

### Ricette QA del correttivo
Sessione finta su 5194, senza login. Ingressi JSON e sonda `verifica.mjs` in `SP/qa-codex/seguiti-l2-fix`, scatti in `shots`. Per ciascuna prova partire da un archivio di test pulito, Menu → Importa JSON e aprire la scheda.
- A, garanzia.json. Talenti (su telefono Altro → Talenti), tre talenti totali e una sola Garanzia (Atletica). Scendere da 5 a 1 e risalire, ricaricare tre volte. Una sola Garanzia con la stessa risposta. In EN Feats, Assurance (Athletics).
- B e C, robustezza.json e italiano.json. Talenti, tre totali con una sola Robustezza, 63 PF massimi. In Creazione cambiare il background in Accolito. Robustezza scompare, 58 PF massimi. Scendere a 1, risalire a 5, riprendere il background iniziale. Una Robustezza e 63 PF massimi. I passaggi dopo la prima apertura sono coperti dai test di salvataggio.
- Fasciature, l2-fasce.json. Con 100 mo, Armi → Aggiungi arma → Fasciature dei Colpi Possenti → Compra. Restano 65 mo. Opzioni delle Fasciature, potenziamento +1. Scrivere solo il nome «Guanti di Bruno», Salva senza pagare. Equipaggiamento → Vendita → selezionare l'oggetto → Aggiungi. Prezzo 3 mp, 5 mo. Ricavo a metà 1 mp, 7 mo, 5 ma. Dopo aver aggiunto l'unico oggetto alla lista, la finestra dice anche «Nessun oggetto con un Prezzo da vendere» perché non ci sono altre voci da aggiungere. La riga selezionata e il ricavo sono presenti. Il testo del pannello è fuori dal correttivo. Il test di vendita verifica il saldo finale equivalente a 82,5 mo.
- Audit, stessa scheda. Aggiungere una spada lunga senza rune. Opzioni → potenziamento +1. «Compra» deve indicare 35 mo. Su un'armatura senza rune il +1 costa 160 mo, sullo scudo d'acciaio il primo rinforzo costa 75 mo. In ciascun caso il costo di un materiale a pagamento si somma alla runa. L'audit monta le finestre con fondi sufficienti.

### Controlli del correttivo
Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`. I 224 file di utilità, lettori e scansioni comprendono importCycles, grantedFeatLevels.audit, prepareStoredCharacter.stability, prepareStoredCharacter.inventory, sellItemsConfigured e RuneDowngradeCost. 5.341 verdi e un rosso in rawFeatsReads.audit per una seconda lettura della voce da adottare. Tolto l'accesso per indice dal codice della migrazione, rawFeatsReads.audit e prepareStoredCharacter.inventory verdi, 46 prove. Nessuna eccezione aggiunta all'audit. K9Invariants verde, 19 prove. App.gameDataGate e gameDataModuleScan verdi, 12 prove con configurazione isolata.

Il primo controllo TypeScript non includeva tabelleMano perché tsconfig esclude src/audit. Ripetuto aggiungendo il file alle sorgenti della sonda esterna `tipi.cjs`. TypeScript 5.6.3, diagnostica sintattica e semantica dei 12 file modificati, zero errori.

Ricerca per riferimenti ai sorgenti e alle finestre del lotto, nome e ID delle Fasciature, campo delle concessioni e chiamate a migrateCharacter. Verdi anche le 1.215 prove degli altri 49 file DOM e le 2.323 prove degli altri 112 file della migrazione. Giro di critica su slot di livello superiore, copie omonime, pacchetto assente o cambiato, costo volutamente errato, rimozione esplicita e salvataggio del solo nome. Confermati i casi A, B e C all'apertura in Chromium IT a 1440, con 3 talenti per scheda, 58 PF per A e 63 per B e C. Confermata una sola Garanzia (Atletica) a 1440 e 375, IT ed EN. Per il telefono la sonda iniziale cercava la linguetta desktop (`errore.png`). Riuscita la ripetizione con Altro → Talenti. In IT a 1440 confermati acquisto, rinomina e preventivo delle Fasciature. In console richiesta esterna bloccata e avviso sul meta tag Apple. Nessun login o invio reale.

Il primo check:delegato ha trovato rosso qaFixtures, confermato con `--bail 1` su Q01. Le specifiche del repo creano schede nuove, ora con il campo di migrazione. Rigenerazione nello scratchpad con `buildQaFixture` e `QA_SPECS` tramite Vitest (`vitest.mjs`, `genera.test.ts`), poi applicazione delle sole differenze generate con lo strumento di modifica. Prima 308 file, poi le 5 varianti che leggono quelle basi. Verificato con git diff che in `scripts/qa/fixtures` cambiano solo 313 campi `customBackgroundGrantMigrated: true` e un `baseRunesApplied: true` sulle Fasciature di Q15-animista-forest-heart-L16. Restano +2 e greaterStriking. Nessuna variazione di statistiche, risposte, rune o denaro. Scartata la prima configurazione esterna dopo il diniego di lettura della cartella superiore e la richiesta di autorizzazione fallita. La sonda riuscita usa la configurazione originale del progetto.

Chiusura verde con `npm.cmd run check:delegato -- --base 74cc6680a --no-tsc --allow …` senza audit globale. Controllati i 328 file del diff, ESLint sui 12 sorgenti e test, qaFixtures e i 10 file di prova vicini. `fork.cjs` nello scratchpad imposta un solo fork anche nei comandi figli. `git diff --check` pulito. Tipi controllati separatamente come sopra. Test:guardie non eseguito perché il brief esclude la PR. Suite completa, build e tsc -b completo riservati alla CI.

### Lotto originale (risultati precedenti al correttivo)
28 dicembre 2026, ramo `claude/codex-seguiti-l2`. Riprodotte e corrette tutte le voci da L2.1 a L2.12. Nessuna voce non riprodotta o rinviata. Registro B1420–B1433, inclusi Returned e la quantità instabile degli oggetti concessi. Aggiornata la mappa. Nessun commit, push o PR.

## File e comportamento
L2.1–2.2 passano da `migrateCharacter` in types/character.ts. Prima del calcolo dei talenti tronco il livello e lo limito a 1–20. Per una quantità negativa uso la quantità predefinita 1, senza buttare l'oggetto. Zero, frazioni e pile grandi restano. Altri lettori controllati: importCharacterFromJSON, prepareStoredCharacter (anche confronto cloud), openStoredSheet, migrateInventory.

L2.3 in encumbrance.ts risale i contenitori effettivi anche attraverso un sacco, con protezione dai cicli. GM Core p. 329, tratto extradimensionale: lo spazio interno si sospende finché è dentro. Spacious Pouch (Type I), «The Bulk held inside the bag doesn't change the Bulk of the spacious pouch itself.» L'esterno continua ad alleggerire, ma la capienza usata include il carico della borsa interna. Altri lettori controllati: getBulkStatus e getInventoryBulk.used.

L2.4–5 I tre OptionsModal confrontavano il nuovo grado solo con quello salvato. Ora runePrice.ts detrae il maggiore fra il valore già inciso e quello compreso. Il ripristino delle proprietà incluse è gratuito. In sellItems.ts il listino perde le rune di base e riceve quelle effettive dopo withBaseRunes. La vendita non va sotto zero. GM Core p. 223, potenziamento per differenza, Player Core p. 267, vendita ordinaria a metà. Il ripristino gratis segue il brief. Altri lettori controllati: WeaponsPanel.handleBuyRunes, baseRunes, quoteSale, applySale, getItemLevel (invariato).
- Handwraps of Mighty Blows, «You can upgrade, add, and transfer runes to and from the handwraps just as you would for a weapon». Il +1 vale le intere 35 mo. RuneDowngradeCost e prepareStoredCharacter.inventory.
- Tulgey Wood Breastplate (Greater), «+2 resilient wooden breastplate», e Dragon Shield, «moderate reinforcing steel shield». RuneDowngradeCost e sellItemsConfigured.

L2.6 In defenseEquip.ts keepEquippedDefenseItem usciva se mancava il catalogo. Conservo la voce fisica e il nome se esiste, altrimenti creo la voce con il solo identificativo salvato anche come nome e Volume 0. Lo slot da solo non registra nome né Volume. Esclusi gli scudi temporanei. Altri lettori controllati: DefensePanel, equipArmorFromInventory, equipShieldFromInventory, syncCustomDefenses.

L2.7 Un bonus senza provenienza non dimostra che lo abbia assegnato un pacchetto. backgroundOwnEntry e backgroundItemFeats riconoscono le concessioni personali da customBackgroundGrant. Una copia manuale di primo livello copre un talento non ripetibile. Una voce già marcata e identica a una vera concessione non è distinguibile retroattivamente. Altri lettori controllati: applyBackgroundSelection, playerCopiesAtLevelOne, featSlotRows, printLevels.

L2.8 Le liste di abilità dei pacchetti passavano solo dal dizionario delle abilità standard. customTerms riconosce le Sapienze con soggetto e i due editor le ammettono. loreSources legge anche le liste originali del pacchetto, ancestryBackgroundEffects unifica nomi e gradi. Restano distinti il campo Sapienza del background e la lista di scelte. Altri lettori controllati: customClassLoaded, customPackLoaded, customPets, CustomPetEditor (invariato), recalcAbilitiesSkills.

L2.12 La scansione di tutti i JSON dei background per nome e ID di Additional Lore trova otto casi. Il talento richiede «Each time you must select a new subcategory of Lore». Vietata la doppia attribuzione della stessa Sapienza. Il vecchio valore coincidente viene svuotato conservando la voce, una scelta diversa viene conservata. La Sapienza propria resta addestrata. Prove parametrizzate in prepareStoredCharacter.inventory, livello 1 e 7.
- Archaeologist, «Architecture Lore skill», Pathfinder Society Guide p. 7.
- Kartaji Epicurean, «Cooking Lore skill».
- Library Dweller, «Library Lore skill or a Lore skill associated with your school». Provato il valore di catalogo Library.
- Newcomer, «Library Lore skill».
- Pathfinder Hopeful, «Pathfinder Society Lore skill».
- Pillar, «Labor Lore skill».
- Northridge Scholar, «Academia Lore skill», concessione tramite regola (variante none). Già conservava la propria, accettava il doppione.
- Returned, «feat for Boneyard Lore», Player Core 2 p. 53. originFeatPresets impedisce la modifica e ripristina Boneyard anche se cambiata in precedenza. Nessuna seconda Sapienza da questo background.

Altri lettori controllati: featPlanChoices (lettura), featurePlanChoices, featChoiceMigration, originFeatPresets, resolveLoreSkills, loresFromElsewhere. rimozioneConcessi R5 sceglie già Mining. backgroundHeritageChecks controlla già la presenza della Sapienza propria. Banco S2.7 lasciato al suo lotto.

L2.9–10 Ho scelto +7 come limite del modificatore di Forza e 20 come limite finito delle ripetizioni, dato che si può scegliere 0 per illimitato. Sono limiti dell'editor. Player Core p. 271 esprime la soglia dell'armatura in modificatori. CustomGearModal e CustomPackModal usano le stesse costanti di customGear e customPack. Le vecchie definizioni si aprono con i valori limitati, senza interpretare arbitrariamente 18 come un punteggio. Il test di customGear con ingresso 18 ora controlla il massimo 7. Altri lettori controllati: CustomDraftInput, customGearLoaded e armorPenalties.

L2.11 In grantedItems le armi riattivate aspettano il ripristino degli slot di Difesa e riprendono la presa una alla volta se resta spazio, contando anche l'oggetto dichiarato. La copia e le rune rimangono. Quantità 1 esplicita per l'oggetto ricostruito alla prima lettura. Spectral Dagger (Shining Kingdoms pp. 124–125), «you conjure a […] Spectral Dagger into your hand». Player Core p. 276, mani richieste dalla presa. Altri lettori controllati: seedFitsHands, getEffectiveWieldedHands, wieldedWeapons, getHandsFree, activeEquipment.

Oltre ai file indicati per nome nel triage, il percorso comune comprende i modali analoghi ArmorOptionsModal e ShieldOptionsModal, runePrice, CustomClassEditor, customGear per la lettura, originFeatPresets per il valore bloccato, test adiacenti, dizionari, mappa e registro. Nessun file degli altri lotti.

## Test visti rossi prima del fix
- `prepareStoredCharacter.inventory.test.ts` › «link: Robustezza manuale resta dopo il cambio da Keeper ad Accolito». Dopo il link mancava il campo, la copia era attribuita a Keeper e passando ad Accolito restavano zero copie anziché una.
- `prepareStoredCharacter.inventory.test.ts` › «link: una vecchia Robustezza senza segno viene adottata una volta sola». La prima adozione era corretta. Dopo il cambio in Accolito, il ritorno a Keeper con una copia manuale e una seconda condivisione, la migrazione ripartiva su quella copia.
- Correttivo L2.7, prepareStoredCharacter.inventory › vecchio bonus assurance e additional-lore (due invece di uno), toughness (restava con Accolito), Robustezza (nome e slug insieme), due vecchie copie ripetibili (tre voci), file JSON e copia remota (campo assente).
- Correttivo L2.5, prepareStoredCharacter.inventory › Armi ed Equipaggiamento (runa assente in Armi), Fasciature vecchie (0 e 0 invece di 35 e 0). RuneDowngradeCost › Fasciature da Armi, dopo aver salvato solo il nome rune vuote e 0 mo.
- Correttivo CI, HomePage.pacchettoClasse › armatura, CharacterSheetPage.pacchetto › armatura (campo Forza assente), HomePage.pacchettoArchivio › talento (20 contro 9999), tabelleMano.audit › materiali offerti (nessuna runa a pagamento). Con prezzo alterato provvisoriamente in runePrice da 35 a 36 l'audit ha dato rosso su «arma, grado 1», 36 contro 35. Modifica di prova rimossa.
- CustomEditors.dom › limite Forza (30, etichetta generica) e limite ripetizioni (9999, nessun max), IT ed EN. prepareStoredCharacter.inventory › riattiva spectral-dagger / ZbK0WZRDjm1sfOKD (impugnato anche con spadone o spada e oggetto), concessione recuperata (quantità assente la prima volta).
- prepareStoredCharacter.inventory › il bonus manuale (slug e ID marcati, poi rimossi), Sapienze EN e IT (solo Labor), Sapienza propria (vecchio valore precompilato, poi perso o salito a maestro), Returned (casella visibile e Boneyard persa). Al primo giro la creazione a mano senza ricalcolo evidenziava anche differenze alla seconda apertura. Ripetuto su schede calcolate prima del salvataggio per isolare il difetto.
- RuneDowngradeCost.test.tsx › Fasciature abbassate (35/935 contro 0/900), armatura abbassata (900 contro 0), scudo abbassato (825 contro 0). prepareStoredCharacter.inventory.test.ts › Fasciature (35 contro 0 senza runa, sia comprate che gratuite), difesa senza voce né definizione (zaino vuoto per entrambi).
- prepareStoredCharacter.inventory.test.ts › livello letto da disco e copia remota (99, −3, 2,5), corregge solo quantità negative (−4), una borsa in uno spazio extradimensionale (1 invece di 4, anche tramite sacco). Il sacco del test è poi stato limitato a un pezzo anziché al lotto da cinque.

## Comandi eseguiti
Per il link, un processo alla volta con `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=1`. Prima del fix, `src/utils/prepareStoredCharacter.inventory.test.ts -t 'link:'` ha dato due rossi. Dopo il fix, con `--silent`, 87 prove verdi in 57,16 s nei file di `src/utils` dedicati a shareLink (38), shareLinkShort (11), prepareStoredCharacter.inventory (37) e prepareStoredCharacter.stability (1). Inclusi i formati precedenti, le riaperture e il secondo link. `node node_modules/eslint/bin/eslint.js src/utils/shareLink.ts src/utils/prepareStoredCharacter.inventory.test.ts` verde.

Per questo seguito il brief limita le verifiche ai quattro file e a ESLint. Nessun browser, check:delegato, test:guardie, importCycles, bugRegistryAreas, controllo tipi, suite completa o build. Seguono i controlli dei lotti precedenti.

Chiusura verde su 29 file con `npm.cmd run check:delegato -- --base HEAD --no-tsc --allow …` senza audit, 15 file di test vicini verdi e qaFixtures verde. `fork.cjs` nello scratchpad imposta un solo fork e disattiva la cache anche per i processi Vitest avviati dallo script. Nessuna modifica agli script del repo.

TypeScript 5.6.3 tramite `tipi.cjs` nello scratchpad, configurazione e sorgenti del progetto, diagnostica sintattica e semantica sui 26 file TS/TSX del diff, zero errori. Una prima sonda con le sole dipendenze dirette non riconosceva replaceAll nel test preesistente CustomEditors.dom. ESLint sui 26 file, zero errori, un avviso preesistente su weapon nelle dipendenze di useMemo in WeaponOptionsModal. `git diff --check` pulito.

Verificati anche characterExport, characterStorage e bugRegistryAreas. I 26 casi di prepareStoredCharacter.inventory comprendono la lettura del file JSON con FileReader simulato, la scrittura immediata del personaggio ricalcolato e il confronto di tutti i campi JSON alle riaperture. Il controllo finale comprende questa versione delle prove.

L2.9–11, 176 verdi in 7 file inclusi CustomEditors.dom, grantedItems, customGear, customPack e importCycles. qaFixtures, prepareStoredCharacter.stability, grantedFeatLevels.audit in un solo processo, 3684 verdi e 32 salti di qaFixtures, 163 s. Nessuna fixture del repo è cambiata.

L2.7–8 e 12, 413 verdi in 10 file inclusi rimozioneConcessi e importCycles.

L2.4–6, RuneDowngradeCost, prepareStoredCharacter.inventory, sellItems, sellItemsConfigured, baseRunes, defenseEquip, 130 verdi dopo 7 rossi.

Vitest con --no-cache, minForks=maxForks=1. prepareStoredCharacter.inventory + containerBulk + encumbrance, 43 verdi dopo 6 rossi e un controllo valido.

## Checklist
1. Sì, riproduzioni prima della correzione sopra. Controlli di conservazione aggiunti anche dopo.
2. Sì, etichetta in IT ed EN verificata nel DOM.
3. Sì, nessun nuovo nome di catalogo mostrato. Senza nome disponibile resta l'ID salvato.
4. Sì, Robustezza e Pugnale con slug e ID, concessioni di origine risolte dal catalogo.
5. Sì, passaggio 2 → 1 → 2 e 5 → 1 → 5.
6. Non applicabile, nessuna nuova riga situazionale.
7. Sì, prezzi e Volume derivati non vengono scritti.
8. Sì, stessi editor a 1440 e 375, vedi misure.
9. Sì, un solo addestramento anche da più fonti, ripristino incluso senza doppia spesa.
10. Sì, comandi e limiti di copertura riportati.
11. Sì per le regole applicate. Le soglie dell'editor e il ripristino gratuito sono decisioni applicative.
12. Sì, il giro di critica ha trovato la quantità inizializzata tardi e la lettura intermedia dell'import. Il parser completa le liste di incantesimi facoltative prima del ricalcolo. Confronto di tutti i campi JSON allo stesso punto del ciclo.
13. Sì, casi di catalogo e relative prove indicati sopra.
14. Mirati per area. Nessuna PR prevista, controlli completi riservati alla CI.
15. Sì per i percorsi indicati nei lettori. Cloud simulato a livello della copia.
16. Sì, più copie delle borse, talenti personali, Sapienze duplicate e alias.

## Misure nel browser
Sessione finta su 5194 con richieste esterne bloccate. 16 schermate prima e dopo in `SP/qa-codex/seguiti-l2/shots`, sonda `editor.mjs` e log nella cartella superiore. Nessuna modifica CSS. A 1440 px ciascun campo misura 201 × 44 px, a 375 px misura 301 × 44 px. Nessuna eccedenza orizzontale né nei campi né nella pagina in IT ed EN. Prima si potevano inserire 30 e 9999. Dopo, il campo del modificatore si ferma a 7 e quello delle ripetizioni a 20. In console compare un caricamento fallito con le richieste esterne bloccate e un avviso sul meta tag Apple già prima della modifica. Gli altri percorsi sotto sono ricette per il coordinatore, verificati tramite test.

## Da ricontrollare nel browser
- L2.7, link, ricetta non eseguita. In sessione finta senza login, Menu → Importa JSON → `SP/qa-codex/seguiti-l2/bonus.json` (QA L2 bonus, livello 5). Aprire la scheda prima di creare Keeper. Da Pacchetto personalizzato → Background → Nuovo creare Keeper con Robustezza. In Creazione scegliere Keeper, poi Menu → Condividi link. Aprire il link nello stesso profilo e scegliere «Importa come copia». Sulla copia passare ad Accolito in Creazione e ricaricare. In Talenti deve restare una sola Robustezza di livello 1, anche tornando a Keeper.

Usare una sessione finta su 5194. Base A-guerriero-rune-incorporate-L5.json, salvo indicazioni diverse. Ingressi già pronti in SP/qa-codex/seguiti-l2, derivati dalla base per le prove di importazione. Caricarli da Menu → Importa JSON.
- L2.1–2.2 livello-99.json, livello--3.json, livello-2.5.json. L2.4–5 acquisto.json, 35 mo iniziali. L2.6 difesa.json. L2.7 bonus.json. L2.12 archeologo.json per la riapertura con Azlanti.
- L2.9 Home → Pacchetto personalizzato → Armatura personalizzata. Modificatore di Forza, scrivere 30 e spostare il fuoco, deve restare 7. In EN Strength modifier.
- L2.10 Stesso pacchetto → Talenti → Nuovo. Volte selezionabile, scrivere 9999 e spostare il fuoco, atteso 20. Scrivere 0, resta 0. In EN Times selectable.
- L2.11 pugnale.json, Armi → impugnare Pugnale Spettrale. Scendere a 1, aggiungere e impugnare Greatsword, risalire a 2. Un solo pugnale, non impugnato, spadone ancora in due mani. Ripetendo da capo con Longsword in una mano, anche il pugnale torna impugnato.
- L2.1–2.2 Menu → Importa JSON. Per gli ingressi non producibili dalla UI usare copie di prova con livelli 99, -3, 2.5 e quantità -4 sulla prima voce, poi aprire e ricaricare due volte. Attesi livelli 20, 1, 2 e quantità 1. Con la fixture originale livello 5 e quantità intatte.
- L2.3 In EN, Gear → aggiungere gratis due Spacious Pouch (Type I) e una Ladder (10-foot). Riporre la scala nella seconda, la seconda nella prima. Attesi 4/25 nella prima, 3/25 nella seconda. Estrarre la seconda, attesi 0/25 e 3/25.
- L2.4–5 In EN, Gear → aggiungere gratis Handwraps of Mighty Blows. Weapons → opzioni delle Fasciature → togliere +1 e salvare gratis. Valore 0, invendibili. Riaprire, scegliere +2 (900 gp) poi +1 (0 gp), salvare gratis e vendere al 50%. Da 35 mo a 52 mo 5 ma. Ripetere da capo acquistando a 35 mo, saldo finale 17 mo 5 ma. Nessuno sconto percentuale nei tre modali.
- L2.6 Importare copia di prova con equippedArmor = custom:perduta e senza la relativa voce in equipment. Difesa → togliere armatura → Zaino. Una sola custom:perduta anche dopo ricarica. Reimportare la definizione con lo stesso ID, indossarla e toglierla di nuovo. Deve restare una copia.
- L2.7 Importare la base con un bonus libero Robustezza di livello 1, senza concedente. Pacchetto personalizzato → Background → Nuovo → Keeper, talento Robustezza. Selezionare Keeper, poi Accolito, scendere al livello 1, tornare al 5 e riprendere Keeper. Sempre una sola Robustezza attiva.
- L2.8 Nello stesso editor aggiungere a Keeper «Lore: Mining, Sapienza: Architettura» e nel campo Sapienza «Labor Lore». Creare una classe Pilot con abilità «Sailing Lore, Sapienza (Architettura)». Con entrambe selezionate, in EN leggere Architecture, Labor, Mining e Sailing Lore una volta ciascuna, trained. Ricaricare due volte.
- L2.12 Creazione → livello 1 → Archaeologist. Additional Lore vuota. Inserire Architecture, deve restare da scegliere. Inserire Azlanti, chiudere e riaprire. Architecture e Azlanti trained, al 7° solo Azlanti master. Ripetere con le altre sei materie della lista. Con Returned nessuna casella, solo Boneyard, expert al 3°.

## Non verificato
Nessun login o Firebase reale, nessun deploy. Suite completa, build e tsc -b completo riservati alla CI. Nessuna PR prevista dal brief, quindi test:guardie non eseguito.

## Decisioni richieste
Nessuna. Il coordinatore può rimuovere le voci chiuse da seguiti-in-attesa e procedere con S2.7.

## Candidato strumento
Verificare automaticamente la distinzione tra Sapienza del background e quella del talento sul personaggio ricalcolato a livello 7. Un controllo della sola presenza non scopre la promozione della Sapienza sbagliata.
