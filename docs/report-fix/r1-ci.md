# R1 — Workflow CI GitHub Actions

Fase «Correzioni rapide», punto R1. Delegato: riserva-b3 (worktree `riserva-b3-7fee79`, branch `claude/s3-dadi-8fb26e`), partito dalla punta del coordinatore `lavoro/correzioni-rapide` (d44d6724). Data: 2026-11-15.

## Esito

Fatto. `.github/workflows/ci.yml` committato; la sequenza esatta del workflow è verde in un clone pulito del commit finale. Trovato e corretto un problema reale in `validate:data` (vedi sotto).

## File cambiati

- `.github/workflows/ci.yml` (nuovo). Trigger `pull_request` verso `main` e `push` su `main`; `concurrency` per PR (o ref) con `cancel-in-progress`; `permissions: contents: read`; un job su `ubuntu-latest`, `timeout-minutes: 30`, `NODE_OPTIONS=--max-old-space-size=6144`; `actions/checkout@v4`, `actions/setup-node@v4` con Node 24 e cache npm. Passi: `npm ci` → `npm run generate:pf2e-data` → `npm run validate:data` → `npx tsc -b` → `npm run lint` → `npm test -- --run` → `npm run test:isolated` → `npm run build`. Nessuna matrice.
- `.claude/validate.js` (fix dello script, non dell'app):
  - il guard «eseguito direttamente» confrontava `import.meta.url` con `` `file://${process.argv[1]}` ``: su Windows non era mai vero, quindi in locale `npm run validate:data` usciva verde **senza validare nulla**; su Linux (CI) invece partiva e falliva con **706 errori**, tutti in pacchetti Foundry che l'app non importa (bestiari, `action-macros`, `rollable-tables`, `criticaldeck`, `journals`, `macros`, `paizo-pregens`, `_folders.json`; più gli `_id` doppi tra bestiari/hazard/iconici). Ora il guard usa `pathToFileURL(argv[1]).href`;
  - il validatore controlla solo le categorie caricate dall'app (le 9 del bundle di `generate-pf2e-data.mjs` + `class-features` e `ancestry-features` dei glob), salta `_folders.json` come il loader, e dà errore se una di quelle cartelle manca. I pacchetti di effetti restano fuori: se ne usa un sottoinsieme curato, indicizzato per percorso, e il generatore fallisce già se una voce di `effect-library.json` manca.
- `docs/LEZIONI-AGENTI.md`: una riga in «Test, tipi, lint» (guard `file://`, prova del CI in un clone locale, fine riga dei temi).

## Scelte e controlli richiesti dal brief

- **Versione di Node**: nessuna fissata (niente `.nvmrc`/`.node-version`, niente `engines` in `package.json`). In locale `node -v` = v24.12.0 (npm 11.6.2) → `node-version: 24`.
- **Dati**: `src/data/pf2e` è tracciato (29383 file). Il bundle `src/data/generated/pf2e-data.generated.js` NON è versionato (`.gitignore`), il suo `.d.ts` sì. I `pre*` lo generano solo prima di `test`/`build`; il workflow lo genera esplicitamente subito dopo `npm ci`, così validazione, tipi e lint vedono lo stesso stato.
- **`test:isolated`**: già `vitest run --config vitest.isolated.config.ts` (la correzione del watch del 2026-11-12 è presente), termina da solo.
- **Variabili d'ambiente**: `src/services/firebase.ts` legge 7 `VITE_FIREBASE_*` con valori di ripiego nel codice (configurazione web pubblica di Firebase, non segreti). Il build non richiede variabili né segreti: nel workflow non ce n'è nessuno.
- **Dipendenze solo locali**: nessuna trovata (nessun percorso Windows nei passi, nessun file non tracciato richiesto). Unico effetto collaterale: dopo `npm ci` il postinstall di `@3d-dice/dice-box` (`copyAssets.js`) riscrive `public/assets/themes/default/default.json` e `theme.config.json` con fine riga diversi (`git diff --stat` vuoto): innocuo in CI.

## Verifica nel clone pulito

`git clone --no-hardlinks` del worktree in una cartella dello scratchpad (percorso senza spazi), poi la sequenza esatta del workflow con `NODE_OPTIONS=--max-old-space-size=6144`. Commit provato: `cd3b6f53`.

| Passo | Esito | Tempo |
|---|---|---|
| `npm ci` | ok | 39 s |
| `npm run generate:pf2e-data` | ok | 9 s |
| `npm run validate:data` | ok — 17084 file, 0 errori | 13 s |
| `npx tsc -b` | ok | 36 s |
| `npm run lint` | ok — 0 errori, 142 warning | 26 s |
| `npm test -- --run` | ok — 549 file, 7909 test passati, 4 saltati | 134 s |
| `npm run test:isolated` | ok — 2 file, 27 test | 20 s |
| `npm run build` | ok | 75 s |

Totale passi ≈ 6 min su questa macchina (più il clone, 35 s). Primo giro sul commit `4525c732` (solo il workflow): tutto verde, ma `validate:data` aveva girato a vuoto (stampa solo l'intestazione npm) — è così che è emerso il guard.

Prove del validatore corretto:
- simulazione Linux (argv nella forma `/C:/…`) sul validatore vecchio: rc=1, 706 errori, nessuno nelle categorie usate dall'app;
- validatore nuovo su una copia minima con un JSON rotto, uno spell senza `_id`/`type`/`system` e un `_folders.json`: rc=1, 4 errori attesi, `_folders.json` saltato; senza la cartella `backgrounds`: rc=1, «Missing data directory».

## Cosa NON è verificato

- La run vera su GitHub Actions (nessun push: lo farà il coordinatore). Su ubuntu i tempi saranno diversi (il runner standard dei repo privati ha 2 vCPU e 7 GB di RAM): l'heap a 6144 MB sta sotto la RAM, ma se la run morisse per memoria la prima cosa da provare è scendere a 4096.
- Il consumo di minuti reale (stimato ~6-8 min a run, più ~1 min di cache npm).

## Decisioni richieste

- Confermare Node 24 (oppure fissarlo con `.nvmrc` / `engines`).
- Confermare il nuovo perimetro di `validate:data` (solo le categorie usate dall'app). Prima di questo fix il controllo non era mai girato su Windows, quindi nessun risultato precedente cambia.
