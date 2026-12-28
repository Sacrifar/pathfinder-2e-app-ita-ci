# M3: causa dei timeout di caricamento vitest e «X is not a function» (fase Affidabilità)

## Esito
Analisi fatta, nessun codice cambiato. Base: `lavoro/affidabilita` (9544ab846).

- (a) `featPlanCache.recalc` «cleanDescriptionForDisplay is not a function»: NON è un file di test né un ciclo di import. È la cascata di un timeout di `fetch` del processo principale vite-node: dopo il timeout il worker conserva `pf2e-loader`/`classSpecializations` a metà e i file successivi (vittime diverse a ogni corsa) trovano export mancanti. Non c'è un file da correggere.
- (b) I timeout sono legati ai file con `vi.resetModules()`: provato con un esperimento causale (sotto).

## Prove

### (a) niente ciclo di import, niente mock che manca di export
- Grafo statico degli import (script nello scratchpad, BFS): nessun percorso da `pf2e-loader.ts` a `classSpecializations.ts`. `classSpecializations.ts:9` importa `cleanDescriptionForDisplay` da `pf2e-loader` e lo chiama a livello di modulo (riga 182 via 596); il loader non importa nulla che torni lì.
- Prova diretta, `vi.resetModules()` + import di `pf2e-loader`, di `classFeatureChoices`, di `classSpecializations` come primo modulo: nessun errore, in qualsiasi ordine.
- Gli unici `vi.mock` su `pf2e-loader` sono `FeatBrowserSourceAndAll.test.tsx:24` e `prereqValidatorWarmup.test.ts:7`, entrambi con `importOriginal` e spread: non tolgono export. `featPlanCache.recalc` + questi due + `useLanguage.saveError` nello stesso processo (`--poolOptions.forks.singleFork`, anche con `--sequence.shuffle.files` seed 1-3): verdi.
- Corse complete pulite (macchina senza altro carico): `base` 2 file in timeout (spellSources, gmSession) + useLanguage.saveError; `run2` solo useLanguage.saveError; `run3` zero rossi. `featPlanCache.recalc` sempre verde.
- Sotto carico (due `vitest run` completi in parallelo, simula le altre sessioni): l'errore compare su file DIVERSI e senza relazione: `pf2e-loader.stripHtml.test.ts` («stripHtml is not a function», 11 test), `seguiti3ItalianResidue` («getClasses is not a function»), più 7-36 file con `Timeout calling "fetch" ... bloodline-aesir.json / allyBuffCatalog.ts / classSpecializations.ts`. Stesso quadro già descritto nel commento di `vitest.config.ts`.

### (b) esperimento causale
Stesso carico (due suite parallele), con e senza i 68 file che contengono `resetModules` (`git grep -l resetModules -- src`; config temporanea con `exclude`, poi rimossa):

| Corsa (2 suite in parallelo) | File in timeout/«is not a function» |
|---|---|
| con i file RM (load1) | 10 |
| con i file RM (load2) | 18 |
| con i file RM + sonda (p2) | 36 |
| SENZA file RM (norm1) | 0 (1 file rosso per altro motivo, vedi sotto) |
| SENZA file RM (norm2) | 0 |

Sonda per pid (setup temporaneo, `rss` a fine file): delta RSS medio per file nel worker **+125 MB con RM (n=64) contro −8 MB senza (n=663)**; 23 file RM aggiungono >+100 MB anche dopo M2.
I file vittima NON sono quasi mai file RM (3 su 35 nella corsa peggiore, 4 su 18 in load2): i file RM generano il carico (reimportano il dataset: migliaia di `fetch` verso il processo principale), le vittime sono gli altri file che nello stesso istante stanno caricando. Le vittime tardive della corsa base coincidono con raffiche di 3-4 file RM avviati nello stesso secondo (corsa `base`: spellSources a 121 s con 3 RM a 121 s; `load1`: vittime a 84 s e 127 s con RM a 83-88 s e 127-129 s). Le vittime a t=0 sono il cold start dei 6 fork, comune a tutte le corse.
I 7 file indicati da Coord-A (gmSession, encumbrance, featAvailability, spellSources, spellStats, weaponOwnRules, wizardThesisTools): solo `gmSession.test.ts` contiene `resetModules`; gli altri 6 sono vittime.

### File RM rimasti e più costosi (corsa p2, dopo M2; delta RSS nel worker, MB)
FeatBrowserUnmetPrereq 1271, CustomItemModal 1038, GMMonsterStatBlockRecharge 995, customHeritagePicker 875, ActiveConditions 580, prereqValidatorWarmup 514, FeatBrowserSortIt 479, SituationalEffectsPanel.myOffers 455, SituationalEffectsPanel.sessionCharacter 450, AllyTempHpRenewButton 409, CombatantStatsEditor 401, MobileCharacterSheet 378, EnchantingShotReminder 349, SituationalBattleForm 337 (ha ancora il reset in un commento, ma delta alto: ricontrollare), gmSessionRemoved 334, GMMonsterStatBlockRechargePending 332, data/i18n/index 260, CombatantStatsEditorFocus 255, gmSessionCoinGifts 247, GearPanelGrantedWeapon 231, SituationalEffectsPanel.allyBadge 214, useAllyEffectsReconcile.hook 140, firebaseSync.twoDevices 133. (Misura grezza, una sola corsa sotto carico: serve per ordinare, non come valore.)

## Proposta per il lotto M3 (file e tecnica)
1. Primi 8-10 della lista sopra (≥450 MB: FeatBrowserUnmetPrereq, CustomItemModal, GMMonsterStatBlockRecharge, customHeritagePicker, ActiveConditions, prereqValidatorWarmup, FeatBrowserSortIt, SituationalEffectsPanel.myOffers/.sessionCharacter).
2. Tecnica come M2: togliere `vi.resetModules()`; se serve riagganciare un mock, `vi.spyOn` sull'export o `vi.mock` fisso con `importOriginal`; se serve davvero stato fresco di `firebase`/`localStorage`, importare dinamicamente solo il modulo sotto test dopo `vi.doMock`, mai il loader. `prereqValidatorWarmup` e `customHeritagePicker` verificano l'ordine di inizializzazione/mock del loader: candidati a `test:isolated` (ognuno è un processo che carica il dataset: ~15 s in più ciascuno, da pesare).
3. Prova attesa: stesso esperimento di questo report (due suite parallele) con meno vittime a ogni lotto: oggi 10/18/36 file in timeout con i file RM contro 0/0 senza; criterio di accettazione del lotto: ≤5 in due corse parallele consecutive, e delta RSS medio dei RM <+50 MB con la stessa sonda.
4. Prima di cominciare: un file con `vi.mock('react', ...)` (FeatBrowserSourceAndAll) lascia il mock nel registro del worker (con isolate:false vitest non chiama `mocker.reset()`, solo con isolate vero): vedi il punto sotto.

## Trovato per strada (non nel brief)
- Nella corsa senza file RM, `src/hooks/useResetScrollOnChange.test.ts` fallisce con «Invalid hook call» (3 test): senza i `resetModules` degli altri file un `vi.mock('react', ...)` rimasto nel registro (probabile `FeatBrowserSourceAndAll.test.tsx:36`) o un doppio React gli arriva nello stesso worker. Nella suite vera passa solo perché i reset di altri file lo ripuliscono: ordine-dipendente, da sistemare prima o insieme al lotto M3 (togliendo altri reset potrebbe comparire nella suite vera). Non verificato quale file sia il responsabile.
- `src/hooks/useLanguage.saveError.test.ts` (riserva-01) rosso in 3 corse su 5: non toccato.
- Con isolate:false `executor.mocker.reset()` e il reset del registro moduli si fanno solo con `isolate` vero (`vitest/dist/chunks/runBaseTests…:119-122`): ogni `vi.mock` di un file resta attivo per i file successivi dello stesso worker (se il modulo non è ancora in cache).

## Comandi eseguiti
- `git merge lavoro/affidabilita`, `npm install`, `npm run generate:pf2e-data`: ok.
- `npx vitest run src/utils/featPlanCache.recalc.test.ts`: verde da solo (6 test).
- singleFork con FeatBrowserSourceAndAll + prereqValidatorWarmup + featPlanCache.recalc + useLanguage.saveError: 4 file verdi; con shuffle seed 1-3 (useLanguage.saveError + featPlanCache.recalc): verdi.
- Suite principale completa: base (2 timeout + useLanguage.saveError), run2 (solo useLanguage.saveError, 4 test), run3 (0 rossi); `test:isolated` 4 file / 59 test verdi.
- Esperimento con carico: load1/load2/p2 (con RM, 10/18/36 vittime), norm1/norm2 (senza RM, 0 timeout).

## NON verificato
- Il meccanismo interno esatto per cui un timeout lascia export mancanti (letto solo il codice di vitest/vite: gli export di `function` sono hoistati, quindi la spiegazione «modulo a metà» è la più probabile ma non provata a livello di vite-node).
- Dove stiano ora i delta RSS dopo la rimozione: una sola corsa con sonda.
- Nessuna correzione applicata: «suite prima/dopo» coincidono (nessun file cambiato).
