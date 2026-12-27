# Analisi di ottimizzazione (PARZIALE: budget finito)

Commit di base 4d4971c82, branch lavoro/k16-3b. Nessun file del repo toccato tranne questo. Script e dati grezzi nello scratchpad `C:\Users\sacri\AppData\Local\Temp\claude\0a40d0c885f121c4\e0d53227-266e-4219-95d9-7262465c0c85\scratchpad\ottimizzazione` (dist.cjs, graph.cjs, prof2.cjs, recalc.bench.test.ts, vitest.bench.config.ts, qa/startup.mjs, qa/count.mjs, qa/profile.mjs, qa/storage.mjs, risultati *.json/*.txt).

## Misure

### 1. Bundle (`npm run build`, 12 core, Windows)
- Tempo: 77 s totali (tsc -b ~55 s + `vite build` 20,5 s). Build non minificata solo vite: 22 s.
- dist: 331 file, 136,5 MB raw, 28,8 MB gzip, 20,1 MB brotli (q9). Di questi `shard-*` (archivio creature, 154 file) 86 MB raw / 16,7 MB gz: caricati su richiesta, mai precachati.
- Chunk principali (raw / gzip / brotli): pf2e-core 24,0 MB / 4,6 / 3,2; equipment.it 4,8 MB / 1,3 / 0,8; feats.it 4,0 / 1,2 / 0,86; bootstrap 2,9 / 0,85 / 0,69; dice-vendor 2,7 / 0,7 / 0,56 (lazy al primo tiro); spells.it 2,2 / 0,6; pf2e-classes 1,8 / 0,4; equipment-combat.it 1,2 / 0,3; vendor 0,8; CharacterSheetPage 0,65; 90 chunk lazy minori 2,9 MB totali (modal di classe 20-77 KB l'uno).
- Grafo: `index` (1,2 MB con vendor, translations, react-vendor) importa dinamicamente `bootstrap`; `bootstrap` e TUTTE le pagine (Home, lista PG, Browse, Sheet) importano staticamente pf2e-core (24 MB) e pf2e-classes. Non esiste un percorso "leggero": anche `/` carica il dataset intero. Le traduzioni `*.it` (~12 MB raw) sono caricate in `main.tsx` prima di `bootstrap` se la lingua è it.
- `ammo.wasm` (310 KB) è presente in 3 copie in dist (assets/ammo, assets/dice-box/ammo, assets/dice-box/assets/ammo).
- `bootstrap-*.css` ha `@import` di fonts.googleapis.com: se la richiesta fallisce, il preload del CSS fallisce ("Unable to preload CSS") e l'app non parte (visto in test con rete esterna bloccata). Catena bloccante sul primo avvio.
- Plugin slim: già attivo (-8% sui dati secondo il commento). Non misurato il guadagno marginale di altri campi.

### 2. Avvio e apertura scheda (build servita con `vite preview`, Chromium 1248, contesto nuovo = cache fredda, mediana di 3 corse; font Google risposti con CSS vuoto, altra rete bloccata; nessun throttling di rete: localhost, gzip attivo nel preview)
| Scenario | FCP | LCP | pronta | long task (n / totale / max) | heap JS | JS decodificato |
|---|---|---|---|---|---|---|
| Desktop 1440, `/` | 1,35 s | 1,38 s | 1,36 s | 1 / 222 ms / 222 ms | 134 MB | 42,3 MB (9,7 MB gz sul filo) |
| Desktop, `/sheet/Taren L5` | 1,40 s | 2,61 s | 2,63 s | 3 / 1409 ms / 867 ms | 168 MB | 43,5 MB |
| Desktop, `/sheet/Taren L20` | 1,36 s | 2,62 s | 2,65 s | 3 / 1481 ms / 902 ms | 169 MB | 43,5 MB |
| Mobile 375, CPU 4x, `/` | 2,76 s | 2,86 s | 2,85 s | 6 / 1661 ms / 1278 ms | 134 MB | 42,3 MB |
| Mobile 375, CPU 4x, `/sheet/Taren L5` | 2,76 s | 10,0 s | 10,0 s | 7 / 8731 ms / 5375 ms | 188 MB | 43,5 MB |
| Mobile 375, CPU 4x, `/sheet/Taren L20` | 2,76 s | 10,4 s | 10,4 s | 8 / 9149 ms / 5498 ms | 170 MB | 43,5 MB |
Comando: `QA_PORT=5186 FIX_DIR=<repo>/scripts/qa/fixtures node qa/startup.mjs desktop|mobile 3`. Il livello 20 è Taren L5 con `level` alzato a 20 (non un PG vero di L20). Non misurata la rete reale: 9,7 MB gz (~6,9 MB br stimati) da scaricare prima del FCP, a 20 Mbit/s sarebbero 4-5 s di sola rete (stima, non misura).

CPU profile dell'avvio (build non minificata, desktop 1x, attivo: home 486 ms, scheda 1924 ms):
- Scheda: `prepareStoredCharacter` 1054 ms; il grosso è la costruzione una tantum delle cache del dataset alla prima `getFeats/getGear/getSpells/getWeapons`: `stripHtml` 935 ms incl., `applyItalian` 565, `cleanInlineCommands` 472 (self 203), `cleanActionLinks` 465. Regex più cari (self): dedup parole `(?<!\p{L})(\p{L}{4,})\s+\1(?!\p{L})` in `pf2eAnnotationParser.ts:648` 249 ms; regex "prova semplice/tiro puro" in `pf2eAnnotationParser.ts:375` 116 ms. Le descrizioni (EN e IT) di tutti gli oggetti sono pulite in modo eager anche se la scheda ne usa poche.
- `recalculateCharacter` dentro l'apertura: 849 ms incl. (di cui `ensureOriginGrantedFeats`→`getFeats` 394, `gearByIdIndex`→`getGear` 362: sono ancora le cache fredde).

### 3. recalculateCharacter (vitest fuori repo, `npx vitest run --config <scratchpad>/vitest.bench.config.ts`)
Import loader+recalc in Node: 14,6 s. Mediana su 30 chiamate a caldo:
| PG | ms/chiamata |
|---|---|
| Guerriero L2 | 2,2 |
| Chierico L5 | 1,6 |
| Cineta Taren L5 (55 feat) | 15,2 |
| Investigatore L5 (55 feat) | 16,4 |
| Cineta L12 (56 feat) | 20,1 |
| Guerriero L16 | 3,3 |
| Necromante L18 | 2,3 |
| Taren L20 | 36,9 |
Prima `prepareStoredCharacter` a freddo: 940 ms (caricamento cache), poi 5-156 ms.
Profilo (Taren L20, 150 chiamate, ~47 ms l'una col profiler): circa il 53% del tempo è in tre scansioni lineari su tutti i talenti (~5000) fatte per ogni talento del PG: `hasArchetypeSpellcasting` (`src/data/devotionSpellSources.ts` ~356, `allFeats.some(...)`), `getDevotionSpellsForCharacter` (stesso file, `allFeatsCache.find(...)`), `resolveSlug` (`src/utils/dedicationSpellcasting.ts:121`, `all.find(...)`). Esiste già `getFeatById` (pf2e-loader.ts:2021) con indice Map O(1) con la stessa semantica. Altri: `getBulkStatus/getEquipmentItemBulk` (encumbrance) ~7%, `parseFeatChoices` 3%, `activeItemRules`/`getActiveRules` ~5%.

Chiamate a `recalculateCharacter` (dev server 5187, contatore iniettato via route Playwright, nessuna modifica al repo; `qa/count.mjs`):
- Apertura scheda L5: 9 chiamate, 637 ms (la prima 473 ms a freddo, le altre 8 da 12 a 32 ms). L20: 8 chiamate, 713 ms (prima 511 ms).
- Azione tipica (livello +1 / -1): 8 chiamate, 125-150 ms totali. Una sola è l'azione (`DesktopCharacterLayout:876`→`handleCharacterUpdate`); le altre 7 (~115 ms) sono dentro la costruzione del piano scelte (`featPlanChoices.ts:168` e `:233/241`, `featPlanCache.ts:56/88`), cioè ricalcoli di `characterAtLevel` per ogni livello, rifatti a ogni cambio. A 4x CPU sono ~0,5-0,6 s per ogni click sul livello.
- Doppio ricalcolo: i pannelli chiamano `recalculateCharacter` e poi `handleCharacterUpdate` lo richiama (CharacterSheetPage.tsx:137): non contato in questo giro.

### 4. localStorage
- Dimensione di `pf2e-characters` per PG (fixture, dopo apertura): 3,7 KB (chierico L5), 6,3 KB (guerriero L2), 13,3 KB (investigatore L5), 16,0 KB (Taren L5), 16,3 KB (cineta L12), 4,1 KB (guerriero L16), 3,8 KB (necromante L18). Non cambia con l'apertura (+20 B).
- Limite reale di questo Chromium: ~5,2 milioni di caratteri per origine (52 blocchi da 100k + resto): circa 320 PG da 16 KB; ma la stessa quota è condivisa con libreria mostri GM, oggetti GM, incontri, outbox, pack custom (non misurata).
- `writeToStorage` serializza l'intero array a ogni salvataggio (debounced); in caso di quota piena fa solo `console.error` (nessun avviso all'utente, cache resta "dirty").

### 5. Test e CI (parziale)
- Suite locale: lanciata con `--reporter=json` ma interrotta per fine budget: tempo e 15 file più lenti NON misurati. Dati dal repo: 777 file di test; 67 file usano `vi.resetModules()` (122 occorrenze), con `isolate:false` ricaricano il dataset ogni volta (elenco in scratchpad `resetmods.txt`); import loader in Node ~14,6 s a freddo (misurato sopra).
- CI (GitHub, ubuntu, 3 run riuscite): job unico "Dati, tipi, lint, test, build": 9m04s (PR k16-fix, 22:23 main), 11m50s (main 02:12), 13m13s (PR k16-seguiti). Ripartizione run 02:12: npm ci 33 s, generate 4 s, validate 2 s, tsc 31 s, lint 27 s, Test 1/2 3m19, Test 2/2 4m52, isolati 19 s, build 79 s. Le run cancellate (concurrency) durano 1,5-3 min e sono rumore. I test sono ~70% del tempo di CI; lo shard 2/2 è più lento dell'1/2 di ~1,5 min (shard sbilanciati).

## Problemi ordinati per guadagno/costo
1. Scansioni lineari dei talenti nel ricalcolo (`hasArchetypeSpellcasting`, `getDevotionSpellsForCharacter`, `resolveSlug`): ~50% del tempo di ogni `recalculateCharacter` (Taren L20: 37 → atteso ~18 ms). Costo: basso (usare `getFeatById`).
2. Piano scelte: 7 ricalcoli su 8 per ogni azione e apertura (~115 ms su 130 a 1x, ~0,5 s a 4x). Costo medio (memoizzare `characterAtLevel` per livello/sorgente, o non ricalcolare i livelli invariati).
3. Cache del dataset costruite in modo eager con pulizia di tutte le descrizioni (`stripHtml`, `applyItalian`, regex dedup): ~0,9 s su 1,9 s di apertura scheda a 1x, ~3,6 s a 4x. Costo medio (descrizioni calcolate lazy, per item, al primo uso; oppure regex più economiche/pre-test con `includes`).
4. Nessun percorso leggero: anche `/` scarica 42 MB decodificati (9,7 MB gz) e tiene 134 MB di heap. Costo alto (spezzare pf2e-core per categoria con `import()` lazy; richiede rivedere loader sincroni `getFeats()` ecc.).
5. `@import` Google Fonts nel CSS bloccante: spostare in `<link>` con `display=swap` e `preconnect` (già presente). Costo basso.
6. Quota localStorage senza avviso utente. Costo basso.
7. Duplicati `ammo.wasm` x3 (~0,9 MB in dist, non precachati se fuori lista: da verificare). Costo basso.
8. CI: shard sbilanciati, 67 file con `resetModules`. Costo medio, da misurare.

## Lotti piccoli (proposti)
- Lotto A (area `src/data/devotionSpellSources.ts` + `src/utils/dedicationSpellcasting.ts`): sostituire le 3 scansioni con `getFeatById`. Prova: `npx vitest run --config <scratchpad>/vitest.bench.config.ts` (riprodurre `recalc.bench.test.ts`): Taren L20 37 ms → < 22 ms; test esistenti dei due file verdi, stessi risultati su `recalculateCharacter` dei fixture.
- Lotto B (`src/utils/featPlanChoices.ts`, `featPlanCache.ts`): evitare i 7 ricalcoli per azione. Prova: `qa/count.mjs` livello +1: chiamate 8 → ≤ 2, totale 130 ms → < 40 ms.
- Lotto C (`src/data/pf2e-loader.ts`, `src/utils/pf2eAnnotationParser.ts`): descrizioni lazy o regex (:648, :375) più economiche. Prova: `qa/profile.mjs sheet` su build non minificata, `prepareStoredCharacter` 1054 ms → < 500 ms; `startup.mjs mobile` scheda Taren L5 10 s → misura dopo.
- Lotto D (CSS/index.html): font Google fuori dall'`@import`. Prova: avvio con rete esterna bloccata senza errore "Unable to preload CSS".

## NON misurato
- Tempo suite completa e 15 file più lenti, peso del dataset sui test, effetto di `resetModules`.
- Rete reale (throttling Network): solo stima.
- Brotli effettivo su Firebase; Service Worker / cache calda (seconda visita); PWA.
- Doppio ricalcolo dei pannelli; React Profiler (render count); heap dopo uso prolungato; scheda di PG con molti dati reali (biografia, mostri GM nel localStorage).
- Guadagno atteso dei lotti: stime da profilo, non prove.

## Lezione nuova / Candidato strumento
- Lezione nuova (docs/lezioni/test-tipi-lint.md): per eseguire un vitest fuori dal repo serve un config nello scratchpad con `root` = repo e una junction `node_modules` nello scratchpad (altrimenti "Cannot find module vitest/config").
- Lezione nuova (docs/lezioni/dev-server-browser.md): per profilare/contare funzioni senza toccare il repo, usare `page.route` sul modulo del dev server (vedi `qa/count.mjs`); bloccare fonts.googleapis.com con `abort` rompe l'app (rispondere con CSS vuoto).
- Candidato strumento: script `npm run bench:avvio` (startup.mjs + recalc bench) per confrontare prima/dopo i lotti A-C.

## Processi
Server 5186/5187/5188 fermati (porte verificate libere). La suite di test in background è stata fermata con TaskStop.
