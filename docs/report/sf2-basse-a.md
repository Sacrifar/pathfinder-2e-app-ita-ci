# SF2 lotto BASSE A: testi mostri (rilievi bassi del reviewer su sf2-seguiti-testi)

Branch `lavoro/sf2-basse-a` (da `lavoro/seguiti-finali-2` @ 80731ab6d). File: `src/utils/monsterTextIt.ts`, `monsterTextIt.test.ts`, `monsterTextItScan.test.ts`. `docs/GLOSSARIO-IT.md` non modificato: contiene gia' «emanation / burst / cone / line = emanazione / esplosione / cono / linea» (riga 45) e le distanze come «un'emanazione di 3 m».

## 1. Forme d'area dopo la distanza
- `monsterTextIt.ts`: nuova funzione `areaShapesIt` (tabella `AREA_SHAPES_IT`: line = linea, cone = cono, emanation = emanazione, burst = esplosione, gli stessi termini di spellText.ts e del glossario), applicata al testo dopo il nome dell'effetto prima di `convertFeetInItalianText`: «30-foot line» -> «linea di 9 m».
- `monsterTextIt.test.ts`: la riga ~120 ora attende «Spingere 3 m (CD 22, linea di 9 m)» (era «9 m line»); nuovo test con linea, cono, emanazione, esplosione, «30 feet line» e la prova richiesta («Push 10 feet (DC 22, 30-foot line)» -> nessuna parola `line|cone|emanation|foot|feet|ft` nel risultato).
- `monsterTextItScan.test.ts`: `line`, `cone`, `emanation` (e `burst`, tradotto anch'esso) aggiunti a `ENGLISH_WORDS`. La scansione dell'archivio resta verde: nessuna riga di Colpo reale ha oggi una forma d'area dopo la distanza (con la traduzione di `areaShapesIt` spenta la scansione non cambia esito, falliscono i soli test unitari); la parola resta nella lista come guardia per dati futuri.

## 2. Ramo «either» alle quattro basi
Regex `^(push|pull|grab|knockdown)\s+or\s+(push|pull|grab|knockdown)\b` (prima solo push/pull); il nome di ciascuna base viene dal glossario (`strike.nameIt`). Test: «push or grab» -> «Spingere o Afferrare»; «grab or knockdown» -> «Afferrare o Sgambettare»; «knockdown or pull 10 feet» -> «Sgambettare o Tirare 3 m»; «Push or Grab (DC 20)» -> «Spingere o Afferrare (CD 20)»; la coppia «push or pull» resta «Spingere o Tirare».

## 3. Scansione: `files.length > 100`
Sostituito da `toBeGreaterThan(0)` sul numero di shard (c'e' almeno uno shard) e da un nuovo conteggio di creature lette (`creatureCount > 5000`, archivio ~6 100), accanto al controllo gia' presente sul numero di righe di Colpo distinte (> 1000). Non dipende piu' dalla dimensione degli shard.

## Verifiche
- `monsterTextIt*` e `GMMonsterStatBlock*` (6 file): 103/103 verdi. Prova per mutazione: tolta `areaShapesIt` dal ramo -> 2 test unitari rossi, poi ripristinata.
- `npx tsc -b` 0 errori. `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio di consegna.
- Non verificato: suite completa; revisione `pf2e-reviewer`.

## Candidato strumento / Lezione nuova / Candidato hook
Nessuno.
