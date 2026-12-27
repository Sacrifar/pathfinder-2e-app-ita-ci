# Revisione #739: traduzioni condivise tra le copie di data/i18n (test instabile dei background)

Branch `claude/fix-test-instabile-background`, punta e721056f1, base `origin/lavoro/migliorie-6`. Solo lettura: diff, `git show`, `git grep`, `merge-tree`. Nessun test eseguito.

## Esito: 0 alte, 0 medie, 0 basse. Approvabile.

Diff: 4 file. Codice: `src/data/i18n/index.ts` (+6/−1); poi un caso nuovo in `index.test.ts`, un commento in `src/audit/setup.ts` e il report.
`merge-tree` su `origin/lavoro/migliorie-6`: pulito (cfce52bfa).

## 1. Nell'app vera non cambia nulla
- **Caricamento:** `contentTranslationFiles = globalThis[Symbol.for('pf2e-app.contentTranslations')] ??= {…}`. In produzione il modulo si valuta una sola volta: il primo `??=` crea le stesse sei mappe vuote di prima. `loadContentTranslations()` è invariata: le riempie sul posto con `Object.assign`.
- **Cambio lingua:** `useLanguage.tsx` usa solo `areContentTranslationsLoaded` e `loadContentTranslations`. `loaded` e `loadPromise` restano di modulo, quindi il gate italiano all'avvio funziona come prima. Nessun codice svuota le mappe passando all'inglese, né prima né ora.
- **Doppia inizializzazione:** nessuna in produzione. In dev, con l'HMR di `data/i18n/index.ts`, la copia nuova trova le mappe già piene. Rifà comunque il giro di caricamento, perché `loaded` vale false: è lo stesso comportamento di prima, con la differenza che prima le mappe erano vuote nel frattempo. Il giro ripetuto è idempotente: `Object.assign` riscrive gli stessi valori.
- **Lettori:**
  - `translations.ts` ricostruisce l'indice per nome base quando cambia `getContentTranslationsVersion()`. La versione resta di modulo, ma una copia nuova ha anche `baseNameIndex` vuoto, quindi lo costruisce sulle mappe piene; nessun indice vecchio resta valido per errore.
  - `prerequisitePhrasesIt.ts` usa come chiave la dimensione della mappa: invariato.
- **Chiave:** `Symbol.for('pf2e-app.contentTranslations')` è nuova; le altre sono `pf2e-app.gameData` e `pf2e-app.gameData.listeners`.
- Il commento del codice cita i dizionari come precedente. Il meccanismo è lo stesso, ma `dictionaries.ts` usa una proprietà `__pf2eUiDictionaries` su `globalThis`, non un `Symbol.for`: la differenza non conta.

## 2. I test che vogliono mappe vuote o fresche
- **Mappe vuote:** in tutto `src`, solo il primo caso di `src/data/i18n/index.test.ts` le vuole (`feat.names` lungo 0, `areContentTranslationsLoaded()` false). Gira nella config isolata (`isolate: true`, un processo per file), quindi `globalThis` è nuovo. Il report lo dà verde: 2/2.
- **I 72 file con `vi.resetModules()`:** nessuno si aspetta l'italiano assente dopo il reset (grep su `nameIt` o `descriptionIt` con `toBeUndefined`/`not.to`, e su `contentTranslation`). L'unico che controlla un nome italiano (`backgroundHeritageSuite.ts:99`) lo vuole presente.
- **Test che toccano le mappe a mano:**
  - `embedResolver` toglie una chiave e la rimette nel `finally`;
  - `contentNameByBase` le riempie e chiama `bump`, poi ripristina.
  Erano già condivise nel worker con `isolate: false`, quindi nulla cambia.
- **Come resettarle, se servirà:** nessuna funzione apposta. Basta `delete globalThis[Symbol.for('pf2e-app.contentTranslations')]` prima di `vi.resetModules()`, oppure la config isolata. Oggi nessun test ne ha bisogno: non è un rilievo.
- **Ordine dei due casi in `index.test.ts`:** il primo deve girare prima del secondo, e il commento lo dice. La config isolata non mischia i test (nessun `sequence.shuffle`), e `test:shuffle` mischia solo i file della suite principale.
  - Il secondo caso, filtrato da solo con `-t`, carica le traduzioni per conto suo: regge anche isolato.
  - Il primo, se mai si mischiassero i casi dentro il file, fallirebbe. Oggi non succede: è una nota, non un rilievo.

## 3. Chunk d'avvio (gameDataModuleScan)
Nessun import nuovo né cambiato in `data/i18n/index.ts`: solo `globalThis` e `Symbol.for`. Gli import dinamici dei JSON e di `summonTexts` sono identici. L'eccezione già elencata in `gameDataModuleScan.test.ts:112` (`data/i18n/index.ts -> utils/summonTexts.ts`) non cambia. Nel chunk d'avvio non rientra nulla.

## Altre note (non bloccano)
- Il caso nuovo è deterministico e prova il difetto. Il delegato lo ha visto rosso prima del fix (`expected undefined to be 'Acrobata'`), e la riproduzione `AllyOffersSection` → `backgroundDescription` con un solo fork passava da rossa a verde.
- Dopo `vi.resetModules()` la copia nuova ricarica ancora i JSON. È così da prima, ed è voluto: serve a `loadSummonNames` sulla copia nuova di `summonTexts`.
- Il commento in `audit/setup.ts` è coerente col codice nuovo.

## Non verificato
- Nessun test eseguito da me.
- `test:guardie`, la suite completa e l'audit non sono stati eseguiti nemmeno dal delegato: restano al coordinatore.
