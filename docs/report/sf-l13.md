# SF-L13 asset duplicati e script

## Esito
Fatto (3 punti su 3). Branch `lavoro/sf-asset` (da `lavoro/sf-perf` 87ff03524), commit `5d4934bee` (punti 1-2), `f9464dcc7` (punto 3) + commit del report. Nessun push.

## File e comportamento

### Punto 1: temi dice-box in una sola copia
- Le 3 copie erano identiche (diff -r, 293 KB ciascuna): `public/assets/themes/`, `public/assets/dice-box/themes/`, `public/assets/dice-box/assets/themes/`.
- Quella che dice-box carica davvero: `dice-box.es.js` (`getThemeConfig`) fa `fetch(`${origin}${assetPath}themes/${tema}/theme.config.json`)` e `.../themes/default/default.json`; con `assetPath: '/assets/dice-box/'` (`GlobalDiceDisplay.tsx:279`) → `/assets/dice-box/themes/default/`. Tenuta `public/assets/dice-box/themes/`.
- Rimosse con `git rm` `public/assets/themes/` e `public/assets/dice-box/assets/` (conteneva solo `themes/`). Grep su `src`, `scripts`, `vite-plugins`, `vite.config.ts`, `index.html`, `package.json`, manifest/PWA: nessun riferimento ai due percorsi (l'unica traccia è una riga di `.gitattributes`, vedi «Non verificato»).
- `scripts/check-dist-ammo.mjs` → `scripts/check-dist-assets.mjs` (`git mv`, script npm `check:dist-ammo` → `check:dist-assets`). Tre controlli su `dist/`: (1) `ammo*.wasm` in una sola copia e nel posto atteso (invariato); (2) una sola cartella `themes` e deve essere `assets/dice-box/themes`; (3) generale: nessuna coppia di file ≥ 256 byte con lo stesso sha256 in percorsi diversi (lista `ALLOWED_DUPLICATES` vuota, per eccezioni volute con motivo). Stampa tutti i problemi, esce 1.
- Prova (negativa): sul vecchio `dist` (con le 3 copie) il controllo esce 1 con la cartella temi sbagliata e 6 gruppi di duplicati (default.json, 3 png/jpg, theme.config.json). Prova (positiva): dopo `npm run build` → `check-dist-assets: ammo 1 copia/e`, `cartelle temi: assets/dice-box/themes`, `318 file, 0 gruppi di duplicati`, exit 0.
- Numeri `dist/sw.js` (voci `url:` del precache): **prima 164, dopo 158** (−6: le 6 texture `.png` delle due copie tolte; erano 9 voci `themes`, ora 3). File nei `themes` in dist: da 18 a 6. Il `.json` e il `.jpg` non erano comunque nel `globPatterns`.

### Punto 2: aggancio alla CI
- La CI (`.github/workflows/ci.yml`) esegue solo `npm run build` e non `smoke:build` (Playwright non è nel repo), quindi un controllo dentro `smoke-build.mjs` non farebbe fallire la CI. Aggiunto lo step «Controllo asset in dist» (`npm run check:dist-assets`) subito dopo «Build». `npm run build` non è stato toccato.
- `scripts/smoke-build.mjs` NON modificato (fuori dall'elenco dei file modificabili): il controllo si può aggiungere là con una riga dopo `vite build` se si vuole anche nello smoke locale (segnalato sotto).
- Costo: `node scripts/check-dist-assets.mjs` 0,47 s su 318 file (nessun rallentamento di `npm run build`).

### Punto 3: `scripts/qa/pw.mjs`
- Nuova `findChromium(cacheDir)` (esportata): legge `ms-playwright`, sceglie il `chromium-<numero>` con numero più alto che ha `chrome-win64/chrome.exe` (o `chrome-win`), ignora `chromium_headless_shell-*` e cartelle incomplete. Nessun numero fisso. `defaultChromium()` la usa; `QA_CHROMIUM_EXE` ha ancora la precedenza e il ripiego sul Chromium di Playwright (`undefined`) resta. Aggiornato il commento di intestazione.
- Lo script non ha `--help` (è un modulo di libreria): prova con uno script nello scratchpad che lo importa (`QA_PLAYWRIGHT_DIR` su una cartella con Playwright): `CHROMIUM_EXE = C:\Users\sacri\AppData\Local\ms-playwright\chromium-1248\chrome-win64\chrome.exe exists: true`, nessun avviso; `findChromium("C:\nonexistent")` → `undefined`.

## Comandi eseguiti (con risultato)
- `npm install`: ok (solo avviso audit).
- `node scripts/check-dist-assets.mjs` sul vecchio dist: exit 1 (atteso).
- `npm run build`: exit 0 (2 min 25 s).
- `npm run check:dist-assets`: exit 0.
- Conteggio voci `url:"` in `dist/sw.js` prima/dopo: 164 / 158.
- `node` su `pw.mjs` come sopra: ok.
- `npm run check:delegato -- --base lavoro/sf-perf --allow "…"`: vedi sotto (riga finale).

## Da ricontrollare nel browser
- Dadi 3D con tema, in **dev** (`npm run dev`) e in **preview** (`npm run build` + `vite preview`): aprire `/sheet/<id>` con un personaggio, tirare un attacco o una prova; atteso: i dadi compaiono con la texture del tema default (non neri/bianchi lisci), nessuna richiesta 404 per `/assets/dice-box/themes/default/*` e nessuna richiesta a `/assets/themes/` o `/assets/dice-box/assets/themes/` (scheda Rete del browser).
- Offline (dopo la prima visita in preview, service worker attivo): le texture del tema (`normal.png`, `diffuse-*.png`) restano in cache anche senza rete.

## Non verificato
- Nessun browser aperto (come da brief): il caricamento dei dadi con il tema dopo la rimozione si basa sul codice di dice-box (percorso `assetPath + themes/…`), non su una tirata reale.
- `.gitattributes` ha ancora la riga `public/assets/themes/**/*.json -text` (e un commento su un "postinstall" che non esiste in `package.json`): ora punta a una cartella che non c'è più; innocua, ma i JSON di `public/assets/dice-box/themes/` non hanno più `-text` e con `core.autocrlf` possono comparire come modificati dopo un checkout. File fuori dall'elenco: non toccato.
- `check:delegato` e suite di test non lanciati oltre a quanto sopra (nessun codice `src/` toccato).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: aggiungere `node scripts/check-dist-assets.mjs "<OUT_DIR>"` in `scripts/smoke-build.mjs` dopo la fase di build (copre anche `--react-dev` e `--skip-build`), così lo smoke locale e la CI hanno lo stesso controllo.
- Candidato strumento: `.gitattributes` aggiornato a `public/assets/dice-box/themes/**/*.json -text` (o riga rimossa insieme al commento obsoleto sul postinstall).
