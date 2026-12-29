# Report sf2-featid-canonico (featIdMatches / characterHasFeatId canonici nei due sensi)

Branch `lavoro/sf2-featid-canonico` (da `lavoro/seguiti-finali-2`). Niente push.

## Esito
`featIdMatches(storedId, wantedId)` ([featIdMatch.ts](../../src/utils/featIdMatch.ts)) ora confronta **in modo canonico nei due sensi**: porta entrambi gli id (slug o Foundry `_id`) allo slug del talento con `getFeatById` e li confronta; un id che non è nei dati (talento custom, id sconosciuto) resta com'è, quindi il confronto è letterale. Prima risolveva solo `wanted = _id → slug`: con `wanted` = slug e `featId` salvato come `_id` non combaciava (es. `characterHasFeatId(c, 'insect-shape')` in `druidOrderSystem.ts`, `featIdMatches(x.featId, 'favored-terrain')` in `rangerSimpleFeats.ts`). `characterHasFeatId` lo usa, quindi è corretto di conseguenza. Firme invariate.

## Modifiche
- `src/utils/featIdMatch.ts`: tolta la mappa privata `slugByRawId` (+ `getFeats`), aggiunto `canonicalFeatId(id) = getFeatById(id)?.id ?? id`; `featIdMatches` = uguaglianza stretta oppure stesso slug canonico. `getFeatById` è una `Map` in cache (si ricostruisce solo se cambia l'elenco dei talenti).
- `src/utils/featIdMatch.test.ts` (nuovo, 7 test): slug↔`_id` in ogni combinazione (Wrestler Dedication); talenti diversi non combaciano in nessuna combinazione (Wrestler vs Insect Shape); talento sconosciuto = confronto letterale, anche con un solo id nei dati e stringa vuota; per OGNI talento dei dati con le due forme (>1000) slug↔`_id` combaciano; prestazioni (200000 confronti < 2 s); `characterHasFeatId` con Insect Shape (salvato `_id` + voluto slug e viceversa); Favored Terrain con `featIdMatches`.
- `src/audit/featSlugOnly.known.ts`: tolta la riga `clericDivineFont.ts` (1 caso): non è dovuto a questo lavoro, ma a una correzione già nel branch base `lavoro/seguiti-finali-2` (harming-hands) arrivata dopo il mio audit. I conteggi non cambiano per effetto di `featIdMatches` (l'audit conta i confronti letterali, non l'helper): 771 casi in 39 file.

## Effetto sull'audit featSlugOnly
Nessun cambio di conteggio dovuto alla modifica. Cambia il significato di «helper che risolve»: ora `featIdMatches` / `characterHasFeatId` con uno slug sono davvero a posto, quindi la nota di limite del report precedente ([sf2-audit-slug-id.md](sf2-audit-slug-id.md), «Osservazione») è superata.

## Comandi eseguiti
- `npx vitest run src/utils/featIdMatch.test.ts src/utils/archetypeFeatInactive.test.ts`: 17 verdi.
- 13 test dei moduli che importano `featIdMatches`/`characterHasFeatId` + `rawFeatsReads.audit` + `featIdMatch`: 14 file, 123 verdi.
- 57 file di test dei consumatori (animalCompanion, barbarian*, craftingSlots, grantedUnarmed, inventor*, monk*, ranger*, rogue*, sorcerer*, strikeMap, weaponRange, printActions, spellSources, FeatsPanel, levelSections, printLevels, characterActions, bloodline*, druid*, unmetFeatPrereqs): 501 verdi.
- `npm run audit:effects`: il primo giro era rosso solo per la riga `clericDivineFont.ts` (poi tolta); secondo giro verde (19 file, 113 test).
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: VERDE (tsc -b 0 errori, eslint 0 problemi su 3 file, 4 file cambiati; area saltata, nessun `--allow`).

## Non verificato
Suite completa; nessuna prova nel browser. Il comportamento nuovo può solo **aggiungere** corrispondenze (ora vale anche slug voluto + `_id` salvato): nessun test esistente dei consumatori è diventato rosso.

## Da ricontrollare nel browser
Un personaggio con un talento salvato come `_id` (non ancora migrato allo slug) e un rilevatore che lo cerca per slug via `characterHasFeatId` (es. Druido con Insect Shape: la forma da battaglia compare).

Lezione nuova: nessuna. **Candidato hook: `printf`/`echo >> file` su file del repo → usare Edit/Write** (ho appeso la voce a docs/EFFECTS-AUDIT.md nel lavoro precedente con `printf >>`: nessun danno, nessun hook l'ha fermato).
