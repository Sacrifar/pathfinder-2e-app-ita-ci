# Revisione PR #602: bassi del QA n260 (oggetti)

Branch `claude/fix-qa-n260-oggetti` (head 13b930a4a), base 47cba788d. Revisione del solo codice: nessun test lanciato, nessun browser.

I due commit annunciati (Ingombro in `ArmorOptionsModal:254` e titolo «PF attuali» del riquadro dello scudo) **non sono ancora nella head**: da rivedere quando arrivano.

## Esito

**0 alte, 0 medie, 1 bassa.**

## Rilievi

### Bassa

**B1. «Arma grande» con la g minuscola accanto ad «Arma Grande».**
- Dove: `src/i18n/it.ts:2296`, `'weapons.isLarge': 'Arma grande'`. È l'etichetta della spunta nelle opzioni dell'arma.
- Cosa succede: dopo questa PR le stringhe vicine dicono «Arma Grande: prezzo ×2» (4846) e «Maldestro 1 (arma Grande)» (4850). Nel testo di aiuto le taglie sono maiuscole («Piccola o Media», «arma Grande»), e così il nome dell'oggetto («Spada Lunga Grande»).
- Effetto: nella stessa finestra la spunta e la nota del prezzo scrivono la taglia in due modi diversi.
- Correzione proposta: `'Arma Grande'`. In inglese è già «Large Weapon».

## Punti controllati senza rilievi

**1. «Durezza» nelle opzioni dello scudo**
- Il riquadro delle statistiche usa `t('ui.hardness')`: «Durezza» / «Hardness», chiave già presente in `it.ts:3646` ed `en.ts:3640`.
- «Sovrascrivi durezza» resta solo come etichetta del campo per cambiare la durezza (`ShieldOptionsModal.tsx:332`), dove è corretta.
- Il test controlla l'etichetta.

**2. Ingombro dell'arma Grande nel dettaglio**
- Il dettaglio di `GearPanel` legge `selectedEntry?.bulk`, lo stesso valore della riga dello zaino (`formatBulk(item.bulk)`), e ripiega sul catalogo se la voce non ce l'ha. `??` tiene lo 0 delle voci senza Ingombro.
- La stampa usa `getEquipmentItemBulk` sulla stessa voce.
- Per gli oggetti in pila il dettaglio resta per unità, come la riga dello zaino; la stampa mostra la pila, come prima.
- Il test DOM confronta riga, dettaglio e stampa in italiano e in inglese.

**3. «Large» → «Grande»**
- `it.ts:4846`, `4850` e `4851` sono corretti.
- Nessun altro «Large» resta nei valori di `it.ts`.

## Da ricontrollare nel browser

1. **Scudo, finestra delle opzioni** (`O3S3-guerriero-rune-armatura-scudo-L8`), Difesa → opzioni dello Scudo d'Acciaio. Atteso: il riquadro delle statistiche dice «Durezza: 5»; il campo per cambiarla resta «Sovrascrivi durezza».
2. **Arma Grande, Ingombro.** Spada Lunga con la spunta «Arma grande», salvata e riposta. Atteso: Equipaggiamento → riga «2», dettaglio «Ingombro: 2», stampa (`/sheet/:id/print`) «2», a 1440 e 375.
3. **Testi della spunta.** Opzioni della Spada Lunga con la spunta. Atteso: «Arma Grande: prezzo ×2»; nella scheda Armi, con l'arma impugnata, «Maldestro 1 (arma Grande)» con il suggerimento al passaggio del mouse; etichetta della spunta «Arma Grande» dopo B1.

## Commit nuovi (fino a 2331a3b69, head 4aba7bd70)

Commit rivisti: `a82c21f58` (Ingombro nelle opzioni dell'armatura, titolo delle statistiche dello scudo), `c339906bd` («Arma Grande», cioè B1) e `2331a3b69` (un solo calcolo dell'Ingombro, +1 all'armatura trasportata).

**Esito: 0 alte, 1 media, 0 basse.** B1 è corretta.

### Media

**M1. La fixture O3S4 riceve un talento che il personaggio non può prendere, e la scelta nasconde la regola nuova.**
- Dove: `scripts/qa/fixtures/O3S4-ranger-piastre-L4.json` e `src/utils/__fixtures__/qaFixturesO3S4.ts:178`, dove è aggiunto `Hefty Hauler` al livello 2, slot di abilità.
- Il talento non è legittimo per questo personaggio: Hefty Hauler richiede «trained in Athletics» (`feats/skill/level-1/hefty-hauler.json`, `prerequisites`). Il Ranger della fixture ha Atletica **non addestrata**; le abilità addestrate sono Intimidire, Natura, Religione, Sopravvivenza e Sapienza della Scrittura.
- È aggiunto solo per riavere i numeri vecchi. Con la regola corretta il personaggio porta 4 (Armatura Completa indossata) + 3+1 (Mezza Armatura di scorta) = 8 Ingombro, con Forza 14: il limite è 5 + 2 = 7, quindi è **Ingombrato**, e lo è anche dopo «Scambia» (3 + 4+1 = 8). È il comportamento giusto al tavolo, e la ricetta lo deve mostrare, non aggirarlo.
- Correzione proposta:
  - lasciare la fixture com'era, senza Hefty Hauler;
  - aggiornare i numeri attesi della ricetta e del `check` con la penalità di Ingombrato. Va verificato a schermo quanto cambia la CA (Maldestro 1, in genere −1 se la Destrezza non è già limitata dalla Des massima). Nel calcolo della ricetta conta Des +3 con limite +1 della piastra, quindi l'effetto preciso sulla CA va letto dal codice delle condizioni, non supposto;
  - aggiungere un'asserzione esplicita «Ingombrato con la Mezza Armatura di scorta» (per esempio `getBulkStatus(c).currentBulk === 8` e lo stato oltre il limite), che documenta la regola nuova.
- Non è un «test riscritto per avere verde»: la regola è cambiata a ragione, quindi cambiano i numeri attesi, con il motivo scritto accanto.
- In alternativa, se la ricetta deve restare senza Ingombro: aggiungere a mano un talento legittimo e coerente (per esempio Atletica addestrata più Hefty Hauler, o meno oggetti). Però cambia lo scenario del QA e va deciso dal coordinatore.

### Punti controllati senza rilievi

**1. Regola dell'armatura trasportata**
- Player Core, «Armor Statistics», voce Bulk (txt, circa riga 20890): l'Ingombro della tabella si intende indossata; «A suit of armor that's carried usually has 1 more Bulk than what's listed here (or 1 Bulk total for armor of light Bulk).»
- `carriedArmorBulk`: da L a 1 e altrimenti +1, come il manuale.
- Il caso trascurabile → L non è nel manuale (che dice «usually»), ma è `Bulk.increment` di Foundry: scelta coerente e dichiarata. Vale anche per le vesti, che sono armature della categoria senza armatura.

**2. Un solo calcolo**
- `getBulkReader` è usato da:
  - totale (`getBulkStatus`);
  - capienza e riduzione dei contenitori (`bulkOf.total`);
  - riga dello zaino (`unit`);
  - dettaglio;
  - stampa (`total`);
  - esportazione testo (`statBlock`, `unit`);
  - opzioni armatura.
- Le eccezioni sono riportate dentro lo stesso lettore:
  - interruttori di Ingombro degli oggetti (`getToggledBulk`);
  - Armatura del Sacerdote Guerriero (solo quella indossata, minimo 1);
  - Addestramento nel Reggimento Corazzato (armatura pesante −1, anche trasportata, minimo 0);
  - Costruzione Pesante (solo l'armatura indossata, con la categoria e l'Ingombro della Tuta).
- I vecchi lettori diretti di `item.bulk` per riga e stampa non restano; `getEquipmentItemBulk` resta per gli oggetti che non sono armature, con le confezioni (frecce…) invariate.

**3. Casi limite**
- **Armatura in un contenitore:** non è indossata, quindi +1, e la riduzione del contenitore si calcola sul valore già aumentato. È la stessa logica di Foundry.
- **Scudi:** `getArmor()` non contiene gli scudi, che restano col loro Ingombro.
- **Armatura indossata:** si riconosce dalla voce nello slot Difesa (`getEquippedArmorEntry`: id più `instanceId`), non dal flag `worn`. Due copie uguali: solo quella indossata pesa il valore di tabella. Una pila con `quantity` 2 conta una indossata e una trasportata.
- **Ingombro scritto a mano:** l'override sta in `item.bulk` ed è trattato come valore da indossata, quindi la copia trasportata ne ha 1 in più. È coerente, perché il campo sta nelle opzioni dell'armatura, accanto all'Ingombro da indossata; il test lo fissa. Diverso dall'arma, dove l'override vince su tutto: è una scelta motivata, non un rilievo.
- Nulla di calcolato viene salvato nella voce.

**4. Altri due commit**
- Opzioni armatura: l'Ingombro mostrato viene dallo stesso lettore.
- Riquadro dello scudo: «Statistiche attuali» / «Current Stats», chiave nuova in entrambe le lingue, al posto di «PF attuali» ripetuto nel titolo.
- `weapons.isLarge` = «Arma Grande».

### Righe in più da ricontrollare nel browser

4. **`O3S4-ranger-piastre-L4` dopo M1.** Equipaggiamento: l'Armatura Completa dei Cavalieri Infernali indossata pesa 4, la Mezza Armatura di scorta 4 (3+1). Totale 8 su limite 7, barra «Ingombrato». CA e ricetta coi numeri aggiornati.
5. **Armature trasportate.**
   - Una Cotta di Maglia di scorta pesa 3 in zaino, dettaglio, stampa, esportazione di testo e totale.
   - Delle vesti (L) di scorta pesano 1; un'armatura trascurabile di scorta pesa L.
   - Messe in uno zaino, contano 3 per la capienza.
   - Lo Scudo d'Acciaio non cambia.
6. **Scudo, opzioni:** il titolo del riquadro dice «Statistiche attuali».

### Riepilogo dei commit nuovi

0 alte, 1 media (M1: Hefty Hauler aggiunto alla fixture O3S4 senza il prerequisito di Atletica addestrata, solo per non vedere l'Ingombro), 0 basse. La regola +1 è verificata sul Player Core; un solo calcolo, eccezioni e casi limite sono corretti.

## RIEPILOGO

0 alte, 0 medie, 1 bassa (B1: `it.ts:2296` «Arma grande» → «Arma Grande», per coerenza con le stringhe corrette in questa PR). I commit su `ArmorOptionsModal` e «PF attuali» non sono ancora nella head.
