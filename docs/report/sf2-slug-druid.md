# sf2-slug-druid: confronti solo-slug in druidSimpleFeats.ts (audit featSlugOnly)

## Esito
Fatto. `druidSimpleFeats.ts`: debito dell'audit da 47 a 0 (riga tolta da `featSlugOnly.known.ts`). Ogni rilevatore `has*` riconosce il talento sia per slug sia per Foundry `_id`; le quattro liste per ordine (Animale, Foglia, Tempesta, Selvaggio) e `getWildShapeFeats` fanno lo stesso. Nessun cambio di comportamento oltre al riconoscimento dell'`_id`.

## File e comportamento
- `src/utils/druidSimpleFeats.ts`
  - `hasFeat` ora confronta con `featIdMatches` (da `featIdMatch.ts`, nessun ciclo) sulla stessa lista di prima (`getEffectiveFeats`: attivo/effettivo invariati).
  - Nuovo helper locale `activeFeatIdsIn(character, slugs)`: stesse voci attive (`getActiveFeats`, senza filtro di livello) delle quattro liste per ordine, ma con confronto slug/`_id`; restituisce l'id salvato com'e' (slug o `_id`), come prima. I 47 casi dell'audit erano i letterali delle quattro costanti (7+10+10+20) usate con `.includes(f.featId)`.
  - `hasHierophantsPower`: nel dataset lo slug del loader e' `hierophant's-power` (con apostrofo), quindi `'hierophants-power'` non risolveva neanche l'`_id` (`getFeatById('hierophants-power')` e' undefined). Ora accetta entrambe le forme (quella senza apostrofo resta per le voci vecchie, come in `druidGaps.ts`).
  - `hasWildEmpathy`: nei dati non esiste un talento Wild Empathy (e' un privilegio), quindi non ha un `_id` da riconoscere; lasciato com'era.
- `src/audit/featSlugOnly.known.ts`: tolta solo la riga `druidSimpleFeats.ts` (la riga di `championSimpleFeats.ts` non e' toccata).
- `src/utils/druidSimpleFeats.featId.test.ts` (nuovo): parametrico su tutti i 76 `has*` esportati. Per ognuno: riconosce lo slug; riconosce l'`_id` letto dai dati (mai scritto a memoria); in slot archetipo con Archetipo Gratuito spento non conta, acceso si. Piu' i test delle liste per ordine (con `_id`, vuote, archetipo inattivo, tutti gli slug delle liste presenti nei dati) e del conteggio `getDruidFeatCount`.
- Prova rosso -> verde: prima della modifica le prove `_id` dei rilevatori fallivano tutte; dopo la sola `hasFeat`/liste restavano rosse solo le due di `hasHierophantsPower` (slug con apostrofo), poi corrette.

## Comandi eseguiti
- `npx vitest run` su druidSimpleFeats.featId, druidGaps, druidOrderSystem, druidWildShape, druidWildShapeBattleForm, classSimpleFeats.activeFeats.a, situationalToggleCoverage.audit, importCycles, rawFeatsReads.audit: 9 file, 314 verdi, 2 saltati (le prove `_id` di `hasWildEmpathy`, che non ha talento nei dati).
- `npx vitest run --config vitest.audit.config.ts src/audit/featSlugOnly`: 2 file, 16/16 verdi (prima della riga tolta: rosso «debito dichiarato 47, casi ora 0»).
- `npx tsc -b`: pulito. `npx eslint` sui 3 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio finale.

## Non verificato
- Suite completa, `npm run audit:effects` completo e browser (non richiesti). Nessun CSS toccato.

## Da ricontrollare nel browser
- Scheda Druido con un talento d'ordine salvato con l'`_id` (es. importata da un salvataggio vecchio): i pannelli del Druido e l'elenco per ordine lo riconoscono come con lo slug.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: l'audit featSlugOnly vede solo i letterali messi a confronto con `.featId`; non vede `hasFeat(character, 'slug')` con un confronto su variabile (qui `hasFeat` era solo-slug per tutti i 76 rilevatori senza che l'audit lo contasse) ne' gli slug che il loader scrive diversi dal nome in file (apostrofi: `hierophant's-power`). Un controllo che prenda ogni letterale passato a un helper `hasFeat(...)` e verifichi che `getFeatById(letterale)` esista renderebbe visibili entrambi i casi.
