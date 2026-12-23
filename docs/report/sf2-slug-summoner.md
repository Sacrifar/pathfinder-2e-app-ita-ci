# sf2-slug-summoner: summonerSimpleFeats.ts ricondotto ai dati e a slug + _id

## Esito
`src/utils/summonerSimpleFeats.ts`: i 55 confronti solo-slug di `featSlugOnly` e i 2 slug inesistenti di `featSlugUnknown` sono a 0 (righe summoner tolte dai due KNOWN; nessun'altra riga toccata). I 58 rilevatori di talento passano tutti da `characterHasEffectiveFeatId` (alias locale `hasEffectiveFeat`, nome riconosciuto dallo scanner): slug e Foundry `_id`, stessi filtri di prima (talenti effettivi: attivi e a livello ≤ del personaggio, come `getEffectiveFeats`).

## Cosa e' cambiato
- **Rilevatori (58)**: `return hasEffectiveFeat(character, '<slug>')`. Gli slug sono quelli del loader (tutti letti dai dati: esistono tutti, trait `summoner`), apostrofi compresi (`eidolon's-retort`, `eidolon's-wrath`, `eidolon's-trample`, `summoner's-call`). Nessun `_id` scritto a mano: dove prima c'erano (`hasNimbleForm`, `hasEidolonsRetort`, `hasEidolonsTrample`) li risolve l'helper.
- **Slug inesistenti (2)**: `eidolons-opportunity` e `trample-summoner` sono i nomi pre-Remaster di Eidolon's Retort / Eidolon's Trample; nei dati i talenti hanno lo stesso `_id` con il nome nuovo, e nessun alias (`remasterAliases`) li usa. Tolti i due slug e i due alias deprecati `hasEidolonsOpportunity` / `hasTrampleSummoner` (nessun chiamante nel repo).
- **Metodo Monaco/Stregone**: nei dati i talenti dell'Evocatore sono 65; 58 hanno un rilevatore. Ne mancano 7 (Ranged Combatant, Surprising Leap, Magical Onslaught, Guiding Retort, Piercing Jab, Spell-Repelling Form, Hobbling Criticals): non aggiunti (nessuno li chiama; i talenti d'evoluzione si leggono con `hasEvolutionFeat` di `eidolonFeats.ts`). Rilevatori su talenti inesistenti: nessuno (a parte i 2 slug sopra).
- **Chiamanti**: fuori dal file e dai test solo `getSummonerFeats` (`SummonerModal.tsx`); i 58 rilevatori di talento e i 24 `has*` di privilegio (livello + `isSummoner`, duplicati di `summonerEidolon.ts`) non hanno chiamanti fuori dai test (`hasAlacritousAction`, `hasReinforceEidolon` in `classSimpleFeats.activeFeats.d.test.ts`). Li ho tenuti (talenti reali, come per il Monaco); togliere quelli senza chiamanti e' una scelta di pulizia separata, se la vuoi.
- **Effetti accesi**: nessuno. Nessun rilevatore e' chiamato dal codice dell'app, quindi nessun numero della scheda cambia con il riconoscimento dell'`_id` (nessun test d'effetto necessario).

## Test
`src/utils/summonerSimpleFeats.featId.test.ts` (nuovo, modello sorcerer): tabella ricavata dal sorgente (58) e parametrica su tutti: `_id` dai dati → true, slug → true, assente → false, altro talento → false; sopra il livello e in slot archetipo con Archetipo Gratuito spento → false; tutti gli slug esistono nei dati con trait `summoner`; nessun `featId ===` / `getEffectiveFeats` grezzo nel file; i due nomi pre-Remaster non esistono piu' nei dati e i talenti Remaster si riconoscono con slug e `_id`. 63 test verdi. Nota: non e' stato rieseguito sul vecchio file; il rosso «prima» e' quello dell'audit `featSlugOnly` (55 casi dichiarati nel KNOWN, ora 0).

## Comandi eseguiti (tutti con --maxWorkers=2, un comando alla volta)
- `npx vitest run --maxWorkers=2` su classSimpleFeats.activeFeats.d, classFeatEntries, summonerSpells, summonerSimpleFeats.featId, importCycles, rawFeatsReads.audit, evocatori.activeFeats: 7 file, 153/153 verdi.
- `npx vitest run --config vitest.audit.config.ts --maxWorkers=2 --poolOptions.forks.minForks=1 --poolOptions.forks.maxForks=2 src/audit/featSlugOnly src/audit/featSlugUnknown`: 4 file, 33/33 verdi (righe summoner tolte, conteggi esatti).
- `npx tsc -b`: pulito. `npx eslint` sui 4 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio finale.

## Non verificato
- Suite completa e audit completo (limite risorse), browser (nessuna UI toccata: `SummonerModal` usa solo `getSummonerFeats`, invariato).

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: i 24 `has*` di privilegio e i 58 rilevatori di `summonerSimpleFeats.ts` non hanno chiamanti fuori dai test; un controllo «esportazione mai importata» (knip-like) li elencherebbe tutti i file `*SimpleFeats.ts` in una volta.
- Lezione nuova: nessuna.
