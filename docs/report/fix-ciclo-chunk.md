# Brief U: ciclo tra i chunk `class-data` e `pf2e-core` (pagina bianca in produzione)

Esito: corretto. La build di produzione parte (verificato in un browser con `tdz.mjs`: testo della home, nessun `PAGEERROR`) e un ciclo tra chunk ora fa fallire `vite build`.

## Causa
- `vite.config.ts`, `manualChunks`: `classFeatures`, `classProgressions`, `classSpecializations`, `classResourceTemplates` → chunk `class-data`; `pf2e-loader` → chunk `pf2e-core`.
- `class-data` importa `pf2e-core` (classSpecializations → pf2e-loader, FOUNDRY_SPEC_DESCRIPTIONS_IT, convertFeetInItalianText…) e li usa a livello di modulo (`classSpecializations.ts:215`).
- Il commit `e0a840b8b` (8 dicembre) ha aggiunto in `featSlotUsage.ts` l'import di `getFeatLevels` da `data/classProgressions`. `featSlotUsage` viene incluso da Rollup in `pf2e-core` (è raggiunto solo da lì), quindi `pf2e-core` importava `class-data`: ciclo `class-data → pf2e-core → class-data`. All'avvio `class-data` si valutava prima di `pf2e-core` → TDZ.
- Dev e vitest non lo vedono: lì i moduli restano file separati. Riprodotto con la nuova guardia in 25 s (`vite build`), prima del fix: `class-data -> pf2e-core -> class-data`.

## Scelta (le tre strade valutate)
1. **`classProgressions.ts` in un chunk foglia `class-progressions` (scelta).** Il file non ha nessun import a runtime (1254 righe di tabelle e funzioni pure), quindi un chunk che contiene solo lui non può chiudere un ciclo, qualunque modulo lo importi in futuro (anche altri moduli di `pf2e-core`). Una riga in `manualChunks`, nessun cambio di codice dell'app, nessun cambio di comportamento. Il chunk costa 15 KB (2,9 KB gzip), tolti da `class-data` (92 KB): peso totale uguale, una richiesta in più per il precache (la PWA precarica tutti i `.js` tranne i `globIgnores`, il nome non coincide con nessuno). `pf2e-core` è rimasto a 1,48 MB e `bootstrap` a 1,79 MB: l'avvio non cresce.
2. Spostare `getFeatLevels` altrove: lascerebbe il problema alla porta accanto (la prossima funzione di `classProgressions` letta da `pf2e-core` riapre il ciclo) e duplicherebbe la tabella o spezzerebbe il modulo.
3. Rendere lazy le letture di `class-data` a livello di modulo: cambia molte righe (le descrizioni di `classSpecializations` si puliscono all'avvio per scelta, vedi `moduleInitOrder.test.ts`), rischio alto per un guadagno nullo; il ciclo resterebbe, solo non esploderebbe.
4. (Scartata) far dipendere `pf2e-core` da `class-data` o viceversa riordinando le regole: `class-data` importa il loader per sua natura, quindi l'unica direzione sana è «`pf2e-core` non importa mai `class-data`».

## Guardia
- `vite-plugins/chunk-cycles.ts`: plugin `chunkCycleGuard` (hook `generateBundle`) costruisce il grafo degli **import statici** tra i chunk di output (gli import dinamici non chiudono cicli alla valutazione) e fa fallire la build con l'elenco del ciclo (`class-data -> pf2e-core -> class-data`) e il rimedio. Registrato in `vite.config.ts`, quindi gira in `npm run build` e in `vite build`.
- `src/utils/chunkCycles.test.ts` (in `GUARDIE_MAIN` di `scripts/test-guardie.mjs`): prova `findChunkCycles` (nessun ciclo, ciclo di due chunk, ciclo lungo riportato una sola volta, import di non-chunk) e due controlli statici: `classProgressions.ts` non ha import a runtime e `vite.config.ts` lo assegna a `class-progressions` prima della regola `class-data`. Il ciclo vero resta compito di `vite build` (25 s): non l'ho messo in `test:guardie` per non farci girare una build.

## Checklist
1. Test rosso prima del fix: sì, la build con la guardia era rossa con il ciclo; i test statici della guardia sono nati verdi insieme alla correzione (descrizione sotto).
2. Stringhe in entrambe le lingue: n.a., nessun testo a schermo.
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati non salvati nell'inventario: n.a.
8. Desktop e mobile: n.a., ma l'avvio è verificato su build di produzione.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, dimensioni dei chunk lette dall'output della build.
11. Regola dal manuale: n.a.
12. Advisor: non consultato (correzione di una riga di configurazione + guardia, causa riprodotta e verificata in browser).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: `chunkCycles.test.ts`, `startupClosure.test.ts`, `moduleInitOrder.test.ts` (24 test verdi, maxForks=2).
15. Lettori seguiti: chi importa `classProgressions` (14 file non di test, tra cui `featSlotUsage.ts` e `levelingSchedule.ts`; né `classFeatures` né `classSpecializations` lo importano); `classProgressionsBuilder.ts` resta in `class-data` (importa solo il tipo).
16. Collisioni e doppioni: n.a.

## Test visti rossi prima del fix
- `vite build` con `chunkCycleGuard` e senza la regola `class-progressions`: rosso, «Static import cycle between output chunks: class-data -> pf2e-core -> class-data»; verde dopo (stessa build, 24 s).
- `src/utils/chunkCycles.test.ts`: nato insieme al codice, mai rosso; il suo scopo è impedire che `classProgressions.ts` acquisisca import a runtime o che la regola sparisca.

## Verifiche
- `npx vite build --outDir dist-repro`: verde, precache 196 voci, nessun ciclo.
- `tdz.mjs dist-repro`: testo della home («Accedi con Google», «Crea personaggio»…), nessun PAGEERROR.
- `npx tsc -b`: 0 errori; eslint sui file toccati pulito.

## Da ricontrollare nel browser
- Home e scheda di un personaggio da una build di produzione (`vite preview`): niente pagina bianca, console senza `ReferenceError`.
