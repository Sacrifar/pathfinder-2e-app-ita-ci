# sf2-slug-thaumaturge: rilevatori del Taumaturgo per slug e _id

## Esito
Fatto. Branch `lavoro/sf2-slug-thaumaturge` (da `lavoro/seguiti-finali-2` al commit `828a14458`), commit sul branch, nessun push.

## File e comportamento
1. `src/utils/thaumaturgeSimpleFeats.ts`: i 38 rilevatori `has*` per slug (l'audit `featSlugOnly` ne contava 39 casi) e gli usi in linea (`getDailyScrollSlots`: 3 controlli; `getDailyTalismanCrafting`: 2; `hasImplementSpecificFeat`: lista `shield-block`) passano da `hasEffectiveFeat(character, 'slug')` (alias di `characterHasEffectiveFeatId`, `featIdMatch.ts`; il nome `hasEffectiveFeat` è quello che gli scanner degli slug riconoscono): riconoscono slug e `_id` Foundry in ogni combinazione, solo voci attive e al livello del PG (stessa regola di prima, `getEffectiveFeats`). Nessun `_id` scritto a mano: i 2 vecchi (`ygCLN0brunmBYtJR` Talisman Esoterica, `VO8HbMQ79NULE4FQ` Elaborate Talisman Esoterica) erano quelli veri dei dati (verificato dal test). `getThaumaturgeFeats` (elenco dei talenti di classe per la scheda) invariato. In `hasImplementSpecificFeat` la variabile locale `feats` è rinominata `slugs` (lo scanner delle letture grezze `rawFeatsReads` leggeva `...feats` come `x.feats`).
2. **Slug inesistenti**: nessuno. L'audit `featSlugUnknown` non segnalava il file e il test lo conferma (tutti i 38 slug sono nei dati; `SLUG_NOT_IN_DATA` vuoto). **Rilevatori morti tolti: nessuno** (elenco vuoto nel test): i rilevatori sono usati da `ThaumaturgeModal` (che ne importa quasi tutti) o dalle utils.
3. `src/audit/featSlugOnly.known.ts`: tolta la riga `thaumaturgeSimpleFeats.ts` (39 → 0). `featSlugUnknown.known.ts`: nessuna riga thaumaturge (già assente), non toccato. Altre righe non toccate.

## Test
- `src/utils/thaumaturgeSimpleFeats.featId.test.ts` (nuovo, 47 test), sul modello dei test di Monaco e Guerriero: tabella nome → slug ricavata dal SORGENTE (nessun elenco a mano) che copre tutti i 38 `has*` per slug (`hasImplementSpecificFeat` escluso con elenco esplicito); per ciascuno: `_id` dai dati → true, slug → true, assente / altro talento → false; gli slug fuori dai dati sono solo quelli noti (nessuno); i 2 `_id` vecchi erano veri; un talento sopra il livello non conta (slug e `_id`); un talento in slot archetype con Archetipo Gratuito spento non conta, con acceso sì (slug e `_id`); test d'effetto sui numeri: `getDailyScrollSlots` (catena Scroll Esoterica: 3 con tutti e tre i talenti, slug o `_id`), `getDailyTalismanCrafting` (2 / 3, livello massimo = metà livello), `getDailyTalismanSlots` / `getMaxTalismanLevel` con `_id`, `hasImplementSpecificFeat` (Shield Block per l'implemento scudo, slug o `_id`).
- Mutazione a mano (`hasPairedLink` rimesso sul confronto grezzo per slug, poi ripristinato): 1 test rosso (la tabella dal sorgente). Sul sorgente originale i 39 casi con `_id` sono rossi per definizione (sono quelli dell'audit).
- Nota sull'effetto: i `has*` sono usati da `ThaumaturgeModal` e dalle utils (`craftingSlots`); per i talenti che prima non avevano `_id` a mano un talento scelto dal selettore (salvato con l'`_id`) ora è riconosciuto da tutti i pannelli.

## Comandi eseguiti (un comando alla volta, `--poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`)
- `git worktree add -b lavoro/sf2-slug-thaumaturge … lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data`: ok. Prima: audit `featSlugOnly` + `featSlugUnknown` con `AUDIT_OUT`: 39 casi slug-only, 0 slug ignoti per questo file.
- `npx vitest run --config vitest.audit.config.ts … src/audit`: audit completo, 22 file / 134 test verdi.
- `npx vitest run … src/utils/thaumaturge src/components/desktop/ThaumaturgeModal src/utils/craftingSlots src/utils/simpleFeats src/utils/situationalToggleCoverage src/utils/recalcIdempotent.test.ts src/utils/importCycles.test.ts src/utils/rawFeatsReads.audit.test.ts`: 10 file / 138 test verdi (dopo aver rinominato la variabile `feats` → `slugs`: la prima esecuzione aveva `rawFeatsReads.audit` rosso per quel falso positivo).
- `npx tsc -b`: 0 errori. `npx eslint` sui 3 file toccati: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<4 file>"`: VERDE (4 file cambiati: area, residui, stili, CSS, i18n, dati, tsc -b 0 errori, eslint 0 problemi).

## Non verificato
Suite completa, browser.

## Da ricontrollare nel browser
- Scheda Taumaturgo con Talisman Esoterica (e Elaborate) o la catena Scroll Esoterica scelti dal selettore (salvati con l'`_id`): il ThaumaturgeModal mostra le stesse pergamene (fino a 3) e talismani (2 o 3) che con lo slug.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: lo scanner delle letture grezze (`rawFeatsReads.audit.test.ts`) dà un falso positivo su una variabile locale chiamata `feats` usata con lo spread o come argomento (`…feats)`): il pattern `[\w?.]+\.feats` accetta `..feats`. Basta richiedere un identificativo prima del punto (`\w\.feats`).
