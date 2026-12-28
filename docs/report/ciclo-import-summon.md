# Ciclo di import: summonRules / summonerSpells / magusSummoner (2026-11-16)

**Esito: nessuna modifica al codice. Il difetto non è più riproducibile al punto di partenza (db4fd483f).**

## Cosa ho fatto
- Lanciato, ciascuno da solo, con `npx vitest run`:
  - `src/utils/summonRules.test.ts`: 21/21 verdi
  - `src/utils/summonerSpells.test.ts`: 7/7 verdi
  - `src/data/magusSummoner.test.ts`: 6/6 verdi (il file sta in `src/data/`, non in `src/utils/`)
  - `src/utils/importCycles.test.ts`: 5/5 verdi (elenco atteso non toccato)
  - `src/components/desktop/LevelSidebar.test.tsx` (aggiunto dopo): 9/9 verdi da solo; i quattro file insieme 43/43
- `npx tsc -b`: 0 errori.
- Bundle `src/data/generated/pf2e-data.generated.js` aggiornato (07:29 del 2026-11-16), quindi non è il caso "bundle vecchio" delle lezioni.

## Ipotesi sulla causa (non riprodotta, solo dedotta)
`cleanDescriptionForDisplay` è definita in `src/data/pf2e-loader.ts:1678`. L'arco che la lasciava `undefined` era con ogni probabilità `types/character.ts -> data/battleForms -> ... -> pf2e-loader`, introdotto dai commit L3 delle forme di battaglia (a476ebe0d / edd40ca2a, import di `getBattleFormById` in `types/character.ts`). Il commit `db4fd483f` (09:23) lo ha già rotto spostando l'uso su un modulo foglia (`data/battleFormMinRank.ts`). La segnalazione di Coord-A è probabilmente precedente a quel commit.

Non ho verificato il fallimento sul commit precedente (`db4fd483f~1`): servirebbe un checkout separato e il brief vieta git che modifica.

## Non verificato
- Suite completa non lanciata (non richiesta dal brief).
- Il fallimento originale non è stato riprodotto su `db4fd483f~1`.

## Seguiti
Nessuno. Se il fallimento ricompare su un altro stato del branch, mandare il messaggio di errore completo con la pila: l'arco va cercato partendo da `richDescription.ts` / `pf2e-loader.ts`.
