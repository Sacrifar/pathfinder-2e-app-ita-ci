# SR20: warm-up degli indici dei prerequisiti (B271)

Tipo: implementazione. Coordinatore: Coord-A.

## Cosa è stato fatto
- `src/utils/prereqValidator.ts`: gli indici pigri `rawIdToSlug` e `featsByPrereqName` sono ora costruiti da due funzioni interne (`getRawIdToSlug`, `getFeatsByPrereqName`), senza cambiare il comportamento di `featIdToSlug` / `findFeatByPrereqName`.
- Nuove esportazioni:
  - `warmPrereqIndexes()`: idempotente (flag), costruisce gli indici indipendenti dal personaggio: id grezzo→slug, nomi dei talenti, indice delle armi per slug (`weaponsBySlug`) e il caricamento pigro di `getActions()`. Non cambia nessun risultato di `checkPrerequisites`, riempie solo cache che la prima valutazione riempirebbe comunque.
  - `scheduleWarmPrereqIndexes()`: la chiama una volta con `requestIdleCallback`; senza di esso usa `setTimeout(300 ms)`. Restituisce la funzione di annullamento (usata come cleanup dell'effetto).
  - `resetPrereqIndexes()`: solo per i test (azzera gli indici).
- `src/pages/CharacterSheetPage.tsx`: un `useEffect` a dipendenze vuote che chiama `scheduleWarmPrereqIndexes()` all'apertura della scheda.
- Non incluse: le cache per personaggio (`classGrantCache`/`bySlug`, regole GrantItem, sheet facts, fonti incantesimi). Dipendono dall'oggetto personaggio (WeakMap), quindi senza un personaggio non si possono scaldare; restano costruite alla prima valutazione.

## Prova
`src/utils/prereqValidatorWarmup.test.ts` (5 test, `getFeats` spiato con `vi.mock` passante):
- 300 talenti con prerequisiti, Mago L8: verdetti (met, unmet, warnings) identici col percorso freddo e dopo il warm-up.
- Dopo il warm-up, una seconda chiamata e i lookup (`featIdToSlug`, `findFeatByPrereqName`) non rileggono la lista talenti (`getFeats` non richiamato).
- Con `requestIdleCallback` presente viene usato e annullato col suo handle; senza (`vi.stubGlobal(..., undefined)`) il fallback con timer non lancia, parte solo a timer scaduto, e annullato non costruisce nulla.
- Stub e timer azzerati in `afterEach` (isolate:false).

## Misura in Node (non è un test; script usa-e-getta cancellato)
Mago L8 ricalcolato, 1200 talenti di livello ≤ 8, 2 giri per variante:
- Prima valutazione di 1200 talenti, già con `getFeats()` caldo: 37-56 ms (non i 691 ms dell'analisi in sr12: quel numero conteneva altri costi di primo uso, probabilmente il caricamento di armi/azioni e il JIT).
- Costo dei soli indici (`warmPrereqIndexes` dopo che armi e azioni erano già caricate): 5-19 ms.
- Costi pigri misurati a parte: primo `getWeapons()` ~52-65 ms, primo `getActions()` ~16-28 ms. `getFeats()` costava 0 ms dopo `recalculateCharacter` (il ricalcolo lo carica già).
- Quindi il warm-up sposta in idle circa 80-100 ms dei ~450 ms osservati a freddo (armi + azioni + indici). Il resto (compilazione JIT, render della lista, cache per personaggio) non è coperto. Il guadagno reale sulla prima apertura va verificato nel browser.

## Seguito possibile (non fatto, fuori dal brief)
Scaldare anche le cache per personaggio in idle (es. `checkPrerequisites` su un talento qualsiasi col personaggio corrente) oppure valutare i prerequisiti solo per le righe visibili (ipotesi 2 di sr12 §3). Da decidere se il guadagno sulla prima apertura resta percepibile.

## Verifiche
- `npx vitest run src/utils/prereqValidator src/components/desktop/FeatBrowser`: 13 file, 166/166 verdi.
- `npx tsc -b` pulito; `npx eslint` sui 3 file toccati pulito.
- Suite completa: non lanciata (spetta al coordinatore). `check:delegato`: vedi esito nel messaggio al coordinatore.

## Da ricontrollare nel browser
- `/sheet/<id>` su un PG di livello alto (es. Guerriero L8), cache del browser fredda: attendere ~1 s dall'apertura, poi aprire il selettore dei talenti di classe; misurare (Performance, o `performance.now()` attorno al clic) la prima apertura e confrontarla con ~450 ms di prima. Atteso: apertura più rapida di ~80-100 ms, lista e ordinamento «soddisfatti per primi» identici.
- Console senza errori all'apertura della scheda; su una scheda aperta e chiusa subito (cambio rotta) nessun errore dal callback annullato.
