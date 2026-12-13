# Fase 8, lotto 3: prefetch a idle e traduzioni `*.it` (`pf2e-core-l3`) — REPORT FINALE

Branch `lavoro/pf2e-core-l3` (da `origin/lavoro/pf2e-core` @ 952118bb2). Brief: Coord-B, punti 3.1-3.3 di [analisi-pf2e-core.md](analisi-pf2e-core.md) sezione 6.

## Esito

**Fatto e verificato su build di produzione.** La home prepara i dati di gioco a idle (dopo il render e un'attesa di 1 s), salvo `saveData` o connessione slow-2g/2g (il 3g parte: decisione utente 2026-11-18); i chunk `*.it` si scaricano solo dentro `loadGameData()` (traduzioni prima dei dati) o su azione dell'utente; il bench ha lo scenario «home in italiano» con confronto prima/dopo e un controllo senza prefetch. Verifiche: vedi tabelle sotto (22/22 controlli Playwright su produzione).

## File e comportamento

### 3.1 Prefetch a idle
- **`src/data/gameDataPrefetch.ts`** (nuovo): `scheduleGameDataPrefetch()` (restituisce la funzione di annullamento) e `shouldPrefetchGameData()`. Attende `PREFETCH_START_DELAY_MS` (1000 ms), poi `requestIdleCallback(run, {timeout: 8000})`; senza `requestIdleCallback` (Safari) un `setTimeout` di 1,5 s. `run` riverifica la connessione e chiama `loadGameData()` con `.catch` silenzioso: l'errore non mostra nulla in home e il gate riprova all'apertura della rotta (`loadGameData` azzera la promessa condivisa sul rifiuto). Niente prefetch con `navigator.connection.saveData` o `effectiveType` `slow-2g`/`2g`/`3g`.
- **`src/pages/HomePage.tsx`**: `useEffect(() => scheduleGameDataPrefetch(), [])` (la 404 non lo fa, come da brief; annulla se si lascia la home prima dello scatto).
- **Perche' l'attesa di 1 s**: la prima versione partiva a idle subito (14 ms dopo il render) e il bench mobile mostrava l'FCP della home +10-12%. In una corsa successiva anche lo scenario di controllo (senza prefetch) risultava piu' lento (macchina meno veloce), quindi quel +12% era in buona parte rumore; l'attesa resta come cautela a costo zero (la scheda aperta dopo la home trova comunque i dati pronti: vedi C1e/C1g).
- **Test** `src/data/gameDataPrefetch.test.ts` (suite principale, 11 test): nessuna chiamata subito ne' durante l'attesa; una sola chiamata dopo l'idle; `saveData` e `slow-2g`/`2g` = nessuna richiesta; `3g`/`4g`/`effectiveType` assente = prefetch (dal 2026-11-18 il 3g parte); `saveData` attivato durante l'attesa = non parte; errore del prefetch silenzioso (nessuna `unhandledRejection`); annullo durante l'attesa e dopo l'idle; fallback a timer e suo annullo.

### 3.2 Traduzioni di contenuto
Verifica (codice + rete in produzione): i chunk `equipment.it`, `feats.it`, `spells.it`, `equipment-combat.it`, `actions.it`, `conditions.it`, `backgrounds.it` (7 richieste) li importa solo `loadContentTranslations()` (`src/data/i18n/index.ts`, import dinamici), chiamata soltanto da: `gameDataLoader.ts` (dentro `loadGameData()`, prima dei dati: ordine invariato), `hooks/useLanguage.tsx` (cambio lingua a runtime, poi ricarica) e `components/desktop/CustomItemModal.tsx` (modale lazy aperto dalla scheda, dati gia' pronti). Dopo il lotto 2 la home **non li scaricava gia' piu'**: nessuna modifica di codice necessaria, solo la prova e una guardia.
- **`src/data/i18n/loadSites.test.ts`** (nuovo, suite principale, 3 test, scansione dei sorgenti): i chiamanti di `loadContentTranslations()` sono esattamente quei tre; nessun import statico dei JSON in blocco; `data/i18n/index.ts` li importa con `import()`; la home non importa `data/i18n`. Un quarto chiamante o un import statico lo rende rosso.
- I JSON delle divinita' (`deityTranslations.ts`, import statici) restano nel chunk `bootstrap`: fuori dal brief, lotto 4.
- Cambio lingua a runtime verificato in produzione (C6): home en -> «Italiano» -> ricarica in italiano, lingua salvata `it`, scheda con etichette italiane.

### 3.3 Bench e verifica su produzione
- **`scripts/bench/avvio-browser.mjs`**: lingua salvata esplicita per scenario (`pf2e-language`); **nota**: gli scenari storici erano gia' in italiano (l'init script la impostava a `it` se assente), quindi `home / (nessun PG)` = «home in italiano» (nome invariato per il confronto con le corse vecchie); nuovi scenari «home in inglese» e «home it senza prefetch (saveData)» (controllo nella stessa corsa); nuove colonne `longTaskBeforeReadyCount/Ms` (long task iniziati prima della «pronta»: il prefetch ne aggiunge dopo), `dataRequests` e `itChunkRequests` (richieste ai chunk `pf2e-core-data` e `*.it` nella corsa). **`bench-avvio.mjs`**: opzione `--solo <testo>` per misurare solo alcuni scenari. README aggiornato.
- **`scripts/bench/verifica-prefetch.mjs`** (nuovo): verifica su build di produzione (22 controlli), esce 1 se uno fallisce. Playwright in cartella esterna (`QA_PLAYWRIGHT_DIR`), `vite preview` su porta libera, un solo Chromium, rete esterna bloccata.

## Playwright su build di PRODUZIONE (`vite preview`, 1280x800, porta libera casuale, 22/22 OK)
| Controllo | Esito | Dettaglio |
|---|---|---|
| C1a home it: titolo PRIMA della prima richiesta a dati e `*.it` | OK | titolo a 299 ms, prima `*.it` a 1301 ms, primo dato a 1568 ms (stesso orologio in pagina) |
| C1b dopo 5 s: prefetch dati (1) e 7 chunk `*.it` | OK | |
| C1c traduzioni richieste prima dei dati | OK | 1306 ms contro 1573 ms |
| C1d/C1f nessun errore in console/pagina | OK | |
| C1e home it -> `/sheet/<Taren>` dopo 5 s (navigazione nell'app) | OK | nessuna nuova richiesta dati; scheda visibile 426 ms dopo la navigazione |
| C1g scheda dopo prefetch contro senza prefetch | OK | 426 ms contro 1545 ms (il gate non aspetta i dati) |
| C2 home en | OK | titolo prima del dato (240 ms contro 1242 ms); dopo 5 s 1 richiesta dati e 0 chunk `*.it` |
| C3 `saveData` / `effectiveType` 3g | OK | dopo 5 s 0 richieste a dati e `*.it`; la scheda si apre lo stesso (gate carica i dati) |
| C4 chunk dati bloccato (errore del prefetch) | OK | la home resta pulita (niente errori ne' «Riprova»); sbloccato, la scheda si apre |
| C5 scheda it e `/browse/feats` it | OK | etichette italiane («Competenze»…), nomi tradotti («A Corto di Personale») |
| C6 cambio lingua a runtime en -> it | OK | ricarica in italiano, scheda italiana |
| C7 404 | OK | 0 richieste a dati e `*.it` dopo 5 s |

La prima corsa dello script ebbe 5 rossi tutti da difetti dello script (poi corretti: misura dei tempi in pagina, init script che azzerava la lingua alla ricarica, `PageLoader` del gate uguale a quello delle rotte lazy), non dell'app.

## Bench di avvio (`npm run bench:avvio -- --browser --runs 5`, mediana di 5, `vite preview`, rete esterna bloccata)
«Prima» = `origin/lavoro/pf2e-core` (952118bb2) con lo script del bench nuovo (corsa 04:45); «dopo» = questo branch (con attesa di 1 s). **Avvertenza**: tra le due corse la macchina e' rallentata (le schede, che il lotto non tocca, sono +5-17% su mobile e +3-9% su desktop): il confronto pulito per la home e' con la riga di controllo «senza prefetch (saveData)» della stessa corsa.

| Profilo / scenario | FCP prima → dopo | pronta prima → dopo | long task prima della «pronta» | richieste dati / `*.it` prima → dopo |
|---|---|---|---|---|
| desktop, home it | 252 → 268 ms | 265 → 279 | 59 → 67 ms | 0/0 → 1/7 (a idle, dopo ≥1,3 s) |
| desktop, home en | 244 → 256 | 257 → 269 | 60 → 64 | 0/0 → 1/0 |
| desktop, **controllo home it senza prefetch** | — → 256 | — → 268 | — → 64 | — → 0/0 |
| desktop, scheda Taren L5 | 244 → 260 | 1910 → 1988 | 664 → 667 | 1/7 → 1/7 |
| desktop, scheda Taren L20 | 252 → 276 | 2086 → 2133 | 764 → 743 | 1/7 → 1/7 |
| mobile CPU 4x, home it | 704 → 852 | 790 → 954 | 569 → 702 ms | 0/0 → 1/7 |
| mobile CPU 4x, home en | 712 → 836 | 800 → 956 | 579 → 686 | 0/0 → 1/0 |
| mobile CPU 4x, **controllo home it senza prefetch** | — → 824 | — → 927 | — → 666 | — → 0/0 |
| mobile CPU 4x, scheda Taren L5 | 712 → 832 | 5217 → 6223 | 3878 → 4758 | 1/7 → 1/7 |
| mobile CPU 4x, scheda Taren L20 | 728 → 816 | 5441 → 6423 | 4111 → 4936 | 1/7 → 1/7 |

Lettura: **il prefetch non sposta FCP e «pronta» della home** (mobile 852 contro 824 ms del controllo, desktop 268 contro 256: dentro il rumore, e il prefetch parte dopo ≥1,3 s, cioe' dopo l'FCP). La differenza con la corsa «prima» (704 → 824 anche nel controllo) e' deriva della macchina, come dimostrano le schede ferme sullo stesso codice. Il costo del prefetch si vede solo nei long task **dopo** la «pronta» (mobile home it: totale 1194 ms, di cui ~490 ms dopo; home en desktop 64 → 196 ms): e' il parsing del blob a pagina gia' mostrata. La corsa dura solo ~2 s oltre la «pronta» e il prefetch parte dopo ≥1,3 s, quindi il bench ne vede solo una parte (su desktop home it il totale non cambia: il parsing cade oltre la finestra). Il beneficio e' sulla scheda aperta dopo la home (C1g: 426 ms contro 1545 ms su desktop). La scheda aperta a freddo (bench) resta invariata, come atteso: il lotto non cambia quel percorso.

### Confronto con i numeri originali della fase (analisi, 2026-11-18 01:49, home dopo il lotto 0 = stato iniziale)
| | Originale | Dopo il lotto 3 (controllo senza prefetch = home «pura») | Dopo il lotto 3 (con prefetch) |
|---|---|---|---|
| home FCP desktop | 1596 ms | 256 ms (-84%) | 268 ms (-83%) |
| home FCP mobile CPU 4x | 2952 ms | 824 ms (-72%) | 852 ms (-71%) |
| home «pronta» desktop / mobile | 1607 / 3053 ms | 268 / 927 ms | 279 / 954 ms |
| home long task mobile (totale) | 1727 ms (6 task) | 666 ms | 1194 ms (con il parsing del prefetch a pagina mostrata; 702 ms prima della «pronta») |
| scheda Taren L5 «pronta» desktop / mobile | 2124 / 6016 ms | 1988 / 6223 ms (macchina piu' lenta) | = |

## Comandi e risultati
| Comando | Esito |
|---|---|
| `npx vitest run src/data/gameDataPrefetch.test.ts src/data/i18n/loadSites.test.ts` | 11 + 3 verdi |
| `npm run build` (tsc -b + vite build) | verde; `dist/sw.js` senza `pf2e-core` |
| `node scripts/bench/verifica-prefetch.mjs` (build di produzione) | 22/22 |
| `npm run bench:avvio -- --browser --runs 5` prima / dopo | tabella sopra |
| `npm run test:all` | **verde**: principale 773 file / 10926 test (+4 skipped; base 771 / 10912: +2 file, +14 test = i 2 file nuovi), isolati 10 file / 81 test (invariati) |
| `npx tsc -b` | 0 errori |
| `npx eslint` sui 4 file `src/` toccati | 0 problemi |
| `npm run check:delegato -- --base lavoro/pf2e-core` | VERDE (area saltata: nessun `--allow`; conta anche il file non tracciato `docs/report/qa-k16-3b-2-ripresa.md`, preesistente nel worktree e NON incluso nel commit) |

## Cosa NON e' verificato
- Rete reale (il bench usa loopback): su rete lenta il prefetch e' escluso solo da `saveData`/slow-2g/2g (dal 2026-11-18 il 3g parte); su una 4g mediocre il download di ~24 MB a pagina mostrata potrebbe competere con altro traffico (nessuna misura).
- Safari/Firefox (assenza di `navigator.connection` e `requestIdleCallback`): coperto solo dai test unitari (fallback a timer).
- Il «prima» e' stato misurato una volta; la deriva della macchina tra le due corse e' dimostrata dalle schede, non corretta numericamente.
- Pagina in tab nascosto: il prefetch parte comunque (idle).

## Da ricontrollare nel browser
Home in italiano con rete throttled (Slow 3G emulata da DevTools non imposta `navigator.connection`: il prefetch parte lo stesso); apertura di `/sheet/<id>` subito dopo la home (< 1 s, prefetch in corso): il gate deve mostrare il caricamento e poi la scheda, senza una seconda richiesta dei dati; Custom Pack dalla home mentre il prefetch e' in corso.

Lezione nuova: docs/lezioni/dev-server-browser.md — Playwright `addInitScript` gira a ogni caricamento (anche dopo `location.reload()`): seminare la lingua solo se assente; «contenuto prima della richiesta X» va misurato con timbri in pagina (MutationObserver + `performance.getEntriesByType('resource')`), non con `waitForSelector` + conteggio richieste.
