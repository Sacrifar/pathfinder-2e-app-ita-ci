# Lotto H9: chunk della build vecchia dopo un deploy

## Esito

Branch `claude/lotto-h9-chunk-vecchi` da `origin/lavoro/migliorie-6` (78338a5c6). **Corretto lato app** (opzione a); `firebase.json` (opzione b) **non toccato**, proposta non provata sotto. Nessuna prova nel browser e nessuna doppia build servita.

## Come stanno le cose (letto nel codice)

- PWA: `vite-plugin-pwa`, `registerType: 'autoUpdate'`, `skipWaiting` + `clientsClaim`, `navigateFallback: '/index.html'`; il precache **non** include i chunk `*.it-*.js` (traduzioni) né il blob dei dati (`globIgnores`): vanno nella cache runtime (CacheFirst) alla prima richiesta, e la regola ha già `cacheWillUpdate` che non salva mai un HTML sotto l'URL di un chunk. `pwaUpdates.ts` controlla gli aggiornamenti ogni 15 minuti e offre «Ricarica» (`PwaUpdateNotice`).
- Il difetto: una pagina caricata dalla build A, dopo un deploy B, chiede un chunk con l'hash di A: il rewrite SPA `**` di `firebase.json` risponde `index.html` (200, text/html) → «Failed to load module script … MIME type of "text/html"». Già gestiti: il bootstrap (`handleBootstrapFailure`, un ricaricamento) e il dizionario dell'interfaccia (chiave propria). **Non gestiti**: le traduzioni `*.it` (l'errore finiva in un `console.error` e l'app partiva **in inglese in silenzio**), le pagine lazy (solo il «Ricarica» manuale dell'ErrorBoundary), i dati di gioco (solo «Riprova», che non può riuscire su un chunk sparito), l'evento `vite:preloadError`.
- Ipotesi dell'advisor verificata nel codice: i chunk `*.it` entrano nella cache runtime solo se il service worker controllava già la pagina (CacheFirst, riempita al primo uso): chi ha visitato la build A **una volta sola**, senza ricaricare, ha il chunk italiano non in cache e ricade nel caso sopra. Chi li aveva già in cache (visite precedenti) non lo vede.

## Cosa fa il codice

- **Un solo coordinatore** (`chunkRecovery.ts`, logica pura con dipendenze iniettate; `chunkRecoveryRuntime.ts`, il collegamento al browser). Più errori contemporanei (più chunk, evento e `.catch`) sono **una sola** richiesta:
  - all'avvio della pagina (primi 20 s), online: attende (max 8 s) che il service worker nuovo abbia preso il controllo (`controllerchange`: ricaricare prima restituirebbe la stessa shell dal precache vecchio), poi **ricarica una volta**; segno in `sessionStorage` (chiave `pf2e-chunk-reload`, finestra 30 s);
  - **scheda già in uso** (un ricaricamento perderebbe lo stato in memoria: spunte armate, finestra dei dadi), **offline** (la build nuova non si può scaricare), **secondo errore** dopo il ricaricamento, **storage bloccato**: nessun ricaricamento da soli, un **avviso** con «Ricarica» (`ChunkRecoveryNotice`, stesso aspetto di `PwaUpdateNotice`, testo en/it con ripiego bilingue se manca il dizionario; il pulsante salva prima i personaggi).
- **Dove si segnala**: `vite:preloadError` (listener in `main.tsx`, **senza** `preventDefault`: altrimenti l'import non lancia e il suo `.then` cancellerebbe i segni → ciclo); `loadGameData` (`loadTranslationsAtStart`: se il ricaricamento è in arrivo non scarica il blob da 24 MB e resta in attesa; altrimenti prosegue con l'avviso, mai in inglese in silenzio); cambio lingua a italiano (`useLanguage`); `CustomItemModal`; `GameDataGate` (errore di chunk: stesso coordinatore, il «Riprova» resta); `ErrorBoundary` (pagine lazy).
- **Offline e precache**: `vite.config.ts` **non modificato**: stesso precache (188 voci) e stesso avvio offline; offline la logica non ricarica mai (avviso).

## Revisione di #193 (corretta)

- **Ciclo impossibile per costruzione**: il segno (scritto dalla pagina precedente) si confronta con l'**apertura della pagina nuova** (`pageStartedAt - last < 30 s`), non con l'ora del secondo errore: un avvio lento (fino alla finestra d'avvio di 20 s) non può più spingere il segno fuori finestra e ricaricare ancora. Test rosso prima: segno 10 s prima dell'apertura, secondo errore a 20 s dall'apertura (30 s dal segno) → avviso `repeated`.
- **«reloading» finché non c'è un avviso**: con un recupero in corso la risposta è `reloading` (se l'evento `vite:preloadError`, che parte prima del rifiuto dell'import, ha già avviato il ricaricamento, il `catch` delle traduzioni vede `reloading` e non scarica il blob della build vecchia); con un avviso già mostrato resta `pending`. Test rosso prima.
- **Errori che non sono di un chunk**: `report({ chunk: false })` mostra un avviso generico («Alcuni contenuti non si sono caricati. Ricarica per riprovare.», chiave `chunk.noticeFailed`) senza ricaricare; i percorsi delle traduzioni (avvio, cambio lingua, `CustomItemModal`) passano l'errore e `reportChunkFailure(err)` filtra con `isChunkLoadError`, come ErrorBoundary e GameDataGate: nessun «l'app è stata aggiornata» falso. Test rosso prima.

## Seguito di indurimento (opzione b): `firebase.json`, fuori da questo lotto (deciso dal coordinatore)

- Da provare dopo il merge, insieme alla prova «build A poi B» che fa il QA. Pattern da provare: `"rewrites": [{ "source": "!/assets/**", "destination": "/index.html" }]` (negazione, da verificare nella doc di Firebase Hosting); prova con l'emulatore hosting su una cartella finta: `/sheet/x` → 200, `/assets/js/nope.js` → 404, `/assets/js/real.js` → il file.

- L'idea: un chunk mancante dia 404 vero e non HTML. Il rewrite `**` si può restringere con un pattern negato (`"source": "!/assets/**"`, da verificare nella doc di Firebase Hosting).
- **Non provata**: ho provato ad avviare l'emulatore hosting su una cartella finta, ma non è partito entro il tempo e l'ho lasciato. Un pattern sbagliato rompe tutti i link diretti (`/sheet/x`, `/builder`...). Lo lascio come proposta: da provare con l'emulatore (`/sheet/x` deve dare 200, `/assets/js/nope.js` 404) prima di toccare `firebase.json`.
- Con (a) soltanto il difetto è già coperto: la pagina vecchia vede l'import fallire (per il tipo MIME) comunque; (b) darebbe solo un errore più pulito in console.

## Passi per riprodurre il caso (NON eseguiti: servono due build)

1. `npm run build`, serve `dist` (es. `npx vite preview --port 4173`), apri la pagina in Chrome con la lingua italiana, **senza ricaricare** (così il service worker della build A controlla la pagina ma i chunk `*.it` non sono ancora in cache se non li hai usati).
2. Cambia qualcosa che cambia gli hash dei chunk (es. una stringa in `src/data/i18n/*.it.json`), `npm run build` di nuovo (build B) e riavvia il server sulla nuova `dist`, **senza ricaricare la scheda aperta**.
3. Nella scheda aperta: cambia lingua a Italiano, o apri una pagina lazy (il browser chiede un chunk della build A: risposta `index.html`).
4. Atteso con il fix: se la scheda è stata aperta da meno di 20 s, ricarica una volta e carica la build B; oltre (o offline, o al secondo errore) compare l'avviso «Alcuni contenuti non si sono caricati… Ricarica». Console: nessun ciclo di ricaricamenti; `sessionStorage['pf2e-chunk-reload']` impostato.
5. Offline: DevTools → Network → Offline, ripeti il passo 3: avviso «senza connessione», nessun ricaricamento; ricollegati e «Ricarica».

## Test visti rossi prima del fix

- `chunkRecovery.test.ts` (15): `isChunkLoadError` sui messaggi di Chrome/Firefox/Safari/Vite; un solo ricaricamento con più errori insieme; attesa della build nuova prima di ricaricare; segno e finestra; avviso al secondo errore, a scheda in uso, offline, storage bloccato; nessuna ripetizione dell'avviso. Rosso: modulo assente.
- `gameDataTranslationsStart.test.ts` (3): ok / `reloading` (i dati non si scaricano) / `notice` (si prosegue con l'avviso). Rosso: funzione assente.
- `ChunkRecoveryNotice.dom.test.tsx` (2): avviso in italiano e in inglese con «Ricarica» / «Reload».
- `loadSites.test.ts` (esistente): il chiamante di `loadContentTranslations()` resta riconoscibile (ho scritto la chiamata esplicita).

## Comandi eseguiti

- Test mirati: `chunkRecovery`, `gameDataTranslationsStart`, `ChunkRecoveryNotice.dom`, `loadSites`, `GameDataGate`, `ErrorBoundary`, `bootstrapRetry`, `pwaUpdates`, `useLanguage*`, `i18n`: verdi; `tsc -b` pulito; eslint senza errori.
- `test:guardie` (comprese le prove isolate sul percorso dell'avvio: `gameDataModuleScan`) e i quattro file chiesti: dopo il via del coordinatore (sezione «Controlli pesanti»).

## Da ricontrollare nel browser

1. I passi sopra con due build vere e il service worker (non provabili in un test).
2. Offline: l'avvio offline della home e della scheda funziona come prima (precache 188 voci).
3. Lo stesso a 375 px: l'avviso (classe `pwa-update-notice`) non copre i controlli essenziali.

## Checklist

1. Test rosso prima del fix: **sì**.
2. Stringhe en/it: **sì** (`chunk.notice`, `chunk.noticeOffline`, `chunk.reload`; ripiego bilingue nel componente).
3. Nomi inglesi nell'interfaccia italiana: **sì**.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Righe inerti nel pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: **sì** (il segno è in sessionStorage, mai nei personaggi).
8. Desktop e mobile: da ricontrollare (sopra); nessun CSS toccato (riuso di `pwa-update-notice.css`).
9. Doppia applicazione: **sì**: un solo ricaricamento per tutti i percorsi.
10. Il report dice quello che fa il codice: **sì**; (b) e le due build dichiarate non provate.
11. Regola dal manuale: n.a.
12. Advisor: **sì**, una consultazione prima del codice (sotto).

## Controlli pesanti

- `test:guardie`: esito **verde** (98 s) al secondo giro. Il primo era ROSSO: `storageWritesScan.test.ts` voleva un'eccezione motivata per la scrittura del segno in `sessionStorage` di `chunkRecovery.ts`; aggiunta (come per `bootstrapRetry.ts`: in try/catch, se la scrittura fallisce non si ricarica e compare l'avviso). `allyExtraRules`, `effectSuggestions`, `featOptionPicks`, `damageDiceOwnRules`: 4 file verdi. `check:delegato --base origin/lavoro/migliorie-6`: eseguito dopo questo commit (esito nel messaggio al coordinatore).

## Decisioni richieste

- `firebase.json` (opzione b): applicarla solo dopo la prova con l'emulatore; la lascio al coordinatore.

## Advisor

- Una consultazione prima del codice. Ha cambiato: (a) come correzione e (b) solo come indurimento; attendere la build nuova (non solo 2 s) prima di ricaricare; un solo coordinatore e una sola chiave per tutti i percorsi, con un flag «recupero in corso»; nessun `preventDefault()` su `vite:preloadError`; ricaricamento automatico solo all'avvio (a scheda in uso solo l'avviso); offline senza ricaricamento; collegare i tre `catch` delle traduzioni, `GameDataGate` ed `ErrorBoundary`; non scaricare il blob se si ricarica; (b) solo se provata.

## Lezione nuova / Candidato hook / Candidato strumento

- Candidato strumento: un errore di import dinamico inghiottito in un `catch` che stampa soltanto in console (qui le traduzioni italiane) → un test che cerchi `catch` con solo `console.error` attorno a un `import()`/`loadContentTranslations()`.
