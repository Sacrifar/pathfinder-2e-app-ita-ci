# Fase 8, lotto 2: gate di rotta (`pf2e-core-l2`) — REPORT FINALE

Branch `lavoro/pf2e-core-l2` (da `origin/lavoro/pf2e-core` @ c85224f57), chiuso su `lavoro/pf2e-core-l2b` (stesso codice + questa sezione di verifica). Esecutori: sessione delegata (codice) e seconda sessione (verifiche). Brief: Coord-B, punti 2.1-2.3 di [analisi-pf2e-core.md](analisi-pf2e-core.md) sezione 6.

## Esito

**Fatto e verificato.** Codice dei punti 2.1-2.3 completo; in build di produzione la home `/` e la 404 si aprono senza scaricare `pf2e-core-data` (0 richieste, console pulita); le rotte con dati funzionano come prima (11/11 percorsi Playwright OK); `check:delegato` verde, `tsc -b` 0 errori, lint 0 errori (150 warning preesistenti nel repo). `test:all` verde sullo stato del codice (769 file / 10902 test, isolati 10/78; il commit successivo cambia solo il report, riletto da riserva-b3 su indicazione di Coord-B).

### Verifiche della seconda sessione (2026-11-18)
| Controllo | Esito |
|---|---|
| `npx tsc -b` | verde |
| `npm run lint` | 0 errori (150 warning preesistenti) |
| `npm run check:delegato -- --base lavoro/pf2e-core` | VERDE (3 avvisi stile `style={{` nuovi in `GameDataGate.tsx` e `PageLoader.tsx`: meglio una classe CSS, non bloccante) |
| `npm run test:all` | non rilanciato (codice invariato rispetto a ab702db62, gia' verde: vedi sopra) |
| `npm run build` | verde (chunk dati in `dist/assets/js/pf2e-core-data-*.js`) |

### Playwright su build di produzione (`vite preview`, porta 5311, 1280x800, rete esterna bloccata)
| Percorso | Esito | Dettaglio |
|---|---|---|
| `/` (it) | OK | 0 richieste a `pf2e-core-data`, 0 errori console, contenuto in ~3,4 s |
| `/` (en) | OK | 0 richieste dati, 0 errori |
| 404 | OK | 0 richieste dati, 0 errori, pagina «Pagina non trovata» |
| `/characters` (Taren seminato) | OK | 1 richiesta dati, nome PG visibile, 0 errori |
| `/sheet/<Taren>` | OK | 1 richiesta dati, 12 tab scheda, 0 errori |
| `/browse/feats` (it) | OK | 6486 risultati, nomi tradotti (es. «A Corto di Personale»), 0 errori |
| `/builder` | OK | reindirizza a `/sheet`, scheda vuota «NESSUNA CLASSE», 0 errori |
| `/gm/session`, `/join`, `/gm/monsters` | OK | si aprono (login richiesto), 0 errori del gate |
| errore + «Riprova» (chunk bloccato con route abort) | OK | messaggio, pulsante «Riprova» (1), dopo lo sblocco la pagina si apre |

La rete esterna (font, Firebase) e' bloccata di proposito: gli errori `Failed to load resource` sono filtrati come rumore. Rischio chunk condivisi (punto 4 del brief): la prova e' la rete della home, che non richiede il chunk dati in produzione → nessun modulo con dati e' finito nel grafo della home.

### Bench di avvio (`npm run bench:avvio -- --browser`, mediana di 3 corse, prima = `lavoro/pf2e-core` @ a158d88a5)
| Profilo / scenario | FCP prima → dopo | Scheda visibile prima → dopo |
|---|---|---|
| desktop, home `/` | 1520 → 252 ms (-83%) | 1532 → 262 ms |
| desktop, scheda Taren L5 | 1460 → 240 ms | 1966 → 1881 ms (-4%) |
| desktop, scheda Taren L20 | 1496 → 236 ms | 1986 → 1882 ms (-5%) |
| mobile CPU 4x, home `/` | 2840 → 708 ms (-73%) | 2925 → 797 ms |
| mobile CPU 4x, scheda Taren L5 | 2656 → 704 ms | 5116 → 5089 ms (-1%) |
| mobile CPU 4x, scheda Taren L20 | 2668 → 712 ms | 5295 → 5307 ms (+0%) |

Lettura: la home (e la 404) guadagnano molto perche' non scaricano ne' valutano i dati; la scheda con PG resta invariata (deve comunque caricare i dati: lo stesso costo, ora dopo il primo paint invece che prima). Il FCP delle rotte con dati migliora (il gate mostra subito il loader). Il costo della scheda e' nel caricamento dati + ricalcolo: lotti successivi della fase 8. JSON grezzi nello scratchpad della sessione (non committati).

## File e comportamento

### 2.1 Gate
- **`src/components/common/GameDataGate.tsx`** (nuovo): non rende i figli finche' `loadGameData()` non risolve; fallback = `PageLoader`; in errore messaggio + «Riprova» (`gameData.loadError` / `gameData.retry`, in `en.ts` e `it.ts`); `isGameDataReady()` -> figli subito.
- **`src/components/common/PageLoader.tsx`** (nuovo): il `PageLoader` spostato da `App.tsx` (stesso aspetto).
- **`src/App.tsx`**: due layout route `GameDataRoutes` (`<GameDataGate><Outlet/></GameDataGate>`): una avvolge `/sheet`, `/sheet/:id`, `/sheet/:id/print`; l'altra (dentro `ResponsiveLayout`) `/characters`, `/builder*`, `/gm/session`, `/join`, `/gm/monsters`, `/browse*`. Fuori: `/` e la 404.
- **`src/main.tsx`**: tolto `await loadGameData()`: `import('./bootstrap')` parte subito (sparisce la cascata seriale dati -> bootstrap). Il `.catch` ora parla di avvio dell'app, non di dati di gioco. **`vite.config.ts`**: corretto il commento della regola `pf2e-core-data` (il blob da ~24 MB e' SOPRA `maximumFileSizeToCacheInBytes` 6 MiB; il prefisso `pf2e-core-` serve per eventuali shard sotto i 6 MiB).
- **`src/bootstrap.tsx`**: in DEV `devValidation` e `translationChecker` partono dopo `loadGameData()` (leggono i dati).

### 2.2 Letture dei dati a livello di modulo (trovate con il test di scansione, vedi sotto)
`main.tsx` non attende piu' i dati, quindi ogni modulo nella chiusura statica di `bootstrap`/home che chiamava un getter mentre veniva valutato avrebbe lanciato `GameDataNotReadyError` all'avvio. Trovati e resi pigri:
- **`src/data/gameDataStore.ts`**: aggiunti `onGameDataSet(listener)` (dopo ogni `setGameData` con dati diversi) e `whenGameDataReady(fn)` (subito se pronti, poi a ogni set). `setGameData` con gli stessi dati non avvisa nessuno. Anche i listener stanno su `globalThis` (`Symbol.for`), per i `vi.resetModules()`. **Correzione allo store fuori dal perimetro del brief: segnalata.**
- **`src/data/index.ts`**: `backgrounds`, `ancestries`, `classes`, `heritages` esportati VUOTI e riempiti sul posto (stessi oggetti array: i consumatori non cambiano) da `populateGameDataArrays()` appena i dati ci sono (subito se gia' pronti: test/audit); l'indice `ancestryFeaturesBySlug` si costruisce li'; `refreshCustomLiveData` non tocca i getter se i dati non ci sono.
- **`src/data/classGrantedSpells.ts`**, **`classGrantedFeats.ts`**: `CLASS_GRANTED_SPELLS` / `CLASS_GRANTED_FEATS` (nome classe -> id) riempiti con `whenGameDataReady`.
- **`src/data/spellSlotProgression.ts`**: l'id del Negromante (`getClassIdByName`) e' un getter pigro; la voce entra in `SPELLCASTER_CONFIG_BY_CLASS_ID` alla prima lettura tramite `getSpellcasterConfig`/`isSpellcasterClass`/`getCantripsKnown`. **`ClassBrowser.tsx`** ora usa `getSpellcasterConfig` invece di leggere la mappa.
- **`src/data/classSpecializations.ts`**: `convertFoundryFeatToSpecialization` ha `description` come getter memoizzato (la pulizia risolve gli `@UUID` sui dati) e un parametro `overrides` (al posto dei 6 spread `{...conv(), nameIt}` del Negromante, che avrebbero valutato il getter).
- **`src/components/browse/browseData.ts`**: `ancestryBySlug` da costante a funzione con cache alla prima lettura (`ancestries` e' vuoto all'avvio).
- **`src/components/desktop/SessionQueue.tsx`** (montato su ogni pagina): con una sessione da giocatore attiva chiama `loadGameData()` e pubblica il personaggio / riceve i regali solo dopo; senza sessione o da GM non carica nulla.
- **`src/components/common/ShareLinkImport.tsx`** (montato su ogni rotta): `decodeSharePayload` (migrateCharacter) e la lettura del link breve aspettano `loadGameData()`; un fallimento di rete = errore «offline».
- Verificato a mano: `characterStorage` non migra (legge JSON grezzo); `firebaseSync`/`AuthProvider` non chiamano getter all'avvio.

### 2.3 Test (tutti nuovi)
- `src/components/common/GameDataGate.test.tsx` (suite principale, mini-harness su useState/useEffect, niente jsdom): fallback prima della promessa, figli subito se pronti, errore + «Riprova» che richiama `loadGameData`, stringhe en/it.
- `src/components/desktop/SessionQueue.gameData.test.tsx` (principale): senza sessione/da GM niente `loadGameData`; da giocatore nessun getter prima della promessa, poi `publishSessionCharacter` pubblica; dati gia' pronti -> pubblica subito.
- `src/gameDataModuleScan.test.ts` (**isolato**): con lo store VUOTO importa uno a uno i ~430 moduli `.ts/.tsx` della chiusura STATICA di `bootstrap.tsx`/`HomePage`/`NotFoundPage` (parser degli import) e fallisce elencando ogni modulo che lancia `GameDataNotReadyError` con il punto di chiamata. E' il «Candidato strumento» del report del lotto 1. Ha trovato i 3 offender sopra (`classGrantedSpells:81`, `classGrantedFeats:216`, `classSpecializations` via `embedResolver`) + `data/index.ts` + `spellSlotProgression` (quest'ultimi dal test di fumo). Limite: non vede letture «silenziose» di array vivi ancora vuoti (grep fatto: solo `browseData` ne aveva).
- `src/App.gameDataGate.test.tsx` (**isolato**): monta `App` (react-dom/server, `MemoryRouter`) con `loadGameData` mai risolta e dati tolti: `/` e una 404 si rendono senza `GameDataNotReadyError`; `/characters`, `/browse/feats`, `/sheet/abc`, `/gm/session`, `/join` restano sul `PageLoader`. 7 test verdi.
- Aggiunti i due file isolati a `vitest.config.ts` (exclude) e `vitest.isolated.config.ts` (include).

## Comandi e risultati
| Comando | Esito |
|---|---|
| `npx tsc -b` | verde |
| `npx eslint <file toccati>` | 0 errori, 1 warning preesistente |
| `vitest run` dei 2 test nuovi della suite principale | 4 + 4 verdi |
| `vitest run --config vitest.isolated.config.ts` dei 2 test isolati nuovi | scansione verde, fumo 7/7 verdi |
| `npm run test:all` (sullo stato committato) | **verde**: suite principale 769 file / 10902 test (+4 skipped come prima), isolati 10 file / 78 test (base 767/10894 e 8/70: +2 file e +8 test in ciascuna) |

## Correttivo dalla revisione (2026-11-18, brief di Coord-B dopo la revisione `pf2e-reviewer`)

### 1. GRAVE — Custom Pack dalla home → pagina bianca (corretto)
Causa: `HomePage` (fuori dal gate) apriva il `CustomPackModal` lazy, che nel render chiama `getAncestries()` (editor Retaggi), `getSpellById()`/`getSpells()` (editor effetti): `GameDataNotReadyError` senza ErrorBoundary. In DEV non si vede perche' `bootstrap` precarica i dati.
- **`GameDataGate`**: nuove prop opzionali `overlay` (caricamento ed errore in un velo a tutto schermo, la pagina sotto non si sposta) e `onClose` (pulsante «Chiudi» sul velo: `common.close`, gia' esistente). Senza `overlay` il comportamento e' identico a prima (test esistenti invariati); `children` ora opzionale.
- **`HomePage`** (file fuori dal perimetro del brief del lotto, autorizzato dal correttivo): il modale e' avvolto in `<GameDataGate overlay onClose=…>` dentro lo stesso `Suspense`. Con i dati gia' pronti il gate rende subito i figli.
- **Ricerca sistematica** degli altri componenti caricati con `import()`/`lazy` raggiungibili da `/`, dalla 404, dal layout e dai provider globali fuori dal gate: la chiusura statica di `bootstrap`/`App`/home/404 ha solo questi import dinamici: le rotte lazy di `App` (tutte dentro `GameDataRoutes`, tranne home e 404 che non leggono i dati), `ShareLinkImport` (`shareCloud` e `data`, dopo `loadGameData()`), `bootstrap` (validatori solo DEV, dopo `loadGameData()`), `types/character` e `sorcererEvolutions` (caricati dal ricalcolo, a dati presenti) e `CustomPackModal` (l'unico non protetto, ora dietro il gate). Nessun altro componente di `components/`, `pages/` o `layouts/` nella chiusura non protetta usa i getter nel render; `useRollAtomFormatter` e' raggiunto da `GlobalDiceDisplay` (globale) solo per i tick opzionali di un tiro (si generano dalle schede, quindi a dati caricati).
- **Guardia**: `gameDataModuleScan.test.ts` ha un secondo test («import dinamici delle radici non protette»): ogni `import()` nella chiusura statica di bootstrap/App/home/404 deve essere in `GATED` (e il file importatore deve contenere `<GameDataGate`) o in `SAFE` con la ragione scritta; un import dinamico nuovo, per esempio un altro modale lazy aperto dalla home, rende il test rosso.
- **Test**: `App.gameDataGate.test.tsx` (isolato): `GameDataGate overlay` + `CustomPackModal` senza dati → velo «Caricamento…» con «Close», nessun errore, modale non montato; con i dati pronti → modale reso. `GameDataGate.test.tsx`: variante overlay (velo, «Chiudi», errore + chiusura, nessun pulsante senza `onClose`).
- **Playwright su build di PRODUZIONE** (`vite preview`, porta 5311, cold): `/` → «Pacchetto personalizzato» → Retaggi → Nuovo: in it e in en il modale si apre, l'editor e' aperto, 0 errori in console; 0 richieste a `pf2e-core-data` prima del click e 1 dopo. Home e 404 senza richieste ai dati. I 11 percorsi di rotta del lotto rieseguiti: 11/11 OK. Non ho riprodotto il crash «prima» sulla produzione senza gate (non rifatta la build senza correzione).

### 2. MEDIA — `SessionQueue` dopo un rifiuto di `loadGameData()`; `setGameData` robusto (corretto)
- **`SessionQueue.tsx`**: ascolta `onGameDataSet`: se i dati arrivano da un'altra parte (gate di una rotta), `dataReady` diventa vero e il personaggio viene pubblicato (la verifica e' differita con `queueMicrotask` per non fidarsi di un `setGameData` che poi fa rollback). Riprova anche quando torna la rete (`online`) dopo un fallimento; l'errore di dati viene tolto da `error` quando arrivano. Senza sessione da giocatore non carica niente (invariato).
- **`gameDataStore.ts` `setGameData`**: tutti i listener girano comunque (uno che lancia non ferma i successivi); se almeno uno ha lanciato i dati tornano a quelli di prima («non pronti» al primo caricamento: `isGameDataReady()` falso, il gate resta in errore) e il primo errore risale a `loadGameData()`. «Riprova» ricarica davvero: la promessa condivisa si azzera sul rifiuto e il secondo `setGameData` con gli stessi dati, essendo tornati «non pronti», rifa' girare tutti i listener (riempiono sul posto: ripetibili). Correzione allo store gia' segnalata come fuori perimetro dal lotto.
- **Test**: `SessionQueue.gameData.test.tsx` (prima chiamata rifiutata, poi dati da un'altra parte → pubblica, senza nuovo `loadGameData`; listener che lancia → non pronti, niente pubblicazione a meta'); `gameDataStore.listeners.test.ts` nuovo (listener che lancia → `isGameDataReady()` falso, tutti i listener chiamati, secondo tentativo riuscito riempie tutto; ripristino dei dati precedenti; idempotenza).

### 3. MEDIO-BASSA — `ShareLinkImport`: Annulla e link in parallelo (corretto)
- Contatore di richiesta (`requestRef`): `handlePayload`/`handleShortId` ne prendono uno e ignorano il risultato (anche gli errori) se non e' piu' l'ultimo; `close()` lo incrementa, quindi Annulla durante «Lettura…» (che include caricamento dati e download del blob) non riapre piu' il dialogo.
- **Test**: `ShareLinkImport.requests.test.tsx` nuovo (mini-harness come `SessionQueue`): link a freddo → Annulla prima che risolva → il dialogo resta chiuso; Annulla poi un secondo link → resta solo il secondo anche se il primo arriva dopo; errore tardivo di una richiesta annullata → dialogo chiuso; senza annullare l'anteprima si apre. Verificato per mutazione (togliendo l'incremento in `close()` i test su Annulla diventano rossi).

### Verifiche del correttivo
| Comando | Esito |
|---|---|
| test pertinenti (GameDataGate, SessionQueue.gameData, gameDataStore.listeners, ShareLinkImport.*) | verdi |
| `npm run test:all` | **verde**: principale 771 file / 10912 test (+4 skipped), isolati 10 file / 81 test |
| `npx tsc -b` | 0 errori |
| eslint sui file toccati | 0 errori (1 warning `react-refresh` preesistente in `ShareLinkImport.tsx`) |
| `npm run check:delegato -- --base lavoro/pf2e-core` | VERDE (avvisi stile `style={{` in `GameDataGate`/`PageLoader`, non bloccanti) |
| Playwright su produzione | Custom Pack a freddo 5/5, rotte 11/11 |

Non verificato del correttivo: il bench non e' stato rifatto (nessun cambio al percorso di avvio della home: il gate nuovo entra nella home solo come import statico di `GameDataGate`, gia' nel chunk di App); il velo a tutto schermo e' stato visto solo come DOM, non come aspetto (nessuna classe CSS nuova: stile inline come il resto del gate).

## Cosa NON e' verificato
- `test:all` del lotto base non rilanciato dalla seconda sessione prima del correttivo; dopo il correttivo e' stato rilanciato (verde, vedi sopra).
- Percorsi con login reale: `/gm/session`, `/join`, `/gm/monsters` solo apertura senza errori del gate, non il flusso da loggato; `SessionQueue` con sessione giocatore attiva e `ShareLinkImport` con link `#share=…` coperti solo dai test di fumo (non dal browser).
- Bench: tre corse per profilo (rumore di qualche punto percentuale sulle differenze del -5%/+0% della scheda); misura solo con `vite preview` locale, senza rete reale.
- Worktree di base del bench rimosso (junction `node_modules` tolta prima con `rmdir`; `node_modules` di `seguiti3-c-5c52d2` ancora presente).

## Da ricontrollare nel browser
Sessione GM attiva da giocatore (`SessionQueue` carica i dati e pubblica), apertura di un link di condivisione `#share=…` sulla home (`ShareLinkImport` aspetta i dati), `/browse/feats` e scheda in italiano, Custom Pack con classi/ascendenze custom (gli array vivi si riempiono dopo il caricamento).

Da ricontrollare nel browser (correttivo): il velo del gate sul Custom Pack con rete lenta (throttling: «Caricamento…» e «Chiudi»), ed errore del chunk dati dalla home con «Riprova»; link `#share=…` a freddo con Annulla durante «Lettura…».

Lezione nuova: docs/lezioni/test-tipi-lint.md — un componente lazy aperto da una pagina fuori dal gate (home, 404) va avvolto in `<GameDataGate overlay>`: in DEV `bootstrap` precarica i dati e il crash si vede solo in produzione; la guardia e' il test «import dinamici delle radici non protette» in `src/gameDataModuleScan.test.ts`.

Lezione nuova: docs/lezioni/dev-server-browser.md — Playwright su `/browse/<categoria>`: righe `.content-browser-row`, lista virtualizzata, soglia `> 5`.

Lezione nuova: docs/lezioni/test-tipi-lint.md — una costante/array che dipende dai dati di gioco (getter del loader, `getClassIdByName`, array vivi come `classes`) non va costruita a livello di modulo: si riempie sul posto con `whenGameDataReady` (`gameDataStore`) o si calcola alla prima lettura; la guardia e' `src/gameDataModuleScan.test.ts` (isolato).
