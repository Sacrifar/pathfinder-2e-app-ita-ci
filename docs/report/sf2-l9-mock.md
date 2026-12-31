# SF2-L9: audit dei vi.mock di moduli condivisi (schema B552 / B558)

Branch `lavoro/sf2-l9-mock` (da `lavoro/seguiti-finali-2`). Solo file `*.test.ts(x)` e questo report. Nessun codice di produzione.

## Meccanismo (riassunto, vedi `docs/report/m5-2-reset.md`)
Con `isolate:false` il registro dei mock è per file, ma la cache dei moduli no. `src/testSetup.ts` invalida prima di ogni file (se lui o il precedente contiene `vi.mock`/`vi.doMock`/`vi.hoisted`) le radici `src/(components|hooks|contexts|pages|layouts|services)/` e chi le importa. Restano in cache `src/data/**`, `src/utils/**` che non importano UI, `node_modules`. Tre vie di rischio:
- **A** mock di un modulo UI (hook/componente/servizio) con file che chiama `vi.resetModules()`: il reset svuota anche il dataset, che si ricarica (3-5 s, ~900 MB per file, timeout RPC `fetch` sotto carico): B558. Dal setup M5-2 il reset non serve più.
- **B** mock di un modulo NON UI (`src/utils`, `src/data`) i cui importatori non-UI, caricati per la prima volta nel file col mock, restano in cache legati al mock e li vede il file successivo.
- **C** mock di `react`/`react-dom`/`jsx-runtime`: i moduli `node_modules` sono esterni (il mock non li tocca); gli importatori in `src` fuori dalle radici UI sono solo `App.tsx` e `bootstrap.tsx`, quindi il mock non può restare in cache fuori da quanto il setup rivaluta.

## Classificazione (68 file con vi.mock/vi.doMock; 0 usano `vi.doMock`)
Moduli mockati più frequenti: `hooks/useLanguage` 26 file, `firebase/firestore` + `./firebase` 14, `react` 10 (più 3 che lo citano solo nei commenti: già corretti), `services/gmSession` 18, `firebase/auth` 7, `hooks/useDiceRoller` 5.

### Sicuri
- Mock di soli moduli UI **senza** `vi.resetModules()`, con import statico del soggetto (il setup rivaluta): `ErrorBoundary`, `GameDataGate.dom`, `GameDataGate`, `GlobalDiceDisplay.reopen`/`typedDice`, `DefensePanelGrantedInactive`, `WeaponsPanelGrantedInactive`, `WeaponsPanelShieldBash`, `GearSellSectionGranted`, `InvestToggle`, `RestModal`, `CustomPackModal`, `CustomItemModal` (solo `vi.resetModules` citato; mock di react sostituito dal dispatcher), `MobileCharacterSheet`, `useResetScrollOnChange`, `useLogoutConfirm.dom`, `GMSessionManager.memberActions`, `utils/clericBattleCreed`/`clericDomains`/`clericPhase2`/`damageAlteration`/`sessionMemberStorage` (mock di `services/gmSession`, radice invalidata).
- Mock di `react` con `...actual` e solo `useState`/`useEffect`/`useRef`/`useSyncExternalStore` sostituiti, sul soggetto UI: `FreeDiceRoller`, `GameDataGate`, `SessionRemovedNotice`, `StorageErrorNotice`, `CombatantStatsEditorStates`, `CraftingPanel` (+ `jsx-runtime`/`jsx-dev-runtime`, avvolti con passa-attraverso quando `ui.active` è falso), `FeatBrowser*`, `SessionQueue.gameData`, `ShareLinkImport.requests` (importatori non-UI di react: nessuno).
- Mock CSS (`gm-session.css`, `share-link-import.css`): innocui.
- `virtual:pwa-register` (`pwaUpdates.test`), `gameDataPrefetch.test`: moduli confinati a quei test e a `bootstrap.tsx`.

### A rischio, via A (`vi.resetModules()` con mock di moduli UI): 30 file
`sessionCharacter`, `gmSessionStorageQuota`, `gmSessionOffers` (4 reset), `gmSessionNotesCloud`, `gmSessionLeave`, `gmSessionEffectGifts`, `gmSession`, `allyOffersStore`, `authLoadingState`, `ResponsiveLayout`, `StrikeEffectApply`, `SessionPanelRecharge`, `FeatBrowserSourceAndAll` (anche mock parziale di `data/pf2e-loader`), `FeatBrowserEscapeAndLimits`, `CombatantStatsEditorStates`, `SessionRemovedNotice`, `FreeDiceRoller`, `gmEncounterLibrary`, `firebaseSync.twoDevices`, `useAllyEffectsReconcile.hook`, `SessionPanel.turnEnd`, `PersistentDamageReminder`, `GMEffectApplyPopover`, `GMAddCreaturePopover`, `CombatantConditions.outranked` (+ i 5 corretti qui sotto: `OracleModal`, `GMMonsterStatBlock`, `GMMobileBar`, `GMEncounterDifficulty`, `GMCheatSheet`).
Quelli di `services/*` con mock di `firebase/*` sono il residuo noto di B558 (il mock di firebase non arriva a un `gmSession` già in cache senza il reset: due già spostati in `test:isolated`). Si convertono col metodo M5-2 caso per caso, perché un `vi.mock` di un modulo `node_modules` bare non è coperto dal reset del setup (le radici sono `services/…`, quindi `gmSession` viene rivalutato: da riprovare, non dato per scontato).

### A rischio, via B (mock di moduli non UI): nessuna contaminazione osservata
Moduli: `utils/characterStorage` (SessionQueue.gameData, ShareLinkImport.requests, PrintSheet), `utils/uuid` (ShareLinkImport.requests, `generateId` fisso a `'id'`, importatori non-UI: pets, characterExport, customBuffLibrary, customItems, gmEncounterLibrary, gmItemLibrary, shareLink, summonedCreatures), `data/effectLibrary` (SessionQueue.gameData, solo `effectNameIt`; ~18 importatori non-UI), `utils/characterRecalculator` (sessionGiftDelivery), `utils/allyOffers` (gmSessionOffers), `utils/sessionGift`/`coinPurse` (SessionQueue.gameData), `utils/rollLabel`/`initiativeSkill` (SessionPanelRecharge), `data` barrel (ShareLinkImport.requests), `data/pf2e-loader` (FeatBrowserSourceAndAll, passa-attraverso).
Sonde con ordine forzato (config in `node_modules/.tmp/order.config.mts`, singleFork, file col mock per primo, poi i test degli importatori non-UI): vedi tabella sotto.

| Sonda | File col mock | Vittime | Esito |
|---|---|---|---|
| P2 | `sessionGiftDelivery` (characterRecalculator) | activeEffects, advancedMulticlassFeats, alchemistFixes, allyEffects, sessionGift, sessionGiftEffect, shareLink | 8/8 file, 261 test verdi |
| P3 | `SessionQueue.gameData` (effectLibrary, characterStorage, coinPurse, sessionGift) | effectPickerFilter, effectChoiceLabels, gmEffectApply, sessionGift, sessionGiftEffect, shareLink, pwaUpdates, allyEffects | 9/9 file, 127 test verdi |
| P4 | `ShareLinkImport.requests` (uuid, characterStorage, shareLink, data) | shareLink, shareLinkShort, customBuffLibrary, gmItemLibrary, summonedCreatures, characterExport | 7/7 file, 124 test verdi |
| P6 | `PrintSheet` (characterStorage) | pwaUpdates, safeStorage, shareLink, useLanguage.saveError | 5/5 file, 93 test verdi |

Esito: nessuna contaminazione osservata via B. Resta un rischio teorico (un importatore non-UI caricato per la prima volta sotto il mock resta legato al mock), non una rottura riprodotta: classificato «a rischio basso, nessun intervento». Non provati: `gmSessionOffers`/`allyOffers` e `FeatBrowserSourceAndAll`/`pf2e-loader` (hanno `vi.resetModules()` in `afterAll`, che azzera la cache e nasconde l'eventuale contaminazione).

## Correzioni (5 file, solo test)
Sostituito `vi.resetModules()` in `beforeAll`/`afterAll` + `await import(...)` con import statico dopo i `vi.mock` (vitest li solleva in cima; il setup M5-2 rivaluta componenti e hook). Nessuna asserzione toccata.
`GMMobileBar`, `GMEncounterDifficulty`, `GMCheatSheet`, `GMMonsterStatBlock`, `OracleModal` (tutti in `src/components/desktop/`).

## Prova
Config di sonda fuori dal repo versionato (`node_modules/.tmp/order.config.mts`: sequencer con ordine forzato da `ORDER`, singleFork). File corretti (5) + vittime (6: `GMMonsterStatBlockRecharge`, `GMMonsterStatBlockRechargePending`, `ArmorOptionsModal`, `ClassModalsCr13Texts`, `CombatantConditions`, `RollOutcome`, tutti con il vero `useLanguage`/`GMMonsterStatBlock`), singleFork:
- shuffle semi 1, 42, 1234: 11/11 file, 144/144 test verdi in ognuno;
- ordine forzato vittime → corretti: 11/11 file, 144/144 verdi.
Nessuna asserzione tolta (il diff dei 5 file rimuove solo `beforeAll`/`afterAll`/`vi.resetModules()` e i `let X: typeof import(...)`, sostituiti da import statici).
Verifiche: `npx tsc -b` 0 errori; `npx eslint` sui 5 file 0 problemi.

## Candidato strumento (non implementato)
Controllo nello stile di `src/utils/storageWritesScan.test.ts`: scansiona i `*.test.ts(x)` e vieta (1) `vi.resetModules()` in un file che ha anche `vi.mock(` di un modulo `hooks|contexts|components|services` (alternativa: import statico), con elenco di eccezioni ammesse (`KNOWN_RESET_FILES`) che si restringe fino a zero; (2) `vi.mock` di un modulo `src/utils|src/data` che abbia importatori non-UI, fuori da un elenco di file ammessi (utile solo se una sonda futura mostra contaminazione). La regola (1) cattura da sola i 25 file rimasti ed è meccanizzabile con regex.
