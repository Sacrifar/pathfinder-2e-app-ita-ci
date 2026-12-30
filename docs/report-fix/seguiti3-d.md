# Seguiti 3 — D: riserva focus dopo cambio di livello

## Esito
**Punto 1 — parziale: il comportamento descritto nel brief era già giusto, ma c'era un caso reale che riempiva la riserva.**
- Già corretto (test nuovi, verdi prima del fix): con riserva 2/2 e `current` 0, il ricalcolo allo stesso livello, la discesa a massimo 1 e la risalita a massimo 2 lasciano `current` 0; con `current` 2 e massimo che scende a 1 → 1 (e risalendo resta 1). `updateFocusPool` ([recalcSpells.ts](../../src/utils/recalcSpells.ts)) usa `Math.min(pool.current, max)`.
- Difetto trovato: se il massimo scende a **0** (livello sotto il talento/privilegio che dà la riserva, es. Blessing of the Sun Gods al 4) e poi risale, il blocco salvato è `{0,0}` e la regola "riserva appena nata parte piena" (decisione qa-desktop P4) la riempiva: un punto speso tornava pieno. Test rosso prima del fix (`{current:1,max:1}` invece di `{current:0,max:1}`).
- Fix: nuovo campo opzionale `FocusPool.dormantCurrent` ([character.ts](../../src/types/character.ts)). Quando il massimo va a 0 da un valore > 0, i punti correnti si salvano lì; quando il massimo torna > 0, `current = min(dormantCurrent, max)` e il campo viene tolto. Senza `dormantCurrent` (riserva davvero nuova) resta "parte piena".

**Punto 2 — verificato per lettura, non automatizzabile qui.** Riposo ([RestModal.tsx:111](../../src/components/desktop/RestModal.tsx:111), `current = max`) e Refocus (`handleRefocus`, righe ~157-195) e il pulsante di FocusTracker non sono toccati; usano `max`, che resta ≥ 1. Sono logica inline nel componente e il repo non ha testing-library/DOM, quindi non c'è test del clic. Il test `focusPoolLevelChange.test.ts` verifica che una riserva riempita (current = max) resti piena dopo il ricalcolo e che `dormantCurrent` sparisca.

## Correzione dopo revisione
1. **migrateCharacter** ([character.ts](../../src/types/character.ts) ~2277) ricostruiva `focusPool` con solo `current`/`max` e cancellava `dormantCurrent` a ogni ricarica/import. Ora lo conserva se è un numero finito (spread condizionale, mai `undefined`). Test: PG sceso a livello 3 → `JSON.parse(JSON.stringify())` → `migrateCharacter` → livello 4 = `{current:0,max:1}`.
2. **Riposo e Refocus** ([RestModal.tsx](../../src/components/desktop/RestModal.tsx)): portavano con sé un `dormantCurrent` vecchio. Estratte in [recalcSpells.ts](../../src/utils/recalcSpells.ts) due funzioni pure, `withFocusCurrent(pool, current)` (Refocus) e `restFocusPool(pool)` (Riposo lungo), che impostano `current` e tolgono `dormantCurrent`; il componente le usa. Test: spende al 4, scende al 3, riposo, risale al 4 → `{1,1}`; `withFocusCurrent` toglie il ricordo.
- File aggiunti all'area: `RestModal.tsx`. Comandi: vitest su focusPoolLevelChange, character.test, RestModal.test (18 verdi), `tsc -b` e eslint puliti.
- Resta non verificato nel browser il clic su Riposo/Refocus (stesse voci di "Da ricontrollare" sopra).

## Frase della description
Non è un talento: regola di gioco (i punti focus spesi restano spesi fino a Refocus/riposo) e decisione utente "`focusPool.current` è stato di gioco".

## File cambiati
- `src/utils/recalcSpells.ts` (`updateFocusPool`)
- `src/types/character.ts` (campo opzionale `dormantCurrent` in `FocusPool`; fuori dall'area indicata nel brief ma necessario per il tipo)
- `src/utils/focusPoolLevelChange.test.ts` (nuovo, 7 test)

## Comandi
- `npm run generate:pf2e-data` (worktree nuovo; ripristinato `public/assets/themes` con `git checkout`).
- `npx vitest run` su focusPoolLevelChange, archetypeDomainFeats, focusCalculator, longRest, sorcererBloodlineSpells, classFeatFocusSpells, character.test: 73 verdi (+1 poi aggiunto: 7/7 nel file nuovo).
- `npx tsc -b` pulito; `npx eslint` sui 3 file pulito.

## Da ricontrollare nel browser
- Scheda di un PG con Blessing of the Sun Gods (Guerriero, livello 4): spendi il punto focus, scendi a livello 3 e risali a 4 → la riserva deve restare 0/1. Poi Riposo e Refocus → torna 1/1.
- Lo stesso con un PG di classe con focus dal livello 1 (es. Champion): scendere e risalire non cambia la riserva.

## NON verificato
- Clic su Riposo/Refocus/FocusTracker (nessun test DOM disponibile).
- Percorsi in cui `spellcasting` viene ricreato da zero (es. rimozione dell'unica fonte di incantesimi): lì `focusPool` riparte da `{0,0}` e il ricordo non c'è; non riprodotto, quindi non toccato.
- Se il talento viene tolto (non solo livello sceso) e poi riaggiunto, la riserva torna col valore precedente invece che piena: effetto collaterale accettato, da segnalare se non gradito.
- Suite completa non lanciata (regola del coordinatore).
