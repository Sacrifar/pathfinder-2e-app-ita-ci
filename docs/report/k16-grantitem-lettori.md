# L-K16-1 — lettori delle voci concesse inattive (rilievi 3-5)

Branch `claude/k16-grantitem-lettori` (da `claude/k16-grantitem-ui`, 5549b596b). Contesto: [k16-grantitem.md](k16-grantitem.md), [k16-grantitem-ui.md](k16-grantitem-ui.md).

## Esito

| Punto | Cosa | Dove | Prova |
|---|---|---|---|
| 3 | `restoreInactive` rimette le voci inattive all'indice che avevano nell'inventario (prima: in coda) | `src/utils/characterRecalculator.ts` | `characterRecalculatorInactiveOrder.test.ts`: inventario A, Tengu Feather Fan (concesso, inattivo a L3), B, C → ordine invariato dopo uno, due e tre ricalcoli |
| 4 | Il riepilogo CA delle opzioni armatura usa `character.armorClass.acBonus` per l'armatura indossata (valore già alterato da `applyGrantedArmorAlterations`, lo stesso di `calculateACWithABP`); un'altra armatura in anteprima mantiene il proprio bonus | `src/utils/armorClassBreakdown.ts` | `armorClassBreakdown.test.ts`: Reinforced Chassis L5 → `armorBonus` 4 (dati: 3); Leather Armor in anteprima → bonus proprio |
| 5 | Le armi concesse inattive ancora `wielded` non contano più per: Clumsy dell'arma Large (`hasLargeWeaponClumsy`, quindi `getEffectiveConditions`), presa a due mani del Magus (`isWieldingTwoHandedMelee`), modalità dell'arma (`weaponPicks`), selettore «arma del boost» dell'Inventore | `weaponCustomOptions.ts`, `magusHybridStudy.ts`, `weaponOptionalModifiers.ts`, `InventorModal.tsx` | `weaponCustomOptionsInactive.test.ts`: Clan Pistol Large impugnata a L5 → Clumsy; stessa a L3 (inattiva, ancora `wielded`) → niente Clumsy; Longsword a 2 mani inattiva → false |

## Note

- `hasLargeWeaponClumsy` accetta un tipo strutturale (non `Character`): si è aggiunto `grantedInactive?` al tipo e il filtro inline, senza importare `grantedItemsActive`.
- `InventorModal.tsx:135` (riga che riscrive l'arma di innovazione) non è un lettore di regole: lasciato com'è.
- `restoreInactive` inserisce a indice originale con `splice` in ordine crescente: se il ricalcolo interno aggiungesse o togliesse voci attive, l'indice è limitato alla lunghezza (nessuna perdita).

## Verifiche

- `npx vitest run` sui 4 file (3 nuovi/estesi + `grantedItemsInactive.test.ts`): 16 test verdi.
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- Non eseguita la suite completa (la lancia il coordinatore). I 3 test rossi preesistenti di `grantedItems.test.ts` («talento salvato con il rawId») non sono stati toccati né rilanciati.
- Non verificato nel browser: i punti sono di logica; l'unico cambio UI è il filtro delle opzioni del selettore Inventore.
