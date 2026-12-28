# Controlli L5: formule e tabelle a mano (K4)

Esito: **fatto**, 3 controlli su 3 verdi, 4 bug nuovi trovati (`it.fails` + baseline motivata). Nessun codice di produzione toccato. Branch `claude/controlli-l5-32aff1` (base `test/controlli-audit`).

## File

| File | Punto | Cosa |
|---|---|---|
| `src/utils/bonusStacking.property.test.ts` | 1 | property test del cumulo dei bonus (14 test, ~0,4 s) |
| `src/audit/formulas.audit.test.ts` | 2 | corpus delle formule dei dati + analizzatori + casi fissi (14 test, ~7 s) |
| `src/audit/formulas.baseline.json` | 2 | ratchet per categoria di difetto |
| `src/data/gameRuleValidator.ratchet.test.ts` | 3 | validatori di dati come test + collegamento a `devValidation`/`bootstrap` (7 test) |
| `src/data/gameRuleValidator.baseline.json` | 3 | ratchet (totali e per categoria) con i motivi |
| `docs/LEZIONI-AGENTI.md` | | una riga |

## Punto 1: cumulo dei bonus (`bonusStacking.property.test.ts`)

Funzioni reali: `aggregateTypedModifiers`, `combineSelectedBuffs`, `getBuffBonus`, `combineItemBonus` (`conditionModifiers.ts`), `stackOptionalBonus` (`optionalRollStore.ts`). Non esiste una `stackBonuses`: il cumulo è distribuito in queste.
Oracolo scritto nel test, indipendente dal codice (più alto per tipo, peggiore penalità per tipo, non tipizzati sommati).

- `aggregateTypedModifiers`: TUTTI i multinsiemi fino a 3 voci su (stato, circostanza, oggetto, non tipizzato) × (±1, ±2, ±3): >2000 combinazioni. Più: indipendenza dall'ordine, duplicato esatto ininfluente, non tipizzati sempre sommati.
- `combineSelectedBuffs`: tutti i multinsiemi fino a 3 buff (4 tipi × ±1/±2) × rune (0/1/2) × penalità di condizione (stato 0/-1/-2 × circostanza 0/-1 × non tipizzato 0/-1): >30000 combinazioni, più monotonia (un bonus non abbassa, una penalità non alza).
- `stackOptionalBonus`: tutte le combinazioni fino a 2 spunte × 2 bonus già nel tiro: risultato = totale cumulato con le spunte − totale senza.
- Casi fissi: **B054** (Inno + Eroismo: +1, non +2; l'Inno resta offerto ai danni), **B053** (bonus di stato solo a Volontà: la spunta resta per Tempra/Riflessi), **B055** (Spaventato 2 + buff di stato −1 = −2; stato + circostanza = −3), **B058** (Psiche scatenata +6 con buff di stato +1 = +6; con +8 = +8; con circostanza +1 = +7).
- Prova che il test vede il difetto: sostituendo temporaneamente in `combineSelectedBuffs` il "più alto" con la somma, 2 test diventano rossi (ripristinato, `git status` pulito sui file di produzione).

## Punto 2: corpus delle formule (`formulas.audit.test.ts`)

Corpus (lettura diretta dei JSON in `src/data/pf2e/`, 16 cartelle usate dall'app, 19180 file): 482 valori di regola valutabili (+969 contestuali, non valutabili col solo personaggio), 2234 formule `@Damage` valutabili, 547 incantesimi con danno (ogni rango dal base al 10 con `getHeightenedSpellData`). Livelli 1, 3, 5, 8, 10, 12, 15, 20; personaggio di riferimento con caratteristiche 14.
`@Damage` passa per lo stesso percorso dell'app (`extractDamageFromDescription` → `simplifyFoundryFormula` → `cleanImpulseFormula`, come `ImpulsePanel`).
Controlli: nessun NaN/undefined/Infinity; formula risolta del tutto; nessun numero di dadi negativo; danno medio non decrescente col livello; per gli incantesimi danno medio non decrescente col rango e formula leggibile; valore di regola numero finito e non negativo se la formula non ha un meno.

- **B011**: nessuna formula reale dei dati ha la forma `(@actor.level-12+5)d6`, quindi il caso sta tra i casi fissi: `(-4+5)d6` → `1d6`, `(-4+3)d6` → `0d6`, `(@actor.level-12+5)d6` a livello 8 → `1d6`, a livello 20 → `13d6`; l'analizzatore lo accetta e lo vede crescente. Le formule reali dello stesso tipo (`(floor(@actor.level / 2) - 3)d4`) valgono `0d4` a livello 4 e `7d4` a 20.
- Ratchet in `formulas.baseline.json` (conteggio per categoria, non può salire; ogni categoria > 0 ha il motivo in `WHY`, il test lo verifica). Output JSON in `$AUDIT_OUT/formulas.json`. Aggiornare la baseline: `AUDIT_UPDATE_BASELINE=1 npx vitest run src/audit/formulas.audit.test.ts --config vitest.audit.config.ts`.
- Mutazione: abbassando a mano un conteggio della baseline il ratchet diventa rosso ("unresolved-ternary: 17 > baseline 16").
- Categorie a 0: `nan`, `negative-dice`, `level-decreasing`, `heighten-decreasing`, `rule-not-finite`, `rule-negative`. Il danno degli incantesimi non scende mai col rango e nessuna regola dà NaN: buona notizia.

### Bug nuovi (in baseline, con `it.fails` che descrive il risultato corretto)

Tutti in `simplifyFoundryFormula` / `extractDamageFromDescription` (`src/utils/pf2e-math.ts`). Il solo consumatore è `ImpulsePanel.tsx:546` (con `cleanImpulseFormula`) e `SpellsPanel.tsx:880` (incantesimi senza danno nei dati): quanto siano raggiungibili dall'interfaccia NON è verificato, tranne Spike Skin (impulso, N2). Il coordinatore registra gli ID in `docs/BUG-REGISTRO.md`.

| | Baseline | Cosa | Prova (`it.fails`, valore atteso corretto) |
|---|---|---|---|
| N1 | `unresolved-ternary` 17 | un solo passaggio sui `ternary()`: gli annidati restano (`(ternary(gte(1,17),3,1))d6`). Es. Invoke the Elements, Bone Burst, Iron Repercussions, Mobbing Assault | `(ternary(gte(@actor.level,17),3,ternary(gte(@actor.level,13),2,1)))d6` a liv 10 → `1d6`, liv 14 → `2d6`, liv 18 → `3d6`; oggi resta il testo con `ternary(` |
| N2 | `unresolved-max` 26 | `max(a,b)` è valutato solo con due numeri letterali, PRIMA di `floor/ceil` e senza negativi: `max(3,floor(@actor.level/2))`, `max(1,-1)`. Es. Thunder Clap, Ringing Challenge, Life's Blood, Spike Skin (impulso) | `(max(3,floor(@actor.level/2)))d6` liv 10 → `5d6`, liv 4 → `3d6`; `(max(1,(floor((@actor.level - 2)/2))))d4` liv 1 → `1d4` |
| N3 | `unresolved-arithmetic` 5 | prodotto con un fattore tra parentesi non ridotto: `2*(2)`. Es. Momentum Strike, Vivacious Conduit, Replenishing Hydration (+ Binds That Tie con `@actor.system.abilities.str.mod`, non sostituito) | `(2*(@actor.abilities.str.mod))` con For 14 → `4` |
| N4 | `malformed-extraction` 32 | `extractDamageFromDescription` su `@Damage[(1[splash])[cold]]` restituisce `"(1"` (taglia da `[` a fine): 31 bombe/Cryomister/Crystal Shards/Junk Bomb… più 1 refuso nel dato (Rotten Slurry `((floor(@actor.level/4)d4)`, parentesi sbilanciata già in Foundry) | `extractDamageFromDescription('@Damage[(1[splash])[cold]] splash damage')` → `['1']` |

Informativo (non è un bug): `heighten-unparsed` 1, Purging Toxins ha il danno `@item.rank poison` (dipende dal rango di lancio).

## Punto 3: validatori promossi a test (`gameRuleValidator.ratchet.test.ts`)

Esisteva già `gameRuleValidator.test.ts` (smoke senza asserzioni sui numeri); non l'ho toccato. Il nuovo file esegue `validateGameRules()` e anche `validateAllData()` (l'altro validatore di `devValidation.ts`) su dati reali:

- Baseline: `gameRules` 0 errori, 228 avvisi, 1 info; `dataValidator` 0/0. Il test diventa rosso se sale un totale o una categoria (anche una categoria nuova). Motivi in `_motivi` della baseline e in `MOTIVI` del test: i 228 avvisi `proficiency` sono soglie generiche del validatore ("di solito livello 7+") che non tengono conto delle classi marziali (Barbaro: armi esperto al 5): falsi positivi del validatore, non dati sbagliati. L'info `spells` è il segnaposto "Spell slot validation not yet implemented" (il validatore non controlla gli slot).
- Collegamento (B129): `runDevValidation()` deve stampare il riepilogo `Game rule validation: N errors…`; `bootstrap.tsx` deve importare `devValidation` nel ramo DEV; `devValidation.ts` deve chiamare `validateGameRules()` e `validateAllData(`. Prova: sostituendo temporaneamente la chiamata a `validateGameRules()` in `devValidation.ts`, il test diventa rosso (ripristinato).
- Limite: il confronto con la tabella `OFFICIAL_RULES` del validatore è solo quello che il validatore già sa fare (sneak attack, specializzazione armi, rabbia, competenze, slot); i confronti tabellari K4 della seconda parte (passo dado degli impulsi `impulseDieStep.ts`, misteri/rivelazioni dell'Oracolo contro Foundry, edge del Ranger) NON sono nel lotto L5 come assegnato e non sono stati fatti.

## Comandi eseguiti

- `npm install`
- `npx vitest run src/utils/bonusStacking.property.test.ts` → 14 verdi
- `npx vitest run src/audit/formulas.audit.test.ts --config vitest.audit.config.ts` → 14 verdi (4 `it.fails`)
- `npx vitest run src/data/gameRuleValidator.ratchet.test.ts` → 7 verdi
- Mutazioni (ripristinate): cumulo con somma invece del massimo (2 rossi); baseline del corpus abbassata di 1 (rosso); `validateGameRules` scollegato da `devValidation.ts` (rosso)
- `npx tsc -b` pulito; `npx eslint` sui 3 file di test pulito
- `npm run check:delegato -- --base test/controlli-audit --allow "…"`: vedi sotto

## NON verificato

- La suite completa e `lint` globale (compito del coordinatore, una volta sul lotto).
- La raggiungibilità dall'interfaccia dei bug N1-N4 (solo Spike Skin è un impulso).
- Il corpus valuta `value`/`diceNumber`/`bonus` delle regole e `@Damage` delle descrizioni; non scorre i `damage` degli oggetti/armi né i valori numerici già risolti, e salta le 969 formule contestuali (`@item.`, `@weapon.`, `@actor.system.<altro>`).
- Il livello di prova è un personaggio con caratteristiche 14: formule che dipendono da altre caratteristiche non sono esplorate.
- I confronti tabellari K4 (impulsi, Oracolo, Ranger) non fanno parte del lotto.

## Da ricontrollare nel browser

Nessuna voce: solo test, nessun codice di produzione o UI toccato.
