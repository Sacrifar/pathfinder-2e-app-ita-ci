# SF-L7 prestazioni

## Esito
Fatto (2 punti su 2). Branch `lavoro/sf-perf` (da `lavoro/strumenti-test` 3163d3c69), commit `566fce6f3` + commit del report. Nessun push. Non toccato `gameDataStore.ts` né il loader.

## File e comportamento

### Punto 1: `ammo.wasm` in una sola copia
- Origine delle 3 copie: tre file identici (316 981 byte) committati in `public/`, copiati tali e quali in `dist/` da Vite:
  `public/assets/ammo/`, `public/assets/dice-box/ammo/`, `public/assets/dice-box/assets/ammo/` (tutti dal commit 87a477c67, «Add Dice So Nice»). Nessuna copia statica in `vite.config.ts`.
- Percorso che dice-box carica davvero: decodificato il physics worker (base64 dentro `node_modules/@3d-dice/dice-box/dist/dice-box.es.js`): `locateFile: () => `${origin}${assetPath}ammo/ammo.wasm.wasm``, con `assetPath: '/assets/dice-box/'` (`GlobalDiceDisplay.tsx:279`) → `/assets/dice-box/ammo/ammo.wasm.wasm`. Tenuta quella; rimosse con `git rm` `public/assets/ammo/` e `public/assets/dice-box/assets/ammo/` (nessun riferimento a quei percorsi in `src/`).
- Precache del service worker: il `globPatterns` (`**/*.{js,css,html,svg,png,woff2}`) non ha mai incluso i `.wasm`, e il chunk dei dadi 3D (`dice-vendor-*`) è volutamente fuori precache (commento in `vite.config.ts`): il wasm si scarica alla prima tirata, come prima. Nessuna voce `ammo` in `dist/sw.js`, né prima né dopo. Non cambiato.
- Controllo: `scripts/check-dist-ammo.mjs` + script npm `check:dist-ammo` (esce 1 se in `dist` non c'è esattamente un solo `ammo*.wasm` e se non è `assets/dice-box/ammo/ammo.wasm.wasm`).

### Punto 2: indice in `src/utils/featChoiceOptions.ts`
- Prima: ogni richiesta di opzioni «feat» rifaceva fino a 7 `filter()` consecutivi sui 6486 talenti (categoria, livello, tetti).
- Ora: `getFeatSlice(all, category, level, maxLevel)` restituisce (memoizzata) la fetta della lista nello stesso ordine di un `filter` lineare. I vincoli su livello (esatto, `maxLevel`, metà livello, livello dello slot, sotto lo slot = `slot-1`) sono congiuntivi quindi si fondono in un unico tetto (`min`). I filtri dinamici (tratti, archetipo, skillPrereq, distinctOwnerFeatId…) restano lineari ma girano sulla fetta. Il ramo `spell` non toccato.
- Invalidazione: la cache è legata all'identità dell'array restituito da `getFeats()`. Il loader restituisce lo stesso array finché dati e pacchetti custom non cambiano (`mergedFeats`/`cachedFeats`, ricostruiti quando cambia `getCustomPackRevision()`), poi ne crea uno nuovo: cambia identità → cache azzerata. Come già fa `getFeatById` (`featIndexSource !== all`). Per questo non serve `onGameDataSet` e non ho toccato `gameDataStore.ts`. Il test copre l'invalidazione.
- Il risultato di `getChoiceOptions` è sempre un array nuovo (`.map`), la fetta condivisa non esce mai dal modulo.

## Comandi eseguiti (con risultato)
- `npm install` ok.
- `npm run build` (dopo le modifiche): exit 0. `npm run check:dist-ammo` → `1 copia/e: assets/dice-box/ammo/ammo.wasm.wasm`; `find dist -iname "*ammo*"` → un solo file, 316 981 byte (prima: 3, ~0,95 MB).
- `npx vitest run src/utils/featChoiceOptions.test.ts` → 100/100 verdi (confronto con il filtro lineare di prima su 24 filtri × L1/5/10/20, ordine compreso; senza personaggio; non-condivisione dei risultati; `getFeatSlice` memoizzazione e invalidazione).
- Test collegati: `featChoiceDisplay`, `featChoiceMulticlassFilter`, `featChoiceParsing`, `featPlanChoices.*`, `innateSpellSourcesAncestry`, `audit/archetype.audit`, `audit/archetype-testmatrix.audit` → 15+2 file, 141+119 test verdi.
- `npx tsc -b` → 0. `npx eslint` sui due file `.ts` → 0 errori (2 warning `no-explicit-any` già presenti, righe 214-215; `scripts/` è ignorato da eslint).
- Bench temporaneo (file di test poi eliminato; stessa macchina, stesse 12 000 richieste = 6 filtri × 2000, personaggio L10, 6486 talenti, stesso totale di opzioni 11 390 000):
  | | totale | per richiesta |
  |---|---|---|
  | prima (filtri lineari) | 10 450 ms | 871 µs |
  | dopo (fette memoizzate) | 821 ms | 68 µs |
  Circa 12,7× più veloce sulle richieste con filtri statici. (Misura con altri processi in corso sulla macchina: l'ordine di grandezza conta, non il decimale.) `scripts/bench` non ha un bench per questo percorso.

## Da ricontrollare nel browser
- Dadi 3D in dev (`npm run dev`): aprire una scheda, tirare un dado (es. una prova di abilità o il lanciadadi): deve apparire e rotolare; nella rete la richiesta `/assets/dice-box/ammo/ammo.wasm.wasm` risponde 200 (non 404) e non compaiono richieste a `/assets/ammo/` o `/assets/dice-box/assets/ammo/`.
- Stesso test su build di anteprima (`npm run build && npm run preview`): tirata di un dado, 200 su `ammo.wasm.wasm`, console senza «Ammo file ... not found».
- Scelte dei talenti nel builder: aprire una scelta con filtro (es. Multitalented, un talento di archetipo, Skill Mastery/Magical Knowledge) e controllare che l'elenco sia come prima (lo coprono anche i test, ma il flusso a schermo no).

## Non verificato
- Nessun browser aperto (come da brief): il lancio effettivo di un dado dopo la rimozione delle copie non è provato a schermo; provato solo che il percorso richiesto dal worker (decodificato dal bundle) esiste in `dist`.
- Suite completa e `test:shuffle` non lanciate (compito del coordinatore).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: `public/assets/themes`, `public/assets/dice-box/themes` e `public/assets/dice-box/assets/themes` sono tre copie identiche (293 KB ciascuna, texture precachate 3 volte in `dist/sw.js`); dice-box usa solo `/assets/dice-box/themes/` (`assetPath` + `themes/…`). Non toccato (fuori dal brief): seguito per togliere le altre due copie. Un controllo generale lo vedrebbe: script che cerca in `dist` file con lo stesso hash in percorsi diversi (esteso da `check-dist-ammo`).
- Candidato strumento: agganciare `npm run check:dist-ammo` allo smoke del build (`scripts/smoke-build.mjs`, fuori dai miei file).
- Lezione nuova: docs/lezioni/test-tipi-lint.md — non lanciare `npm run build` mentre si modifica un `.ts`: `tsc -b` legge il file a metà e fallisce (es. «Cannot find name» su una funzione appena scritta); riavviare la build a modifiche chiuse.
