# QA SF2-2 (classi): report a lista chiusa

- Committente: Coord-A. Esecutore: sessione QA (sonnet), 2026-11-18.
- Codice sotto prova: worktree coordinamento-progetto-0e2de3, branch `lavoro/seguiti-finali-2`, punta 87156ec6f.
- Dev server: porta 5182 (avviato da me, da fermare a fine lavoro). Chromium: uno solo, profili in scratchpad `qa/`.
- Viewport: desktop 1440x900 (script) e 375x812 dove indicato. Lingua IT.
- PG: fixture esistenti (`scripts/qa/fixtures`) o derivati; dove manca un fixture adatto il PG è creato dall'interfaccia (classe + stirpe) e poi portato al livello/talenti voluti con una modifica di `localStorage` (dichiarato per percorso). Dopo il seed: − / + di livello per il ricalcolo.
- Nota di processo: un mio `npm init` con `--prefix` ha riscritto per errore `package.json` del repo (10 righe di metadati); ripristinato subito con Edit, `git diff package.json` vuoto.

## Stato: INTERROTTO PER BUDGET DI SESSIONE, nessun percorso eseguito

Eseguito solo il setup: Playwright 1.64.1 in `<scratchpad>/qa` (scratchpad della sessione `0a40d0c885f121c4/35dcbe18-…`), dev server su 5182 verificato in avvio (HTTP 200), poi fermato insieme al Chromium orfano. Lo script `qa/mk-bases.mjs` (crea i PG base dall'interfaccia con `createChar` e li scrive in `qa/fx/<chiave>.json`: `chiave:Stirpe:Classe`) era in corso per esemplare, taumaturgo, comandante, ladro, ranger, barbaro, ghoul e NON ha prodotto file (interrotto). Scratchpad e profili sono recuperabili solo se la nuova sessione ne usa uno proprio: conviene rifare tutto da zero.

### Appunti utili per chi riprende (letti nel codice, nessun esito di QA)
- Esemplare: `ExemplarModal.tsx` (tab Panoramica, Ikons con contatore «Selezionate: n / max», Scintilla Divina). Stringhe IT: `exemplar.ikonLocked` «non utilizzabile a questo livello (4° ikon: serve Icona Aggiuntiva)», `exemplar.sparkLocked`, `exemplar.sparkKeptSaved`. Il pulsante della scintilla bloccata è `aria-disabled` + `aria-describedby` → span `.exemplar-sr-only` (id `exemplar-ikon-reason-<ikonId>`); la carta bloccata ha classe `ikon-locked` e `.ikon-locked-reason`. «Icona Attiva» è l'`h4` della scheda Scintilla. `getMaxIkons` (utils/exemplarIkons.ts) legge il livello della VOCE di Additional Ikon (`f.level ?? 8`); `featId` slug `additional-ikon` o `_id` `z8ZtBvlXQ4VGCpJr`. Modello: `character.exemplarIkons = { selectedIkons: [4 id], activeIkon, imbues }`; id degli ikon in `EXEMPLAR_IKONS` (utils/exemplarIkons.ts:58).
- Concessioni: helper unico `src/utils/ensureGrantedFeat.ts` (voce concessa = `source:'bonus'` + `grantedBy`); Taumaturgo `class-feature:thaumaturge-shield-implement:shield-block` (thaumaturgeImplement.ts:538), Comandante `class:commander:shield-block` (commanderSimpleFeats.ts:77, `_id` Shield Block `jM72TjJ965jocBV8`), Ladro `rogue:predictive-purchase` (rogueGrantedFeats.ts:10, Prescient Planner L3 / Prescient Consumable L7).
- Lingua del modale Esemplare: «Spark Transcendence», «Shift Immanence», «Energized Spark» sono scritti in inglese dentro stringhe IT (ExemplarModal.tsx:451,454,547, probabile scelta di terminologia: da confermare, non verificato a schermo).
- Fixture esistenti utili: `automa-L10.json` (P6), `utente-taren-voss-kineticist-L5.json`/`taren-L8.json`/`E-cineta-*` (P8), nessun fixture di Esemplare, Taumaturgo, Comandante, Ladro, Ranger, Barbaro, Ghoul: vanno creati (UI + modifica localStorage, dichiararlo).

## Percorsi

(P1-P8: NON COPERTI, vedi stato sopra)

