# Fix V7: Guarigione/Danno a 2 azioni, cura extra a rango elevato

**Esito**: corretto. Guarigione/Danno rango 3 a 2 azioni dà `extraHealing` 24 (era 8); rango 1 → 8, rango 10 → 80; 1 e 3 azioni → nessuna cura extra; il danno (3d8) non cambia; Force Barrage non toccato.

## Causa
Ipotesi del coordinatore confermata. `SpellsPanel.getHeightenedDisplay` (riga ~649) crea per ogni slot una copia `{ ...base, baseRank: base.rank, rank: slotRank, heightenedLevel: slotRank, ...damage elevato }`. `SpellRow` e `handleOpenDiceBoxForSpell` passano a `getSpellVariant` quella copia, quindi in `spellVariants.ts` `base = spell.rank` valeva già 3 e `8 * max(1, 3 - 3 + 1) = 8`. Il danno risultava giusto solo perché la copia ha già i dadi elevati.

## Correzione
`src/utils/spellVariants.ts`: il bonus a 2 azioni usa il rango proprio dell'incantesimo `ownRank = max(1, spell.baseRank ?? spell.rank ?? 1)` (con l'originale `baseRank` è assente e vale `rank`, con la copia vale il rango base reale). Il calcolo dei dadi resta com'era (parte da `spell.rank` della copia, già elevata: usare `baseRank` anche lì la eleverebbe due volte). Nessun chiamante modificato; `magusSpellstrikeStrike` usa solo `.damage`, invariato.

## File cambiati
- `src/utils/spellVariants.ts`
- `src/utils/spellHeightening.test.ts`: nuovo test (Heal e Harm, ranghi 1/3/10, originale e copia elevata come la passano i chiamanti: extraHealing 8/24/80 e danno 1d8/3d8/10d8 a 2 azioni; nessuna cura a 1 e 3 azioni). I test esistenti (Force Barrage, Heal 2 azioni) restano.

## Comandi
- `npx vitest run src/utils/spellHeightening.test.ts src/utils/spellRollModifiers.test.ts`: 68 test passati.
- `npm run check:delegato -- --base fix/buff-seguiti-2`: ESITO VERDE (residui, stili, i18n, dati, `tsc -b` 0 errori, eslint 0 problemi; controllo d'area saltato per mancanza di `--allow`).

## NON verificato
- Nessuna prova nel browser. Non ho provato le righe innate/oggetti: dal grep, tutti i chiamanti reali sono `SpellRow`, `handleOpenDiceBoxForSpell` e `magusSpellstrikeStrike` (solo danno); se una riga innata passa un incantesimo con `baseRank` diverso dal rango proprio, il risultato seguirebbe quel `baseRank`.
- Suite completa, tsc e lint integrati non eseguiti da me oltre al check:delegato.

## Da ricontrollare nel browser
Guarigione preparata rango 3 e Stregone spontaneo con Guarigione elevata a 3: selettore a 2 azioni → riga "3d8 vitalità (+24 cura)" e tiro Cura +24; rango 1 → +8; Danno (Harm) uguale; 1 e 3 azioni senza "+N cura".
