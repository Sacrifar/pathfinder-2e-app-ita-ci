# U4a · Zaino e definizioni mancanti

## Esito

Ramo `claude/codex-u4a`, base `4c40eef9d`, senza commit, push o PR. B1052–B1054 corretti. Nei quattro gruppi di regressione, contando una volta ogni file, **6.739 prove superate in 176 file**, 32 saltate da `qaFixtures`.

## File e comportamento

- B1052 e B1053. `characterUpdate.ts` usa la stessa migrazione di `types/character.ts` anche sulla copia completa che conserva i numeri salvati. Apertura e primo salvataggio dopo l’adozione fissano insieme copie, riferimenti, registro delle concessioni e vendita. `equipmentInstance.ts` mantiene gli id deterministici. Nessuna scrittura alla sola adozione.
- `containerCopies.ts` e `sellItems.ts` sommano le quantità ripetute e recuperano le righe sulle copie della stessa pila. Quote e id della transazione restano quelli concordati.
- B1054. `equippedDefense.ts` distingue la copia fisica dell’armatura dalle sue regole attive. `inventoryData.ts`, `defenseEquip.ts` e `sellItems.ts` seguono la prima anche quando il pacchetto manca. `GearPanel.tsx` passa dallo stesso percorso di rimozione per − e X. Tolta esplicitamente la copia senza definizione, la casella si libera senza equipaggiare altre copie. Resta il comportamento precedente per gli oggetti definiti. `encumbrance.ts` conta il Volume salvato nella capienza usata senza riattivare gli effetti sospesi.

Altri lettori controllati: `CharacterSheetPage`, `prepareStoredCharacter`, `characterStorage`, `firebaseSync`, `GearSellSection`, `sessionSale`, `sessionGiftDelivery`, `sessionGift`, `DefensePanel`, `grantedItems`, `grantedItemsActive`, `characterRecalculator`, `recalcDefenses`, `pf2e-math` e `printSheet`. Aggiornati `MAPPA-APP.md` e `BUG-REGISTRO.md`.

## Test visti rossi prima del fix

- `CharacterSheetPage.incastriZaino.dom` › B1052, vendita della prima, prima e terza, tutte e tre, doppione già su disco e quattro sequenze con due finestre. Con la conferma persa rimaneva la prima copia con la Corda. Aggiornata l’attesa del test sui tre Sacchi secondo il brief. Ora anche senza definizione sono cinque voci su disco, comprese Corda e Torcia.
- `containerCopies` › B1052 somma righe ripetute. Della pila da cinque restavano tre pezzi invece di due.
- `CharacterSheetPage.incastriZaino.dom` › B1053 modifica fra apertura e Riprova. Dopo aver dato alla vendita di prova un id valido per Firestore finto, riprodotti quattro Zaini invece di due.
- `CharacterSheetPage.incastriZaino.dom` › B1054. Armatura trascinata o spostata col selettore ancora in Difesa, «Togli» lasciava il vecchio segno di Indossato e la vendita lasciava la casella occupata. Lo scudo si spostava ma il Baule indicava 0/8. − e X lasciavano la casella occupata per entrambi. Già corretti «Togli» e vendita dello scudo. La verifica della casella vuota accetta anche la stringa vuota di `createEmptyCharacter`. Nella vendita si riprende un prezzo concordato prima della perdita della definizione.
- Giro di critica. In `containerCopies` con prima e seconda già scelte su una pila ancora intera veniva rimossa la terza. Ora la chiave di una copia singola prevale. I due casi di X del contenitore usano una voce precedente ancora marcata come contenitore.
- Secondo giro. `CharacterSheetPage.incastriZaino.dom` › B1053 una vendita adottata si fissa al primo dono. Il dono nuovo era verde. La riconsegna lasciava una sola voce da cinque pezzi. Ora `editedSnapshot` restituisce la copia normalizzata anche se la coda gli passa l’originale. Verificati 37/40 PF e nessun doppio accredito. In `containerCopies` › B1052 un doppione con suffisso di collisione restava la copia originale. La divisione ora registra tutte le chiavi effettivamente assegnate alla pila.

## Comandi eseguiti

Vitest con `node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, in serie e con limite per comando. Prima i rossi, poi 26 prove verdi per le vendite e 123 verdi su 8 file in 125 s, comprese le 29 della scheda e 9 di `importCycles` a baseline invariata. I gruppi si sovrappongono.

- Primo gruppo dei report, 35 file e 631 verdi in 235 s. Scheda con `archivi` e `stirpeZaino`, vendite divise anche senza rete e tra schede, doni, coda, Tesoro, Firebase, sessione GM, archivio, adozione, Risucchiato, istanze, stabilità sulle fixture con e senza id, listino, azioni, stampa e registro bug.
- Secondo gruppo, 120 file in 252 s, 5.585 verdi e 32 saltate nelle fixture. Compresi `CharacterSheetPage.incastriZaino.dom` (31), `containerCopies` (13), `importCycles` (9), editor, pacchetti, opzioni, acquisti, scudi, armature, pannelli, ingombro, talenti, PF, archivio dell’account, stampa, migrazione, avvio, scansioni delle scritture e delle letture dei talenti, dizionari e fixture QA. Le sequenze usano fast-check con semi da 1052 a 1055, due radici React, la stessa memoria locale, conferma persa dopo la scrittura, modifiche alle quantità, doni ripetuti, ricarica e variazioni del pacchetto. Dopo ogni passo si verificano chiavi, quantità, vendita e saldi.
- Terzo gruppo, 27 file in 181 s, 638 verdi. Ripetuti dopo il secondo giro di critica `CharacterSheetPage.archivi.dom`, `GearSellSection.divisa.dom`, `SessionQueue.doni.dom`, doni su schede vecchie, salvataggi e stabilità su tutte le fixture. Inclusi scheda mobile, rune, Colpi, difese e relativi lettori.
- Solo `gmSessionCoinGifts`, `gmItemLibraryCloud` e `gameDataModuleScan` con `--config vitest.isolated.config.ts`, 28 verdi in 28 s. Limiti per i quattro gruppi rispettivamente 540, 660, 420 e 180 s.
- `node node_modules/typescript/bin/tsc -p tsconfig.u4a.local.json --pretty false` sui 12 file TS/TSX modificati, dichiarazioni Vite e dadi 3D, dipendenze e lib ES2022, DOM, DOM.Iterable. Nessun errore. Rimossa la configurazione temporanea. `node node_modules/eslint/bin/eslint.js` sugli stessi 12 file, zero errori e avvisi. Limiti 240 e 180 s. `git diff --check` pulito.

## Checklist

1. Rosso prima del fix — sì, con i controlli supplementari indicati sopra.
2. Testi bilingui — n.a. Nessuna stringa nuova.
3. Nomi inglesi — n.a. Nessun cambio di etichette.
4. Slug e id — n.a. Nessun rilevatore di talenti. Provati catalogo, istanze e id mancanti.
5. Livello — n.a. Nessuna soglia modificata.
6. Situazionali — n.a.
7. Inventario — sì. Si salvano riferimenti, copie, quantità e PF dello scudo. Nessun nuovo bonus salvato.
8. Desktop e mobile — sì per i percorsi comuni. Verificati trascinamento e selettore nella pagina DOM.
9. Doppia applicazione — sì. Riprova dopo scrittura senza risposta, doppia ricezione di doni e riapertura.
10. Riscontro sul codice — verifiche e limiti elencati nel report.
11. Manuali — n.a. Sono difetti di persistenza e identificazione delle copie. Nessuna nuova regola di gioco.
12. Critica — sì, casi descritti sopra.
13. Estensione ad altri oggetti ufficiali — n.a.
14. Area — prove vicine elencate nei comandi.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, più copie, vendite con chiavi ripetute e due pagine React sullo stesso archivio.

## Da ricontrollare nel browser

Nessuna variazione grafica. Flussi verificati in happy-dom con Firestore finto.

## Non verificato

Niente browser reale, sito pubblicato, servizi remoti, certificazione, audit, build, suite completa o `tsc -b`. `test:guardie` non eseguito perché include il banco escluso dal brief. Controlli mirati al posto di `check:delegato` che usa opzioni diverse.

Il recupero di una pila già divisa si basa sulle chiavi generate per le copie. Se un vecchio salvataggio ha perso ogni legame con la pila originale, non si può dedurre quale altro acquisto dello stesso articolo fosse in vendita.

## Decisioni richieste

Nessuna.

## Secondo giro

### Esito

Correzioni B1055–B1061 sul ramo `claude/codex-u4a`, base `70df927ec`. Nessun commit, push o PR. Verifiche sulla scheda in happy-dom con Firestore finto. Resta da misurare la barra a schermo.

### File e comportamento

- B1055 e B1056. La copia salvata conserva i PF completi e una `dormantView` separata per il massimo locale, con la propria memoria di livello. `characterUpdate` applica la differenza visibile del gesto dopo il cambio di massimo e prepara la copia salvata per la pagina. `recalcDefenses` usa la vista solo sul massimo corrispondente e con definizioni ancora mancanti. La migrazione in `types/character` controlla la forma del dato. I temporanei rimangono comuni. Player Core pp. 410 e 443, i temporanei assorbono per primi il danno e Risucchiato abbassa i PF e il massimo una volta, toglierlo rialza il massimo.
- Limite concordato. Dopo un cambio di livello senza la classe o senza un talento che dà PF per livello manca la progressione. Si conserva la differenza nota, senza attribuire una crescita alla parte mancante. Il confronto dei PF completi con classe mancante si ferma prima del cambio di livello. Quello fra pagina e riapertura continua.
- B1057 e B1058. `customTerms` confronta nomi, traduzioni e tratti con la stessa normalizzazione. `customPackLoaded` deduce anche la categoria dei vecchi talenti, `customPack` riconosce i nomi italiani dichiarati, `featOffers` filtra le offerte e `ignoredFeats` verifica la stirpe dopo la scelta. L’omonimia con un tratto ufficiale non concede talenti ufficiali a un’origine personale. Restano separati i tratti aggiuntivi espliciti e le offerte degli archetipi.
- B1059. Al primo nome non risolto a dati pronti, `customTerms` indicizza i tratti del catalogo corrente. La cache segue il cambio dei dati. `customEffects` e `conditionModifiers` confrontano anche le etichette libere alla lettera. `weaponCustomOptions`, `pf2e-math` e `strikeDamageSources` le usano per i filtri di tiro e danno. `strikeData` documenta la separazione dai tratti meccanici. `situationalEffects` e `weaponOptionalModifiers` riservano i dadi condizionali all’arma corrispondente.
- B1060. `levelingSchedule` legge le progressioni della classe personale primaria per generici e stirpe. Un elenco vuoto o assente usa la tabella standard. Lo stesso vale se manca la definizione. La scelta fuori casella resta salvata, visibile e stampabile.
- B1061. `TopBar` mostra il senso e la condizione sotto «Situazionale». La fonte resta disponibile al passaggio del mouse. Nessun cambiamento ai sensi attivi. Stile in `src/styles/desktop.css`.

Altri lettori controllati: `CharacterSheetPage`, `prepareStoredCharacter`, `SessionQueue`, `sessionGiftDelivery`, `sessionSale`, `getSessionCharacterStats`, `featSlotRows`, `levelSections`, `countPendingChoices`, `useLevelChangeNotice`, `useMobilePlan`, `printLevels` e `MobileSheetControls`. La creazione passa dal piano della scheda. Aggiornati `docs/MAPPA-APP.md` e `docs/BUG-REGISTRO.md`.

### Test visti rossi prima del fix

- `CharacterSheetPage.archivi.dom` › B1055, B1056. Prima 23/51 dopo due danni, 23/26 con il malus, 21/26 dopo danno e nota, 30/51 dopo Risucchiato tolto e salita e 28/37 dopo la discesa. Ora rispettivamente 30/51, 16/26, 14/26, 37/51 e 35/37, poi 36/47 dopo cura e risalita. Viste rosse anche le sei sequenze con fast-check, semi 1055 e 1056, con +7, −7 e classe mancante. Doppia esecuzione dei gesti sulla pagina, con e senza pacchetto, verifica della barra e del risultato dei salvataggi contro la riapertura. 50/50 verdi.
- `CharacterSheetPage.trattiPropri.dom` › B1057/B1058. Impossibile scegliere «Prova ancestry0» nei quattro casi Ombra, Kholo, Tripkee e Athamaru. Riprodotte le omissioni anche interrogando il selettore con tutte le classi e stirpi, i nomi EN e IT, i tre nomi precedenti e trenta nomi personali. Nel giro di critica l’avviso segnalava ancora «Custode Blu» e «Figlio della Luna» pur riconoscendone la categoria. Corretto anche l’avviso.
- Stesso file › B1059. Il confronto con tutti i `system.traits.value` del catalogo riportava 52 valori sconosciuti, inclusi i parametri. Sulle carte con vanara, geniekin, azarketi, conrasu, ghoran, vishkanya e «Lama Lunare» mancavano il +2 e il dado di fuoco. Ora sulla Gada il tiro sale da 7 a 9 e compare +1d6. Il tipo si controlla sul titolo dell’icona. In `customEffects.test` aggiornate le due attese che escludevano perfino la corrispondenza letterale richiesta nel brief.
- Stesso file › B1060. Piano e stampa mostravano i livelli standard con Knight e mancava la riga libera di Fleet. Ora al passaggio 8 → 7 → 8 le scelte mancanti delle due categorie passano da 4 a 2 e poi a 4. Già verde il controllo delle classi ufficiali e degli elenchi vuoti o assenti, corretto l’argomento del sanitizzatore nella prova.
- Stesso file › B1061. La barra mostrava «Sensi —». In `CharacterSheetPage.pacchetto.dom` aggiornata la vecchia attesa che escludeva Fiuto da tutto il riquadro. Ora si controllano la riga situazionale con precisione e condizione e la separazione dai sensi attivi.
- Controlli aggiunti dopo i fix e già verdi. `archivi.dom` › B1056 provato il vecchio `dormantLower` anche all’ingresso nella funzione di pubblicazione al tavolo (51/51 nel file). `trattiPropri.dom` › B1059 il filtro libero «agile-5» vale solo per quell’arma e non le concede Agile (19/19 nel file).
- Ultimo controllo B1059 in `customEffects.test`. Ripristinata anche la verifica sul tiro generico. Senza arma arrivavano due spunte «al buio». Ora gli effetti con filtro sono disponibili soltanto per i Colpi, dove si può verificare il tratto.

### Comandi eseguiti

`node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta con limite esterno. I gruppi si sovrappongono.

- PF, archivi, incastri dello zaino e stabilità, 168/168 in 7 file, 184,68 s. Limite 360 s. Compresi `drainedHitPoints`, `characterUpdate`, `customTempHp` e `drainedCustomTempHp`.
- Primo giro di integrazione su tratti, effetti e talenti, 221 verdi e 8 rosse in 17 file. Per il fuoco il nome è nel titolo dell’icona, per Fiuto l’editor aggiunge «preciso». Corrette le due verifiche DOM. Rilancio esteso a editor, pacchetti, origini, piano, stampa, personalizzazioni delle armi e scheda, 564/564 in 51 file, 115,83 s. Limiti 420 e 480 s.
- Archivi, scheda, editor e persistenza dopo il controllo dei vecchi pacchetti, 4.212 verdi e 32 saltate da `qaFixtures` in 37 file, 308,59 s. Inclusi `CharacterSheetPage.incastriZaino.dom` (31), `prepareStoredCharacter.stability`, `importCycles`, `startupClosure`, doni, coda, vendite, Firebase finto, archivio, registro bug e dizionari.
- Solo `src/gameDataModuleScan.test.ts` e `src/services/gmSessionCoinGifts.test.ts` con `--config vitest.isolated.config.ts`, 12/12 in 25,31 s. Limite 180 s.
- Selettore dei talenti, piano, scheda mobile, PF, scritture, effetti, opzioni e calcolo dei Colpi, 806 verdi e una rossa in 46 file, 168,49 s. Limite 360 s. Unico rosso sul tiro senza arma descritto sopra.
- Dopo il fix del tiro generico, `customEffects`, `customEffectsLotto1b`, `weaponOptionalModifiers`, `weaponPredicateFilter`, `situationalEffects`, `optionalRollStore`, `armedTickSync`, `SituationalEffectsPanel`, scheda con pacchetto e tratti propri, avvio e cicli. 271/271 in 26 file, 108,55 s. Limite 300 s. Nei cinque gruppi di regressione da 51, 37, 2, 46 e 26 file, contando l’ultimo esito di ciascun file, **5.466 prove superate e 32 saltate in 142 file**.
- `node node_modules/typescript/bin/tsc -p tsconfig.u4a.local.json --pretty false` sui 22 file TS/TSX, dipendenze, dichiarazioni Vite e dadi 3D e lib ES2022, DOM, DOM.Iterable. Corrette le tipizzazioni della prova di progressione e dell’id di classe facoltativo. Rilancio senza errori, rimossa la configurazione temporanea. `node node_modules/eslint/bin/eslint.js` sugli stessi file senza errori o avvisi. Limiti 240 e 180 s. `git diff --check` pulito.
- test:guardie: non eseguito, durata n.a. Include il banco escluso dal brief. Saltato anche `check:delegato` perché usa tre processi, opzioni diverse per la cache e controllo tipi completo. Eseguiti i controlli mirati richiesti.

### Checklist

1. Rosso prima del fix — sì per i sette difetti. Controlli supplementari già verdi indicati sopra.
2. Testi bilingui — sì. Riutilizzate le traduzioni di «Situazionale» e «Fiuto». Provata la barra italiana e verificata la parità dei dizionari.
3. Nomi inglesi — sì. La barra mostra il nome localizzato, le etichette libere mantengono la grafia dell’autore.
4. Slug e id — n.a. Nessun nuovo rilevatore di talenti. Provati i nomi vecchi e attuali e gli id personali.
5. Livello — sì. Discesa, risalita e riapertura con scelte fuori casella conservate.
6. Situazionali — sì. Nessuna voce inerte aggiunta, nessun senso condizionale attivo. Filtri delle spunte verificati sul Colpo.
7. Inventario — sì. Etichette distinte dai tratti meccanici. Nessun nuovo bonus salvato sull’arma.
8. Desktop e mobile — sì per i percorsi comuni. B1061 riguarda la barra desktop. Verifica delle dimensioni ancora da fare.
9. Doppia applicazione — sì. Controllati temporanei, Risucchiato, doni, filtri e riaperture.
10. Riscontro sul codice — sì. Comandi, esiti e limiti indicati nel report.
11. Manuali — sì. Player Core per temporanei e Risucchiato. Nessuna implementazione di una nuova capacità Foundry.
12. Critica — sì. Vecchia memoria di livello, dichiarazioni italiane, «agile-5» e tiro senza arma.
13. Estensione ad altri oggetti ufficiali — n.a. Nessuna eccezione per singolo oggetto.
14. Area — sì. Ripetute prove dei giri precedenti per i percorsi interessati.
15. Lettori — sì. Elencati in «File e comportamento».
16. Collisioni — sì. Omonimia con tratti ufficiali, filtri misti e massimi uguali in storie di livello diverse.

### Misure CSS

Letto `docs/CSS-MAPPA.md`, lista «Prima di toccare un CSS», sì. Regole in `src/styles/desktop.css` accanto a `.physical-stat-optional`, che governa la contrazione delle voci della barra. Il minimo di 250 px a partire da 1440 px vale solo con un senso situazionale. È un valore CSS da verificare a schermo.

| Elemento | 1440 prima | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| `.desktop-topbar` | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| `.character-physical` | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |
| Sensi, `.physical-stat-senses .physical-value` dopo la modifica | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser | non misurato: nessun browser |

### Da ricontrollare nel browser

- A 1440 px, aprire in locale `scripts/qa/fixtures/QFA-01-guerriero-archetipi-spenti-L10.json`. Rinominare il PG «Cavaliere della Grande Torre di Mezzanotte». Dal menu del pacchetto personalizzato creare il talento di classe «Buio», livello 1, tratto fighter, effetto Senso, scent, preciso, condizione «solo di notte». Sceglierlo dal piano al livello 1. Verificare che «Situazionale: Fiuto (preciso) (solo di notte)» sia leggibile senza passare il mouse e che nome, classe e comandi di livello non si sovrappongano. Verificare anche la fonte al passaggio del mouse.
- A 375 px, riaprire lo stesso PG nella scheda mobile. Controllare nel profilo che il senso resti situazionale e non sia duplicato. Nessuna regola CSS mobile modificata.

### Non verificato

Nessun browser, servizio remoto, app pubblicata, suite completa, build, certificazione, audit completo o `tsc -b`. Il tavolo usa la stessa scheda preparata. Verificati i PF in ingresso a `getSessionCharacterStats` e il livello pubblicato in Firestore finto. Il protocollo delle statistiche non trasmette i PF e non è stato modificato. Resta il limite sulla crescita del massimo completo quando manca la progressione, descritto sopra.

### Decisioni richieste

Nessuna.

## Terzo giro

Ramo `claude/codex-u4a`, base `743d032f2`. B1062–B1065 corretti. Nei tre gruppi di regressione, contando l’ultimo esito di ciascun file, **4.967 prove superate in 111 file**, 32 saltate da `qaFixtures`. Nessun commit, push o PR.

### File e comportamento

- B1062. `customEffects` conserva la traduzione della fonte per i dadi extra e i bonus condizionali. Se manca usa il nome inglese dell’autore, anche se coincide con un talento ufficiale. `situationalEffects` fornisce i nomi per la spunta e per il tiro, `buffDisplayName` per la carta attiva. `tickIdentity` confronta l’id della fonte personale anche nelle spunte legate all’arma. Per i privilegi di classe privi di id proprio la spunta usa la posizione nella classe. Le chiavi degli innati restano invariate.
- B1063 e B1064. In `containerCopies.ts` una riga di catalogo segue la prima voce che prima della migrazione era senza istanza. Sulla pila ancora intera si vende dalla fine, anche per un pezzo solo. Se una riga nomina già una figlia della stessa pila, le singole scelte restano esplicite. Sull’inventario già diviso si rispettano le copie scelte.
- Limite accettato. Su un inventario già diviso si riconoscono le sorelle dalla forma dell’id. Con due id che collidono o con id più lunghi di circa 52 caratteri il recupero può scegliere male. L’app non crea id così.
- B1065. In `types/character.ts` la migrazione comune `migrateStoredInventory` comprende anche `migrateBoundWeapons`, le due caselle di Difesa e l’uscita dal contenitore degli oggetti in uso. `characterUpdate.inventorySnapshot` applica anche le sole migrazioni delle scelte relative allo zaino, estratte da `featChoiceMigration`. Restano intatti i valori completi salvati quando manca una definizione.

### Riferimenti alle copie controllati

- Campione ed Esemplare. `championData.blessedArmament.itemId` e `exemplarIkons.weaponItems` passano dal catalogo alla copia impugnata, altrimenti alla prima. Gli id già precisi e le scelte senza corrispondenza restano invariati. `sacrificedArmorId` si confronta invece con il tipo di armatura.
- Taumaturgo. `thaumaturgeImplements` e `thaumaturgeArchetype.selectedImplement` identificano tipi di implemento. Le scelte di preparazione di talismani e pergamene sono di catalogo.
- Inventore. `innovation` è sulla copia. Per l’innovazione armatura, `inventorWeaponChoices.armorBoostWeapon` passa dal vecchio nome all’istanza con la priorità di `inventorWeapon`.
- Difesa. `equippedArmorInstanceId` e `equippedShieldInstanceId` fissano la copia del rispettivo tipo. Barriera di Luce Solida (`temporaryOf`, `hardlight.tempInstanceId`, `previousShield`) e `designatedShield` di Shield Augmentation usano già istanze.
- Zaino. `containerId`, `affixedTo` di cuori e talismani, `grantedItemLedger` e `pendingSale.lines` seguono la migrazione delle voci. `loadedAmmo` usa già due istanze. Rune, usi degli incantesimi, cariche, PF e opzioni sono sulla voce.
- Talenti. Signature Weapon passa dallo slug all’istanza in `choices` e `choiceMap`. Aristocratic Arms ricorda in `designatedWeapons` il tipo associato a ciascuna istanza. La spada del Tengu usa già l’istanza.
- Compagni di classe, animali, famigli, costrutto, eidolon ed evocazioni. I dati propri e le scelte delle creature non legano una copia dello zaino del PG. Le fonti di evocazione da oggetto consumano l’uso sulla voce al momento della scelta.

Altri lettori controllati: `prepareStoredCharacter`, `editedSnapshot`, `sellItems`, `sessionSale`, `sessionGiftDelivery`, `equippedDefense`, `championBlessingSystem`, `exemplarSpark`, `inventorWeapon`, `hardlightBuckler`, `itemRuleChoices`, `summonSources`, `weaponOptionalModifiers`, `armedTickSync`, `OptionalModifierTicks`, `SituationalEffectsPanel`, `ActiveConditions`, `MobileSheetControls`, `optionalRollStore` e `GlobalDiceDisplay`. Aggiornati mappa e registro.

### Test visti rossi prima del fix

- `CharacterSheetPage.trattiPropri.dom` › B1062. Sul Colpo e nel pannello appariva Star Oath per +2 e +1d6 Fuoco. Rinominando la voce si spegnevano entrambe le spunte, senza traccia nel registro. Ora la pagina completa mostra Giuramento Stellare, Star Oath in inglese, Moon Pact senza traduzione e Patto Lunare dopo la modifica. Due nomi sul tiro e nella cronologia, nessuno sul secondo tiro. In `customEffects.test` il privilegio perdeva entrambe le chiavi dopo la rinomina e mancava il nome italiano anche sulla carta attiva.
- `CharacterSheetPage.incastriZaino.dom` › B1063 e B1064. Dopo Riprova e riapertura, Zaini 2 e 3 vuoti e Corda fuori nella prima prova, sparito `altro` e tre Corde nella seconda. Dopo il fix restano gli Zaini 1 e 2 con la Corda nel primo e le due voci da una Corda. Controllati anche accrediti e quote con Firestore finto. Prima ripetizione con B1052 e `containerCopies`, 23/23 in 84,56 s.
- Stesso file › B1065. Quattro prove rosse. Restavano l’id di catalogo per Campione ed Esemplare, Longsword per Inventore, due istanze mancanti in Difesa e lo slug per Signature Weapon. Verifiche direttamente su disco al primo salvataggio e dopo aver impugnato l’altra spada e riaperto la pagina.
- Giro di critica › B1065 con scelte a chiavi numeriche. La nuova chiamata di migrazione sul salvataggio grezzo falliva con `entry.choices is not iterable`. In `designatedItems` la scelta di Signature Weapon passa ora da `normalizeStoredFeatChoices` prima della conversione.

### Comandi eseguiti

Vitest con `node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta con limite esterno. Scheda e app locale montate in happy-dom con Firestore finto.

- 661/661 in 30 file, 268,43 s su 540. Inclusi `incastriZaino`, `stirpeZaino`, `archivi`, `containerCopies`, vendita divisa, offline e tra schede, doni, coda, stabilità di tutte le fixture anche senza id, Difesa, istanze, PF, scelte del piano e armi legate.
- 576/576 in 63 file, 114,14 s su 480. Inclusi `trattiPropri`, `pacchetto`, `pacchettoLivelli`, `customEffects`, spunte, store del tiro, pannello, filtri, carte mobili, `GlobalDiceDisplay`, registro bug, avvio e `importCycles` con baseline invariata.
- Dopo il caso a chiavi numeriche, 3.821 verdi e 32 saltate da `qaFixtures` in 26 file, 153,54 s su 480. Inclusi `incastriZaino` (38), `containerCopies`, stabilità, avvio, cicli, archivio, Firebase finto, letture dei talenti, scritture, scelte, pacchetto, piano e Colpi. Otto file ripetuti tra i gruppi.
- `node node_modules/typescript/bin/tsc -p tsconfig.u4a.local.json --pretty false` sui 12 file TS/TSX modificati, dipendenze, dichiarazioni Vite e dadi 3D, lib ES2022, DOM, DOM.Iterable. Nessun errore. Rimossa la configurazione temporanea. `node node_modules/eslint/bin/eslint.js` sugli stessi 12 file senza errori o avvisi. Limiti 240 e 180 s. `git diff --check` pulito.

### Checklist

1. Rosso prima del fix — sì, inclusa la variante a chiavi numeriche.
2. Testi bilingui — sì, nomi definiti dall’autore e ripiego inglese.
3. Nomi inglesi — sì, verificati il cambio di lingua e il caso omonimo.
4. Slug e id — sì per i formati di salvataggio interessati. Nessun rilevatore nuovo.
5. Livello — n.a. Nessuna soglia modificata.
6. Situazionali — sì, le spunte vengono consumate al tiro. Nessuna riga aggiunta.
7. Inventario — sì, nessun bonus derivato scritto sull’oggetto.
8. Desktop e mobile — sì per i lettori comuni e le carte mobili. Nessun CSS o layout modificato.
9. Doppia applicazione — sì, secondo tiro senza spunte e conferme di vendita ripetute.
10. Riscontro sul codice — sì, file, esiti e limiti indicati.
11. Manuali — n.a. Localizzazione e persistenza, nessuna nuova regola di gioco.
12. Critica — sì, stessa spunta rinominata, omonimo, due copie e scelte a chiavi numeriche.
13. Estensione ad altri oggetti ufficiali — n.a.
14. Area — sì, rieseguiti tutti e sei i file di test modificati nei due giri precedenti e i gruppi indicati.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, controllate le scelte esplicite e la separazione tra acquisti. Resta il limite accettato sugli id delle sorelle.

### Da ricontrollare nel browser

Nessun intervento grafico. Etichette, cambio lingua e cronologia verificati nel DOM dell’app.

### Non verificato

Nessun browser reale, sito pubblicato, servizio remoto, suite completa, build, certificazione, audit completo o `tsc -b`. `test:guardie` non eseguito, durata n.a., perché include il banco escluso dal brief. Controlli mirati al posto di `check:delegato` che usa opzioni diverse e il controllo tipi completo.

### Decisioni richieste

Nessuna.
