# Revisione #723: compagni nella scheda stampata (claude/fix-stampa-compagni, punta 981480c16)

## Ricontrollo del commit 267b0505b (indomabile con i dadi base)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.** S ha ragione: l'indomabile non conta come agile o selvaggio, e la scelta della #721 andava rovesciata.

### Fonti
**Da dove viene lo stadio.** Lo stadio indomabile esiste solo per i compagni megafauna. Le fonti sono due:
- **World Guide, «Megafauna Minions»** (txt, righe ~8075-8105): «If you take a feat that would normally allow you to choose to have your companion become a savage or nimble animal companion, a megafauna companion instead can choose to become a savage or indomitable companion». Seguono i benefici propri dell'indomabile: Costituzione +2, Forza/Destrezza/Saggezza +1, 3 danni in più, Atletica e bardatura esperto, manovra avanzata del tipo, una taglia in più fino a Media, attacchi magici.
- **Incredible Megafauna Companion** (Mammoth Lord, Pathfinder #177, `incredible-megafauna-companion.json`): «Your companion becomes an indomitable or savage animal companion (your choice)».

**Agile o selvaggio.** Nessuna delle due fonti dice che l'indomabile conta come agile o selvaggio. Lo presentano come un'alternativa *al posto* dell'agile («instead»), con un elenco di benefici chiuso. Nei manuali non ho trovato altre regole sull'indomabile: ho cercato «indomitable» e «megafauna» in Howl of the Wild, Draconic Codex, Player Core e Battlecry!. Peerless Mascot dice «indomitable strength» solo come parola descrittiva.

**Le regole che raddoppiano.** I benefici di supporto del Player Core crescono «if your animal companion is nimble or savage» (per esempio a 16091 e 16123). La Posizione del Cavaliere da Guerra (Draconic Codex ~13363) fa «the damage listed under the dragon's support benefit», quindi segue la stessa condizione. Un indomabile prende i dadi base.

**Quale fonte vale.** Il testo del supporto, letto alla lettera, più la definizione chiusa dell'indomabile nel World Guide. Non c'è una regola specifica che dica il contrario.

### Codice
- `isNimbleOrSavage` è usata dal supporto (`advanced`) e dalla Posizione del Cavaliere da Guerra.
- **Posizione del Cavaliere da Guerra:** i draghi non sono megafauna e non possono diventare indomabili, quindi per lei il cambio non ha effetti pratici. È comunque coerente.
- **Rinoceronte:** è coerente con la nota della mia prima revisione, oggi già nel codice: `petStrikeOptions.ts:104` dà 1d8 all'indomabile.
- **Test:** sono aggiornati di conseguenza.
- Non ho lanciato test.

---

## Ricontrollo del delta dopo 9d5dcfe05 (punta 9667ab22d)

**Esito: 0 alte, 0 medie, 0 basse. Approvabile.**

Commit di S rivisti:
- c31792cb1;
- 2d5df79f3;
- 362c717f0;
- 2d4d63274;
- 9667ab22d (solo il report).

Il merge ede8e7ffa porta la base e non l'ho riletto. Il commit sull'indomabile con i dadi doppi (`companionSupport.ts`, `petAreaDamage.ts`) non è ancora sul ramo. `merge-tree` con `origin/lavoro/migliorie-6` è pulito (164d5a126).

- **c31792cb1:** `monsterSpellNoteIt` ora si importa da `monsterRowsIt`, dove è definita. Da `monsterTextIt` non era esportata. Correzione giusta.
- **2d5df79f3, danni d'area:** `petEffects` chiama la stessa `getPetAreaDamage` dei pulsanti della carta, con le statistiche della carta. Formula, tipo, tiro salvezza e CD sono quindi gli stessi.
  - L'etichetta del tiro salvezza passa da `areaSaveKey`, spostata dal componente in `petAreaDamage.ts`. Carta e stampa la condividono, e il componente non cambia comportamento.
  - Soffio Potenziato: accanto ai dadi normali sono scritti i dadi raddoppiati, ricalcolati con `{ empowered: true }`. È giusto, perché è una scelta al tavolo.
- **2d5df79f3, cura:** `getPetHealing` è estratta tale e quale dal pulsante (`2d8+livello`, stessi testi). Pulsante e stampa leggono la stessa funzione e le stesse `stats.abilities`, quindi Nobiltà Rinvigorente compare solo da agile o selvaggio, come sulla carta.
- **2d5df79f3, supporto:** il beneficio di supporto (`kind === 'support'`) non viene mai accorciato, né nel taglio a righe né a video (`ps-cmp-full`). Gli spazi in più entrano nel calcolo dell'altezza della carta (`fixedMm` per gli effetti, `countTextLines` per il testo intero).
- **2d5df79f3, CD dell'eidolon:** la CD passa da `getMagusSpellDC` a `getMagusSpellstrikeDC`, che aggiunge le condizioni dell'evocatore (Spaventato, Stupito…). È la stessa funzione usata da `PetsPanel` (riga 350) e dai danni d'area dell'eidolon. Ora carta e stampa coincidono.
- **362c717f0, Campo di Radici:** ho controllato `field-of-roots.json`. Il tiro salvezza non è base: il fallimento fa metà danni e il fallimento critico danni pieni, più gli effetti continui. La stampa scrive «Fallimento (½), Fallimento critico (formula)» davanti al dettaglio, come le etichette dei pulsanti della carta. Per i tiri base resta l'etichetta «Tiro salvezza base».
- **2d4d63274:** l'audit del testo italiano monta la pagina 5 con DCP16, DCP17 e DCP18 (eidolon col soffio, draghetto di classe, unicorno e rinoceronte). La guardia dei nomi copre la pagina. Sono solo aggiunte.

**Non verificato:**
- test non lanciati da me;
- l'aspetto della pagina stampata, a video e in anteprima di stampa, resta al QA.

---

## Prima revisione

**Esito: 0 alte, 0 medie, 0 basse sul diff. Approvabile.**

C'è inoltre un rilievo **preesistente e fuori dal diff**, il rinoceronte della megafauna (vedi in fondo). Non blocca questa PR.

Revisione in sola lettura. Ho letto per intero `printCompanions.ts`, `petStrikeText.ts` e `inventorConstructLabels.ts`, insieme al diff di `PetAttackRolls`, `InventorModal` e `PrintSheet`, e li ho confrontati con `PetsPanel`, `ClassCompanionPanel`, `SummonCard` e `animalCompanion.ts`. Ho cercato il rinoceronte nei manuali txt e nelle description JSON. Non ho lanciato test, `tsc -b` né il PDF.

**Unione:** la base è 17b867e14. `git merge-tree --write-tree origin/lavoro/migliorie-6 981480c16` è pulito.

## La stampa usa gli stessi calcoli della carta
Il modulo non ha formule proprie: ogni numero viene dalle stesse funzioni che chiama lo schermo.

| percorso | carta | stampa |
|---|---|---|
| Compagno di classe | `resolveCompanion` → `computeCompanion` = `calculateCompanionStats(pet con classCompanionData)` | `classCompanionPets` (stesso `classCompanionData`) → `calculateCompanionStats` |
| Compagno in `pets[]` | `PetsPanel`: `calculateCompanionStats(p, character)` | la stessa funzione, sugli stessi pet in ordine (`classCompanionPets` + `getVisiblePets`, come `PetsPanel:105-106`) |
| Eidolon | `calculateEidolonStats`; capacità con `getEidolonAbilityStats(id, livello, getMagusSpellDC, 'CD')` (`PetsPanel:347`) | le stesse due chiamate, con gli stessi argomenti |
| Famiglio | `calculateFamiliarStats` + `computeFamiliarEffects` (`FamiliarSheetLines`), capacità fisse `getFixedFamiliarAbilities` | le stesse tre |
| Costrutto | `calculateConstructStats` (`InventorModal`) | la stessa; i nomi IT ora stanno in una tabella condivisa (`inventorConstructLabels.ts`), spostata tale e quale |
| Evocazioni | `SummonCard` + blocco del mostro: `localizeMonsterForDisplay`, `monster*TextIt`, `attackBonuses` | le stesse; solo le evocazioni attive, come la scheda |

**Colpi:**
- **Tiro per colpire:** la stampa usa `petStrikeExtras(...).agileMap` o `petAttackBonuses`, cioè lo stesso ramo della riga 101 di `PetAttackRolls`.
- **Danno:** è `attack.damage` della carta. Il dado di Apocalypse Rider e i dadi della specializzazione sono già nella formula (`calculateCompanionStats`), quindi non vengono contati due volte. Le regole fisse (`always`, per esempio il +1 di fuoco dell'eidolon elementale) si aggiungono una volta sola.
- **Note:** spunte e danni a parte (Dilaniare) usano `petTickText` e `petSeparateText`, estratte da `PetAttackRolls` senza cambiare il testo. Ora carta e stampa leggono la stessa funzione.

**Velocità coi nomi:** la terrestre senza nome, le altre con `pets.speed.<tipo>` (volo, nuoto, scalata, scavo), come nella `ClassCompanionPanel` (riga 63-64). Il famiglio usa le sue chiavi `pets.familiar.speed.*`, come la sua carta.

**Testi IT/EN:**
- tutte le etichette passano da `makePrintTranslator(language)`;
- nomi e descrizioni delle capacità vengono da `nameIt` / `descriptionIt`;
- tratti con `localizeTrait`;
- tipi di danno con `localizeSpellDamage`;
- per i mostri, distanze in metri con `convertFeetInItalianText`, come la carta.

**Impaginazione:**
- se le capacità non stanno nella pagina, i testi si accorciano a righe, poi compare «+N altri»; nessun taglio silenzioso;
- la pagina manca se non ci sono compagni;
- i PF hanno lo spazio per scrivere i punti attuali, tranne l'eidolon, che usa i PF dell'evocatore.

**Note, non rilievi:**
- **Il «Compagno» del ranger:** il vantaggio contro la preda (Raffica, dadi di Precisione) dipende dal bersaglio, quindi la stampa giustamente non lo riporta.
- **Il Lanciatore:** la gittata è scritta come tratto «incremento di gittata», con l'etichetta come per gli altri compagni.

## Rinoceronte della megafauna: rilievo preesistente, bassa, fuori dal diff
- **Testo della manovra:** dice «1d8 additional piercing damage, or 2d8 if your rhino is nimble or savage» (Pathfinder #177, testo in `pets.ts:883`).
- **Quando si impara la manovra:** solo con un avanzamento agile, selvaggio o indomito (`pets.ts:76`).
- **Indomito:** non è un nome nuovo per l'agile. Il Lost Omens World Guide (Varisia, compagno della megafauna, righe ~8085-8105) lo descrive come un avanzamento a sé, «a megafauna companion instead can choose to become a savage or indomitable companion». Lo conferma anche la description di Incredible Megafauna Companion: «indomitable or savage animal companion (your choice)».
- **Conclusione:** l'unico rinoceronte che ha la manovra senza essere agile o selvaggio è quello indomito. Il ramo «1d8» del testo vale proprio per lui. Alla lettera, quindi, l'indomito fa **1d8**, mentre `petStrikeOptions.ts` dà 2d8 fisso. Il dato manca solo per il volume #177: il testo che c'è basta per decidere.
- **Correzione proposta (fuori da questa PR):** in `petStrikeOptions.ts`, Carica del Rinoceronte deve fare `stage === 'indomitable' ? '1d8' : '2d8'`. Serve anche lo stadio del compagno tra gli input di `petStrikeExtras`, oppure un flag sulla capacità. La stampa e la carta si allineano da sole, perché leggono la stessa funzione.

## Non verificato
- **Controlli:** test, `tsc -b`, lint, guardie e PDF non li ho lanciati io (S li dichiara non lanciati).
- **Browser:** le ricette 1-10 del report restano al QA.
