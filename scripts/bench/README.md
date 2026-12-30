# Bench di avvio (`npm run bench:avvio`)

Strumento di **misura**, non un test: nessuna soglia, non fa fallire nulla. Serve a confrontare prima/dopo una modifica che dovrebbe cambiare i tempi di avvio, di ricalcolo o del piano livelli.

Prerequisito (una volta per worktree e dopo ogni cambio ai JSON): `npm run generate:pf2e-data`.

## Uso

```bash
npm run bench:avvio                                  # bench Node, ~20 s
npm run bench:avvio -- --n 50                        # ricalcoli per fixture (default 30)
npm run bench:avvio -- --confronta bench-out/avvio-<data>.json   # colonna "prima / delta" rispetto a una corsa precedente
npm run bench:avvio -- --browser                     # in piu': FCP e scheda visibile su `vite preview`
npm run bench:avvio -- --browser --skip-build --runs 5           # riusa dist/, 5 corse per scenario
```

Uscita: tabelle in console e JSON in `bench-out/avvio-<data>.json` (cartella in `.gitignore`). Il JSON porta commit, branch e se `src/` e' sporco. Per un confronto onesto lancia "prima" e "dopo" sulla stessa macchina, a macchina ferma (niente suite o altri dev server in corso): la variabilita' tra due corse consecutive e' di qualche percento (misurata: -33%..+21% solo sui getter da 1 ms, sotto il 6% sui valori sopra i 10 ms).

## Cosa misura

Bench Node (`avvio.bench.test.ts`, vitest con `vitest.bench.config.ts`, un solo file in un fork isolato, escluso dalla suite perche' `vitest.config.ts` raccoglie solo `src/**`):

1. **Import e prime chiamate a freddo del loader.** `loadContentTranslations` e' il costo dei dati italiani (e trascina l'import del loader: la riga `import loader` e' ~0 perche' il modulo e' gia' caricato). Poi la prima chiamata e la seconda di `getFeats`, `getSpells`, `getGear`, `getWeapons`, `getArmor`, `getShields`, `getActions`, `getClasses`, `getAncestries`, `getConditions`.
2. **`prepareStoredCharacter` e `recalculateCharacter`** su quattro fixture di `scripts/qa/fixtures` (Taren L5, Taren L20 derivato alzando il livello, chierico L5, necromante L18): `prepare` (il primo e' a freddo), primo ricalcolo, mediana/p90/min/max di N ricalcoli.
3. **Cambio di livello del piano scelte**: `getFeatPlanChoices` a livello 11 dopo aver mostrato il piano a 10 (fixture G-cineta L12 abbassata a 10): numero di chiamate a `recalculateCharacter` e tempo, con la memo del piano (come l'app) e con memo vuota.

Parte browser (`avvio-browser.mjs`, solo con `--browser`): build di produzione (`vite build`, scrive `dist/`), `vite preview` su una porta libera (fermato in `finally`), un solo Chromium; per desktop 1440x900 e mobile 375x812 con CPU 4x, cinque scenari (home senza PG in italiano — `home / (nessun PG)`, il nome resta per confrontare con le corse vecchie —, home in inglese, scheda Taren L5, scheda Taren L20): FCP, tempo fino alla scheda visibile (testo del PG presente e niente "Caricamento"), long task (totali e iniziati prima della «pronta»: il prefetch a idle della home ne aggiunge dopo), numero di richieste ai chunk dati (`pf2e-core-data`) e alle traduzioni `*.it` (`dataRequests`, `itChunkRequests`; la corsa dura ~2 s oltre la «pronta»). La lingua e' salvata esplicitamente per scenario (`pf2e-language`).

`node scripts/bench/verifica-prefetch.mjs` (con `QA_PLAYWRIGHT_DIR` e una `dist/` gia' costruita) non e' un bench ma una verifica su build di produzione del prefetch a idle della home e dei chunk `*.it`: 22 controlli (titolo prima delle richieste pesanti, saveData senza prefetch, 3g con prefetch, errore silenzioso, nomi tradotti, cambio lingua a runtime, 404). Esce 1 se uno fallisce. Mediana delle corse, la prima scartata. Playwright e' fuori dal repo: `QA_PLAYWRIGHT_DIR=<cartella con node_modules/playwright>` e, se serve, `QA_CHROMIUM_EXE` (vedi [docs/QA-PLAYBOOK.md](../../docs/QA-PLAYBOOK.md)). Rete esterna bloccata (font, Firebase): si misura solo il nostro bundle.

## Limiti

- Tempi di Node, non del browser: dicono il costo della logica, non quanto mette una pagina a comparire.
- Le fixture sono 4: un cambio che tocca una classe non coperta non si vede nei ricalcoli.
- Nessuna soglia: chi cambia codice confronta con `--confronta` e giudica.
