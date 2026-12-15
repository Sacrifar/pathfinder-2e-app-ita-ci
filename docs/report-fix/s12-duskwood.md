# S12 — Duskwood solo su armature di legno (B375, seguito di S11)

## Esito
Decisione utente applicata: Duskwood (GM Core «Duskwood armor», Treasure Vault p. 9) vale solo per le armature del gruppo `wood`.
- **Select materiale** (ArmorOptionsModal): Duskwood e il legacy `darkwood` compaiono solo se l'armatura base ha `group === 'wood'`. Un materiale già salvato resta sempre nella lista; se l'armatura non è di legno la voce porta il suffisso tradotto «— solo armature di legno» / «— wooden armor only» (chiave `armor.materialWoodOnly`, en.ts e it.ts). Nessun valore salvato viene toccato.
- **Effetto «easy to wear»** (`isEasyToWearMaterial(material, armorGroup)`): duskwood (e darkwood via alias S11) riduce requisito di Forza (−1 sul modificatore) e penalità di velocità (−5 ft) solo con gruppo `wood`; dawnsilver/mithral invariati su qualsiasi armatura. Il gruppo arriva da `LoadedArmor.group`, già presente nel loader: aggiunto `group?` a `ArmorPenaltyInput`; `getArmorPenalties` lo legge da `armor.group`.

## File
- `src/utils/armorPenalties.ts` (+ `armorPenalties.test.ts`)
- `src/utils/armorMaterialOptions.ts` (nuovo, helper del select) + `armorMaterialOptions.test.ts` (nuovo)
- `src/components/desktop/ArmorOptionsModal.tsx`
- `src/i18n/en.ts`, `src/i18n/it.ts` (`armor.materialWoodOnly`)

## Test (vitest)
- Wooden Breastplate (wood, For +2, vel −5) + duskwood: requisito 1, For +1 soddisfatta, check 0, velocità 0; senza duskwood penalità presenti.
- Chain Mail + duskwood/darkwood: risultato identico a nessun materiale (requisito 3, non soddisfatto).
- Dawnsilver su chain mail: ancora attivo.
- PG legacy `darkwood` su armatura di legno: uguale a duskwood.
- Opzioni select: chain mail senza duskwood/darkwood (con dawnsilver); rattan armor con duskwood; duskwood salvato su chain mail resta visibile ed è marcato come ristretto.
- Aggiornati i due test S11/B372 che usavano duskwood su Full Plate (metallo): ora usano una Full Plate con gruppo `wood` (test modificati per la decisione utente, non per ottenere verde).

## Comandi
- `npx vitest run src/utils/armorPenalties.test.ts src/utils/armorMaterialOptions.test.ts src/utils/inventorArmor`: 41 verdi.
- `npx vitest run src/components/desktop/EquipmentOptions.test.tsx`: 4 verdi.
- `npm run check:delegato -- --base lavoro/seguiti`: VERDE (tsc 0 errori, eslint 0 problemi, i18n allineato, dati intatti; area saltata, senza `--allow`).

## NON verificato
- Nessun controllo nel browser; suite completa non eseguita.
- Nel file `docs/report-fix/s11-materiali-scudi.md` c'era una modifica non committata già presente (non mia): non inclusa nel commit.
- Se il suffisso nel testo dell'`<option>` sia leggibile nel select reale (lunghezza) non è visto.

## Da ricontrollare nel browser
- Scheda con Chain Mail → Opzioni armatura → Materiale: niente Duskwood/Darkwood. Con Rattan Armor o Wooden Breastplate: Duskwood presente; con Wooden Breastplate + Duskwood e Forza 12 nessuna penalità di prova/velocità.
- PG con duskwood salvato su Chain Mail: la voce resta selezionata con «— solo armature di legno», nessuna riduzione di Forza/velocità.
