# Ottimizzazione, Lotto C: descrizioni lazy nel loader

## Esito
Chiuso. Scelta: pulizia delle descrizioni lazy (getter memoizzato) in `src/data/pf2e-loader.ts`. `src/utils/pf2eAnnotationParser.ts` NON toccato (l'obiettivo era già raggiunto; le regex restano com'erano, output invariato).

## File e comportamento
- `src/data/pf2e-loader.ts`: in tutti i 12 punti in cui il loader costruiva `description: stripHtml(...)`, la proprietà è ora un accessor di oggetto letterale (`get`/`set description`) che alla prima lettura esegue `stripHtml` e si sostituisce con una proprietà dato propria (enumerable, writable, configurable) via `lazyOwn`/`setOwn`. `applyItalian` fa lo stesso per `descriptionIt` (`Object.defineProperty` solo se esiste la traduzione). Prima lettura = identica funzione di prima, quindi stesso output; dopo la lettura l'oggetto è indistinguibile da prima (spread, `JSON.stringify`, `structuredClone`, assegnazione, `Object.keys` e posizione della chiave invariati). Un oggetto copiato con spread prima della lettura valuta il getter (valore pieno).
- `src/data/pf2e-loader.lazyDescription.test.ts` (nuovo): per ogni talento, incantesimo, azione, armatura, scudo, oggetto: `description === stripHtml(rawDescription)`; `descriptionIt === stripHtml(rawDescriptionIt, true)`; enumerabilità, spread/JSON/structuredClone, assegnazione con ripristino del descrittore (cache condivisa, `isolate: false`).

## Frase/regola implementata
Nessuna regola di gioco: ottimizzazione pura, nessun dato modificato.

## Misure (micro-bench vitest nello scratchpad `lottoc/cold.bench.test.ts`, processo freddo, CPU della macchina, una esecuzione per condizione)
| | prima | dopo |
|---|---|---|
| somma prima chiamata di tutti i getter (`getWeapons`...`getBackgrounds`) | 1216 ms | 242 ms |
| `getFeats` a freddo | 342 ms | 117 ms |
| `getGear` a freddo | 414 ms | 63 ms |
| `getSpells` a freddo | 188 ms | 25 ms |
| `prepareStoredCharacter` (fixture Taren L5) come primissima chiamata | 1147 ms | 228 ms |

Obiettivo del brief (≈dimezzato; piano: 1054 → < 500 ms) raggiunto con margine. Resta ~117 ms in `getFeats` (altre trasformazioni del talento, non le descrizioni).

## Equivalenza
Il bench forza tutti i valori lazy e calcola uno sha256 per categoria su `description`+`descriptionIt`+`rawDescriptionIt` di ogni elemento (13 categorie: armi, azioni, incantesimi, talenti, condizioni, armature, scudi, equipaggiamento, ascendenze, privilegi di ascendenza, eredità, classi, background). Hash prima e dopo identici (`hash-prima*.json` vs `hash-dopo*.json`, due esecuzioni). Il bench carica anche le traduzioni IT.

## Comandi
- `npm install`, `npm run generate:pf2e-data`: ok.
- `npx tsc -b`: pulito.
- `npx vitest run src/data/pf2e-loader.lazyDescription.test.ts src/utils/pf2eAnnotationParser.test.ts`: 97 test verdi.
- `npx vitest run src/data/pf2e-loader` (4 file): verde.
- `npm run audit:effects` e `npm run check:delegato -- --base lavoro/ottimizzazione`: vedi messaggio finale.

## NON verificato
- Suite completa (compito del coordinatore); altri consumatori che leggono `description` di un oggetto caricato non sono stati esaminati uno per uno: l'accessor si comporta come proprietà normale, ma un consumo massivo (es. ricerca testuale su tutte le descrizioni) pagherà il costo alla prima ricerca invece che all'avvio.
- Tempi in browser a CPU 1x (`qa/profile.mjs sheet`): non misurati; le cifre sopra sono in Node/vitest.

## Da ricontrollare nel browser
- Apri `/sheet/<id>` di un personaggio (es. fixture Taren L5): la scheda deve aprirsi senza errori in console; apri un talento, un incantesimo e un oggetto dal catalogo (`/browse/feats`, `/browse/spells`, `/browse/equipment`) in inglese e in italiano: descrizioni identiche a prima. Cerca testo libero nella ricerca dei talenti: la prima ricerca può essere un poco più lenta, poi normale. Eseguire `qa/profile.mjs sheet` per i tempi reali.

## Lezione nuova / Candidato strumento
- Lezione nuova: `docs/lezioni/test-tipi-lint.md` — non scritta (le scritture in docs/lezioni non erano nel perimetro del brief); idea: una proprietà letterale `get x()` + `set x()` che si sostituisce con `Object.defineProperty` alla prima lettura rende lazy un campo di `Loaded*` senza cambiare spread/JSON.
- Candidato strumento: un micro-bench di avvio a freddo (somma delle prime chiamate dei getter del loader + `prepareStoredCharacter`) in `scripts/` o come test `*.bench` escluso dalla suite, per accorgersi quando una nuova trasformazione eager nel loader riporta il costo di apertura scheda sopra ~300 ms.
