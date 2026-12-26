# Lotto A (A2, A5, A6, A7) — report

## A2 Service worker
Prima: precache di 162 voci, 23.202 KiB (22,7 MiB), con 13,4 MiB di traduzioni `*.it-*.js` e SENZA il loader `pf2e-core-<hash>.js` (882 kB), escluso dal glob `**/pf2e-core-*.js` insieme al blob.
Dopo: 152 voci, 10.370 KiB (10,1 MiB). Il loader `pf2e-core-C5lGzJG2.js` e `bootstrap-*` sono nel precache; `pf2e-core-data-*`, `*.it-*` e `lotto-*.it-*` non lo sono.
- `globIgnores`: `**/pf2e-core-data-*.js` (solo il blob), `**/*.it-*.js`, più i tre di prima (dice-vendor, shard, creature-index).
- Il loader sta nel precache e non in una route runtime (decisione dell'advisor): è disponibile già all'installazione.
- Due route CacheFirst per asset con hash (immutabili): `pf2e-game-data` (blob, `maxEntries: 2`) e `pf2e-it-translations` (traduzioni, `maxEntries: 24`; i file vivi sono 11). `purgeOnQuotaError: true`. Niente `maxAgeSeconds`: Workbox misura l'età dalla data della risposta, quindi una scadenza romperebbe l'offline dopo quel tempo; la cache resta limitata dal numero di voci (le versioni vecchie escono per ultime usate).
- `maximumFileSizeToCacheInBytes` resta 6 MiB (`bootstrap` pesa 3,1 MB; sopra il limite Workbox salta in silenzio).
- Commenti aggiornati in `vite.config.ts`. `npm run check:dist-assets` verde (322 file, 0 duplicati). `smoke:build` non lanciato (richiede Playwright, non installato).
- **NON verificato offline**: il browser integrato rifiuta la registrazione del service worker («unknown error fetching the script»; `sw.js` è servito bene, 200 text/javascript), Playwright non è installato qui. Da provare con `vite preview` + Chromium, offline dopo uno e dopo due caricamenti.
- **Limite noto, decisione al coordinatore**: una route runtime registra solo le richieste fatte quando il service worker controlla già la pagina. Al PRIMO avvio `main.tsx` scarica blob e `.it` prima del controllo, quindi non restano in cache: l'offline completo parte dal SECONDO avvio. Prima non funzionava mai offline (loader assente), quindi è un miglioramento netto, ma per il primo avvio servirebbe un piccolo «warm-up» in `pwaUpdates.ts` (rifare il fetch degli URL da `performance.getEntriesByType('resource')` quando la pagina diventa controllata). Non l'ho scritto perché non posso provarlo qui.
- Follow-up: anche `dice-vendor-*` (2,7 MB, 3D dei dadi) non è in cache; non è nel perimetro del brief.

## A5 CI e test lenti
- `ci.yml`: dopo lo step «Genera i dati pf2e» i test usano `npx vitest run --shard=N/2` (niente `pretest`) e la build `npx tsc -b && npx vite build` (niente `prebuild`). Nessun hook `post*` in `package.json` che venga saltato (solo `postinstall`). Dati rigenerati: da 4 volte a 1 (≈ -63 s a run). Stessi controlli.
- «Chiavi orfane» (15-22 s su 388 creature): spostato in `src/utils/summonTexts.orphans.test.ts`, escluso da `vitest.config.ts` e incluso in `vitest.isolated.config.ts` (passo CI «Test isolati»). Controllo identico, passa (22 s da solo). Tolto il test solo informativo `[trad-evocati]`.

## A6 Lint
- `eslint.config.js`: override per `src/audit/**` e `**/*.test.{ts,tsx}` che spegne `no-explicit-any` e `no-unused-vars` (solo lì).
- Tolte le direttive eslint-disable inutili: le 4 di `scansioneIt.test.ts` e le 3 di `ancestry.audit.test.ts`, `languageSlotsByLevel.test.ts`, `shareLink.test.ts` (diventate inutili con l'override).
- Avvisi: prima 169 (cifra dell'analisi, non rimisurata), dopo 62 misurati (45 only-export-components, 7+5 any/unused-vars nel codice dell'app, 5 exhaustive-deps). `npm run lint` ora ha `--max-warnings 62`.

## A7 Documentazione
- `AGENTS.md`: tempi reali (~6 min a 3 fork), elenco corretto dei test esclusi dalla suite principale e della suite isolata, tolta la riga sui file di scratch.
- `docs/OPTIMIZATION.md`: sostituito con lo stato (fatto/scartato) e il rimando all'analisi; conservata la nota aperta su `PetsPanel`/`petStats` (`pet.specificData` contro `data`), assente da `BUG-REGISTRO.md`.
- `GEMINI.md`: rimando ad `AGENTS.md`. `docs/MODULARITY.md`: rimando a `MODULARITY.md` della radice (quello citato da AGENTS.md).

## Comandi
`npm run build` (prima) ok; `tsc -b` + `vite build` (dopo) ok; `check:dist-assets` ok; `npm run lint` 62 avvisi, 0 errori; vitest isolato (orphans) 1/1; `summonTexts`, `scansioneIt`, `shareLink`, `languageSlotsByLevel` 60/60.
Non eseguiti: suite completa (spetta al coordinatore), `smoke:build`, prova offline.
