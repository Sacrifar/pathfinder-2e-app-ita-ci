# Fase 8, lotto 1: loader sottile (`pf2e-core-l1`)

Branch `lavoro/pf2e-core-l1` (da `origin/lavoro/pf2e-core` @ eebe93542). Esecutore: sessione delegata. Brief: Coord-B, punti 1.1-1.3 di [analisi-pf2e-core.md](analisi-pf2e-core.md) sezione 6.

## Esito

Fatto. Il blob `src/data/generated/pf2e-data.generated.js` non e' piu' nella chiusura statica di `bootstrap`: lo raggiunge solo un `import()` dinamico in `src/data/gameDataLoader.ts`, che `main.tsx` attende prima di `import('./bootstrap')`. Nessun cambio di comportamento per l'utente; i getter restano sincroni e con la stessa API.

## File e comportamento

- **`src/data/gameDataStore.ts`** (nuovo, modulo foglia): `setGameData`, `isGameDataReady`, `getGameData(getterName)` (lancia `GameDataNotReadyError('<getter>')`), `clearGameData` (solo test), tipi `GameData`/`GameDataCategory`. I dati stanno su `globalThis[Symbol.for('pf2e-app.gameData')]` e non in una variabile di modulo: ~40 test usano `vi.resetModules()` e poi reimportano il loader; con una variabile di modulo la nuova copia dello store sarebbe vuota. (Prima il reset ricaricava anche il blob.)
- **`src/data/pf2e-loader.ts`**: tolto `import { data }` e le 9 costanti di modulo; ogni `getBase*`/`getActions`/`getConditions`/`getGear` legge `getGameData('<getter>').<categoria>` dentro la funzione (nome del getter pubblico nell'errore: `getWeapons`, `getFeats`, `getSpells`…).
- **Altri 5 importatori del blob** (`effectLibrary`, `utils/embedResolver`, `battleFormMinRank`, `battleForms`, `auraEffects`): leggono dallo store dentro le funzioni.
- **`src/data/gameDataLoader.ts`** (nuovo): `loadGameData()` idempotente (promessa condivisa; se fallisce la promessa si azzera e il tentativo successivo riparte). Ordine: traduzioni `it` (solo se `localStorage['pf2e-language'] === 'it'`, come faceva `main.tsx`; errore solo loggato) PRIMA, poi `import('./generated/pf2e-data.generated.js')` → `setGameData`.
- **`src/main.tsx`**: `loadGameData().then(() => import('./bootstrap'))`; in caso di errore messaggio testuale in `#root` (prima sarebbe rimasta una pagina vuota).
- **`vite.config.ts`**: regola `manualChunks` `pf2e-data.generated` → `pf2e-core-data` (prima di quella del loader), con il commento sul perche' del prefisso `pf2e-core-`.
- **Test/audit/bench**: nuovo `src/gameDataTestSetup.ts` (import statico del blob + `setGameData`, sincrono, idempotente), importato da `src/testSetup.ts`, `src/audit/setup.ts` e usato come `setupFiles` di `vitest.isolated.config.ts` (li' senza traduzioni: `i18n/index.test.ts` verifica lo stato iniziale vuoto). Il bench Node (`avvio.bench.test.ts`) imposta i dati da se' e misura a parte la voce nuova `import gameData`.
- **Test nuovi**: `src/data/gameDataStore.test.ts` (suite principale: store + `getFeats` 6486 / `getSpells` 2036 / `getGear` 4626 dopo `setGameData`); `src/data/gameDataStore.loader.test.ts` (**isolato**, `test:isolated`: serve un loader con le cache vuote; prima di `setGameData` `getFeats/getSpells/getGear/getActions` lanciano `GameDataNotReadyError`, poi le liste sono complete). Escluso dalla suite principale in `vitest.config.ts` come gli altri isolati.

Nessuna chiamata ai getter a livello di modulo nel codice di produzione (la suite lo conferma: se ci fosse stata, sarebbe fallita con `GameDataNotReadyError` al caricamento del modulo).

## Comandi e risultati

| Comando | Esito |
|---|---|
| `npx tsc -b` | verde |
| `npx eslint <file toccati>` | 0 errori (3 warning `no-explicit-any` preesistenti in `pf2e-loader.ts`) |
| `npm run test:all` (seconda corsa) | suite principale **767 file / 10894 test passati** (+4 skipped come prima: main era 766 / 10891, +1 file e +3 test nuovi); isolati **8 file / 70 test** (main 7/69, +1/+1 nuovi) |
| `npm run audit:effects` | 17 file / 96 test verdi (le asserzioni su KNOWN_BUGS non si sono mosse). Rigenera `docs/audit/archetype-testmatrix.md`: ripristinato con `git checkout`, non committato |
| `npm run build` | verde; precache 164 voci (22,6 MiB) |
| `dev` su porta 5231 | `/` carica (nessun errore in console); `/sheet/<Taren L5>` apre la scheda completa (nessun errore) |

La prima corsa di `test:all` (con un'altra corsa lanciata per errore con `&` finale e uccisa) ha dato 9-10 file rossi per `Timeout calling "fetch"` su file diversi: e' la nota lezione sul carico, rilanciata a macchina ferma e' verde.

### Prove del bundle (`dist` dopo `npm run build`)
- `dist/assets/js/pf2e-core-data-<hash>.js` 23,75 MB: nessun import statico; l'unico riferimento e' `import("./pf2e-core-data-…")` nel chunk `index` (entry).
- `pf2e-core-<hash>.js` (loader e utilita') scende da ~23,5 MB a **0,87 MB**; `bootstrap` 2,96 MB invariato.
- `grep -c pf2e-core dist/sw.js` = 0 (nessun `pf2e-core*` nel precache).
- `index.html`: `modulepreload` per `pf2e-core-<hash>` (il loader sottile, ora 0,87 MB) ma **non** per il chunk dati.

### Bench avvio (`npm run bench:avvio -- --browser`, prima = `origin/lavoro/pf2e-core`, dopo = questo branch, stessa macchina e Chromium 1248)
Nessun file `bench-out/avvio-2026-11-18T01-49-06.json` nel worktree: ho misurato "prima" io (worktree temporaneo di base, poi rimosso). Mediana di 5 corse (la prima scartata); seconda serie "dopo" con 7 corse.

| Scenario | FCP prima | FCP dopo (5/7 corse) | pronta prima | pronta dopo (5/7 corse) |
|---|---|---|---|---|
| desktop home `/` | 1460 | 1580 / 1532 | 1469 | 1586 / 1538 |
| desktop scheda Taren L5 | 1540 | 1548 / 1592 | 2173 | 2048 (-6%) / 2066 (-5%) |
| desktop scheda Taren L20 | 1420 | 1576 / 1496 | 1963 | 2175 / 1987 |
| mobile CPU 4x home | 2808 | 2896 / 2844 | 2879 | 2991 / 2912 |
| mobile scheda Taren L5 | 2832 | 2880 / 2980 | 5385 | 5685 (+6%) / 5604 (+4%) |
| mobile scheda Taren L20 | 2940 | 2944 / 3584 | 5812 | 5895 / 7319 |

Lettura: la scheda Taren L5 (scenario richiesto) e' entro ±6% in entrambe le corse (desktop -5/-6%, mobile +4/+6% sulla «pronta», FCP +0,5/+1,7% e +5/+5%): rumore della macchina, la stessa grandezza della variabilita' tra due corse identiche (la seconda serie mobile L20 ha un valore anomalo +26%). Nessuna regressione sistematica visibile. Bench Node: `getSpells` a freddo -61% e `getGear` -43% (rumore di cache), nuova riga `import gameData` 7,2 s a freddo in vitest (il costo dell'import del blob in Node, che prima stava dentro `import loadContentTranslations`; in produzione e' un `import()` di rete).

## Cosa NON e' verificato / punti da sapere

- Il guadagno di avvio **non c'e' ancora** (e non era atteso): `main.tsx` attende i dati prima del bootstrap, come prima. L'effetto arriva col lotto 2 (gate di rotta). Una novita' da tenere d'occhio: il bootstrap (2,96 MB) ora si scarica **dopo** il chunk dati (prima in parallelo via `modulepreload` di `pf2e-core`), quindi su rete reale (non loopback) la cascata e' piu' seriale; il bench su loopback non la vede. Se il lotto 2 non e' imminente conviene un `modulepreload` o un `import('./bootstrap')` avviato in parallelo con i dati (non fatto: fuori dal perimetro del brief, e il bootstrap monta l'app).
- Uso offline al primo avvio senza rete (`pf2e-core-*` fuori dal precache): non misurato, come nell'analisi.
- Caso italiano nel browser (traduzioni dentro `loadGameData`): ordine garantito dal codice e da `test:all`, non provato in Playwright.
- Non provate nel browser: `/browse`, `/gm/*`, `/join`, stampa.
- Il bench Node non e' piu' confrontabile 1:1 con file precedenti sulle voci `import loader`/`loadContentTranslations` (il blob e' una voce a parte).

## Da ricontrollare nel browser
1. `/` e `/sheet/<id>` in produzione (`npm run build && npx vite preview`): nessun errore in console, nessuna schermata vuota; DevTools → Network: `pf2e-core-data-*.js` richiesto una sola volta all'avvio.
2. Lingua italiana (`localStorage['pf2e-language']='it'`) su `/sheet/<id>` e `/browse/feats`: nomi tradotti dal primo render.
3. Ricarico con rete throttled/offline sul chunk dati: compare il messaggio di errore in `#root`.
4. `/gm/session` e `/join` con sessione attiva (SessionQueue usa i getter: nel lotto 1 i dati sono gia' pronti prima del bootstrap, quindi nessun cambio atteso).

Lezione nuova: docs/lezioni/test-tipi-lint.md — i `vi.resetModules()` rivalutano anche i moduli «store» in cache: i dati condivisi tra copie di un modulo vanno su `globalThis` (`Symbol.for`), non in una variabile di modulo (`gameDataStore`); un test che esige le cache del loader vuote va negli isolati.
Candidato strumento: un test/audit che fallisce se un modulo di produzione chiama un getter del loader a livello di modulo (oggi lo scopre solo `GameDataNotReadyError` all'import, nel lotto 2 diventera' piu' rischioso con il gate).
