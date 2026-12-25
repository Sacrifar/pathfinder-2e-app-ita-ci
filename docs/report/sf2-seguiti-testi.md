# SF2 seguiti testi dei mostri e titoli

Branch `lavoro/sf2-seguiti-testi` (da `lavoro/seguiti-finali-2`). Report a Coord-A. Nessun dato `src/data/pf2e/` toccato.

## Esito
1. **Distanza nel resto del Colpo** (`src/utils/monsterTextIt.ts`, `translateDamage`): la distanza ora si cerca solo in testa al resto, subito dopo il nome dell'effetto; il resto passa da `convertFeetInItalianText`. «Grab (DC 20, 10-foot)» -> «Afferrare (CD 20, 3 m)» (una sola distanza, in metri; prima «Afferrare 3 m (CD 20, 10-foot)»).
   - Causa più profonda trovata dalla prova: la virgola dentro le parentesi spezzava la voce in due («(DC 20» e «10-foot)»), quindi la seconda metà non veniva mai tradotta. Le virgole tra parentesi ora restano nella voce (segnaposto `\u0001` ripristinato alla fine).
2. **Test di scansione** `src/utils/monsterTextItScan.test.ts`: legge tutti gli shard dell'archivio (~6 100 creature), raccoglie le righe di Colpo distinte (solo item `melee`), le traduce e fallisce se una **voce tradotta** (uscita diversa dall'ingresso) contiene ancora parole inglesi di danno/effetto (lista chiusa di 37 parole: damage, persistent, piercing, fire, cold, grab, push, pull, or, plus, feet, …) o se una **voce di danno** (inizia con un numero) resta identica con quelle parole. Le voci senza numero rimaste identiche (nomi di effetti propri della creatura: «spirit touch», «ghoul fever», «set on fire») sono ammesse per scelta. Whitelist motivata: `2d8 persistent poison and Crisis of Faith` (per voce, non per riga, perché compare in più righe).
   - La scansione ha trovato un difetto vero: **«push or pull [10 feet]»** (5 righe, es. «2d12+11 bludgeoning plus push or pull 10 feet») usciva «Spingere or pull 3 m». Ora «Spingere o Tirare 3 m» (coerente con GLOSSARIO-IT riga 258).
   - Tempo: ~1,5 s per la scansione (17 s di avvio vitest con trasformazione). Importare gli shard come moduli costava ~16 s (trasformazione Vite di ~100 MB): gli shard si leggono con `fs` come testo (`export default JSON.parse("…")`), copertura intera, nessun campionamento. Richiede gli shard generati (`npm run generate:pf2e-data`); il test lo dice se mancano.
3. **«Deep Lore»**: `deepLore.title` in `src/i18n/it.ts` = «Tradizione profonda» (era «Saggezza profonda»). Grep: nessun'altra occorrenza IT di «Saggezza profonda» nel codice (restano citazioni nei docs storici HANDOFF/report). Nota in GLOSSARIO-IT.

## Prove (ingresso -> uscita attesa)
- `1d8 piercing plus Grab (DC 20, 10-foot)` -> `1d8 perforante più Afferrare (CD 20, 3 m)`; `… (DC 20, 30-foot)` -> `… (CD 20, 9 m)`; `… Push 10 feet (DC 22, 30-foot line)` -> `… Spingere 3 m (CD 22, 9 m line)`.
- `2d12+11 bludgeoning plus push or pull 10 feet` -> `2d12+11 contundente più Spingere o Tirare 3 m`; `2d8+7 bludgeoning plus push or pull` -> `… Spingere o Tirare`.
- Scansione: 0 voci tradotte a metà sull'intero archivio (con la whitelist di una voce).

## Comandi
- `npx vitest run src/utils/monsterTextIt.test.ts src/utils/monsterTextItScan.test.ts`: verdi (17 test).
- `npx eslint` sui 4 file toccati: 0 problemi.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi sotto.

## File
`src/utils/monsterTextIt.ts` (+ test), `src/utils/monsterTextItScan.test.ts` (nuovo), `src/i18n/it.ts`, `docs/GLOSSARIO-IT.md`, questo report.

## Non verificato
- Nessuna prova nel browser. Suite completa non lanciata (compito del coordinatore).

## Da ricontrollare nel browser
1. Archivio creature GM in italiano: una creatura con «push or pull» (es. nome da cercare con la scansione: righe `2d12+11 bludgeoning plus push or pull 10 feet`) mostra «Spingere o Tirare 3 m».
2. Sheet in italiano con Deep Lore: il titolo del pannello è «Tradizione profonda».

## Lezione / candidati
- Lezione nuova: nessuna. Candidato hook: nessuno.
- Candidato strumento: stessa scansione per le altre tabelle di testi tradotti dei mostri (sensi, difese, linguaggi: parole inglesi note) sull'archivio intero.
