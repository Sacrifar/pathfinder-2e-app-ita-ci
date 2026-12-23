# sf2-audit-slug-ignoti: audit dei letterali di talento che non esistono nel loader

## Esito
Prima consegna fatta: lo strumento e l'elenco dei casi. Nessun file di gioco corretto (i casi sono in KNOWN come debito), come da brief. L'audit trova **307 casi** in `src/utils` e `src/data`: 3 voluti + 2 forme vecchie volute (5 in `KNOWN_UNKNOWN_SLUG_GAPS`) e **302 di debito** in 33 file (`KNOWN_UNKNOWN_SLUG_FILE_DEBT`, conteggi esatti). Rosso prima: con KNOWN vuoto il test «nessun caso nuovo fuori da KNOWN» falliva su tutti i 307.

## Come funziona
- `src/audit/featSlugUnknownLib.ts` (funzione pura, riusa `stripComments`/ambiti di `featSlugOnlyLib.ts`, di cui ho solo aggiunto `export` a 5 utilita'). Un letterale e' «id di talento» quando compare in:
  - confronti `x.featId === 'lit'` / `!==` (anche `'lit' === x.featId`) — `featId-compare`;
  - argomenti degli helper `hasFeat`, `hasEffectiveFeat`, `hasActive`, `characterHasFeatId`, `characterHasEffectiveFeatId`, `featIdMatches`, `getFeatById` e varianti `has…Feat…` — `helper-arg`;
  - array/Set usati con `.includes/.has(…featId…)` o passati per nome a un helper (`hasActive(c, HIEROPHANT_IDS)`) — `id-list`;
  - proprieta' `featId: 'lit'` dei registri — `featId-property`.
  Esclusi: dichiarazioni dell'helper (`function hasFeat(character: Pick<…>)`), `typeof x.featId === 'string'`, etichette MAIUSCOLO_CON_TRATTINI (`hasFeatById(c, IDS.X, 'APPARITION_CLOUD')`).
- A posto se `getFeatById(letterale)` esiste (slug o Foundry `_id`). Altrimenti e' un caso, classificato da `buildSuggester`: `apostrophe` (lo slug vero differisce solo per apostrofi), `normalized` (solo punteggiatura/maiuscole), `none` (nessun talento simile). Nel test dei dati ho separato a parte gli `_id`: letterale di 16-17 caratteri alfanumerici con maiuscole e minuscole.
- `src/audit/featSlugUnknown.audit.test.ts` (config `vitest.audit.config.ts`, cioe' dentro `npm run audit:effects`): scrive `audit-out/featSlugUnknown.json`, fallisce su un caso fuori da KNOWN, su un debito non piu' esatto e su una riga senza motivo.
- `src/audit/featSlugUnknown.known.ts`: GAPS per chiave `file::ambito::letterale` (con motivo) e debito per file (conteggio esatto, come `featSlugOnly.known.ts`).
- `src/audit/featSlugUnknownLib.audit.test.ts`: 13 prove fisse su sorgenti finti (caso segnalato, suggerimento con apostrofo, helper, liste, registri, falsi positivi esclusi).

## Numeri (307 casi)
| tipo | casi |
|---|---|
| slug con apostrofo (lo slug vero ne ha uno in piu') | 25 (2 voluti: forma vecchia di Hierophant's Power; 23 di debito) |
| slug che differisce per punteggiatura/maiuscole (`clang` → `clang!`, `versatileFont` → `versatile-font`) | 17 |
| Foundry `_id` che non esiste nel loader (id inventati) | 114 (103 solo in `monkSimpleFeats.ts`) |
| slug senza nessun talento simile | 151 (3 voluti; 83 in `sorcererSimpleFeats.ts`, 43 in `monkSimpleFeats.ts`) |

File per numero di casi: `monkSimpleFeats.ts` 146, `sorcererSimpleFeats.ts` 83, `rangerSimpleFeats.ts` 11, `magusSimpleFeats.ts` 7, poi 1-5 casi in altri 29 file. `monkSimpleFeats.ts` e `sorcererSimpleFeats.ts` hanno rilevatori quasi tutti scritti con slug e `_id` che non esistono nel dataset: da rivedere in blocco (non e' il solito apostrofo).

### Voluti (KNOWN_UNKNOWN_SLUG_GAPS)
- `druidAnimalCompanion.ts` `'druid'` e `rangerAnimalCompanion.ts` `'ranger'`: argomento di classe di `hasCompanionFeat`, non un talento.
- `druidSimpleFeats.ts` `'wild-empathy'`: privilegio, non talento (gia' noto dalla consegna precedente).
- `druidSimpleFeats.ts` e `druidGaps.ts` `'hierophants-power'`: forma senza apostrofo tenuta per le voci vecchie accanto a quella vera.

### Slug con apostrofo (debito, 23): il loader tiene l'apostrofo
Effetto reale: `migrateFeatIds()` riscrive gli `_id` in slug alla apertura della scheda, quindi un rilevatore con lo slug sbagliato non scatta mai se la scheda e' stata aperta (anche se l'`_id` e' scritto accanto: con lo slug del loader diverso il confronto fallisce).
- `barbarianRage.ts` `guards-fury`→`guard's-fury`; `barbarianRageBlasts.ts` `dragons-rage-breath`, `spirits-wrath`; `bardFeatEffects.ts` `enigmas-knowledge`
- `commanderSimpleFeats.ts` `banners-inspiration`, `commanders-companion`, `officers-education`, `officers-medical-training`, `standard-bearers-sacrifice`
- `magusSimpleFeats.ts` `conjurers-countermeasure`, `distant-waterbirds-poise`, `maguss-analysis` (→ `magus's-analysis`), `strikers-scroll`, `whirlpools-pull`
- `rangerSimpleFeats.ts` `companions-cry`, `hunters-aim`, `rangers-bramble`, `wardens-boon/focus/guidance/reload/step`, `wolf-in-sheeps-clothing`

### Differenze di punteggiatura/maiuscole (debito, 17)
- Con `!`/`?` nello slug del loader: `guardianSimpleFeats.ts` `clang`, `get-behind-me`, `not-so-fast`; `gunslingerSimpleFeats.ts` `come-at-me`, `hit-the-dirt`; `inventorSimpleFeats.ts` `just-the-thing`, `no-no-i-created-you` (→ `no!-no!-i-created-you!`), `you-failed-to-account-for-this` (→ `you-failed-to-account-for...-this!`); `investigatorSimpleFeats.ts` `whodunnit` (→ `whodunnit?`); `psychicSimpleFeats.ts` `no` (→ `no!!!`).
- camelCase accanto allo slug vero (probabilmente innocui: vanno controllati caso per caso): `classSpellExtras.ts` e `clericDivineFont.ts` `versatileFont`, `clericDomainSystem.ts` `domainFocus`, `fighterCombatFlexibility.ts` `ultimateFlexibility`, `fighterWeaponSpecialization.ts` `advancedWeaponTraining` (3 ambiti).

### Altri casi senza talento nel loader (debito, 148 senza `_id`)
Esempi letti: `devotionSpellSources.ts` `beastmaster-trance` (vero: «beastmaster's-trance»?) e `champion-advanced-devotion` (il talento si chiama `advanced-devotion` in `feats/archetype/champion/`); `championBlessingSystem.ts` `blessing-of-the-devoted`; `investigator-expertise`, `investigator-expertise-level-9` e `warfare-expertise` (privilegi, non talenti); `fighterSimpleFeats.ts` `improved-flexibility`, `reactive-stance`; `ghostArchetype.ts`, `summonerSimpleFeats.ts`, `swashbucklerArchetype.ts`, `witchSimpleFeats.ts` `improved-familiar`, `wizardSimpleFeats.ts` `fae-familiar`, `wizardSpellbook.ts` `reclaim-spell-id`. L'elenco completo con righe e vie e' nel grezzo `audit-out/featSlugUnknown.json` (si rigenera con `npm run audit:effects`); da verificare caso per caso sui manuali se il talento e' stato rimosso/rinominato nel Remaster.

## File cambiati
- Nuovi: `src/audit/featSlugUnknownLib.ts`, `featSlugUnknownLib.audit.test.ts`, `featSlugUnknown.audit.test.ts`, `featSlugUnknown.known.ts`.
- `src/audit/featSlugOnlyLib.ts`: solo `export` su `Scope`, `topLevelScopes`, `scopeAt`, `lineOf`, `unescape`, `stringLiterals` (nessun cambio di comportamento).
- Nessun file di gioco toccato, nessuna correzione dei casi (consegna a parte).

## Comandi eseguiti
- `npx vitest run --config vitest.audit.config.ts src/audit/featSlugOnly src/audit/featSlugUnknown`: 4 file, 33/33 verdi.
- `npx vitest run src/utils/importCycles.test.ts src/utils/rawFeatsReads.audit.test.ts`: 2 file, 15/15 verdi.
- `npx tsc -b`: pulito. `npx eslint` sui 5 file toccati: pulito.
- `npm run check:delegato -- --base lavoro/seguiti-finali-2`: vedi messaggio finale.

## Non verificato
- Suite completa e `npm run audit:effects` per intero (solo i test dei due audit). Browser non necessario (nessun CSS ne' UI).
- Non ho scansionato `src/components` e `src/pages` (il brief indicava `src/utils` e `src/data`); gli stessi schemi possono esistere li'.
- Falsi positivi residui possibili: l'audit non distingue `hasXFeat(c, 'literal')` con un argomento non-talento (finora solo `'druid'`/`'ranger'`, in GAPS).
- Falsi negativi: slug in `switch (featId) { case … }`, in variabili locali, template string, chiavi di registro per slug diverse da `featId:` (es. mappe `{ 'slug': … }`) e `innateSpellSources` (chiavi `_id`): non riconosciuti.

## Lezione nuova / Candidato hook / Candidato strumento
- Candidato strumento: estendere l'audit alle chiavi di registro per slug/`_id` (`devotionSpellSources`, `innateSpellSources`, `classGrantedFeats`, mappe `Record<string, …>` con slug come chiave) e a `src/components`.
- Candidato strumento: correggere i 23 slug con apostrofo e i 10 con `!`/`?` come lotto unico con test parametrico (stesso schema di `druidSimpleFeats.featId.test.ts`: `_id` letto dai dati).
- Lezione nuova: docs/lezioni/sessioni-messaggi.md — `git worktree add` da una sessione entrata con `EnterWorktree` viene rifiutato: `ExitWorktree keep`, crea il worktree dal checkout principale, `EnterWorktree path`; un comando git per chiamata Bash.
