# M5-1: sonda con gc, vi.resetModules() tolto da 15 file (fase «M5 memoria test»)

Base: `lavoro/affidabilita` (11d36dcf0). Commit: e638d1ef0 sul branch `claude/k16-grantitem-ui`. Report PARZIALE (budget di sessione finito): mancano la rimisura finale e `check:delegato`.

## Sonda `scripts/test-load.mjs`
- Worker con `--expose-gc`; RSS e heapUsed presi dopo gc a inizio e fine file; il nome file si legge in `afterAll` (prima era letto al setup e restava quello del file PRECEDENTE del worker: tutte le misure M3/M4 erano attribuite al file sbagliato).
- Il primo file di ogni worker paga il caricamento del dataset (~900 MB): marcato `first`, escluso dalle medie. Opzione `--single-fork` (un solo worker): ordine deterministico per misurare pochi file.
- Stabilità (single-fork, 15 file bersaglio + 1 riscaldamento, due corse sullo stesso codice): media RSS 62/61 MB, heap 54/54 MB; scarto per file ≤ 4 MB RSS, heap ≈ identico. Dati: scratchpad `basA/basB.json`.
- Correzione di quadro: i «+450 MB per file RM» delle misure precedenti erano un artefatto (nessun gc + primo file del worker). Con la sonda corretta un file RM trattiene in media ~55-60 MB RSS / ~54 MB heap dopo gc (baseline), non centinaia.

## Numeri prima/dopo (15 file bersaglio, single-fork, delta marginale)
- Prima: 14 file con RM, RSS 62 / heap 54 MB di media (corse basA/basB).
- Dopo (gruppo senza RM, 12 file misurabili; 3 spostati in isolated non sondati): RSS 11 / heap 3 MB (aftA = aftB: 9 MB RSS, 3 MB heap sui toccati).
- File RM reali nella suite principale: 52 → 36 (di cui 2 spostati in isolated con RM innocuo nell'afterAll: 34 effettivi).
- Vittime sotto carico (2 suite complete in parallelo, `--parallel 2`): prima 4 e 44 (corse A/B, somma delle due suite); dopo 18 e 32. Oscillazione enorme come in M3/M4: NON è un segnale. Le corse «dopo» sono state fatte PRIMA di spostare in isolated i file sotto e di convertire `ally.test`, quindi non sono la misura finale.

## File (tecnica)
- Solo `vi.resetModules()` tolto: `GearPanelGrantedWeapon`, `AllyTempHpRenewButton`, `EnchantingShotReminder` (la lingua si legge dal localStorage finto al render).
- Spie sugli export (`vi.spyOn(modulo, 'export')`, `restoreAllMocks` in afterAll): `CombatantStatsEditorFocus` (useLanguage; prima rosso nel gruppo: «useLanguage must be used within a LanguageProvider» in 2 corse su 4), `GMMonsterStatBlockRechargePending`, `prereqValidatorWarmup` (spia con chiamata all'originale su `getFeats` invece di mock del loader), `MobileCharacterSheet` (useDiceRoller come spia; `useState` iniziale via dispatcher React con getter su `ReactCurrentDispatcher.current` e `WeakMap` per scartare l'involucro che React rimette in `current`; senza il `WeakMap` ricorsione infinita).
- `customHeritagePicker`: `resetCustomPackCache()` con localStorage finto al posto del reset moduli (riproduce «pack già presente» rileggendo il localStorage e rinfrescando i dati vivi; non è proprio il caricamento del modulo).
- `test:isolated` (motivato): `data/i18n/index` (verifica lo stato iniziale, che `testSetup` riempie), `gmSessionRemoved` e `gmSessionCoinGifts` (vi.mock di firebase non arriva a un gmSession già in cache), i 4 `SituationalEffectsPanel.{ally,allyBadge,myOffers,sessionCharacter}` e `CombatantStatsEditor`, e per effetto domino `SessionPanel.turnEnd`, `CombatantConditions.outranked`, `GearSellSectionGranted`. `vitest.isolated.config.ts`: testTimeout 30 s, hookTimeout 60 s (con 15 file pesanti in parallelo un test sforava i 5 s).

## Trovato: ogni rimozione espone file fragili (il vero costo di M5)
In ordine casuale dei file (`--poolOptions.forks.singleFork --sequence.shuffle.files --sequence.seed=N`) i file con import statico + `vi.mock` (21 mockano `useLanguage`, 17 `gmSession`) falliscono quando il componente/store è già in cache: finora li salvavano i `vi.resetModules()` degli altri file. Dopo la prima rimozione sono comparsi come rossi veri nelle corse a carico: `GearSellSectionGranted`, `SessionPanel.turnEnd`, `CombatantConditions.outranked`, `SituationalEffectsPanel.sessionCharacter` («gm.emit is not a function»). Una spia su `gmSession` non basta se store/pannello sono già in cache legati a un `vi.mock` lasciato da un altro file (`allyOffersStore.test`, `useAllyEffectsReconcile.hook`: RM + mock di gmSession). Verifica: 3 semi di shuffle sui 12 file convertiti non isolati: verdi; sulla famiglia SituationalEffectsPanel: rossi a ogni seme prima dello spostamento in isolated.

## Comandi
- `npx vitest run` sui gruppi (verdi); `npx vitest run --config vitest.isolated.config.ts` ×2: 15 file / 138 test verdi, ~51 s (prima 4 file, ~37 s).
- `npx tsc -b`: pulito. `npx eslint` sui file toccati: pulito.
- Misure: `node scripts/test-load.mjs --label X --parallel 1 --single-fork --files ... --touched ...` (basA, basB, aftA, aftB) e `--parallel 2` (vicBaseA/B, vicAftA/B).

## NON verificato
- Suite principale completa dopo gli ultimi spostamenti in isolated (le corse «dopo» sono precedenti a `ally.test` convertito e ai 3 file domino).
- `npm run check:delegato -- --base lavoro/affidabilita` non lanciato.
- Rimisura finale delle vittime; `gmSession.test.ts` rosso in tutte le 8 corse `--parallel 2` (preesistente, anche prima).

## Proposta M5-2
1. Rilanciare la misura finale (sonda ×2 + vittime ×2) e `check:delegato`.
2. Prima di togliere altri RM: decidere tra (a) continuare file per file spostando i fragili in isolated (costo ~3-10 s ciascuno, parallelo) oppure (b) un reset SELETTIVO nel setup comune (invalidare dalla cache di vite-node solo componenti/hook/servizi `gm*` prima di ogni file, lasciando dataset e utils): risolverebbe alla radice l'ordine-dipendenza dei 21+17 file con vi.mock, ma è un'infrastruttura di test da provare con i semi di shuffle.
3. Poi i 34 RM rimasti (servizi `gmSession*`, `GMMonsterStatBlock`, `FeatBrowser*`, `characterStorage*`, `firebase*`, `ResponsiveLayout`): la maggior parte è `vi.mock('firebase/...')`: candidati naturali a isolated, costo basso (gmSessionCoinGifts 0,1 s dentro un processo fresco).
