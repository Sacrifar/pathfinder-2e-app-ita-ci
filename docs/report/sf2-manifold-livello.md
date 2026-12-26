# sf2-manifold-livello: report

**Esito**: corretto. `getChosenClassFeatures` (Inventore, modifica di livello 8) ora usa `getEffectiveFeats` invece di `getActiveFeats`, come `inventorWeapon.getActiveWeaponModifications` e `InventorModal`: la voce Manifold Modifications deve essere già presa al livello del personaggio. Stesso confronto `f.featId === 'manifold-modifications'`.

**File cambiati**
- `src/utils/classFeatureChoices.ts`: import e condizione (riga 147).
- `src/utils/inventorArmor.test.ts`: nuovo test «the generic class-feature pipeline ignores the level 8 slot…» (PG L8 con voce a L10 → Heavy Construction assente in `getReachedClassFeatures`; L10 → presente; senza voce → assente; voce a L8 → presente).

**Prova**: il test è rosso sul codice precedente (verificato rimettendo temporaneamente il vecchio controllo) e verde con la correzione.

**Comandi**
- `npx vitest run` su activeRules, importCycles, inventor* (7 file), rawFeatsReads.audit, inventorArmor: 11 file, 91 test verdi.
- `npx tsc -b`: nessun errore. `npx eslint` sui 2 file: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio al coordinatore.

**Non verificato**: suite completa; browser.

Lezione nuova: nessuna.
