# Chunk della tranche 2 e cache del service worker (branch `claude/chunk-tranche`)

Richiesta del coordinatore (2026-12-05). La tranche 2 metterà fino a 76 file in `src/data/i18n/creatures-tranche-texts/` (piano: `docs/report/piano-tranche-2.md` sul branch `claude/piano-tranche-2`). Con 5 file per chunk `creatureChunkName` farebbe 16 chunk `creature-tranche-N.it`. Il piano temeva di superare `maxEntries` 48 della cache `pf2e-it-translations`.

## Esito

- **Scelta: 10 file per chunk solo nella cartella `tranche`.** Le altre cartelle restano a 5, quindi i nomi dei chunk di oggi non cambiano.
- **Una costante sola per il limite.** `IT_TRANSLATIONS_MAX_ENTRIES` (48) è esportata da `vite-plugins/creature-texts-compact.ts` e usata da `vite.config.ts`. Un test la legge direttamente.
- **Una guardia nuova:** tutti i chunk `.it` previsti, più un margine di 8, devono stare sotto il limite.

## Numeri dalla build (prima della tranche)

`npm run build` su questo branch: 17 chunk `.it`.

| Gruppo | Chunk |
|---|---|
| Creature (9) | `creature-names.it`, `creature-texts-base.it`, `creature-mc-0/1/2.it`, `creature-extra-0.it`, `creature-evoc-0/1.it`, `creature-descriptions-0.it` |
| Altri (8) | `actions.it`, `backgrounds.it`, `conditions.it`, `criticaldeck.it`, `equipment-combat.it`, `equipment.it`, `feats.it`, `spells.it` |

- **Gli altri chunk `.it` sono 8, non «circa 20»** come diceva il piano. Il commento del test vecchio contava i ~20 file `.it.json`: quelli importati in modo statico (divinità) finiscono nel chunk che li importa e non diventano chunk `.it`.
- **Anche con 5 file per chunk non si sarebbe superato il limite.** I 76 file della tranche darebbero 9 + 16 + 4 descrizioni future + 8 altri = 37 chunk su 48.
- **Perché il cambio serve lo stesso:**
  - con 10 file per chunk si scende a 29;
  - il margine resta ampio per le cartelle future e per le versioni vecchie, che la cache CacheFirst tiene finché c'è posto (hash diversi a ogni deploy);
  - con chunk più grandi si fanno meno richieste al primo uso in italiano.
- **Manifest del service worker** (`dist/sw.js`):
  - nessun chunk `.it-*.js` nel precache (193 voci, 12,8 MB);
  - regola `pf2e-it-translations` con `ExpirationPlugin({maxEntries:48, …})`, cioè la costante;
  - le altre cache hanno 1 voce (dati del gioco) e 20 (font).

## Proiezione con i file previsti

| Cartella | File considerati | Chunk |
|---|---|---|
| nomi (tutte le cartelle) | — | 1 |
| summon + bestiary (`base`) | 4 + 2 | 1 |
| mc | 15 | 3 |
| extra | 4 | 1 |
| evoc | 10 | 2 |
| descrizioni | 23 previsti (oggi 1) | 5 |
| tranche | 76 previsti (oggi 0) | 8 |
| altri `.it` | 8 import dinamici | 8 |
| **Totale** | | **29**, più il margine di 8 = 37 ≤ 48 |

## File cambiati

- `vite-plugins/creature-texts-compact.ts`:
  - `IT_TRANSLATIONS_MAX_ENTRIES = 48`;
  - `FILES_PER_CHUNK = { tranche: 10 }`, con 5 per le altre cartelle;
  - `creatureChunkName` usa la tabella;
  - commenti aggiornati.
- `vite.config.ts`: `maxEntries: IT_TRANSLATIONS_MAX_ENTRIES` e un commento che rimanda alla guardia.
- `src/utils/creatureChunks.test.ts`, due test nuovi:
  - la tranche l01…l76 dà 8 chunk; l10 sta nel chunk 0, l11 nel chunk 1;
  - **la guardia:**
    - legge le cartelle `creatures-*-texts` e `creatures-descriptions` sul disco;
    - per ogni cartella somma i file di oggi e quelli previsti (`PLANNED_FILES`: tranche 76, descrizioni 23), anche se la cartella non esiste ancora;
    - calcola i nomi con `creatureChunkName`;
    - conta gli altri chunk `.it` come import dinamici di `*.it.json` nel codice dell'app (test, audit e fixture esclusi); sulla build sono proprio gli 8 della tabella;
    - vuole che il totale più `MARGIN` (8) stia sotto `IT_TRANSLATIONS_MAX_ENTRIES`.

## Comandi eseguiti

- `npm run build` (comprende `tsc -b`): verde, 42 s per Vite.
- Controllo di `dist/sw.js` e di `dist/assets/js`: vedi sopra.
- `npx vitest run --poolOptions.forks.maxForks=2 src/utils/creatureChunks.test.ts`: 6/6 verdi (2 nuovi).
- `npx tsc --noEmit -p tsconfig.json`: nessun errore sui file toccati.
- Non lanciati: suite completa e test:guardie. Ho toccato un solo plugin, la config di Vite e un file di test, che non sono dentro le guardie.

## Non coperto

- Non c'è un controllo automatico sulla build che confronti gli «altri» contati dalla guardia con i chunk veri. Se un giorno un `.it.json` venisse caricato in un modo diverso dall'import dinamico (per esempio con un glob), la guardia non lo conterebbe. Oggi la build dà proprio gli 8 contati.
- `PLANNED_FILES` va aggiornata a mano se il piano cambia numero di lotti o se nasce un'altra cartella grande.
- Una cartella con trattini o cifre nel nome (per esempio `creatures-mc-2-texts`) la guardia ora la conta (B2). Il plugin però la tratta male:
  - la regola di `resolveId` (`creatures-(?:[a-z]+-texts|descriptions)/`) non la compatta;
  - `creatureChunkName` la chiamerebbe `other`.

  Fuori ambito qui; oggi nessuna cartella ha quella forma. Se ne nascerà una, vanno allargate quelle due espressioni.

## Revisione della PR #492 (0 alte, 0 medie, 2 basse)

- **B1:** il commento del test vecchio diceva «~20 `.it` esistenti». Ora dice gli 8 altri chunk `.it` della build.
- **B2:** la guardia sceglieva le cartelle con `[a-z]+-texts`. Ora usa `.+-texts`, lo stesso schema del glob `creatures-*-texts` di `creatureTextLoaders.ts`.
