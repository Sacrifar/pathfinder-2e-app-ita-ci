# sf2-versatile-font: Versatile Font riconosciuto anche per _id in tutti i lettori

## Esito
Fatto. Branch `lavoro/sf2-versatile-font` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push.

## File e comportamento
- `src/utils/clericDivineFont.ts`: `VERSATILE_FONT_ID = 'yZ7EcM9CLddZz8Hl'` esportata (foglia di import: dipende solo da deities e featSlotUsage, nessun ciclo); `hasVersatileFont` riconosce slug, `versatileFont` e `_id` (già passava da `getActiveFeats`). Da lì dipendono `getDivineFontType`, `getDivineFontInfo` e `ClericModal` (`canChooseFont`, badge «Font Versatile»).
- `src/utils/classSpellExtras.ts`: la costante locale è stata tolta e importata da `clericDivineFont.ts` (una sola fonte).
- Grep di altri riconoscimenti solo per slug (`versatile-font|versatileFont|Versatile Font` in `src`, esclusi dati e i18n): solo `ClericModal.tsx` (usa `hasVersatileFont`, quindi coperto), `types/character.ts` (commento) e i due file sopra. Nessun altro punto.
- `hasVersatileFont` non applica il filtro di livello della voce (a differenza di `getCharacterFontSpells`): comportamento preesistente, non cambiato.
- Test nuovo `src/utils/clericDivineFont.test.ts` (3): la costante coincide con il `rawId` dei dati; slug, camelCase e `_id` danno lo stesso risultato in `hasVersatileFont`, `getDivineFontInfo` e `getCharacterFontSpells`; con `featId` = `_id` in slot archetipo e Archetipo Gratuito spento non vale, acceso sì.
- Mutazione a mano (tolto `|| VERSATILE_FONT_ID` da `hasVersatileFont`): 2 test rossi; ripristinato.

## Comandi eseguiti
- `npx vitest run` clericDivineFont.test, archetypeActiveReaders.test, classSpells.test: 32 verdi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow ...`: vedi messaggio al coordinatore.

## Da ricontrollare nel browser
- Chierico con Versatile Font salvato dal selettore (featId = `_id`): scheda/ClericModal mostra «Font Versatile» e non chiede la scelta heal/harm. Non provato.

## Non verificato
Suite completa.

## Lezione nuova / Candidato hook / Candidato strumento
Candidato strumento: i riconoscimenti `featId === 'slug'` senza `_id` si ripetono (Versatile Font due volte): un test d'audit che per ogni `has*` che confronta slug letterali verifichi anche il `_id` dai dati.
