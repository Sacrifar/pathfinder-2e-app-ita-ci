# Regressione: tradizione del Bardo con Perfect Ki (seguitiR1.test.ts)

**Esito**: corretto, 1 file toccato (`src/utils/classSpellExtras.ts`), nessun commit.

**Causa**: colpevole B378 (cd23cc8f, `rebuildBaseSlots` per Bardo e "altri incantatori"). Nel test il Bardo non passa da `initializeSpellcastingForClass`: ha solo il blocco segnaposto (tradizione di ripiego `arcane`, nessun rango) creato prima di `processClassSpellExtras`. `rebuildBaseSlots` lo popolava con gli slot della tabella; in `processDevotionSpells` (recalcSpells.ts ~496) il ramo che fa valere la tradizione di un talento (Student of Perfection / Perfect Ki, Shadow Magic) richiede `spellSlots` vuoto, quindi non scattava più e la tradizione restava `arcane`.

**Fix**: `rebuildBaseSlots` lascia com'è un blocco senza alcun rango (mai impostato per la classe: non c'è nulla che "segua il livello"). Un blocco inizializzato ha sempre almeno un rango, quindi B378 (livello giù/su con solo `recalculateCharacter`) non cambia.

**Verifiche**: `npx vitest run src/utils/seguitiR1.test.ts src/utils/spellSlotsRecalc.test.ts src/utils/__reference__` = 10 file, 857 test verdi; `npx tsc -b` pulito; eslint sul file pulito. NON eseguita la suite completa.

`npm run check:delegato -- --shared --allow "src/utils/classSpellExtras.ts,docs/report-fix/regressione-tradizione-bardo.md"`: VERDE.

**Nota di design**: il test copre un Bardo "non inizializzato" (percorso artificiale); in una scheda reale la tradizione occult arriva dalla config di classe.
