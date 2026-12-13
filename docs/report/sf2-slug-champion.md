# sf2-slug-champion: rilevatori del Campione che riconoscono il talento anche per _id Foundry

## Esito
Fatto. Worktree dedicato `.claude/worktrees/sf2-slug-champion`, branch `lavoro/sf2-slug-champion` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push.

## File e comportamento
- `src/utils/championSimpleFeats.ts`: i 64 rilevatori `has*` (hasBrilliantFlash … hasMercy, compresi `hasDeityDomain` / `hasAdvancedDeityDomain` e i duplicati «Deitys») confrontavano `f.featId === '<slug>'`: un talento salvato con l'`_id` Foundry (forma che `featId` può avere: AGENTS.md «Feat / item identifiers», `handleSelectFeat` salva `rawId || id`, `migrateFeatIds()` la riscrive in slug all'apertura) non veniva riconosciuto. Ora usano un solo helper locale `hasEffectiveFeat(character, slug)` = `getEffectiveFeats(character).some(f => featIdMatches(f.featId, slug))`: stessa lista di prima (attivi e di livello ≤ al personaggio: nessun cambio attivo/effettivo), confronto con l'helper esistente `featIdMatches` (`src/utils/featIdMatch.ts`) che accetta slug e `_id` in ogni combinazione. Nessun `_id` scritto a mano nel codice.
- Nessun altro cambio di comportamento: le funzioni composte (`hasMountFeats`, `getOathFeats`, `getChampionFeats`…) e `getChampionFeats` (che confronta il `classId`, non un talento) sono invariate.
- `src/audit/featSlugOnly.known.ts`: tolta la riga `championSimpleFeats.ts` (conteggio 64 → 0).

## Test
- `src/utils/championSimpleFeats.featId.test.ts` (nuovo, 130 test, parametrico su TUTTI e 64 i rilevatori): per ognuno (a) lo slug è un talento reale dei dati con `_id` diverso; (b) salvato con l'`_id` preso da `getFeatById(slug).rawId` → true; con lo slug → true; senza il talento → false; con un altro talento → false. In più: la tabella coincide con tutti gli export `has*` del file (esclusi i tre composti) e un talento di livello superiore al personaggio non conta né con `_id` né con slug.
- Rosso prima: con il sorgente originale ripristinato per prova, 64 test rossi (tutti e soli i test con l'`_id`), 66 verdi; con la correzione 130 verdi.

## Comandi eseguiti (con risultato)
- `npx vitest run src/utils/championSimpleFeats.featId.test.ts`: 130 verdi.
- `npx vitest run --config vitest.audit.config.ts src/audit/featSlugOnly`: 2 file / 16 test verdi (con la riga del debito tolta: il conteggio esatto è 0).
- `npx vitest run --maxWorkers=2 src/utils/champion src/utils/importCycles.test.ts src/utils/rawFeatsReads.audit.test.ts src/utils/featIdMatch`: 9 file / 210 test verdi. Consumatori di `championSimpleFeats` (`classSimpleFeats.activeFeats.b`, `situationalToggleCoverage.audit`, `ChampionModal`): verdi.
- `npx tsc -b` pulito; eslint sui file toccati 0 problemi; `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi esito nel messaggio al coordinatore (VERDE al commit).

## Da ricontrollare nel browser
- Scheda di un Campione con un talento di classe aggiunto dal selettore (salvato con l'`_id`): per esempio Sun Blade / Divine Grace: l'effetto del talento (reazioni, ModalChampion) compare come con lo slug. Non è un cambio visibile per le schede già migrate in slug.

## Non verificato
Nessun browser. `npm run audit:effects` non rieseguito per intero (solo l'audit `featSlugOnly` con la sua configurazione).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: gli altri file in `KNOWN_FEAT_ID_FILE_DEBT` (druidSimpleFeats 47, fighterSimpleFeats 62, gunslingerSimpleFeats 59, monkSimpleFeats 59, …) hanno lo stesso schema `getEffectiveFeats(c).some(f => f.featId === 'slug')`: la stessa correzione con l'helper locale `hasEffectiveFeat` + un test parametrico con `getFeatById(slug).rawId` (modello: `championSimpleFeats.featId.test.ts`) li chiude uno a file.
