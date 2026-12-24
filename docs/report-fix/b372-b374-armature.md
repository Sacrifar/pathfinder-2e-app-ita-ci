# B372, B373, B374: armature (seguiti di B371)

Esito: fatto. B373 coperto solo per la Forma Selvatica del Druido (unico stato affidabile sulla scheda); resta una decisione per le altre forme da battaglia.

## Cosa è cambiato
- **B372** `armorPenalties.ts`: `ArmorPenaltyOverrides.material`; con `dawnsilver` o `duskwood` (stessa regola, GM Core «Dawnsilver/Duskwood Armor») la Forza richiesta scende di 1 sul modificatore (−2 sul punteggio) e la penalità alla velocità propria dell'armatura di 5 ft. Un override manuale della velocità resta il valore finale. `inventorArmor.ts` `getEffectiveArmorPenalties` legge il materiale da `getEquippedArmorEntry(character).customization.material`: i quattro punti di chiamata (riquadro Difesa, layout desktop, movimento, personaggi di riferimento) non cambiano. Il bonus Bulk −1 non è toccato (non fa parte di questo bug).
- **B373** `inventorArmor.ts`: nuova `isInBattleForm(character)` (Forma Selvatica attiva, Forma Umanoide esclusa perché non è una forma da battaglia). In forma da battaglia `getEffectiveArmorPenalties` azzera penalità alle prove e alla velocità e spegne `noisy` (Player Core: «Ignore your armor's check penalty and Speed reduction»).
- **B374** `armorPenalties.ts` `remainingStealthPenalty(result)`; `DefensePanel.tsx` mostra «Penalità 0 • Furtività −2 • …» quando un'armatura Rumorosa con Forza sufficiente lascia la penalità su Furtività. Stringhe `armor.stealthShort` e `armor.noisyStealthHint` in en.ts/it.ts. Nessuna versione mobile del riquadro usa queste penalità.

## Prove
- `armorPenalties.test.ts` (Armatura Completa For +4, −10 ft: con Dawnsilver e For 16 nessuna penalità alle prove; senza Dawnsilver penalità; Forza non soddisfatta con Dawnsilver: penalità e velocità −5; duskwood; override manuale; `remainingStealthPenalty`).
- `inventorArmor.test.ts`: personaggio completo con materiale in inventario; Forma Selvatica (Forma Animale) in cotta di maglia → Furtività senza −2 anche con For 16; Forma Umanoide e forma spenta non cambiano nulla.
- Eseguiti: i due file, `__reference__`, `recalcMovementSenses`, `sheetStats`, `initiativeSkill` (126 test verdi), `tsc -b` pulito.

## Differenze dal brief
- La velocità attesa nel brief («−5 ft» per Armatura Completa Dawnsilver con For 16) è −10 +5 (materiale) +5 (Forza soddisfatta) = 0: il test asserisce 0.
- `inventorArmor.test.ts` aggiunto ai file toccati (test della forma da battaglia).

## NON verificato / decisione richiesta
- **Forme da battaglia lanciate come incantesimo** (Forma Animale di un Mago, ecc.): la scheda non ha uno stato (gli effetti `spell-effect-*-form` con la regola BattleForm non sono nella libreria effetti). Non ho inventato un toggle. Per coprirle serve una scelta di design (es. interruttore «forma da battaglia attiva» manuale). Nel brief la prova era un Guerriero: quel caso resta scoperto.
- Mai verificato nel browser.

## Da ricontrollare nel browser
- Riquadro Difesa a 1440 e 375: Guerriero con cotta di maglia (Rumorosa) e For 16 → «Penalità 0 • Furtività −2 • Velocità 0 ft • For +3», suggerimento al passaggio del mouse; a 375 la riga non deve andare a capo in modo brutto.
- Armatura Completa in Dawnsilver (Personalizzazione armatura → materiale) con For 16: «Penalità 0 • Velocità 0 ft • For +3».
- Druido con Forma Animale attiva e armatura con penalità: riga e Furtività senza penalità.
