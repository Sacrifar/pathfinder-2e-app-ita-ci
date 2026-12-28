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

## Quarto giro

Ramo `claude/codex-u4a`, base `6333a259c`. Corretti B1066–B1070. Contando l’ultimo esito di ciascun file nei tre gruppi di regressione, **5.379 prove superate in 79 file** e 32 saltate da `qaFixtures`. Nessun commit, push o PR.

### File e comportamento

- B1066. `featOffers` e `ignoredFeats` distinguono i nomi di un’eredità personale dai tratti dichiarati. Per i talenti ufficiali contano solo le dichiarazioni che identificano una stirpe o un’eredità ufficiale. Per quelli personali valgono anche il nome in entrambe le lingue e i tratti liberi.
- B1067. `recalcDefenses` tiene la base calcolata sotto il massimo manuale in `hitPoints.calculatedMax`. `characterUpdate` conserva la differenza fra le due basi, ricalcola i PF di entrambe le copie e applica a quella completa il danno o la cura visibile. Le due memorie di livello restano separate anche durante la sostituzione.
- B1068. `characterUpdate` salva nella vista i PF attuali e massimi della copia completa da cui deriva. `types/character` controlla la forma e `recalcDefenses` verifica la corrispondenza prima di usarla.
- B1069. `customPackLoaded` cerca prima le classi e le stirpi personali, in quest’ordine. Restano prioritarie la categoria esplicita e la regola del tratto archetipo.
- B1070. `customEffects` passa in `sourceIt` di sensi e Velocità la traduzione dell’autore o il suo nome inglese. `situationalSource` in `sourceNameLabel` la usa in italiano. Le difese avevano già il nome corretto in `source.nameIt` e i bonus seguono B1062.

Altri lettori controllati: `FeatBrowser`, `originGrants`, `withValidFeats`, `prepareStoredCharacter`, `openStoredSheet`, `editedSnapshot`, `settleHitPoints`, `MobileMaxHP`, `PhoneVitals`, `TopBar`, `MobileProfileStats`, `DefensePanel`, `SituationalEffectsPanel` e `useLocalizedName`. Aggiornati mappa e registro.

### Test visti rossi prima del fix

- `CharacterSheetPage.trattiPropri.dom` › B1066. Nove nomi davano talenti estranei al livello 9. Per Ombra e Shadow comparivano anche i sei talenti da Dance of the Mousedeer a Hefting Shadow. Con Elf restava valido Elven Lore già salvato, con Ombra dichiarato compariva Clever Shadow. Verificati anche i tratti espliciti Elfo e Changeling e la riapertura di un talento personale.
- Stesso file › B1069. Mancava «Prova ancestry0» per Monaco e Guerriero. Dopo la correzione il talento si sceglie, dà 2 PF anche alla riapertura e, in presenza anche della classe personale omonima, si deduce la categoria di classe.
- `CharacterSheetPage.archivi.dom` › B1067. Sulla scheda mobile il massimo 50 dopo 3 danni portava a 37/50 con entrambi i segni. Attesi e ottenuti dopo la correzione 44/50 e 30/50. Togliendo il massimo e subendo 7 danni, 33/47 e 33/33 invece di 40/47 e 26/33. Confronto a ogni passo con la stessa scheda a pacchetto completo.
- Stesso file › B1068. Dopo una scrittura esterna da 35/47 a 25/47 restava 28/40 invece di 25/40. Aggiunto anche il cambio del solo massimo.
- Stesso file › sequenze casuali 1055 e 1056. Aggiunti il massimo manuale, la riapertura e il ritorno al calcolato. Prima sei rosse. Al primo tentativo di correzione restavano due rosse con il seme 1056, una cura da 1 PF persa con +7 e il riposo da 5 PF perso con la classe mancante. Il massimo comune a 50 cancellava la memoria locale.
- `CharacterSheetPage.trattiPropri.dom` › B1070. Nel titolo di Fiuto e Nuoto appariva «Agile», la traduzione del talento ufficiale Fleet, sia con «Patto Stellare» sia senza traduzione dell’autore. Per verificare Nuoto serve una stirpe, l’immunità ha una riga propria e la spunta presenta la condizione con iniziale maiuscola.

### Comandi eseguiti

Vitest con `node node_modules/vitest/vitest.mjs run --silent --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, in serie con limite esterno. Pagina e app in happy-dom, Firestore finto. I gruppi si sovrappongono.

- PF, pagina, inventario e stabilità, limite 480 s. 892 verdi e le due rosse del seme 1056 in 15 file, 181,46 s. Inclusi `incastriZaino` (38), `stirpeZaino` (59), `containerCopies`, `characterUpdate`, `drainedHitPoints`, PF temporanei e modale dei PF.
- Dopo la correzione, 963/963 in 57 file, 172,52 s su 480. Compresi `archivi` (58), `trattiPropri` (34), `pacchetto`, `pacchettoLivelli`, `featActions`, `FeatBrowser`, `featOffers`, origini, concessioni, spunte, scheda mobile, `TopBar`, registro, `importCycles` e `startupClosure`.
- Ultimo giro, 4.366 verdi e 32 saltate da `qaFixtures` in 20 file, 161,51 s su 420. Ripetuti i due file DOM modificati con il cambio di formato tramite `matchMedia`. Controllati anche Profilo · Note, i tratti dichiarati insieme, stabilità su tutte le fixture con e senza id di copia, salvataggi, esportazione, letture dei talenti, scritture, cicli e avvio. Baseline dei cicli invariata.
- `node node_modules/typescript/bin/tsc -p tsconfig.u4a.local.json --pretty false` sui dieci file TS/TSX modificati, dipendenze, dichiarazioni Vite e dadi 3D e lib ES2022, DOM, DOM.Iterable. Nessun errore. Rimossa la configurazione temporanea. `node node_modules/eslint/bin/eslint.js` sugli stessi file senza errori o avvisi. Limiti 240 e 180 s. `git diff --check` pulito.

### Checklist

1. Rosso prima del fix — sì per tutti e cinque. Controlli supplementari dopo il fix sul danno sotto il massimo manuale, sulla variazione del solo massimo e sul profilo mobile.
2. Testi bilingui — sì, cambio lingua e ripiego sul nome dell’autore.
3. Nomi inglesi — sì, Fleet resta Fleet se l’autore non ha fornito la traduzione.
4. Slug e id — sì, id personali, elenco per slug e salvataggio con id Foundry di Elven Lore.
5. Livello — sì, discesa, risalita e riapertura nelle sequenze sui PF.
6. Situazionali — sì, nessuna nuova riga e nessuna attivazione automatica.
7. Inventario — n.a. Nessuna modifica alle voci.
8. Desktop e mobile — sì, comandi dei PF sul telefono, barra desktop e profilo mobile. Nessun CSS o layout toccato.
9. Doppia applicazione — sì, confronto con il pacchetto completo a ogni passo entro il limite della classe mancante.
10. Riscontro sul codice — comandi, esiti e limiti indicati.
11. Manuali — n.a. Persistenza, identificazione delle origini e traduzioni. Nessuna nuova regola di gioco.
12. Critica — sì, cambio di massimo in entrambi i sensi, danni anche durante la sostituzione, pacchetto rimosso a scheda aperta, riapertura e scrittura esterna.
13. Estensione ad altri oggetti ufficiali — n.a.
14. Area — rieseguiti i sei file di prova modificati nei tre giri precedenti e le regressioni indicate.
15. Lettori — sì, elencati sopra.
16. Collisioni — sì, classe e stirpe personali con lo stesso nome, nomi e tratti dichiarati separati, omonimo ufficiale con e senza traduzione personale.

### Da ricontrollare nel browser

Nessuna variazione grafica. Titoli e testi verificabili nel DOM.

### Non verificato

Nessun browser reale, sito pubblicato, servizio remoto, suite completa, build, certificazione, audit completo o `tsc -b`. `test:guardie` non eseguito, durata n.a., perché include il banco escluso dal brief. Verifiche mirate al posto di `check:delegato`, che imposta tre processi e opzioni diverse.

Le viste precedenti senza i PF completi di riferimento vengono ricalcolate. Se una vecchia scheda aveva già il massimo manuale e ha perso la definizione prima di registrare la base automatica, lo scarto originario non è ricostruibile. Resta il limite del secondo giro per le progressioni mancanti dopo un cambio di livello.

### Decisioni richieste

Nessuna.

## Quinto giro

### Esito

B1071 corretto sul ramo `claude/codex-u4a`, base `4452495c7`. **5.346 prove superate in 106 file**, 32 saltate da `qaFixtures`. Conteggio dei due gruppi di regressione, escluse le due prove temporanee. Nessun commit, push o PR.

### File e comportamento

In `ignoredFeats.ts`, per un talento ufficiale già scelto, `getInvalidAncestryFeats` considera il nome dell’eredità personale e tutti i suoi tratti dichiarati, anche generici. Restano i controlli sulla stirpe e sull’adozione. I talenti personali continuano a riconoscere anche il nome italiano. Il selettore usa ancora `heritageFeatTraits`. Aggiornati mappa e registro.

**Cambio di requisito per B1066.** Il coordinatore ha confermato che Elven Lore salvato con l’eredità personale Elf deve restare valido. In `CharacterSheetPage.trattiPropri.dom.test.tsx` cambia questa sola attesa preesistente. Le attese sull’offerta restano intatte e coprono ora anche Elf e Dwarf.

Altri lettori controllati: `featOffers`, `FeatBrowser`, `levelSections`, `FeatsPanel`, `featPlanChoices`, `printLevels`, `characterActions`, `dragonetBreath`, `mindShards`, `situationalEffects`, `getSetAsideFeats` e `characterRecalculator`. Tramite `withValidFeats` anche `boostActions`, `fighterCombatFlexibility`, `grantOwnership`, `intBonusSkills`, `recalcAbilitiesSkills`, `recalcDefenses`, `recalcMovementSenses` e `skillActions`.

### Test visti rossi prima del fix

`CharacterSheetPage.trattiPropri.dom` › B1066 tratti dichiarati, talento salvato e retaggio ufficiale e cinque casi B1071. All’apertura e dopo il passaggio 9 → 8 → 9 e la riapertura, il piano indicava «stirpe diversa». Nimble Elf dava 7,5 m anziché 9 m, Mountain’s Stoutness 107 PF anziché 116. Con Elven Lore e Dwarven Lore, Arcano, Natura, Artigianato e Religione mostravano +0 anziché +11. Clever Shadow era invalido con il tratto dichiarato `shadow`. Il controllo negativo Nimble Elf con Dwarf era già verde e resta inattivo.

### Comandi eseguiti

Vitest con `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, in serie con limite esterno. Scheda vera in happy-dom con Firestore finto.

- Prima della correzione, sei rosse e una verde in 35,17 s su 180. Dopo la correzione, 207/207 in 15 file in 84,79 s su 300, compresi `trattiPropri` (42), `featOffers`, `FeatBrowser`, `importCycles` e `startupClosure`.
- Confronto temporaneo in 30,77 s su 240. Estratta con `git show` la funzione di `b88f3080e` con il suo lettore di eredità, eseguita sullo stesso catalogo della versione corretta. Per ogni eredità ufficiale, con la sua stirpe o Umano per le versatili, confrontati gli id esclusi al livello 20 fra tutti i talenti ufficiali di stirpe. **357 eredità × 1.696 talenti = 605.472 confronti, zero differenze**.
- `node node_modules/typescript/bin/tsc -p tsconfig.u4a.local.json --pretty false` sui due file TS/TSX modificati e dipendenze, dichiarazioni Vite e dadi 3D, lib ES2022, DOM, DOM.Iterable. Nessun errore, limite 240 s.
- Secondo gruppo, 5.139 verdi e 32 saltate da `qaFixtures` in 91 file, 128,27 s su 480. `ignoredFeats` è coperto dai chiamanti, senza file omonimo. Incluse le prove di ricalcolo, azioni, concessioni, piano, pannelli, stampa, letture dei talenti e registro bug.
- Giro di critica temporaneo, verde in 18,33 s su 180. Con slug e id Foundry, Nimble Elf si disattiva rinominando Elf in Dwarf e torna valido adottando Elf o ripristinando il nome. Verificati anche due talenti personali, uno legato al nome italiano e uno a un tratto libero.
- `node node_modules/eslint/bin/eslint.js src/utils/ignoredFeats.ts src/pages/CharacterSheetPage.trattiPropri.dom.test.tsx` senza errori o avvisi, limite 180 s. Rimosse le prove temporanee e la configurazione dei tipi. `git diff --check` pulito.

**Differenza verificata rispetto alla base per le eredità personali.** Con Luna e il solo tratto dichiarato `shadow`, la funzione di `b88f3080e` scarta Clever Shadow perché confronta solo i tratti di stirpe noti, qui `fetchling`. Per questo caso prevale il requisito esplicito del brief sui tratti generici. La scelta salvata è valida, l’offerta resta esclusa.

### Checklist

1. Rosso prima del fix — sì per i cinque casi positivi e l’attesa aggiornata. Controlli negativi e offerta a protezione del comportamento esistente.
2. Testi bilingui — n.a. Nessuna nuova stringa.
3. Nomi inglesi — sì, controllate le righe italiane e le distanze in metri.
4. Slug e id — sì, entrambi per Nimble Elf, apostrofo nel nome di Mountain’s Stoutness.
5. Livello — sì, 9 → 8 → 9 e riapertura senza perdere la scelta.
6. Situazionali — n.a. Nessuna riga aggiunta.
7. Inventario — n.a. Nessuna modifica.
8. Desktop e mobile — logica condivisa, DOM desktop verificato. Nessuna modifica grafica.
9. Doppia applicazione — sì, PF e Velocità esatti anche alla riapertura.
10. Riscontro sul codice — sì, conteggi dei due gruppi separati dalle prove temporanee.
11. Manuali — n.a. Compatibilità dei salvataggi decisa nel brief. Nessuna regola di talento modificata.
12. Critica — sì, rinomina e ripristino, adozione, tratti generici e confronto con la base.
13. Estensione ad altri oggetti — n.a. Nessuna eccezione per singolo talento.
14. Area — sì, selettore, lettori e regressioni indicati sopra.
15. Lettori — sì, elencati in «File e comportamento».
16. Collisioni — sì, eredità omonime, talento personale offerto e ufficiale già salvato.

### Da ricontrollare nel browser

Nessun intervento grafico. Piano, selettore e valori della scheda verificati nel DOM.

### Non verificato

Nessun browser reale, sito pubblicato, servizio remoto, suite completa, build, certificazione, audit completo o `tsc -b`. `test:guardie` non eseguito, durata n.a., perché include il banco escluso dal brief. Controlli mirati al posto di `check:delegato`, che imposta tre processi e opzioni diverse.

### Decisioni richieste

Nessuna.

## Sesto giro

### Esito

B1072 corretto sul ramo `claude/codex-u4a` a partire da `57c6b6f71`. Nessun commit, push o PR.

### File e comportamento

In `src/utils/ignoredFeats.ts`, quando l’eredità è personale, `getInvalidAncestryFeats` considera il nome della stirpe anche se è personale. La verifica riguarda i talenti ufficiali già salvati. Il selettore conserva il filtro sulle omonimie. Aggiunti due casi alla tabella B1071 in `src/pages/CharacterSheetPage.trattiPropri.dom.test.tsx` e la voce B1072 in `docs/BUG-REGISTRO.md`.

Altri lettori controllati: `getSlotFeats` e `FeatBrowser` per l’offerta, `levelSections` e `FeatsPanel` per l’avviso, `getSetAsideFeats`, `characterRecalculator`, `withValidFeats`, `recalcMovementSenses` e `recalcDefenses` per i numeri, `featPlanChoices`, `characterActions` e `printLevels` per le altre viste.

### Test visti rossi prima del fix

`CharacterSheetPage.trattiPropri.dom` › B1071/B1072 Luna con `nimble-elf` e `mountain's-stoutness` già salvati al 9° livello. Scheda vera in happy-dom con Firestore finto, stirpe personale Elf o Dwarf, eredità personale Luna senza tratti. Prima della correzione entrambi i casi fallivano all’apertura e alla riapertura dopo 9 → 8 → 9. Il piano segnalava «stirpe diversa». Elf mostrava 7,5 m anziché 9 m e Dwarf 107 PF anziché 116. Durata 36,14 s su 180.

### Comandi eseguiti

Vitest in serie con `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` e limite esterno per comando.

- Dopo il fix, **3.841 test superati in 22 file** in 104,63 s su 360. Le 32 prove saltate sono in `qaFixtures`. Conteggio dell’ultimo giro, senza sommare quello preliminare. Tutte verdi le 44 prove di `trattiPropri`, incluse le due nuove. Eseguiti anche `featOffers`, `FeatBrowser`, `importCycles`, `ancestryBackgroundEffects`, `lottoF3Small` e `bugRegistryAreas`. Per `ignoredFeats`, privo di file di test omonimo, inclusi i chiamanti diretti in `trattiPropri`, `AwakenedAnimalAncestry`, `concessioniResidui`, `formLock` e `printActions`.

- `node node_modules/typescript/bin/tsc -p tsconfig.u4a.local.json --pretty false` sui due file TS/TSX modificati e dipendenze, dichiarazioni Vite e dadi 3D, lib ES2022, DOM, DOM.Iterable. Nessun errore, limite 240 s. Rimossa la configurazione temporanea.
- `node node_modules/eslint/bin/eslint.js src/utils/ignoredFeats.ts src/pages/CharacterSheetPage.trattiPropri.dom.test.tsx` senza errori o avvisi, limite 180 s. `git diff --check` pulito.

### Confronto tra versioni

Prova temporanea in 62,38 s su 500. Estratti con `git show` i moduli `featOffers` e `ignoredFeats` di `b88f3080e` e `57c6b6f71`. Eseguiti con le rispettive funzioni di lettura dell’eredità sullo stesso catalogo del ramo. Al livello 20, per ogni configurazione, `getSlotFeats` ha ricevuto i 1.696 talenti ufficiali di stirpe. Ho confrontato gli id offerti in ordine con `57c6b6f71`. Ho poi passato a `getInvalidAncestryFeats` le voci offerte da `b88f3080e`, escludendo dal conteggio quelle già invalide lì.

Tutte le 12 combinazioni di stirpe ufficiale o personale, eredità assente, ufficiale o personale, con e senza Adopted Ancestry. Incluse 54 stirpi e 357 eredità ufficiali, abbinando quelle specifiche alla stirpe corrispondente e provando le versatili con ogni stirpe. Per entrambe le origini personali ho usato Elf, Dwarf, Shadow, Fire, Luna, Ombra ed Elfo senza tratti. Aggiunta un’eredità personale con i tratti `elf`, `shadow` e `changeling`. Adozione assente, Elf per slug o Dwarf per id.

**6.009 configurazioni, zero differenze nell’offerta.** Su 430.120 scelte offerte e valide nella base (1.656 talenti distinti), `57c6b6f71` ne invalidava 1.443. Dopo il fix sono valide tutte e 430.120. Rimossi i moduli temporanei.

### Checklist

1. Rosso prima del fix — sì, entrambi i nuovi casi.
2. Testi bilingui — n.a. Nessuna stringa nuova.
3. Nomi inglesi — sì, controllati avviso italiano e distanza in metri.
4. Slug e id — sì, apertura da id Foundry e verifica della scelta dopo la migrazione, incluso l’apostrofo in `mountain's-stoutness`.
5. Livello — sì, al livello 8 la scheda mostra 7,5 m e 96 PF in entrambi i casi. Al 9° tornano i bonus.
6. Situazionali — n.a. Nessuna voce aggiunta.
7. Inventario — n.a. Nessuna modifica.
8. Desktop e mobile — logica condivisa, DOM desktop verificato.
9. Doppia applicazione — sì, valori esatti anche alla riapertura.
10. Riscontro sul codice — sì, conteggi distinti per regressioni e confronto temporaneo.
11. Manuali — n.a. Requisito di compatibilità dei salvataggi, nessuna modifica alle regole dei talenti.
12. Critica — sì, controllo negativo Dwarf con Nimble Elf e confronto fra versioni.
13. Estensione ad altri oggetti — n.a. Nessuna eccezione per talento.
14. Area — sì, gruppi e lettori diretti indicati sopra.
15. Lettori — sì, indicati in «File e comportamento».
16. Collisioni — sì, nomi personali omonimi di stirpi e tratti generici.

### Da ricontrollare nel browser

Nessuna modifica grafica. Avviso e valori controllati sulla scheda nel DOM.

### Non verificato

Nessun browser reale, sito pubblicato, servizio remoto, suite completa, build, certificazione, audit o `tsc -b`. `test:guardie` non eseguito, durata n.a., perché include controlli fuori dal perimetro del brief. Eseguiti i controlli mirati singolarmente perché `check:delegato` usa fino a tre processi e non passa `--no-cache`.

### Decisioni richieste

Nessuna.

### Candidato strumento

B1071 e B1072 hanno la stessa causa. Un confronto automatico fra le scelte offerte e valide della versione precedente e quelle ancora valide dopo una modifica ai filtri rileverebbe entrambi i casi.
