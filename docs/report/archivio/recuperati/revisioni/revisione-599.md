# Revisione PR #599: fix QA n258, vendita, materiali, inventario

- **Branch reale:** `claude/fix-qa-n258-vendita`, non `claude/busy-brahmagupta-021f4c` come diceva la richiesta. Ho preso la head della PR (`pull/599/head`).
- **Revisione:** head `bdf89d477`, merge-base `bb842e644` con `lavoro/migliorie-6`. Solo lettura, nessun test lanciato sul PC.
- **Fonti:** GM Core (`PF 2e - GM Core.txt`, righe 13028-13531 e 13944-13990, materiali da riga 14788) e il calcolo di Foundry (`src/data/module/item/physical/helpers.ts`, `computePrice`).

## RIEPILOGO
**0 alte, 2 medie, 2 basse.**

## Rilievi

### M1 (media): arma già Grande a cui si aggiunge un materiale, «Compra» e vendita non coincidono
- **Dove:** `WeaponOptionsModal.tsx:288-293`.
- **Il problema:** `getMaterialUpgradeCost` calcola sempre il prezzo ×1. Il ×2 si aggiunge solo quando l'arma *diventa* Grande (`isLarge && !weaponCustomization?.isLarge`).
- **Effetto:** se l'arma era già Grande, il passaggio al materiale si paga una volta sola, ma `getItemUnitPriceGp` la valuta ×2.
- **Esempio:** Spada Lunga Grande comprata a 2 mo, poi ferro freddo basso. «Compra» chiede 43 mo, ma l'arma vale 88 mo e in vendita ne rende 44: si incassa più di quanto si è pagato. Il delegato lo segnala nel suo report come «non corretto».
- **Correzione:** dare a `getMaterialUpgradeCost` il moltiplicatore. Con `weaponCustomization?.isLarge` sia il vecchio sia il nuovo prezzo sono ×2, per esempio `multiplier` in `MaterialItemContext` passato a `getMaterialItemPrice`. Aggiungere un test: arma Grande salvata + materiale, dove «Compra» deve chiedere `prezzo ×2 − pagato`.

### M2 (media): gli oggetti già salvati con un materiale ma senza grado ora valgono quanto il grado standard
- **Dove:** `resolveOfficialGrade` (`materialPrices.ts`), usato da `effectiveMaterialGrade` e da `getMaterialItemPrice`.
- **Il problema:** senza grado si prende «standard». Prima della PR ferro freddo e argento costavano 20 mo fissi (`weaponMaterials.ts:96-101`, prezzo vicino al grado basso). Chi li ha comprati allora ha pagato circa base + 20 mo.
- **Effetto:** ora una Spada Lunga di ferro freddo vale 968 mo e si vende a 484. Un'armatura di ferro freddo da 2 Ingombro vale 1.560 mo. L'oricalco passa da base + 3.500 a 24.750 mo.
- **Perché conta:** l'oro della scheda diventa sbagliato senza che il giocatore faccia niente. Il delegato l'ha messo tra le «decisioni da confermare».
- **Correzione consigliata:** per un oggetto **salvato** senza `materialGrade`, usare il grado più basso che il materiale ha per quel tipo di oggetto. È il più vicino al prezzo pagato: basso per ferro freddo e argento, standard per adamantio, Argento dell'Alba e Legno Crepuscolare, alto per l'oricalco.
  - In alternativa, una migrazione che scriva quel grado sulle voci vecchie.
  - Il default «standard» può restare solo per una scelta **nuova** fatta nella finestra delle opzioni, dove il selettore del grado è visibile.
  - È una scelta di design: la decide il coordinatore, o l'utente se serve.

### B1 (bassa): per una scelta nuova il grado predefinito è «standard» anche a livello basso
- **Dove:** il menu del materiale e il selettore del grado nelle tre finestre delle opzioni.
- **Il problema:** il menu mostra il prezzo standard. Per ferro freddo e argento è «liv 10, 968 mo» su una Spada Lunga, e il selettore parte da standard.
- **Effetto:** un personaggio di livello 3 che sceglie il ferro freddo vede «Compra» a 967 mo, finché non passa a «Basso». Il selettore c'è e funziona, quindi resta un rilievo basso.
- **Correzione proposta:** partire dal grado più alto il cui livello non supera quello del personaggio, altrimenti dal più basso. In alternativa, dire nel menu «da 44 mo» (prezzo del grado più basso).

### B2 (bassa): spazi mancanti nel codice
- **Dove:**
  - `ShieldOptionsModal.tsx:346`: `itemName={shield.name}onChange=`
  - `customMaterials.ts:14`: `isCustomId,makeCustomId`
  - `sellItems.ts:1`: `EquippedItem,ArmorCustomization`
- **Effetto:** nessuno sul funzionamento; è solo pulizia.

## Punti richiesti

### 1. Prezzi dei materiali preziosi: corretti secondo GM Core
- **Tabella** (`materialPrices.ts`): ho confrontato riga per riga livelli e prezzi con GM Core.
  - Armature, p. 228:
    - adamantio, Argento dell'Alba e Legno Crepuscolare: 12/1.600 e 19/32.000;
    - ferro freddo e argento: 5/140, 11/1.200, 18/20.000;
    - oricalco: 20/55.000.
  - Scudi, p. 233:
    - brocchiero/scudo 8/400-440 e 16/8.000-8.800;
    - ferro freddo e argento: 2/30-34, 7/300-340, 15/5.000-5.500;
    - scudo torre di Legno Crepuscolare: 560/11.200;
    - oricalco: 17/12.000-13.200.
  - Armi, p. 240:
    - adamantio, Argento dell'Alba e Legno Crepuscolare: 11/1.400 e 17/13.500;
    - ferro freddo e argento: 2/40, 10/880, 16/9.000;
    - oricalco: 18/22.500.
  - «+1/10 del prezzo per Ingombro» coincide con i «+N gp per Bulk» del manuale.
- **Ingombro:**
  - Armi: sotto 1 Ingombro conta 1. Il manuale non lo dice; Foundry fa lo stesso (`Math.max(bulk, 1)`).
  - Armature: Ingombro da trasportata (indossata + 1, e L conta 1), come dice GM Core riga 13029 «use its carried Bulk». Foundry usa `heldOrStowed` e torna.
  - Scudi: prezzo fisso, come in Foundry.
  - Argento dell'Alba e Legno Crepuscolare usano l'Ingombro normale, non quello ridotto (righe 14862 e 14959): la PR usa l'Ingombro della tabella, quindi torna.
- **Prezzo base:** il prezzo del materiale *sostituisce* quello base se il base è più basso.
  - Se il base è più alto (oggetto specifico), la PR somma i due. Foundry prende invece il più alto dei due.
  - GM Core non lo dice in modo esplicito. La scelta della PR non regala mai il materiale ed è coerente tra «Compra» e vendita, quindi non lo conto come rilievo.
- **Coerenza tra finestre, dettaglio e vendita:**
  - Le tre finestre delle opzioni (`getMaterialUpgradeCost`), il dettaglio dello zaino e la vendita (`getItemUnitPriceGp`) passano tutti da `getMaterialItemPrice`.
  - A questo si sommano:
    - per le armi, le rune fondamentali e di proprietà oltre quelle incorporate (`weaponRunesBeyondBase`, così le rune di un oggetto specifico non si contano due volte);
    - per le armature, potenziamento, resilienza e proprietà oltre le incorporate;
    - per gli scudi, rinforzo, proprietà e rune d'arma.
  - Grande: ×2 sul prezzo dell'oggetto, ma vedi M1. In vendita si incassa la metà, come prima.
- **Altri materiali:** gli altri restano al vecchio prezzo fisso, sommato al base. È dichiarato nel report del delegato.

### 2. Messaggio di vendita al singolare: corretto
- `gear.sell.doneOne` e `doneFundOne` sono presenti in IT e in EN, e si usano con `count === 1` sia nella vendita semplice sia con la cassa comune.
- L'inglese «item(s)» è stato tolto dal plurale.

### 3. Numerazione delle copie nel menu di vendita: corretta
- Il menu usa le stesse etichette di `getInventoryEntryOptions`, cioè il nome ricomposto con «· N» sulle copie uguali, contate su tutto lo zaino e distinte per `itemKey`.
- C'è un test DOM (`GearSellNames.dom.test.tsx`).

### 4. Esemplare «· 2» a 375: corretto
- Quando l'arma scelta è una copia numerata, sotto il menu compare `<small>` con l'etichetta intera, così il numero si legge anche se il menu chiuso taglia.
- Non tocca il CSS.
- La riga si vede anche a 1440; il delegato lo dichiara.

### 5. Riordina su mobile con i nomi composti: corretto
- `MobileCharacterSheet` usa le etichette di `getInventoryEntryOptions`, cioè nome ricomposto e numero di copia.
- Non ci sono più le ricerche su tutti i dati del gioco.

### 6. Rune nelle righe dell'inventario, nel titolo del dettaglio e nella stampa: corretto
- `getInventoryItemName` ora ricompone anche le armi con `getEquippedWeaponDisplayName`, nello schema delle #593: nome, potenziamento, rune tra parentesi.
- `getRecomposedItemName` diventa un alias.
- Lo usano:
  - le righe dello zaino;
  - il titolo del dettaglio (`GearPanel.tsx:747`);
  - la stampa (`printInventory.ts:67`);
  - l'avviso dei doni;
  - Inventore, attivazioni, stat block.
- Nessuno di questi aggiunge le rune per conto suo, quindi nessuna ripetizione.

## Ricontrollo delle correzioni (d637a5df3)
**0 alte, 0 medie, 0 basse.** Ho guardato solo il diff `bdf89d477..d637a5df3`.

- **M1, arma già Grande: corretto.**
  - `MaterialItemContext.multiplier` arriva a `getMaterialItemPrice` sia per il prezzo vecchio sia per il nuovo.
  - `WeaponOptionsModal` passa 2 quando `weaponCustomization?.isLarge`. Il ×2 di quando l'arma *diventa* Grande resta separato, quindi non si somma due volte.
  - Il test: Grande + ferro freddo basso chiede 86 mo, che con i 2 già pagati fa gli 88 della vendita.
- **M2, oggetti salvati senza grado: corretto, secondo la decisione del coordinatore.**
  - `resolveOfficialGrade` senza grado dà il più basso disponibile, e questo vale per vendita, dettaglio e finestre.
  - Un oggetto vecchio riaperto nella finestra risulta del grado più basso. Il costo resta 0 se non si cambia nulla, perché vecchio e nuovo prezzo si risolvono allo stesso grado.
  - Il test: Spada Lunga di ferro freddo vale 44 mo, di adamantio 1.540.
- **B1, grado iniziale di una scelta nuova: corretto.**
  - `defaultOfficialGrade` prende il grado più alto con livello non superiore a quello del personaggio, altrimenti il più basso. Si usa solo se il materiale è diverso da quello salvato.
  - Un grado scelto per un altro materiale, che questo non ha, conta come nessuna scelta.
  - Le tre finestre salvano il grado effettivo (armi riga 250/276, armature via `armorOptionsItem.ts:41`, scudi righe 156/215/243), quindi l'oggetto non si ritrova senza grado e la vendita non torna al grado più basso dopo che si è pagato quello del livello.
  - Il menu del materiale mostra livello e prezzo del grado da cui partirebbe la scelta (`optionInfo`).
- **B2, spazi mancanti: corretti.**

## Da ricontrollare nel browser
1. **Ferro freddo basso:** a 1440 e 375, Spada Lunga liscia → opzioni → «Ferro Freddo», grado Basso: «Compra» 43 mo. Nel dettaglio 44 mo; in vendita prezzo 44 e ricavo 22 mo. Vendita di quella sola: «Venduto 1 oggetto per 22 mo.»
2. **Armatura e scudo:** Corazza → ferro freddo basso, 182 mo. Scudo d'Acciaio → ferro freddo basso, 34 mo. Brocchiero di Argento dell'Alba standard, 400 mo.
3. **Copie numerate:** due Spade Lunghe lisce. Il menu di vendita mostra «Spada Lunga» e «Spada Lunga · 2»; a 375 «Riordina inventario» mostra gli stessi nomi.
4. **Nomi con le rune:** fixture O3S3. Riga dello zaino, titolo del dettaglio e stampa dicono «Spada Corta +2 (Colpo Potente, Infuocata, Gelida Superiore)», senza sbordi a 375 né in stampa.
5. **Esemplare:** fixture Q20, due armi uguali, scelta la seconda. A 375 sotto il menu si legge «… · 2».
6. **M1, dopo la correzione:** Spada Lunga resa Grande e comprata, poi ferro freddo basso. «Compra» deve chiedere 86 mo e la vendita deve valerla 88.
8. **B1:** personaggio di livello 3, finestra dell'arma → «Ferro Freddo». Menu e selettore partono da Basso (liv 2, 44 mo su una Spada Lunga). A livello 10 partono da Standard. Salvare e riaprire: il grado resta quello scelto, e la vendita lo valuta così.
7. **M2, dopo la decisione:** un personaggio salvato prima della PR con un'arma di ferro freddo. Nel dettaglio e in vendita il prezzo deve essere quello del grado deciso, non 968 mo.
