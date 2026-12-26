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
