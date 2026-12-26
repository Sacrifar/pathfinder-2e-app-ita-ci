# Stirpe riconfermata e contenitori

## Esito

Corretti B1008–B1011 nel ramo `claude/codex-z4b`, senza commit, push o PR. Aggiornati registro e mappa.

## File e comportamento

- **B1008**. In `CharacterSheetPage` la riconferma chiude la finestra senza salvare. Anche `applyAncestrySelection` mantiene le scelte. Un cambio effettivo le azzera come prima. In `featurePlanChoices` confermare la stessa scuola da mago conserva l’elemento, anche se la scuola proviene dal vecchio campo. Seconda classe e sua specializzazione, divinità e lignaggio già mantengono le scelte.
- **B1009**. `pf2e-loader` riconosce i tre oggetti con capienza positiva e `stowing: false`. In `types/character`, `migrateCharacter` recupera dal catalogo flag e capienza mantenendo le istanze, i legami e gli oggetti personalizzati. Con i dati ancora da caricare il recupero avviene all’apertura della scheda.
- **B1010**. `encumbrance` legge il volume della posizione dal catalogo, senza salvarlo. Player Core pp. 268–269, 287 e 290. Con Forza +0, 5 e 9 L più uno Zaino portato fanno 6, quindi Ingombrato. Indossandolo il totale scende a 5 e 9 L e la Velocità dell’Umano torna da 4,5 a 7,5 m. La riga in Pronto e la sezione Riposto sono due viste della stessa istanza (B295). Come prima, lo Zaino indossato sconta fino a 2 del contenuto. Per gli spazi extradimensionali vale il tratto, anche sotto 10 di riduzione (Pathfinder's Pouch e Retrieval Belt base e Greater).
- **B1011**. In `GearPanel`, `it.ts` e `en.ts` domanda distinta per contenitore vuoto, singolare e plurale. Annullando resta tutto com’è, confermando i figli tornano nell’inventario. Controllati anche EquipmentBrowser, GearSellSection, CarryPositionSelect e CustomItemModal. Gli altri avvisi passano già dai dizionari.

Altri lettori controllati: piano e modali condivisi fra desktop e telefono, `selectHeritage`, `prepareStoredCharacter`, `characterExport`, acquisto e fabbricazione, concessioni, tesoro, vendita, `inventoryData`, capienza, dettaglio, `getBulkStatus`, `recalculateSpeed`, stampa e blocco di statistiche.

### Capienza con stowing falso

| Oggetto | Riscontro nella description JSON | Esito |
|---|---|---|
| Sack | «up to 8 Bulk worth of items» | 8 senza riduzione. Il limite di 2 riguarda la possibilità di indossarlo, non la capienza. |
| Misdirecting Haversack | «up to 1 Bulk worth of items» | 1 senza riduzione. L’illusione riguarda i documenti. |
| Pathfinder's Pouch | «a small extradimensional space that holds up to 1 Bulk of items» | 1 con riduzione 1 per lo spazio extradimensionale. Nessuna seconda capienza inventata per la tasca ordinaria. |

### Oggetti con heldOrStowed

47 voci, inclusa Bandolier in `custom-items`. Il confronto usa `bulk.value` da indossato e `bulk.heldOrStowed` da portato o riposto. Prova di ogni voce in `containerBulk.test.ts`. Per gli oggetti in cui la descrizione non indica il volume alternativo, il dato è nel campo strutturato.

| Indossato → portato | Oggetti |
|---|---|
| 0 → L | Backpack («its Bulk is light instead of negligible»), Gunner's Bandolier, Immaculate Holsters, Knapsack of Halflingkind e Greater, Lucky Draw Bandolier e Greater, Misdirecting Haversack, Mother Maw, Pathfinder's Pouch, Planar Tunnel, Sleeves of Storage (Greater) |
| 0 → 1 | Smuggler's Sack (tipi I, II, III, IV e V), Sturdy Satchel |
| L → 1 | Saddlebags («1 Bulk instead of light Bulk»). La riduzione riguarda la cavalcatura. |
| 0 → 0 | Chair Storage, Extradimensional Stash, Horn of Plenty, Retrieval Belt, Retrieval Belt (Greater), Retrieval Belt (Major), Voyager's Pack |
| L → L | Bandolier, Oilskin Pouch, Sack, Sleeves of Storage, Thousand-Blade Thesis |
| 1 → 1 | Alchemist's Haversack, Bag of Devouring (I, II, III), Bag of Weasels, Box of Unspoiling (I, II, III, IV), Red Hand's Satchel, Spacious Pouch (I, II, III, IV) |
| 2 → 2 | Bomber's Saddle, Chest |

## Test visti rossi prima del fix

- `CharacterSheetPage.stirpeZaino.dom.test.tsx` su computer e telefono, 16 rossi. Riconferma Umano e Scuola Elementale, acquisto del Sacco, riapertura con Corda o importazione, volume dello Zaino e conferme italiane per 0, 1, 2 oggetti.
- `containerBulk.test.ts`, 8 rossi. Tre vecchi contenitori con più copie, capienza positiva, catalogo, soglia d’ingombro, Zaino dentro Zaino, Bisacce e tasca extradimensionale. Le verifiche inglesi sono state aggiunte dopo la traduzione.
- Giro di critica. Due torce in una sola pila davano il singolare sul telefono. Visto rosso, ora la domanda somma le quantità e la prova controlla che restino intatte.

## Comandi eseguiti

`npm run generate:pf2e-data` invariato. Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` su 38 file, 4.462 prove superate e 32 escluse nelle fixture QA in 281 s. Incluse 19 prove sulla scheda vera in happy-dom con Firestore finto. `tsc -p` mirato agli 11 file TS/TSX e dipendenze (ES2022, DOM, DOM.Iterable) verde. ESLint sugli stessi file senza errori, tre avvisi preesistenti per `any` nel caricatore. `git diff --check` pulito.

## Checklist

1. Rosso prima della correzione, sì per tutti i difetti.
2. IT ed EN, sì per tutte e tre le domande.
3. Testi italiani, sì nella scheda.
4. Identificatori, sì per gli ID Foundry del catalogo. Nessun registro a slug.
5. Livello, non pertinente.
6. Pannello situazionale, non pertinente.
7. Volume calcolato, sì senza scrivere il valore di trasporto.
8. Desktop e telefono, sì nei due layout in happy-dom.
9. Doppia applicazione, sì con Zaino dentro Zaino e munizioni.
10. Report, sì con conteggio sul catalogo.
11. Manuale e JSON, sì per capienza, trasporto e soglie.
12. Critica, sì con riapertura, cambio reale, copie e pile.
13. Estensione, sì con i 47 oggetti elencati e provati.
14. Area, sì con i test mirati.
15. Lettori, sì come sopra.
16. Collisioni, sì con copie distinte e seconda migrazione.

## Non verificato

Nessun browser fisico, app pubblicata, servizio reale, suite completa, build o CI. `test:guardie` non eseguito (nessuna PR, controlli mirati richiesti). `check:delegato` usa tre fork e la cache, quindi controlli mirati separati. Non simulati i gesti al tavolo, i due scomparti della tasca o la gestione della cavalcatura.

## Decisioni richieste

Nessuna.

## Secondo giro

### B1012 · Una copia per contenitore

In `containerCopies.ts` e `migrateCharacter` le pile da 2 a 50 diventano voci singole. L’istanza di partenza conserva contenuto, scelte, personalizzazioni e concessione. Le altre mantengono definizione e prezzo, anche per gli oggetti personalizzati. Una quantità nulla o illeggibile conserva una voce. Oltre 50 resta una pila. I nuovi identificatori sono deterministici, con controllo delle collisioni. I riferimenti di catalogo vengono legati prima della divisione. La vendita in sospeso conserva ricavo e ricevuta. Per una vecchia vendita parziale escono prima le copie vuote.

Acquisto di catalogo, kit (voce singola, senza espansione del kit in questa app), ritiro dalla fabbricazione e concessione creano già voci singole. Importazione, link e duplicazione passano dalla migrazione. L’acquisto personalizzato di contenitori addebita il prezzo unitario per il numero richiesto. Una modifica dal dettaglio divide la voce. Dal Tesoro e dalla libreria GM viaggia un solo dono, separato alla ricezione. La X mostra il numero di copie per le pile e libera il contenuto solo dopo conferma. Vendita a prezzo intero o dimezzato sul numero effettivo (Player Core p. 267, Prezzo).

Altri lettori controllati: `GearSellSection`, `sessionSale`, `sessionGiftDelivery`, `GMTreasurePanel`, `GMItemLibrary`, `characterStorage`, `firebaseSync`, `prepareStoredCharacter`, `CharacterListPage`, `shareLink`, `characterExport`, `syncGrantedItems`, `getInventoryEntryOptions`, `printInventory` e `statBlock`. Capienze e frasi delle descrizioni come al primo giro. La soglia di 50 e la separazione sono decisioni del brief.

### B1013 · Investire ed equipaggiare dal Baule

L’investimento dalla riga e quello dal dettaglio incantesimi passano entrambi da `toggleItemInvestment`, compreso il controllo del limite. Il selettore Indossati, l’impugnatura delle armi e il recupero delle armi concesse toglievano già il legame al contenitore. Ora lo fanno anche armatura e scudo da Difesa, compreso lo scambio. Se dal selettore si rimette quella copia nel Baule, si libera il posto in Difesa e lo scudo conserva i PF. La migrazione ripara le posizioni incompatibili. Su un dato vecchio anche prima della migrazione, il contenuto, il Volume e la stampa danno precedenza a indossato o investito.

Player Core p. 267 distingue oggetti in mano, indossati e riposti. GM Core p. 219 lega l’investimento al momento in cui si indossa l’oggetto. Riscontro sullo Zaino e sulla tasca nella tabella del primo giro. Gate Attenuator, «typically worn near the body's core», usato per provare il secondo comando Investi. Nessun cambiamento alle regole dei suoi incantesimi.

Altri lettori controllati: `getItemSection`, `CarryPositionSelect`, `weaponInventory`, `grantedItemsLabels`, `getEquippedArmorEntry`, `getEquippedShieldEntry`, `getBulkReader`, `getBulkStatus`, `getContainerContents`, `isInContainer`, `printInventory` e `SpellGrantingConfig`.

### Test visti rossi prima del fix

- `containerCopies.test.ts` ha riprodotto i riferimenti senza istanza, l’identità fra dispositivi, il confine 50/51, la quantità del dono, il pagamento personalizzato, la vendita parziale e il saldo pendente. La prova in `firebaseSync.test.ts` con Firestore finto è un controllo supplementare aggiunto dopo la correzione.
- `CharacterSheetPage.stirpeZaino.dom.test.tsx` ha riprodotto su computer e telefono i tre Sacchi indivisi, la riga senza ×51, la tasca ancora nel Baule dopo l’investimento, l’altro Investi e la Difesa. `containerBulk.test.ts` ha misurato 4 e 1 L invece di 2 con Zaino indossato, Baule e 20 corde.
- `GearSellSection.divisa.dom.test.tsx` non offriva «Tutti» per 51 Zaini. Verificate consegna e annullamento dopo una mancata connessione, con ricarica. `SessionQueue.doni.dom.test.tsx` ha mostrato che l’avviso ometteva ×5.
- Nel giro di critica il contenuto restava orfano alla fine di una concessione. Una voce privata prima di quella concessa poteva essere rimossa al suo posto. Se l’istanza coincideva con l’id di catalogo anche la copia vuota mostrava il contenuto. Riporre lo scudo equipaggiato dal selettore lo lasciava in Difesa. Tutti e quattro i casi sono stati riprodotti prima della correzione.

### Checklist del secondo giro

1. Rosso prima del fix, sì per i difetti sopra.
2. IT ed EN, sì per entrambe le nuove conferme. Prova della pila in italiano.
3. Italiano, sì per righe e avvisi del dono.
4. Identità, sì con id di catalogo, istanze e vecchie voci senza istanza. Nessun nuovo registro di talenti.
5. Livello, nessuna nuova soglia. Controlli delle concessioni attive e inattive.
6. Pannello situazionale, non pertinente.
7. Volume calcolato, sì. Nessun valore derivato scritto nell’oggetto.
8. Desktop e telefono, sì nei layout della scheda vera in happy-dom.
9. Doppia applicazione, controllati il ritentativo del dono e una sola riduzione del Volume.
10. Report confrontato con file e risultati.
11. Manuali e dati, vedi B1012 e B1013.
12. Giro di critica, vedi i quattro casi sopra.
13. Estensione ad altri oggetti, nessuna regola specifica nuova.
14. Area, prove di inventario, vendita, doni, tesoro, migrazione e sincronizzazione.
15. Lettori, elencati per ciascun punto.
16. Collisioni, prove su istanze riservate, copie omonime, riferimenti di catalogo, seconda migrazione e pari data.

### Comandi ed esito del secondo giro

Ramo `claude/codex-z4b`, base `4a560668c`, nessun commit, push o PR. Vitest con `--no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, un comando alla volta. In totale 66 file distinti, 4.840 prove superate e 32 escluse nelle fixture QA, contando una sola volta le 11 prove di `wayfinderSlots` comuni ai primi due gruppi.

| Gruppo | File | Superate | Durata |
|---|---:|---:|---:|
| Inventario, scheda, Difesa, migrazione, concessioni, doni, tesoro, registro | 46 | 1.048 | 117 s |
| Vendita divisa, archiviazione, importazione, link, sincronizzazione, fixture QA | 18 | 3.768 | 135 s |
| `vitest.isolated.config.ts` per `gmSessionCoinGifts` e `gmItemLibraryCloud` | 2 | 25 | 21 s |
| `vitest.audit.config.ts` per `src/audit/k10Matrix.audit.test.ts` in modalità normale | 1 | 10 | 110 s |

`tsc -p` mirato ai 23 file TypeScript e dipendenze con ES2022, DOM, DOM.Iterable ed ESLint sugli stessi file verdi. `git diff --check` pulito. Mancavano `fast-check` e `pure-rand`. Dopo il rifiuto dell’accesso alla cache npm, installazione offline da dipendenze locali alle versioni del lockfile, senza cambiare i manifesti.

### Non verificato e decisione richiesta

Scheda vera nei due layout con happy-dom e Firestore finto. Nessun dispositivo fisico, browser esterno, app pubblicata, servizio reale, suite completa, build o CI. Nessun CSS modificato. `test:guardie` non eseguito, nessuna PR. Controlli mirati separati al posto di `check:delegato`, che imposta tre fork e usa la cache.

**Prezzo del Sacco.** Player Core pp. 287 e 291 indica un lotto di cinque per 1 mr, Volume per pezzo. Il JSON riporta `quantity: 5` e il browser dell’equipaggiamento mostra 5. Il test esistente «compra il Sacco e lo ritrova fra i contenitori con capienza 8» richiede una sola voce dopo l’acquisto. In attesa della conferma richiesta da `DELEGA.md` per cambiare l’aspettativa, restano acquisto e prezzo di catalogo del primo giro (una copia per 1 mr). La separazione delle pile esistenti o ricevute è indipendente da questa scelta.

Candidato strumento: confrontare quantità mostrata nel catalogo, copie aggiunte da Compra e valore di rivendita dell’intero lotto a prezzo pieno.

## Terzo giro

Base `42f41e22c`, ramo `claude/codex-z4b`. Il brief conferma i cinque Sacchi e supera la decisione rimasta aperta nel secondo giro.

### B1014 · Lotti

`pf2e-loader` legge il numero di pezzi dal prezzo per N, in sua assenza dalla quantità. Gli usi di un oggetto non sono copie. La quantità in inventario e nel dono in transito è già in pezzi. `sheetCharacterActions` consegna un lotto per acquisto, aggiunta gratuita o progetto. `treasureItems` moltiplica una sola volta per i lotti scelti dal GM. `GMTreasurePanel` mostra la conversione e registra i pezzi con il valore dei lotti. `SessionQueue` mostra le copie ricevute. `containerCopies` separa i Sacchi. Nessuna moltiplicazione su schede pregresse, oggetti personalizzati o alla riconsegna del dono.

`sellItems` divide il prezzo per i pezzi del lotto anche quando il Volume è per pezzo. Player Core pp. 236–237, 267, 281, 287, 291 e 441. Vendita normale a metà, prezzo pieno su richiesta, frazioni sommate prima di troncare ai mr interi. Per 10 frecce pagate 1 ma si incassano 5 mr. Per cinque Sacchi pagati 1 mr si calcola mezzo mr. Un solo Sacco a prezzo pieno vale 0,2 mr, perciò l’attesa di 1 mr della vendita della seconda copia è passata a 0. Le prove di vecchie schede con un solo Sacco dichiarano una copia.

**Listino completo**. In `gearLots.test.ts` ogni nome ha una prova per prezzo, pezzi, Volume dell'intero lotto, vendita normale e piena, acquisto, aggiunta, migrazione, ritiro e dono doppio con ritentativo. Le description sono state lette per intero. Di seguito le regole in sintesi, senza riprodurre i testi. Le prime 48 voci hanno quantità Foundry maggiore di uno.

| Voce inglese del catalogo | Pezzi | Prezzo | Volume del lotto | Fonte e criterio |
|---|---:|---:|---:|---|
| Arrows, Bolts | 10 | 1 ma | L | Player Core, munizioni di archi e balestre |
| Blowgun Darts | 10 | 5 mr | L | [Cerbottana](https://2e.aonprd.com/Weapons.aspx?ID=440), tabella prevale sullo zero grezzo |
| Sling Bullets | 10 | 1 mr | L | Player Core, proiettili della fionda |
| Chalk | 10 | 1 mr | — | Player Core, prezzo per dieci |
| Sack | 5 | 1 mr | 5 L | Player Core, L per Sacco, capienza 8 ciascuno |
| Backpack Ballista Bolts | 10 | 1 ma | L | Guns & Gears p. 63, [dardi](https://2e.aonprd.com/Weapons.aspx?ID=179) |
| Backpack Catapult Stones | 10 | 1 ma | 1 | G&G p. 63, [pietre](https://2e.aonprd.com/Weapons.aspx?ID=180) |
| Cutlery | 10 | 1 ma | L | G&G p. 157, dieci colpi per lo Spoon Gun |
| Light Writer Plates | 10 | 3 mo | — | G&G p. 88, prezzo delle lastre, nessun Volume separato indicato |
| Practice Target | 10 | 2 ma | 1 | G&G p. 178, [bersagli](https://2e.aonprd.com/Equipment.aspx?ID=1205), L per pezzo secondo la convenzione degli attrezzi |
| Wooden Taws | 10 | 1 ma | L | Treasure Vault p. 30, [proiettili](https://2e.aonprd.com/Weapons.aspx?ID=152) |
| Sling Darts | 10 | 1 ma | — | War of Immortals, tabella del [Kestros](https://2e.aonprd.com/Weapons.aspx?ID=513), Volume assente |
| Sun Shot | 10 | 1 ma | L | #172, description esplicita sul fascio di dieci |
| Rounds (Dwarven Scattergun, Explosive Dogslicer, Flingflenser, Harmona Gun) | 5 | 1 ma | L | G&G pp. 151 e 158 |
| Rounds (Arquebus, Axe Musket, Black Powder Knuckle Dusters, Blunderbuss, Cane Pistol, Clan Pistol, Coat Pistol, Dagger Pistol, Dawnsilver Tree, Double-Barreled Musket, Double-Barreled Pistol, Dragon Mouth Pistol, Dueling Pistol, Fire Lance, Flintlock Musket, Flintlock Pistol, Gnome Amalgam Musket, Gun Sword, Hammer Gun, Hand Cannon, Jezail, Mace Multipistol, Pepperbox, Piercing Wind, Rapier Pistol, Shield Pistol, Shobhad Longrifle, Slide Pistol, Three-peaked Tree) | 10 | 1 ma | L | G&G pp. 151 e 158, Firebrands e #173, munizioni ordinarie |
| Rounds (Spike Launcher) | 10 | 1 ma | L | G&G p. 154, regola delle armi bestiali. [Spike Launcher](https://2e.aonprd.com/Equipment.aspx?ID=1171) non indica eccezioni. Prezzo mancante recuperato da `fixKnownGearPrice` |
| Candle (quantità grezza 1) | 10 | 1 mr | — | Player Core pp. 287 e 291, la durata è per candela |
| Spray Pellets (quantità grezza 1) | 10 | 1 ma | L | Treasure Vault p. 30 e [munizioni](https://2e.aonprd.com/Weapons.aspx?ID=353), Volume per dieci anche se Foundry le classifica tra i consumabili |

### B1015–B1016 · Capienza e riduzioni

`getInventoryBulk` in `encumbrance.ts` usa il Volume in decimi di ogni voce attiva. Parte dalle foglie. Ogni contenitore riceve il peso proprio del figlio più il contenuto ancora a carico. Uno spazio extradimensionale trasmette solo il proprio peso, anche annidato o non indossato. I legami che formano un ciclo non si propagano. Il peso di ciascuna voce resta nel totale. `GearPanel` usa gli stessi conti per il totale e le capienze. La segnalazione `over-capacity` resta visibile dopo la riapertura, senza spostare o cancellare nulla.

| Oggetto | Riscontro | Comportamento |
|---|---|---|
| [Backpack](https://2e.aonprd.com/Equipment.aspx?ID=2704) | Player Core p. 287, capienza 4, L quando riposto | Riduzione condivisa fino a 2 da indossato |
| Sturdy Satchel | Pathfinder Society Guide p. 34, zaino rinforzato con le stesse prime due unità escluse | Stesso limite, da riposto pesa 1 |
| [Chair Storage](https://2e.aonprd.com/Equipment.aspx?ID=2777) | Player Core pp. 293–294, limite comune esplicito, la sedia condivide i limiti del PG | `fixKnownBackpack` abilita il Vano Portaoggetti. Indossato indica in uso, il pannello mostra il carico senza inventare una capienza separata |
| Saddlebags | Player Core p. 290, sconto per la cavalcatura | Fuori dal gruppo degli zaini |
| Spacious Pouch, Pathfinder's Pouch e altri spazi extradimensionali | Il contenuto nello spazio extradimensionale non aumenta il peso esterno | Separati dal tetto degli zaini. Resta la segnalazione di capienza superata |

L'Alchemist's Haversack e la Red Hand's Satchel hanno un comparto extradimensionale. Il catalogo rappresenta solo quello. L'Everyneed Pack nelle due versioni diventa uno zaino comune solo una volta esaurito. Lo Steamflight Pack ha l'aspetto dello zaino e serve per il volo.

### B1017 · Classificazione

`containerCopies.ts` centralizza il recupero dei dati nella migrazione e nei doni. `inventoryData` e `GearPanel` usano la stessa lista per righe, selettori e stampa. Il nome aiuta solo per vecchie voci ignote. Per un oggetto personalizzato vale la scelta esplicita. Il contenuto di un falso contenitore ritorna in Pronto, con quantità e identità conservate.

| Voci controllate in `containerBulk.test.ts` | Riscontro |
|---|---|
| Backpack Ballista, Backpack Catapult | Armi a tracolla, G&G pp. 62–63 |
| Backpack Ballista Bolts, Backpack Catapult Stones | Munizioni, description vuota e tabella G&G p. 63 |
| Bag of Cats | Evocazione e trasformazione, nessuna capienza |
| Cloud Pouch | Polvere da disperdere |
| Osteomancer's Pouch | Dadi per la divinazione |
| Vortex Pouch | Cattura e libera il vento |

### B1018 · Kit

Due sole voci Foundry di tipo `kit`. `fixKnownGearBulk` restituisce 1 per entrambe. Il [Kit dell'Avventuriero](https://2e.aonprd.com/Equipment.aspx?ID=2700) (Player Core pp. 287 e 291, 15 ma) ha il Volume dell'insieme, inclusi i dieci gessetti e le cinque torce. Il Kit del Cartografo (Pathfinder Society Guide p. 34, 42 mo) comprende cinque strumenti e ha anch'esso un Volume esplicito. Nessuna somma sostitutiva necessaria. Ogni kit rimane una voce unica. Una copia già salvata a zero usa il dato corretto in lettura.

### Test visti rossi prima del fix

- `CharacterSheetPage.stirpeZaino.dom.test.tsx` ha mostrato 14 rossi, sette per layout. Un solo Sacco, una sola freccia, L/4 sullo Zaino esterno con la Scala, riduzione di 4 con due Zaini, due falsi contenitori, kit a zero e vendita del singolo Sacco a 1 mr. Dopo i fix i 39 test della scheda sono verdi.
- `gearLots.test.ts` ha mostrato 53 rossi, compreso il confronto fra 48 e 50 voci. Il primo tentativo sul Kit del Cartografo aveva troppo poco denaro. Ripetuto con 5 mp prima di correggere i kit, entrambi rossi per Volume 0 invece di 1.
- `containerBulk.test.ts` ha mostrato sei rossi iniziali per annidamento, ciclo, tre combinazioni di zaini e classificazione. Nel giro di critica, due rossi ulteriori per due riferimenti alla stessa voce senza istanza e per la Corda sotto un falso contenitore nello Zaino prima della migrazione. Ora il peso conta ogni posizione dell'elenco e il calcolo verifica il genitore anche a dati grezzi. La prova della Borsa Spaziosa oltre capienza è stata aggiunta dopo il primo fix ed era già verde.
- L'allargamento dell'avviso a ogni dono cambiava anche «Pugnale», rilevato da `SessionQueue.doni.dom.test.tsx`. Limitato a contenitori e lotti. La prova aggiuntiva sulle dieci Frecce è nata verde dopo la correzione. `GMTreasurePanel.test.tsx` ha rilevato il testo della quantità fermo al valore precedente nel DOM finto, che non sincronizza i nodi di testo separati. La dicitura ora è un solo testo. Verificati anche i 20 pezzi inviati e il registro a 20 mr.

### Confronto delle fixture QA

Prima e dopo, lettura ordinata di tutti i 359 JSON di `scripts/qa/fixtures`, `migrateCharacter` e `getBulkStatus` sulla scheda salvata. Confronto per file della coppia `currentBulk` e `totalBulkReduction`. **359 identiche, 0 differenze**. Nessuna riscrittura delle fixture. Rimossa la prova temporanea di confronto. Separatamente è verde `qaFixtures.test.ts`.

Altri lettori controllati: `EquipmentBrowser`, `GearPanel` condiviso fra computer e telefono, menu Riponi, dettaglio, `GearSellSection`, `CraftingPanel`, `GMTreasurePanel`, libreria GM per i soli personalizzati, `SessionQueue`, consegna e ricevuta, `prepareStoredCharacter`, esportazione e importazione, `printInventory`, `statBlock`, carico e Ingombrato nel ricalcolo.

### Checklist

1. Sì, rossi sul risultato e prove aggiuntive distinte sopra.
2. Sì, testi già presenti in EN e IT, prove GM in entrambe le lingue.
3. Sì, nomi localizzati nella scheda italiana.
4. Sì per gli oggetti, identificati da id Foundry e istanza. Nessun identificatore di talento.
5. Non applicabile, nessuna nuova soglia di livello.
6. Non applicabile, nessun effetto situazionale.
7. Sì, si salvano le quantità effettive. Capienze occupate e riduzioni vengono calcolate in lettura.
8. Sì, entrambi i layout della scheda in happy-dom.
9. Sì, controllati il limite condiviso, i contenuti extradimensionali e il ritentativo di consegna.
10. Sì, conteggi verificati su catalogo, prove e diff.
11. Sì, manuali e description in sintesi come chiesto dal brief.
12. Sì, giro di critica sui salvataggi e sui doni.
13. Sì, elenco completo per nomi e gruppi di prezzo e Volume.
14. Sì, test pertinenti anche fuori dai file modificati. Attese dei Sacchi aggiornate secondo il brief.
15. Sì, percorsi e lettori elencati sopra.
16. Sì, copie omonime, riferimenti senza istanza, cicli e ricevuta unica.

### Da ricontrollare nel browser

Nessun CSS modificato. Letta CSS-MAPPA. Verifiche visive a 1440 e 375 px sulla fixture `AR1-guerriero-cavalcatura-apocalisse-L16.json`, partendo ogni volta dalla scheda originale con 15 mo e inventario vuoto. Aprire Equipaggiamento, su telefono da Altro.

- Da «+ Aggiungi equip.» scegliere Frecce e Compra. Attesi 10, L e 14 mo 9 ma. Premere meno e riaprire, attesi 9 e Volume totale 0. Con Sacco e Compra su scheda pulita, cinque contenitori da 0/8, totale 5 L e 14 mo 9 ma 9 mr.
- Aggiungere gratis due Zaini e una Scala a Pioli (3 m). Dal dettaglio scegliere Indossato per il primo, Riponi nel primo per il secondo, Riponi nel secondo per la Scala. Attesi `3; 1 L/4`, `3/4` e totale `1; 1 L`. Aprire il secondo, premere più sulla Scala e ricaricare. Entrambe le capienze sono in rosso, `6; 1 L/4` e `6/4`.
- Aggiungere gratis due Zaini, indossarli entrambi e aggiungere gratis una Scala a Pioli (3 m) per ciascuno, riponendole separatamente. Attesi 3/4 per entrambi e 4 di Volume totale.
- Aggiungere gratis i Dardi per Balista da Zaino e il Sacco di Gatti. Attesi i tasti quantità per entrambi e nessuna destinazione Riponi. Aggiungere gratis il Kit dell'Avventuriero. La riga del kit indica 1.

### Comandi ed esito del terzo giro

Corretti B1014–B1018, senza commit, push o PR. Tutti i comandi Vitest sono stati eseguiti con `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, uno alla volta. I gruppi si sovrappongono.

| Gruppo | Esito |
|---|---|
| Scheda, lotti, contenitori, ingombro, vendita, tesoro, azioni | 8 file, 178 verdi in 88 s |
| Test vicini su dati, inventario, stampa, ricalcolo, salvataggi, migrazione, importazione, fabbricazione, vendita e GM | 60 file, 1.239 verdi e il solo avviso del Pugnale rosso in 146 s. Corretto e riprovato nel gruppo integrato |
| Gruppo integrato dopo il giro di critica, inclusi i doni, il pannello Tesoro e `qaFixtures.test.ts` | 17 file, 3.741 verdi, 32 escluse dalle fixture, 104 s |
| `--config vitest.audit.config.ts src/audit/k10Matrix.audit.test.ts` | Modalità normale, 10 verdi in 124 s |
| `src/utils/bugRegistryAreas.test.ts` | 2 verdi in 15 s |

`tsc -p` mirato ai 20 file TypeScript modificati, dichiarazioni e dipendenze, con librerie ES2022, DOM, DOM.Iterable. Zero errori. `eslint` sugli stessi 20 file, zero errori e quattro avvisi verificati anche sulla base (parametro bonus inutilizzato in `errataSystem` e tre `any[]` nel loader). `git diff --check` pulito.

### Non verificato e decisioni

- `test:guardie` non eseguito, nessuna PR. Controlli mirati separati al posto di `check:delegato`, che imposta tre fork e usa la cache. Nessuna suite completa, build, CI o verifica sull'app pubblicata. Schede desktop e telefono in happy-dom, Firestore finto. Nessun dispositivo fisico o browser esterno.
- La quantità di Candela e Sacco viene dalla tabella a p. 291 e dal brief. Le pagine singole [Candela](https://2e.aonprd.com/Equipment.aspx?ID=2709) e [Sacco](https://2e.aonprd.com/Equipment.aspx?ID=2749) riportano il prezzo senza precisare il numero di pezzi. Per i bersagli da pratica ho applicato la convenzione del Volume per singolo attrezzo. Per gli spazi extradimensionali oltre capienza ho conservato gli oggetti con tutto il carico segnalato e solo il peso del contenitore verso l'esterno.
- Nessuna decisione pendente. Nessun intervento sui JSON Foundry o sulla certificazione.

## Quarto giro

Ramo `claude/codex-z4b`, base `96f65397b`. Prove con `CharacterSheetPage` montata in happy-dom, Firestore finto e salvataggio locale. Nessun commit, push o PR.

### B1027 · Dalla Difesa a Pronto

`defenseEquip.ts` e la migrazione in `character.ts` tolgono il legame al Baule senza aggiungere `worn`. All'uscita dalla Difesa, `keepEquippedDefenseItem` elimina il segno preesistente sulla sola copia uscente e conserva i PF. Le vecchie schede non distinguono il segno manuale da quello errato. La pulizia riguarda la copia in Difesa, senza cambiare le altre voci indossate o l'investimento.

`inventoryData.ts`, `GearPanel`, `CarryPositionSelect` e `printInventory` ricavano la posizione dagli slot, anche partendo da Pronto. Se si sceglie Pronto nel dettaglio della copia equipaggiata si libera lo slot, come quando si sceglie un contenitore. La Cotta di Maglia mostra 2 in uso e 3 trasportata. Il Brocchiere Sfarzoso resta L e la sua attivazione sparisce all'uscita. Il Baule resta a 0/8.

### B1028 · Prezzo delle copie personalizzate

`customItemTotalGp` in `customItems.ts` usa il prezzo unitario e la stessa quantità della voce creata. L'arrotondamento in rame avviene sulla somma. `CustomItemModal` mostra il totale sotto i campi, con le traduzioni esistenti. `EquipmentBrowser` simula il pagamento con `deductCurrency` prima di chiudere il modulo. In caso di rifiuto avvisa e conserva i campi. Solo `addCustomItemToCharacter` in `sheetCharacterActions.ts` aggiorna le monete, e solo se è spuntato il pagamento. La vendita continua a leggere il prezzo per copia.

Altri lettori controllati: `DefensePanel`, `getBulkReader`, `ItemActivationsSection`, `canActivateItem`, `getInventoryGroups`, `DesktopCharacterLayout`, `GearSellSection`, `quoteSale` e `applySale`. Aggiornati i due percorsi in `MAPPA-APP.md`.

### Test visti rossi prima del fix

- `CharacterSheetPage.stirpeZaino.dom.test.tsx` › «Cotta e Brocchiere da … tornano in Pronto senza attivazioni lasciando la Difesa». Sei rossi fra computer e telefono, dal Baule e dai due salvataggi precedenti (con `worn` oppure con contenitore). Un'attivazione, due etichette residue e Cotta assente da Pronto. Verificati Riponi e Rimuovi in entrambi gli abbinamenti, danno allo scudo e ricarica.
- Stesso file › «da Pronto solo la Cotta in Difesa risulta indossata nella scheda e in stampa». Due rossi, entrambe le copie in Pronto e nessuna indossata in stampa. Dopo il fix sono verdi tutti i 47 test del file a questo punto.
- Stesso file › «tre oggetti personalizzati da 2 mo costano 6 mo e rivenduti a prezzo pieno rendono 6 mo» e «rifiuta il totale di 6 mo con 5 mo, conserva il modulo e aggiorna la spesa modificando la quantità». Quattro rossi. Mancava il totale, il saldo da 6 mo passava a 4 e poi a 10, con 5 mo la spesa era accettata. Ora il saldo passa a 0 e torna a 6 dopo riapertura e vendita. Con 5 mo il giocatore può correggere la quantità a due e restare con 1 mo. Verdi tutti i 51 test della scheda.
- `sheetCharacterActions.test.ts` › «charges only paid custom stacks and checks the whole price down to the last copper». Con 29 mr la spesa da 30 riusciva. Controllati anche l'inserimento gratuito e il resto in argento.

### Checklist

1. Sì, 8 rossi per B1027 e 5 per B1028 prima delle rispettive modifiche.
2. Sì, riuso di `gear.total`, `currency.gp` e `formatAmount`, riga provata in italiano.
3. Sì, controllati Cotta di Maglia, Brocchiere Sfarzoso e totale in mo.
4. Non applicabile ai talenti. Per l'equipaggiamento controllate istanze e id del catalogo.
5. Non applicabile, nessuna soglia di livello.
6. Non applicabile, nessuna nuova riga situazionale.
7. Sì, posizione in Difesa ricavata dagli slot e totale calcolato sul modulo. Prezzo salvato per copia.
8. Sì, scheda vera desktop e telefono con Firestore finto.
9. Sì, il controllo dei fondi non modifica il borsellino. Una sola spesa e una sola rivendita.
10. Sì, verificati i risultati dei singoli gruppi e il diff.
11. Non applicabile, correzioni di stato e pagamenti secondo brief. Invariate le regole e le descrizioni degli oggetti.
12. Sì, riprovati il caricamento delle vecchie schede, due copie uguali, il cambio di posizione dal dettaglio, la vendita dopo ricarica e la correzione della quantità dopo il rifiuto.
13. Non applicabile, nessuna estensione di una regola di catalogo.
14. Sì, ricerca per nome e funzione nelle prove vicine. Nessuna attesa esistente modificata.
15. Sì, lettori indicati sopra, inclusa la verifica preventiva di `EquipmentBrowser`.
16. Sì, con due Cotte solo la seconda selezionata passa a Indossato. La prima resta in Pronto.

### Da ricontrollare nel browser

Letta CSS-MAPPA. Nessun CSS modificato. Controllo visivo a 1440 e 375 px sulla fixture `AR1-guerriero-cavalcatura-apocalisse-L16.json`, inventario vuoto e 15 mo. Ripartire dall'originale per ciascun punto. Aprire Equipaggiamento (sul telefono da Altro).

- Con «+ Aggiungi equip.» e «Aggiungi gratis» prendere Baule, Cotta di Maglia e Brocchiere Sfarzoso. Dal dettaglio di ciascuno degli ultimi due scegliere «Riponi: Baule». Aprire il Baule, poi ciascuna voce e «Ripristina». Attesi Baule 0/8, Cotta 2 e Brocchiere L sotto Indossato, attivazione del Brocchiere presente. In Difesa (Stato sul telefono) scegliere Riponi sulla Cotta e Rimuovi sul Brocchiere. In Equipaggiamento entrambi in Pronto, 3 e L, senza etichette Indossato né attivazione. Ripetere invertendo Riponi e Rimuovi.
- «+ Aggiungi equip.» → «Crea oggetto personalizzato». Nome Medaglione, prezzo 2, quantità 8, attivare «Paga subito il prezzo». Attesi «Totale: 16 mo» e, con «Aggiungi all'inventario», «Fondi insufficienti: 15 mo < 16 mo». Correggere a 3, controllare «Totale: 6 mo», confermare. Attesi 9 mo. In Vendita selezionare Medaglione, Aggiungi, Tutti, Prezzo pieno, Vendi. Attesi 15 mo e nessun Medaglione.

### Comandi ed esito del quarto giro

Vitest con `node node_modules/vitest/vitest.mjs run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2`, in serie. I gruppi condividono la prova della scheda.

- Difesa, scheda, posizioni, attivazioni, Volume e stampa, 20 file e 227 verdi in 106 s. `tsc -p` mirato sui primi sette file senza errori.
- Scheda, acquisti, monete, vendita, contenitori, opzioni e PF degli scudi, 24 file e 391 verdi in 157 s.
- Altri test che citano le armature o gli scudi interessati e i metodi di equipaggiamento, migrazione, registro e fixture QA. Su 46 file, 4.861 verdi, 32 esclusi e un rosso in 196 s. Il confronto di Q08 ha rilevato che il Corsaletto sostituisce la Padded Armor di Taren lasciandola in Pronto. Aggiornato solo `worn` da vero a falso su quella copia in `scripts/qa/fixtures/Q08-cinetista-body-of-air-L14.json`. Invariati il PG di partenza, la specifica e le asserzioni.
- Ripetuto il confronto completo delle fixture con registro, migrazione, Difesa, stampa, azioni, contenitori e personalizzati. 8 file, 4.118 verdi, 32 esclusi dalle fixture in 58 s.
- `tsc -p` mirato ai 12 file TypeScript modificati con dichiarazioni, dipendenze e librerie ES2022, DOM, DOM.Iterable. Nessun errore. Rimossa la configurazione temporanea. `eslint` sugli stessi 12 file senza errori o avvisi. `git diff --check` pulito.

### Non verificato e decisioni

- `test:guardie` non eseguito, nessuna PR. Controlli mirati separati perché `check:delegato` usa la cache e imposta tre fork. Nessuna suite completa, build, CI, app pubblicata o connessione a Firestore reale. Nessuna verifica visiva su browser o dispositivo fisico.
- Entrambi i punti chiusi. Nessuna decisione pendente. Nessuna modifica ai dati Foundry o alla certificazione.

## Quinto giro

- `importCycles.test.ts` da rosso a verde (9/9), baseline invariata. `containerCopies` importa solo `itemKey` a runtime. `migrateCharacter` passa le due funzioni di `pf2e-loader` quando il catalogo è pronto.
- Altri lettori controllati: inventario e stampa, Volume, doni, vendita e sincronizzazione.
- Confronto prima e dopo sui 359 JSON QA, esiti identici. Inventario migrato su tutti con e senza catalogo. Personaggi completi con dati caricati 359/359. Senza dati, come sulla base, 8 riusciti e 351 `GameDataNotReadyError` (347 in `getFeats`, 4 in `getSpells`).
- Vitest in serie senza cache, Firestore finto. Gruppo del brief con fixture QA, 13 file, 4.350 verdi e 32 esclusi. Secondo gruppo con `containerCopies` ripetuto e nuova prova della riapertura del Sacco dopo il caricamento, 6 file e 65 verdi.
- `tsc -p` mirato e `git diff --check` puliti. ESLint sui 7 file TS, zero errori e tre `any` preesistenti nel loader. Saltati suite completa e `test:guardie` (nessuna PR), controlli mirati al posto di `check:delegato` (cache e tre fork).

## Sesto giro

Ramo `claude/codex-z4b`, base `4d9f6a01d`. Nessun commit, push o PR.

Matchstick resta a un pezzo per 2 ma, perché le fonti non coincidono e Archives of Nethys non indica un numero.

### B1042 · Una sola Cotta in Difesa

In `defenseEquip.ts`, `withoutEquipmentEntry` e la perdita di una concessione in `grantedItems.ts` passano da `replaceRemovedDefenseCopies`. Se lo slot resta occupato e cambia copia, il normale equipaggiamento fissa l'istanza, la estrae dal contenitore e applica il suo limite di Destrezza o i suoi PF. Le altre copie restano dove sono. La vendita, anche divisa, libera invece lo slot quando vende la copia in uso.

Altri lettori controllati: `getEquippedArmorEntry`, `getEquippedShieldEntry`, `getDefenseEntries`, `getContainerContents`, Volume, posizione, attivazioni, stampa e migrazione. Il dono parte dal catalogo o dalla libreria GM, non sottrae la copia al PG e arriva senza contenitore. La spesa in monete non tocca lo slot. Pergamene, oggetti consumabili, evocazioni e talismani consumano la propria voce. La X del contenitore libera i figli. Togli e Riponi liberano Difesa.

### Test visti rossi prima del fix

- `CharacterSheetPage.stirpeZaino.dom.test.tsx` › «tolta la Cotta con −…», su computer e telefono. Due righe, Baule 2/8, istanza A già rimossa e limite di Destrezza assente. Ora una sola riga, Baule 0/8, istanza B e limite 3, anche dopo riapertura. La vendita successiva svuota Difesa.
- `defenseEquip.test.ts` › «estrae solo la sostituta…» e «la perdita della copia concessa…». Istanza assente o rimasta sulla copia eliminata. Ora si fissa la seconda anche con una terza nel Baule.
- Primo gruppo di verifiche, 9 file e 175 test verdi in 114 s.
- Giro di critica, stesso file della scheda › «vendere la Cotta ricomprata dopo −…». Togliere l'ultima Cotta, ricomprarne due, riporre la riserva e vendere quella in uso senza ricaricare. Su entrambi i dispositivi mancava l'avviso e la riserva appariva in due sezioni. `matchesEquipped` in `sellItems.ts` usa ora gli stessi lettori di Difesa anche con un riferimento scaduto.
- Stessa scheda › «compra e rivende le Fasciature…». Quattro rossi, semplice e potenziata su computer e telefono. L'accredito pieno superava la spesa di 35 mo. Anche il preventivo a metà era sbagliato.
- `sellItemsConfigured.test.ts` › listino armi e oggetti con rune, combinazioni delle Fasciature e miglioramenti delle rune fondamentali. Tre rossi. La prova di sola compravendita di armature e scudi passava già.

### B1043 · Prezzo delle rune comprese

Il JSON `FNDq4NFSN0g2HKWO` indica 35 mo, potenza 1. Le Fasciature sono sia un'arma sia un oggetto da investire. `buildGearEquipmentItem` copia il +1 e `baseRunes.ts` esclude volutamente l'oggetto dall'aggiunta automatica sulle armi. La vendita usava quella stessa esclusione, sommando altre 35 mo. Ora `getItemUnitPriceGp` legge il grado incluso dal catalogo e per ogni runa fondamentale aggiunge solo l'eventuale incremento. Nessuna modifica alle statistiche di combattimento o ai dati salvati.

Player Core p. 267, vendita ordinaria a metà prezzo. GM Core pp. 223, 236 e 290, potenziamento per differenza, Fasciature +1 a 35 mo, +1 Poderose a 100 mo e +2 Poderose a 1.000 mo. Il test copre anche 2.000, 10.000 e 40.000 mo, con e senza una runa di proprietà aggiunta. In scheda 35 + 965 mo spese, preventivo a metà di 500 mo, incasso pieno di 1.000 mo.

| Voce e riferimento alla description | Prova in `sellItemsConfigured.test.ts` |
|---|---|
| Handwraps of Mighty Blows, `handwraps-of-mighty-blows` — “You can upgrade, add, and transfer runes to and from the handwraps just as you would for a weapon” | Sei combinazioni, 35–40.000 mo. |
| Blood Red Bludgeon, `blood-red-bludgeon` — “+1 striking leiomano” | Potenza e Poderosa migliorate, 2.050 mo invece di 2.150. |
| Tulgey Wood Breastplate (Greater), `tulgey-wood-breastplate-greater` — “+2 resilient wooden breastplate” | Potenza e Resiliente migliorate, 22.850 mo invece di 24.250. |
| Dragon Shield, `dragon-shield` — “moderate reinforcing steel shield” | Rinforzante da 3 a 4, 4.600 mo invece di 5.500. |

Altri lettori controllati: `buyGearForCharacter`, `buyWeaponForCharacter`, `addDefenseItemToCharacter`, acquisto delle rune nelle tre finestre opzioni, `GearPanel`, `GearSellSection`, `quoteSale`, `applySale`, `completePendingSale` e catalogo del Tesoro. Le vendite in attesa mantengono le quote concordate.

Il test acquista per l'importo esatto e verifica la borsa dopo la rivendita, separatamente a metà e a prezzo pieno. 1.032 armi, 222 armature e 129 scudi, incluse le barriere temporanee a zero. Le voci a zero restano invendibili. Percorso aggiuntivo per gli oggetti con rune in Equipaggiamento. Nei JSON con materiale valorizzato ho contato 47 armi, 12 armature e 17 scudi. Il prezzo di catalogo lo comprende già e l'acquisto non lo riscrive come materiale aggiunto. Nessun altro guadagno immediato rilevato.

### Checklist del sesto giro

1. Sì, riprodotti entrambi i difetti e la vendita dopo riacquisto. Dichiarata sopra la prova già verde.
2. Non applicabile, nessuna stringa nuova.
3. Sì, scheda in italiano.
4. Non applicabile, nessuna nuova chiave di oggetto o talento. Il confronto usa gli ID del catalogo.
5. Non applicabile, nessuna soglia di livello modificata.
6. Non applicabile, nessuna nuova voce situazionale.
7. Sì, la valutazione non salva prezzi derivati o rune aggiuntive.
8. Sì, prove DOM su `CharacterSheetPage` per entrambi i layout.
9. Sì, prezzo e addebito delle rune confrontati fra acquisto e vendita.
10. Sì, conteggi dal listino caricato e dagli esiti Vitest.
11. Sì, manuali e description sopra. Provati anche zero e arrotondamento in rame.
12. Sì, il riacquisto senza riaprire ha rivelato la vendita con riferimento scaduto.
13. Sì, nessuna eccezione per nome. La tabella riporta gli esempi di potenziamento.
14. Sì, test vicini e ricerca dei lettori di prezzo, della rimozione e delle Fasciature.
15. Sì, lettori e ingressi sopra. Aggiornata la sezione 2.8 di `MAPPA-APP.md`.
16. Sì, due e tre copie, vendita della singola istanza, una sola riga in scheda e stampa.

### Comandi ed esito del sesto giro

Vitest con `run --no-cache --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2` in gruppi successivi. 70 file distinti, alcuni ripetuti. Scheda e sessione con Firestore finto.

- Primo gruppo sopra e `tsc -p` mirato pulito.
- Vendite, listino, materiali, rune, scudi, concessioni, scheda e Tesoro, 25 file e 445 test verdi in 201 s.
- Dopo il fix del riacquisto, 20 file, 3.797 verdi e 32 esclusi dalle fixture QA in 189 s. Inclusi i 59 test di scheda con il Baule, Difesa, vendite anche divise, listino, registro e `src/utils/importCycles.test.ts` (9/9, baseline invariata).
- Altri lettori delle rune, Colpi, nomi, doni e talismani, 27 file e 465 verdi in 85 s.
- `tsc -p` mirato ai sei file TS e TSX modificati, dichiarazioni e dipendenze, librerie ES2022, DOM, DOM.Iterable. Nessun errore. Rimossa la configurazione temporanea. ESLint sugli stessi sei file senza errori o avvisi. `git diff --check` pulito.

### Non verificato e decisioni

Nessuna verifica visiva in browser o su dispositivo fisico. Nessuna modifica CSS. Nessuna suite completa, build, CI, app pubblicata o connessione a Firestore reale. `test:guardie` non eseguito, nessuna PR. Controlli mirati al posto di `check:delegato`, che usa la cache e tre fork. Nessuna decisione pendente.

Candidato strumento: verificare dopo ogni operazione di una sequenza di inventario che ciascuna istanza abbia una sola posizione e che la vendita riconosca la stessa copia di Difesa.
