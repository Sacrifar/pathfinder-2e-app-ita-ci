# sf2-slug-swashbuckler: rilevatori dello Spadaccino per slug e _id

## Esito
Fatto. Worktree dedicato `.claude/worktrees/sf2-slug-swashbuckler`, branch `lavoro/sf2-slug-swashbuckler` (da `lavoro/seguiti-finali-2`), commit sul branch, nessun push. Il worktree e il branch `lavoro/sf2-monk-slug-remaster` (uniti, senza modifiche) sono stati rimossi come da richiesta (`git worktree remove --force`, `git branch -D`; `node_modules` era una cartella vera, non un collegamento).

## File e comportamento (`src/utils/swashbucklerSimpleFeats.ts`)
- **57 rilevatori `has*` di talenti** confrontavano `f.featId === '<slug>'` (audit `featSlugOnly`: 57): un talento salvato con l'`_id` Foundry non veniva riconosciuto (es. `hasElegantBuckler` solo con `'elegant-buckler'`). Ora usano `hasEffectiveFeat(character, '<slug>')`, alias locale di `characterHasEffectiveFeatId` (`featIdMatch.ts`) col nome che lo scanner riconosce: stessa lista di prima (`getEffectiveFeats`: attivi, livello ≤ al personaggio), slug e `_id` ricavati dai dati, nessun `_id` scritto a mano. Fatto con due `replace_all` mirati (prefisso della riga e coda `|| false`), commenti per funzione intatti.
- **Slug inesistenti (`featSlugUnknown`): nessuno in questo file.** Tutti i 57 slug esistono nei dati (apostrofi e suffissi `-swashbuckler` compresi: `guardian's-deflection-swashbuckler`, `tumble-behind-swashbuckler`, `dueling-dance-swashbuckler`, `twinned-defense-swashbuckler`, `incredible-luck-swashbuckler`); il file non aveva righe in `featSlugUnknown.known.ts` (la riga `swashbucklerArchetype.ts` è di un altro file, non toccata).
- **Rimossi 6 rilevatori morti**: `hasConfidentEvasion`, `hasExemplaryFinisher`, `hasContinuousFlair`, `hasAssuredEvasion`, `hasKeenFlair`, `hasEternalConfidence` (sezione «CLASS FEATURES»): erano scritti come livello + `character.classId?.toLowerCase().includes('swashbuckler')`, ma il `classId` è un id Foundry (`uJ5aCzlw34GGdWjp`), mai la parola «swashbuckler»: non scattavano mai (e ritornavano `undefined` invece di un booleano). Nessun chiamante (grep su `src`). I privilegi veri stanno nei dati di classe e nei motori dedicati (`swashbucklerPanache`, `swashbucklerStrike`, `sheetStats`).
- Invariati: `getSwashbucklerFeatCount`, `getSwashbucklerFeats` (usati da `SwashbucklerModal` e dai test `classFeatEntries`), `isSwashbuckler`. Doppioni di nome in altri file (`hasFlashyDodge` ecc. in `swashbucklerPanache.ts`, `hasGuardiansDeflection` ecc. in `fighterSimpleFeats.ts`): non toccati, non erano nel brief.
- `src/audit/featSlugOnly.known.ts`: tolta la riga `swashbucklerSimpleFeats.ts` (57 → 0); `swashbucklerArchetype.ts` (3) e `swashbucklerPanache.ts` (10) non toccate.

## Effetti che cambiano
Nessuno. Gli unici chiamanti dei rilevatori di questo file sono i test (`classSimpleFeats.activeFeats.d`: `hasFlashyDodge`, `hasGoadingFeint`); `SwashbucklerModal` usa `getSwashbucklerFeats`. Quindi nessun numero della scheda cambia: il riconoscimento dell'`_id` serve a chi li userà.

## Test
- `src/utils/swashbucklerSimpleFeats.featId.test.ts` (nuovo, 61 test): tabella nome → slug ricavata dal SORGENTE (apostrofi inclusi); copre tutti i 57 `has*`; ogni slug è un talento dei dati con `_id` diverso; per ognuno `_id` dai dati → true, slug → true, assente / altro talento → false; un talento sopra il livello non conta né con `_id` né con slug; i 6 rilevatori rimossi non sono esportati.
- Rosso prima (sorgente originale): 66 test rossi (i 57 con l'`_id`, la tabella e i controlli sulle funzioni rimosse); verde dopo.

## Comandi eseguiti (con risultato; limite 2 worker, un comando alla volta)
- `npx vitest run --maxWorkers=2 src/utils/swashbuckler src/utils/classSimpleFeats src/utils/classFeatEntries.test.ts src/components/desktop/SwashbucklerModal src/utils/importCycles.test.ts src/utils/rawFeatsReads.audit.test.ts src/utils/situationalToggleCoverage.audit.test.ts src/utils/featIdMatch.test.ts src/utils/investigatorGroup.activeFeats.test.ts`: 14 file / 246 verdi.
- `npx vitest run --config vitest.audit.config.ts --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/audit/featSlugOnly src/audit/featSlugUnknown`: 4 file / 33 verdi.
- `npx tsc -b` pulito; eslint sui file toccati 0 problemi; `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow …`: vedi messaggio al coordinatore. `audit:effects` completo non rieseguito (non necessario: toccati solo file di utils e la riga di debito).

## Da ricontrollare nel browser
Nulla di nuovo nell'interfaccia: `SwashbucklerModal` legge `getSwashbucklerFeats` (invariata); nessun chiamante dei rilevatori cambiati ha effetti a schermo.

## Non verificato
Nessun browser.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: un controllo sui rilevatori che usano SOLO `character.classId?.toLowerCase().includes('<classe>')` senza il confronto con l'id: `classId` è un id Foundry (usare `getClassIdByName('Swashbuckler')` / `classMetadata`), il confronto testuale da solo non scatta mai. Qui ne erano 6 (rimossi). Gli `isXxx` di altri file (`gunslingerWay`, `swashbucklerStrike`, `thaumaturgeArchetype`…) fanno anche il confronto con l'id e funzionano; un grep `classId\??\.toLowerCase\(\)` li elenca per un controllo mirato.
