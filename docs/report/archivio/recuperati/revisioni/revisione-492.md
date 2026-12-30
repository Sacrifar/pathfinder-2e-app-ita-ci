# Revisione #492: chunk della tranche 2 e limite della cache `.it` (claude/chunk-tranche)

HEAD `b956b3bd1`, base `32a67c434`. Il diff contro `origin/lavoro/migliorie-6` tocca 4 file: plugin, `vite.config.ts`, `creatureChunks.test.ts` e il report.

La revisione è in sola lettura: `git show`, `git grep` e `git merge-tree` sullo stato unito con `lavoro/migliorie-6` (`a74ba9545`), che ha già i lotti l01-l03. L'unione non ha conflitti.

## Esito: 0 alte, 0 medie, 2 basse

## Controlli

### 1. Nomi dei chunk già pubblicati
- **Le altre cartelle non cambiano.** `FILES_PER_CHUNK` cambia solo la cartella `tranche`; le altre restano a 5 per `DEFAULT_FILES_PER_CHUNK`. Lo stesso vale per la formula e per i nomi di summon, bestiary (`base`), mc, extra, evoc e descrizioni.
- **La tranche non è ancora pubblicata.** `origin/main` non ha `creatures-tranche-texts`, e il deploy N2-N4 è precedente all'unione della tranche. Anche se lo fosse, l01-l03 cadono in `creature-tranche-0.it` sia a 5 sia a 10 file per chunk, quindi il nome non cambierebbe.
- **Cache e doppioni.** L'hash cambia a ogni deploy che tocca il contenuto, ed è così anche senza questa PR. La cache CacheFirst tiene le versioni vecchie finché c'è posto e poi butta le più vecchie. Il rischio di perdere pezzi o di scaricare doppioni non cresce rispetto a oggi.

### 2. Conteggio della guardia
Sullo stato unito la guardia conta 29 chunk, più il margine di 8 fa 37, sotto 48. I numeri tornano con la tabella del report del delegato:
- **chunk delle creature, 21:**
  - nomi 1, base 1;
  - mc 3 (15 file), extra 1 (4 file), evoc 2 (10 file);
  - descrizioni 5 (1 file oggi, 23 previsti);
  - tranche 8 (l01-l03 oggi, 76 previsti);
- **altri `.it`, 8:** sono gli 8 `import('./….it.json')` letterali (`i18n/index.ts` ×7, `criticalDeck.ts`). I basename sono tutti diversi, quindi il dedup per basename non nasconde nessun chunk.
- **Descrizioni:** la guardia conta anche i chunk «names» per la cartella delle descrizioni, che il glob non carica con `?names`. Finiscono comunque in `creature-names.it`, quindi il conteggio non cambia.
- **Divinità:** sono import statici (`deityTranslations.ts`), quindi non danno chunk `.it`, ed è giusto non contarle.
- **Import dinamici con template:** quelli di `lazyDataLoader.ts` non sono `.it.json` e non contano.

### 3. Una sola fonte per `maxEntries`
- `IT_TRANSLATIONS_MAX_ENTRIES = 48` è definita solo in `vite-plugins/creature-texts-compact.ts`.
- `vite.config.ts` la usa nella regola `pf2e-it-translations`.
- Nel repo non c'è un altro `maxEntries` per quella cache: `git grep` trova solo la regola dei dati del gioco (1) e quella dei font (20).
- `dist/sw.js` con `maxEntries:48` lo riporta il delegato. Io non ho fatto la build.

## Rilievi

### B1: commento vecchio nel test di prima («~20 `.it` esistenti»)
`src/utils/creatureChunks.test.ts:38` dice ancora «più i ~20 `.it` esistenti». Il report della PR lo smentisce: gli altri chunk `.it` sono 8.

**Proposta:** correggere in «più gli 8 `.it` degli import dinamici», oppure togliere il conteggio e rimandare alla guardia nuova.

### B2: la guardia legge meno cartelle di quelle che il glob carica
- La guardia sceglie le cartelle con `/^creatures-(?:[a-z]+-texts|descriptions)$/`.
- Il glob dei testi (`creatureTextLoaders.ts:12`) invece è `creatures-*-texts`.
- Una cartella nuova con un trattino o una cifra nel nome, per esempio `creatures-pfs-extra-texts` o `creatures-mc2-texts`, sarebbe caricata dall'app ma la guardia non la conterebbe.
- `creatureChunkName` la manderebbe in `creature-other-N.it`: è un nome valido, quindi la guardia non vedrebbe nulla di strano.

Oggi nessuna cartella ha un nome così.

**Proposta:** usare per le cartelle lo stesso schema del glob (`/^creatures-.+-texts$/` più `creatures-descriptions`).

## Note (non rilievi)
- **Dimensione dei chunk.** Un file della tranche pesa circa 100 kB grezzi (l01 110 kB, l02 106 kB, l03 98 kB), quindi un chunk da 10 file ne pesa circa 1 MB prima della compattazione. Il primo uso in italiano scarica un pezzo più grande ma fa meno richieste. È la scelta dichiarata e la cache la tiene.
- **`PLANNED_FILES` è a mano**, come dice il report. Va aggiornata se il piano supera i 76 lotti.

## Non verificato
- Non ho eseguito build, `sw.js` generato e test (`creatureChunks.test.ts`). Il delegato li dà verdi: build verde e 6/6.
- Non ho provato una PWA installata con un aggiornamento vero.
