# Fix KO del QA K16, percorso P3: arma concessa inattiva e impugnata invisibile

Branch `claude/vigilant-allen-5a616c` (da `origin/lavoro/k16-fix` cf86c1e42). Report del QA: `docs/report/qa-k16.md` (P3).

## Causa

Due nascondigli che si sommavano:
1. `getEquippedStrikeItems` (`src/utils/strikeData.ts`) legge `activeEquipment(character.equipment)` (lotto «lettori»): la voce inattiva veniva scartata prima che `WeaponsPanel` la vedesse, quindi il ramo «carta grigia» del pannello non era mai raggiunto.
2. L'inventario: `getWornItems` (`src/utils/inventoryData.ts`) esclude TUTTE le voci `wielded` («le armi impugnate stanno nel pannello Armi»). Una voce inattiva impugnata non finiva quindi in nessuna sezione di `GearPanel` (né Indossato, né Pronto, né contenitore).

## Fatto

- `getEquippedStrikeItems(character, allWeapons, { includeInactive })` (`strikeData.ts`): con `includeInactive: true` (solo il pannello Armi) aggiunge, DOPO i colpi attivi (anche con una posizione di combattimento attiva), le armi impugnate con `grantedInactive`. Senza l'opzione (stampa, `getStrikeRows`, ogni altro lettore) la lista è identica a prima: i lettori restano su `activeEquipment`.
- `getStrikeLine` (`strikeData.ts`): per una voce inattiva non calcola il tiro d'attacco (`baseAttackBonus` 0, `attackWithMAP` «—») e restituisce `inactive: true`.
- `WeaponsPanel.tsx`: legge la lista con `includeInactive`; la carta grigia già esistente (`.weapon-card.granted-inactive`, etichetta «Inattivo», investitura assente, tiro d'attacco e 1H/2H disabilitati) ora si vede; in più «Opzioni» e «Riponi» sono disabilitati con lo stesso tooltip «Oggetto inattivo: non si può impugnare né indossare» (riporre la renderebbe una voce «pronta» attivabile), l'etichetta del tiro non dice «+0», Tiro Mistico (`hasBowOrCrossbow`) non conta archi inattivi. Resta il pulsante di rimozione (già con la conferma «NON ti verrà ridato»).
- `inventoryData.ts` (`getWornItems`): include le voci impugnate **inattive**, così compaiono in «Indossato» come riga grigia «Inattivo» (`GearPanel` ha già grigio, etichetta, non trascinabile, `−` con conferma). Le impugnate attive restano nel pannello Armi come prima.
- Non toccati: i lettori di regole, ingombro, investiti, Clumsy, presa Magus ecc. (restano su `activeEquipment`); la stampa non elenca l'arma inattiva (provato).

## Prove

- `src/components/desktop/GearPanelGrantedWeapon.test.tsx` (6, PG Nano + Clan Pistol impugnata → Umano → Nano):
  da Nano pistola attiva con attacco e non nell'inventario; da Umano voce nei dati `grantedInactive + wielded`; (1) lista Armi con la pistola marcata inattiva, ultima; (2) nessun attacco calcolato (`inactive`, 0, «—»), lista senza opzione e righe di stampa senza la pistola, colpi attivi invariati; (3) inventario: riga `granted-inactive` «Inattivo» con «Pistola del Clan»; tornando Nano: attiva, una sola copia, impugnata, di nuovo con attacco e fuori dall'inventario.
- `src/components/desktop/WeaponsPanelGrantedInactive.test.tsx` (2, render del pannello): attiva = carta normale con pulsante d'attacco; inattiva = `weapon-card granted-inactive`, «Inactive», attacco `disabled`, `remove-weapon-btn` presente, bonus «—».
- Test mirati (`grantedItems*`, `strikeData`/`printStrikes`/`printInventory`, `GearPanel*`, `WeaponsPanel*`, `GearSell*`): 10 file, 72 test verdi. `npx tsc -b` pulito, eslint 0 problemi, `check:delegato --base lavoro/k16-fix` VERDE.
- Non provato: scudo/armatura inattivi (non toccati da questo fix); i clic su rimozione/conferma (nessun DOM nei test); la suite completa.

## CSS

Nessuna modifica CSS (riuso delle classi `.weapon-card.granted-inactive` e `.gear-item.granted-inactive` già in `desktop.css`).

## Da ricontrollare nel browser (1440 e 375 px)

1. PG Nano con Clan Pistol: Inventario → dettaglio → «Impugna»; poi cambia la stirpe in Umano (o scendi sotto il livello del talento). Scheda → Armi: dopo il Pugno compare la carta grigia «Pistola del Clan» con «Concesso da…» e «Inattivo», tiro d'attacco spento (tooltip), bonus «—», «Opzioni» e «Riponi» spenti, il cestino attivo.
2. Stesso PG → Inventario: nella sezione «Indossato» c'è la riga grigia «Pistola del Clan» «Inattivo» (non trascinabile, `+` spento); il `−` chiede «…NON ti verrà ridato» e, confermando, la voce sparisce da Armi e Inventario e non ricompare al ricalcolo.
3. Tornare Nano: la carta torna normale in Armi (attacco attivo), nessuna riga nell'inventario. A 375 px la carta grigia e la riga restano leggibili senza overflow.
