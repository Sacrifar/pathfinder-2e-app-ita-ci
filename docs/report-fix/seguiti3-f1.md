# Report seguiti3-f1: riserva focus persa alla ricarica

## Esito
Punto 1 risolto con test. Punto 2: nessun bug con il Champion completo; il 1/1 compare solo senza fonte (spiegato sotto, non toccato).

## Causa (punto 1)
`initializeSpellcastingForClass` ([spellcastingInitializer.ts](../../src/utils/spellcastingInitializer.ts), ramo "non incantatore") scarta l'intero blocco `spellcasting` se non contiene incantesimi di focus/innati/noti/slot/rituali. Il Guerriero a livello 3 (sotto Blessing of the Sun Gods) non ha focus spell, quindi il blocco con `focusPool: {0, 0, dormantCurrent: 0}` veniva tolto a ogni caricamento (`prepareStoredCharacter` in `CharacterSheetPage`) e il ricalcolo lo ricreava da zero: risalendo, 1/1. `migrateCharacter` era innocente (conserva `dormantCurrent`, già coperto da test): bisect passo per passo, il valore sparisce solo in `initializeSpellcastingForClass`.

## Modifica
- [spellcastingInitializer.ts](../../src/utils/spellcastingInitializer.ts): la condizione `keep` include `sc.focusPool?.dormantCurrent !== undefined` (3 righe con commento). Se la fonte viene tolta, `updateFocusPool` elimina già `dormantCurrent`, quindi il blocco vuoto torna a essere scartato al caricamento successivo.
- Nuovo [focusPoolReload.test.ts](../../src/utils/focusPoolReload.test.ts): riproduce i passi di `prepareStoredCharacter` (migrate → migrateFeatIds → tracking dedizioni → initializeSpellcastingForClass → recalculate) dopo `JSON.parse(JSON.stringify())`.
  - Guerriero 4 con Bright Lion Dedication + Blessing of the Sun Gods (Fuoco): spendi, scendi a 3 (`{0,0,dormant 0}`), ricarica (resta `{0,0,dormant 0}`), risali = `{current 0, max 1}`. Prima della correzione falliva proprio sulla ricarica.
  - Champion 4 con divinità (font heal) e Lay on Hands: salvato 0/1, caricato 1 e 2 volte = 0/1.

## Secondo giro (revisione + decisione del coordinatore)
- `prepareStoredCharacter` spostata da `CharacterSheetPage.tsx` in [prepareStoredCharacter.ts](../../src/utils/prepareStoredCharacter.ts) (stesso corpo; la pagina la importa e perde gli import ormai inutili: `migrateCharacter`, `initializeSpellcastingForClass`, `recalculateDedicationTracking`, `migrateFeatIds`). Il test la usa al posto della copia `loadLikeSheet`.
- `keep` in `initializeSpellcastingForClass` ora conserva il blocco anche con `focusPool.current < focusPool.max` (punto speso senza focus spell: Champion senza divinità).
- Nuovi test in `focusPoolReload.test.ts`: stesso giro della QA con `featId` = rawId; fonte tolta a 3° + ricarica = nessun `dormantCurrent` e `spellcasting` identico a quello del PG che non l'ha mai avuta (resta comunque un blocco vuoto arcano, come per quel PG: non è `undefined`); Champion senza divinità 0/1 → ricarica (anche due volte) → 0/1, e 1/1 resta 1/1.

## Punto 2 (Champion), primo giro
Superato dal secondo giro per il caso senza fonte; resta valido per il Champion completo.

### Analisi originale
- Champion completo (divinità + devozione) salvato dopo un ricalcolo: 0/1 resta 0/1 al caricamento. Non è un bug.
- Il 1/1 si ottiene solo quando il blocco salvato non ha nessun focus spell (Champion senza divinità, o blocco seminato a mano senza `focusSpells`): stesso `keep`, il blocco viene scartato e il ricalcolo ricrea la riserva piena (il Champion dà comunque 1 punto di classe). Non toccato, come da brief. Se lo si volesse correggere basterebbe aggiungere a `keep` anche `focusPool.current < focusPool.max` (decisione del coordinatore).

## Comandi
- `npm run generate:pf2e-data` (worktree nuovo) poi `git checkout public/assets/themes`.
- `npx vitest run src/utils/focusPoolReload.test.ts src/utils/focusPoolLevelChange.test.ts src/utils/spellcastingInitializer`: 24/24 verdi.
- `npm run check:delegato -- --base fix/seguiti-3 --allow "<file toccati>"`: VERDE (tsc -b, eslint, area, i18n, dati).

## Non verificato
Suite completa non lanciata (spetta al coordinatore). Nessuna prova nel browser.

## Da ricontrollare nel browser
- Guerriero 4° con Bright Lion Dedication + Blessing of the Sun Gods (Fuoco): spendi il punto, scendi a 3°, ricarica `/sheet/<id>`, risali a 4°: atteso 0/1.
- Stesso percorso con Riposo a 3° prima di risalire: atteso 1/1.
