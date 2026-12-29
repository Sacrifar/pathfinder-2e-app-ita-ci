# Lotto K4: pulizie piccole (D8-D11)

## Esito
Fatto, in attesa dei controlli (vedi «Comandi eseguiti»). Branch `claude/lotto-k4-pulizie-beb33a`, PR in bozza verso `lavoro/migliorie-6`. Nessun cambiamento visibile al tavolo.

## File e comportamento

### D8: grep degli usi prima di togliere (uno per simbolo)
Grep su tutto `src`, `docs`, script, JSON (esclusi i dati pf2e) per nome del simbolo.
- `FocusTracker` (`FocusTracker.tsx`): nessun import in `src`; restano solo menzioni in `docs/audit/*` e `docs/report*/*` (storiche) e le classi CSS `.focus-tracker*` in `components.css` (non toccate). Nessun uso dinamico (nessun `lazy(() => import(...FocusTracker))`). Rimosso con `git rm`.
- `googleDriveSync.ts` / `CloudSync`: unico importatore era la riga `export { GoogleDriveSync as CloudSync }` di `characterExport.ts` (nessuno usa `CloudSync`); `storageWritesScan.test.ts` aveva una voce `comodita` per il file (tolta); menzioni in `docs/BUG-REGISTRO.md`, `docs/QA-FIXES.md`, `docs/report*` (storiche). Rimossi il file (`git rm`) e la riesportazione.
- `calculateWeaponStats` (con il tipo `WeaponStats`): solo test: `baseRunes.test.ts` (bonus di potenza e attacco: ora `calculateWeaponAttack` con le rune, stesso risultato), `mythicRunes.test.ts` (due righe «seconda via di calcolo»: tolte, il +4 e i dadi sono già provati con `calculateWeaponAttack`/`calculateWeaponDamage`/`calculateDamageBreakdown` nello stesso test), `strikeMap.test.ts` (test «riga MAP» tolto: gli stessi valori -3/-6, -5/-10 sono provati da `calculateWeaponAttack` nel test successivo e da `getPassiveMapStep`/`calculateMAP`).
- `getWeaponRange` di `weaponCalculations.ts`: nessun importatore (i `getWeaponRange` usati da `WeaponsPanel` e dai test di gittata sono quello di `weaponRange.ts`, diverso). Rimosso.
- `ensureInstanceIds`: solo `equipmentInstance.test.ts` (due test: ora costruiscono le istanze con `generateInstanceId`/letterali, stesse asserzioni). Rimosso.
- `getFailurePersistentDamage`: solo `spellPersistentFromText.test.ts` (15 chiamate, provano il persistente su fallimento a ogni rango): il test ha ora un helper locale con lo stesso nome basato su `getSpellPersistentRolls`, quindi le asserzioni sono invariate. Menzioni in `docs/report/*` storiche. Rimosso.
- Pulizia a catena in `weaponCalculations.ts`: import non più usati tolti.
- `getWeaponRangeType` (richiesta del coordinatore): grep su `src`, `scripts`, `docs`: nessun importatore, nessuna stringa, nessun test (solo una menzione storica in `docs/report/sf2-colpi-concessi.md`). Rimosso.
- `calculateAttackBonusWithMAP`: grep come sopra: nessun importatore né test (solo una riga storica di `docs/audit/ANALISI-BUCHI-AUDIT-2.md`). Rimosso. `MAPValues`, `calculateMAP`, `formatAttackWithMAP` restano (usati).
- CSS `.focus-tracker` e `.focus-tracker-header` (`components.css`): grep: nessun className, nessuno stile in linea e nessun altro file CSS le usa; le usava solo il `FocusTracker.tsx` rimosso. Rimosse le sole due regole. NON toccata `.focus-label` (usata da `FocusSpellsTab`, definita anche in `desktop.css`).
- Seconda tornata (richiesta del coordinatore), grep di `className`, stringhe, template (`focus-${…}`, `gem-${…}`) e di tutti i CSS: le uniche classi nel DOM erano quelle del `FocusTracker.tsx` rimosso; `.hex-focus-note` (WitchModal) è un'altra classe, `Icon name="gem"` non c'entra. Una riga per regola, tutte in `components.css` e tutte rimosse: `.focus-count`; `.focus-gems`; `.focus-gem` (anche la variante nel `@media (max-width: 640px)`); `.gem-inner`; `.focus-gem.empty .gem-inner`; `.focus-gem.filled .gem-inner`; `.gem-shine` con `@keyframes gem-shine`; `.focus-actions` (anche nel `@media`); `.focus-action-group`; `.focus-action-btn` (con `:hover`, `:disabled`, `.spend-btn`, `.recover-btn`, `.refocus-btn` e i loro `:hover`; anche nel `@media`); `.focus-confirm-actions`; `.focus-confirm-btn` (+ `:hover`); `.focus-cancel-btn` (+ `:hover`); `.focus-note`. In `index.css` (blocco di stampa) tolti i selettori `.focus-gem .gem-inner` e `.focus-gem.filled .gem-inner`, che non colpivano nulla; `.focus-pip` resta (altro componente). Nessun'altra definizione di queste classi in altri CSS.

## Misure CSS
- Letto docs/CSS-MAPPA.md (lista «Prima di toccare un CSS»): sì; nessuna regola nuova, tolte due regole senza elementi nel DOM.
- Elementi toccati: `.focus-tracker`, `.focus-tracker-header` (nessuna schermata: nessun elemento le usa).
| elemento | 1440 prima (L×A px) | 1440 dopo | 375 prima | 375 dopo |
|---|---|---|---|---|
| .focus-tracker | non misurato: nessun elemento nel DOM | uguale | non misurato: nessun elemento nel DOM | uguale |
| .focus-tracker-header | non misurato: nessun elemento nel DOM | uguale | non misurato: nessun elemento nel DOM | uguale |
| .focus-count, .focus-gems, .focus-gem*, .gem-*, .focus-action*, .focus-confirm-*, .focus-cancel-btn, .focus-note | non misurato: nessun elemento nel DOM | uguale | non misurato: nessun elemento nel DOM | uguale |
Test CSS dopo la seconda tornata: `npx vitest run src/styles` (6 file, 20 test, tra cui `printCss.test.ts`) verdi; `test:guardie` non rilanciato (solo CSS, su richiesta del coordinatore).
Nessun browser usato.

### D9
`src/utils/focusCalculator.ts`: tolti i 5 `console.log` di `calculateMaxFocusPoints` e le due letture di `buildFeatCache()`/`featData` che servivano solo ai log. Il calcolo non cambia.

### D10
Nuovo `src/utils/derivedBuffs.ts` (`isListedBuff`, prefissi `feat:`, `equipment:`, `effect:`), usato da `ActiveConditions.tsx` e `mobileBuffCards.ts`. Test nuovo `derivedBuffs.test.ts` (sorgenti nascoste/mostrate, e le carte mobili usano lo stesso filtro).

### D11
Commento di testa di `stateRoundTrip.test.ts` aggiornato (nessun bug noto aperto, come registrarne uno).

### Documenti
`AGENTS.md` (tolta la frase su `googleDriveSync.ts`), `docs/MAPPA-APP.md` (D8-D11 risolti).

## Comandi eseguiti (con risultato)
- `npm ci` + `npm run generate:pf2e-data`: ok (il worktree non aveva `node_modules`).
- `npx tsc -b`: pulito. Il primo giro aveva dato 2 errori: due test in più (`spellDamageHeightenE15.test.ts`, `spellFailurePersistent.test.ts`) usavano `getFailurePersistentDamage`, che il primo grep (troncato a 150 righe) non aveva mostrato; ora hanno lo stesso helper locale. Elenco finale degli usi di `getFailurePersistentDamage`: solo questi 3 test, tutti con l'helper locale.
- `npx eslint` sui 18 file toccati: pulito.
- `npx vitest run` (maxForks=2) su 24 file: `derivedBuffs`, `equipmentInstance`, `spellFailurePersistent`, `spellDamageHeightenE15`, `spellPersistentFromText`, `baseRunes`, `mythicRunes`, `strikeMap`, `storageWritesScan`, `mobileBuffCards`, `ActiveConditions*` (4), `focusCalculator`, `characterExport*`: tutti verdi (133 + 107 test).
- Dopo i tre residui (CSS, `getWeaponRangeType`, `calculateAttackBonusWithMAP`): `npx tsc -b` pulito, eslint su `weaponCalculations.ts` pulito.
- `test:guardie: esito` verde in 147 s (principale 37 file / 3183 test, audit 8 file / 74 test, isolati 1 file / 2 test).

## Checklist
1. Test rosso prima del fix: n.a. (pulizie senza cambio di comportamento); `derivedBuffs.test.ts` è nato con il codice, vedi sotto.
2. Stringhe EN/IT: n.a. (nessun testo nuovo).
3. Nomi inglesi nell'interfaccia italiana: n.a.
4. Slug e `_id`: n.a.
5. Livello: n.a.
6. Pannello situazionale: n.a.
7. Dati calcolati nell'inventario: n.a.
8. Desktop e mobile: il filtro dei buff è condiviso da entrambe le liste, provato nel test.
9. Doppia applicazione: n.a.
10. Il report dice quello che fa il codice: sì, grep fatti (sopra).
11. Regola dal manuale: n.a.
12. Advisor: non consultato (nessuna regola toccata).
13. Estensione ad altri oggetti: n.a.
14. Test di tutta l'area: lanciati i file elencati sotto.

## Test visti rossi prima del fix
Nessuno: pulizie senza cambio di comportamento. `derivedBuffs.test.ts` è nato insieme al codice e non è mai stato rosso (estrae un filtro già esistente).

## Da ricontrollare nel browser
Nessuna schermata cambia. Facoltativo: elenco effetti attivi (desktop) e tab Difesa mobile mostrano gli stessi buff di prima (nessun buff di talento/oggetto/effetto).

## Non verificato
Suite completa, `test:isolated`, audit degli effetti, build: non lanciati (CI/coordinatore). Misure CSS non fatte con il browser (nessun elemento nel DOM).
