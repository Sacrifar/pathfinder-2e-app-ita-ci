# B371: tratti d'armatura Rumorosa (noisy) e Flessibile (flexible) nella penalità alle prove

## Esito
Fatto. La penalità alle prove dell'armatura ora tiene conto dei due tratti.

## Regole (Player Core, `PF 2e - Player Core.txt` ~20842-20960, tabella armature ~21008-21015)
- Penalità alle prove: la prendi nelle prove di abilità basate su Forza e Destrezza, tranne quelle con il tratto attacco. «If you meet the armor's Strength threshold, you don't take this penalty.»
- Flexible: «You don't apply its check penalty to Acrobatics or Athletics checks.»
- Noisy: «The armor's check penalty applies to Stealth checks even if you have the required Strength modifier.»
- Nessuna altra eccezione. Le prove con il tratto attacco restano escluse: la penalità vive solo nelle prove di abilità (`calculateSkills`), i tiri per colpire non la usano.
- Dati: Cotta di maglia = `strength 3` (modificatore), `checkPenalty -2`, tratti `["flexible","noisy"]`; Corazza a piastre (Full Plate) ha solo `bulwark`, Corazza (Breastplate) nessun tratto.

## Modifiche
- `src/utils/armorPenalties.ts`: `ArmorPenaltyInput.traits`, `ArmorPenaltyResult.noisy/flexible`, e `armorCheckPenaltyForSkill(ability, penalty | ArmorPenaltyResult, skillId?)`: Acrobazia/Atletica a 0 con flexible; Furtività con noisy usa `baseCheckPenalty` (anche con la Forza richiesta, override di penalità compreso); altre prove For/Des invariate. Con un numero come secondo argomento il comportamento è quello di prima.
- `src/utils/sheetStats.ts` (`calculateSkills`): passa l'intero risultato e l'id abilità.
- I tratti arrivano già dal loader (`LoadedArmor.traits` = `system.traits.value`), e dal Peso Pesante dell'Inventore (`applyHeavyConstruction` li conserva): nessuna modifica a loader o tipi.
- Chi usa la penalità: solo `calculateSkills` (grep: `sheetStats.ts:285`; `DefensePanel`/`DesktopCharacterLayout` calcolano il risultato con `getEffectiveArmorPenalties` e lo passano; `recalcMovementSenses` usa solo la penalità di velocità).

## Prove (`src/utils/armorPenalties.test.ts`, scritti prima del fix)
Guerriero L1, abilità addestrate (bonus competenza 1+2 = 3), Cotta di maglia vera dal loader:
- For 16 (+3), Des 14 (+2): Furtività = 2+3−2 = **3** (noisy); Atletica = 3+3 = 6; Acrobazia = 2+3 = 5; Rapina = 5 (Forza soddisfatta).
- For 14 (+2, sotto soglia): Atletica 5 e Acrobazia 5 (flexible), Furtività 3 e Rapina 3 (−2).
- Corazza (non flexible) con For 14: Atletica e Acrobazia 3 (−2). Corazza con For 16: Furtività 5 (nessuna penalità).
- Override di penalità −4 con noisy e Forza soddisfatta: Furtività −4, Rapina 0.

Eseguiti: `npx vitest run` su armorPenalties, sheetStats, inventorArmor, initiativeSkill, penaltyStacking, ancestryBackgroundEffects (6 file, 100 test verdi), `npx tsc -b` pulito, `npx eslint` sui 3 file toccati pulito.

## Non verificato / note
- Il riquadro «Controllo X • Velocità Y» di `DefensePanel.tsx` (riga ~742) mostra `checkPenalty` generico (0 con Forza soddisfatta): con noisy la Furtività ha comunque la penalità, non indicata lì. Non toccato (fuori area).
- Prove con il tratto attacco: nessuna applicazione, già escluse.

## Da ricontrollare nel browser (1440 e 375 px)
- Scheda con Guerriero For 16, Des 14, Cotta di maglia equipaggiata, Furtività/Atletica/Acrobazia addestrate: tab Abilità: Furtività con −2 (tooltip/dettaglio armatura), Atletica e Acrobazia senza penalità.
- Stesso PG con For 14: Atletica/Acrobazia senza penalità, Furtività e Rapina −2.
- Sostituire la Cotta con una Corazza (For 14): Atletica e Acrobazia tornano a −2.
