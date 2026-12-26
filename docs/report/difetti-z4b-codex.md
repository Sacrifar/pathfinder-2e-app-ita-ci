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
