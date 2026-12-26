# sf2-versatile-font-livello: Versatile Font sopra il livello del PG non ha effetto

## Esito
Fatto. Branch `lavoro/sf2-versatile-font-livello` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push.

## File e comportamento
- `src/utils/clericDivineFont.ts` `hasVersatileFont`: aggiunto il filtro `(feat.level ?? 1) <= (character.level || 1)` (stesso schema di `getCharacterFontSpells` in `classSpellExtras.ts`). Una voce presa a un livello sopra quello attuale non ha effetto; resta in `feats` (builder) e torna salendo di livello. Livello della voce mancante: ripiego su 1.
- Effetti a catena (verificati nei test): `getDivineFontInfo(...).versatileFont` e `getDivineFontType` (da `hasVersatileFont`), `ClericModal` (`canChooseFont`, badge «Font Versatile») e `getCharacterFontSpells` (già filtrato) sono coerenti tra loro.
- `src/utils/clericDivineFont.test.ts`: test nuovo «livello della voce» (slug e `_id`): PG L4 con Versatile Font preso a L6 → `hasVersatileFont` false, `versatileFont` false, `getCharacterFontSpells` senza `harm`, `feats` ancora 1 voce; a L6 → true, true, `heal`+`harm`. Voce senza livello → true.
- Mutazione a mano (tolto il filtro): test ROSSO; ripristinato (`git diff` mostra solo la correzione).

## Comandi eseguiti
- `npx vitest run` clericDivineFont.test, gapFixes.test, classSpells.test, archetypeActiveReaders.test: 41 verdi.
- `check:delegato`: vedi messaggio al coordinatore.

## Da ricontrollare nel browser
- ClericModal con Versatile Font preso a un livello sopra quello attuale (scendere di livello): niente badge «Font Versatile», torna la scelta heal/harm se la divinità lo permette; risalendo il badge torna.

## Non verificato
Suite completa. `hasHealingHands`/`hasHarmingHands` (stesso file) non hanno il filtro di livello: fuori dal compito, da valutare.

## Lezione nuova / Candidato hook / Candidato strumento
nessuna.
