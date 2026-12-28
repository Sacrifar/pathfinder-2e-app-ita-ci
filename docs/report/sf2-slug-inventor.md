# sf2-slug-inventor: rilevatori dell'Inventore per slug e _id + scanner delle letture grezze

## Esito
Fatto. Branch `lavoro/sf2-slug-inventor` (da `lavoro/seguiti-finali-2` al commit `12d1acf4a`), commit sul branch, nessun push.

## 1. `src/utils/inventorSimpleFeats.ts`
- I 47 rilevatori `has*` solo-slug (caso `featSlugOnly`) passano da `hasEffectiveFeat(character, 'slug')` (alias di `characterHasEffectiveFeatId`, `featIdMatch.ts`; il nome `hasEffectiveFeat` è quello che gli scanner degli slug riconoscono): riconoscono slug e `_id` Foundry in ogni combinazione, solo voci attive e al livello del PG (stessa regola di prima, `getEffectiveFeats`). I 3 rilevatori che già usavano `characterHasEffectiveFeatId` direttamente (`no!-no!-i-created-you!`, `just-the-thing!`, `you-failed-to-account-for...-this!`: slug con punteggiatura, quelli veri del loader, corretti da `slugApostrofi`) passano per lo stesso alias, quindi i rilevatori per slug sono 50. Nessun `_id` scritto a mano (non ce n'erano).
- **Slug inesistenti**: nessuno (audit `featSlugUnknown`: 0 casi per questo file; il test lo conferma: i 50 slug sono tutti nei dati). **Rilevatori morti tolti: nessuno** (elenco vuoto nel test).
- **Difetto trovato e corretto (stesso file)**: `isInventor(character)` abbassava il `classId` e poi lo confrontava con l'id Foundry in maiuscolo `'30qVs46dVNflgQNx'`, quindi con un `classId` reale non era MAI vero: tutti i 20 privilegi di classe esportati (`hasPeerlessInventor`, `hasInventorWeaponExpertise`, … `hasInfiniteInvention`) davano sempre falso. Ora usa `getClassNameById(classId) === 'Inventor'` (stessa espressione di `inventorInnovation.isInventor`; nessun id scritto a mano, AGENTS.md). Effetto sulle regole: nessun chiamante di queste funzioni fuori dal file e dai test (le versioni usate dall'app sono quelle di `inventorInnovation.ts`, che sono corrette); ora l'export dà il valore giusto.
- `src/audit/featSlugOnly.known.ts`: tolta la riga `inventorSimpleFeats.ts` (47 → 0). Nessuna riga inventor in `featSlugUnknown.known.ts`. Altre righe non toccate.

## 2. Scanner `src/utils/rawFeatsReads.audit.test.ts` (falso positivo `...feats`)
- Il pattern degli alias/spread/argomenti (`[\w?.]+\.feats`) accettava solo punti prima di `.feats`: `...feats` (spread di una variabile locale chiamata `feats`) veniva letto come `x.feats`. Ora serve un carattere di parola PRIMA di `.feats` (`[\w?.]*\w\??\.feats`): `x.feats`, `x?.feats`, `character.feats` restano letture; `...feats`, `[...feats]`, `f(a, ...feats)` no.
- Prova fissa (nuovo test «lo spread di una variabile locale…»): `hasEffectiveFeat(character, ...feats)`, `[...feats, extra]`, `f(a, ...feats)`, `[...feats]` → nessuna lettura; `...character.feats`, `[...c.feats, …]`, `[...c?.feats, …]`, `f(a, ...character.feats)` → 1 lettura.
- Effetto collaterale previsto: la riga ALLOWED `data/classFeatures.ts` (che era proprio un falso positivo `allFeats.push(...feats)`, «non e' character.feats») non serve più: il test «righe vecchie» la segnalava, tolta.

## Test
- `src/utils/inventorSimpleFeats.featId.test.ts` (nuovo, 56 test), sul modello dei test di Monaco, Guerriero e Taumaturgo: tabella nome → slug ricavata dal SORGENTE (il primo letterale nel corpo di ogni `has*`, indipendente dalla forma) che copre tutti i `has*` esportati: 50 talenti per slug + i privilegi di classe (verificato che il loro corpo contiene `isInventor(character)`); per ciascuno: `_id` dai dati → true, slug → true, assente / altro talento → false; gli slug fuori dai dati sono solo quelli noti (nessuno); sopra il livello no (slug e `_id`); slot archetype con Archetipo Gratuito spento no / acceso sì (slug e `_id`); i privilegi di classe (Inventore da L1/L5/L20, altra classe no); Distracting Explosion (usata da `InventorModal`) per slug e `_id`.
- Rosso prima: sul sorgente originale **50 test rossi su 56** (47 `_id` + tabella/`isInventor`); verdi sul nuovo. (Nota di processo: per la prova ho ripristinato il file originale con `git checkout HEAD -- …` e poi riscritto la versione nuova a partire dallo stesso contenuto; verificato con test e `tsc` dopo.)
- Scanner: il test «rawFeatsReads.audit» ha una prova fissa in più (vedi sopra).

## Comandi eseguiti (un comando alla volta, `--poolOptions.forks.maxForks=2 --poolOptions.forks.minForks=1`)
- `git worktree add -b lavoro/sf2-slug-inventor … lavoro/seguiti-finali-2`, `npm install`, `npm run generate:pf2e-data`: ok. Prima: audit `featSlugOnly` + `featSlugUnknown` con `AUDIT_OUT`: 47 casi slug-only, 0 slug ignoti per questo file.
- `npx vitest run --config vitest.audit.config.ts … src/audit`: audit completo, 22 file / 141 test verdi.
- `npx vitest run … src/utils/inventor src/components/desktop/InventorInvestigatorModals src/components/desktop/InventorModal src/utils/classFeatEntries src/utils/classSimpleFeats src/utils/slugApostrofi src/utils/situationalToggleCoverage src/utils/recalcIdempotent.test.ts src/utils/importCycles.test.ts`: 20 file / 237 test verdi.
- `npx vitest run … src/utils/inventorSimpleFeats.featId.test.ts src/utils/rawFeatsReads.audit.test.ts`: 2 file / 67 test verdi.
- `npx tsc -b`: 0 errori. `npx eslint` sui 4 file toccati: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2 --allow "<5 file>"`: VERDE (5 file cambiati: area, residui, stili, CSS, i18n, dati, tsc -b 0 errori, eslint 0 problemi su 4 file).

## Non verificato
Suite completa, browser.

## Da ricontrollare nel browser
- Scheda Inventore con Distracting Explosion (L10) scelto dal selettore (salvato con l'`_id`): il testo dell'Esplosione nel `InventorModal` mostra «abbagliato» come con lo slug.

## Lezione nuova / Candidato hook / Candidato strumento
- Lezione nuova: nessuna.
- Candidato strumento: i privilegi di classe duplicati in `inventorSimpleFeats.ts` (20 `has*` senza chiamanti, con la copia usata dall'app in `inventorInnovation.ts`) potrebbero essere tolti o inoltrati; non fatto (non erano talenti inesistenti e il brief non lo chiedeva).
- Candidato strumento: un controllo che ogni `isXxx(character)` di classe nei `*SimpleFeats.ts` confronti con `getClassNameById`/`getClassIdByName` (qui un `toLowerCase()` seguito da un id Foundry in maiuscolo non poteva mai essere vero).
