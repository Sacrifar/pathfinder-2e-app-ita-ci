# Analisi memoria della suite vitest (B483)

Data 2026-11-17, base `origin/lavoro/affidabilita` (071e8442c). Solo misure, nessun test o config del repo toccato (sonda e config temporanea locali, rimosse, non committate).

## Metodo
- Macchina locale: 12 core, 32 GB. `maxForks = min(6, core-1) = 6`.
- Una corsa completa della suite principale: `NODE_OPTIONS=--expose-gc vitest run --logHeapUsage` (l'heap per file è letto dopo un gc forzato) + una sonda temporanea (setup aggiuntivo con `afterAll` che scrive `process.memoryUsage()` per pid e per file). Elaborazione con uno script nello scratchpad, join con `git grep -l resetModules`.
- Delta di un file = heap (post-gc) a fine file meno heap a fine del file precedente nello stesso worker. Il primo file di ogni worker non ha delta.
- Esito della corsa: 763 file verdi, 2 rossi solo in caricamento (`gmSession.test.ts` «Hook timed out in 20000ms», `planChoices.test.ts` «Timeout calling "fetch" … clarity-of-focus.json»), 0 test falliti, 266 s. Stesso sintomo visto in CI e nella suite locale precedente.

## Numeri chiave
| Worker (pid) | file | picco heap (MB) | picco RSS (MB) | file con resetModules |
|---|---|---|---|---|
| 34960 | 62 | **3883** | 3005 | 5 |
| 40780 | 146 | 2994 | 2991 | 13 |
| 41348 | 141 | 2814 | 2679 | 12 |
| 39992 | 189 | 2801 | 2808 | 11 |
| 37792 | 143 | 2721 | 2669 | 13 |
| 2020 | 83 | 2709 | 2735 | 13 |

- Il picco misurato è 2,7-3,9 GB per worker (non 6 GB): i 6 GB di B483 sono la CI con soglia a 6144 MB, non questa macchina.
- Nessuna crescita monotona: l'heap post-gc a dente di sega (≈1,6-3,0 GB nel worker 40780, dentro un file è molto più alto). La base con il dataset caricato è ≈1,2-1,8 GB; sopra, i file con `resetModules()` aggiungono 300-700 MB ciascuno, poi il gc li libera in parte.
- Delta medio per file: **con `resetModules` +91 MB (n=65), senza +1 MB (n=693)**. Somma dei delta positivi+negativi netti: RM +5897 MB, non-RM +959 MB. Tra i 20 file peggiori 11 usano `resetModules`, tra i 25 peggiori 15.
- Un'eccezione molto più grande di tutte: `foundryCreatureToGMMonster.test.ts` (+2490 MB, nessun resetModules) importa `data/creatureIndex` e carica le creature (6121 npc, shard `creatures`): porta il worker a 3,8 GB e lo tiene a 3,1-3,4 GB per i file successivi (worker 34960: oscilla fra ≈1,3 e ≈3,4 GB). È il worker col picco peggiore.

## I 20 file peggiori per heap aggiunto
| # | File | Heap dopo (MB) | Delta (MB) | resetModules |
|---|---|---|---|---|
| 1 | `src/utils/foundryCreatureToGMMonster.test.ts` | 3830 | +2490 | no |
| 2 | `src/components/desktop/BattleFormTab.test.tsx` | 1796 | +685 | sì |
| 3 | `src/utils/importCycles.test.ts` | 2160 | +604 | no |
| 4 | `src/components/desktop/FeatBrowserSlotLevel.test.tsx` | 2745 | +542 | no |
| 5 | `src/utils/kineticistDedicationElements.test.ts` | 2548 | +526 | no |
| 6 | `src/utils/optionalRollLabelIt.test.ts` | 2967 | +501 | no |
| 7 | `src/components/desktop/GearPanelGranted.test.tsx` | 2147 | +482 | sì |
| 8 | `src/components/desktop/SituationalBattleForm.test.tsx` | 2209 | +480 | sì |
| 9 | `src/components/desktop/EffectLibraryUi.test.tsx` | 2140 | +400 | sì |
| 10 | `src/utils/grantedItemsShield.test.ts` | 1648 | +380 | sì |
| 11 | `src/components/desktop/CombatantConditions.test.tsx` | 2176 | +378 | sì |
| 12 | `src/components/desktop/GMSessionManager.memberActions.test.tsx` | 2276 | +365 | sì |
| 13 | `src/components/desktop/SessionPanelRolls.test.tsx` | 2179 | +364 | sì |
| 14 | `src/utils/courageousAnthem.test.ts` | 1989 | +363 | no |
| 15 | `src/components/desktop/PlayerConditionsRow.test.tsx` | 2008 | +356 | sì |
| 16 | `src/components/desktop/WeaponShieldSavedMaterial.test.tsx` | 2173 | +355 | sì |
| 17 | `src/utils/prereqSpecificWeapon.test.ts` | 2098 | +351 | no |
| 18 | `src/utils/dedicationRule.test.ts` | 1734 | +349 | no |
| 19 | `src/utils/attackRollDegree.test.ts` | 1903 | +336 | no |
| 20 | `src/components/desktop/OracleModal.test.tsx` | 2466 | +334 | sì |

Attenzione ai «no» da +330 a +600 (importCycles, FeatBrowserSlotLevel, kineticistDedicationElements, optionalRollLabelIt, courageousAnthem, prereqSpecificWeapon, dedicationRule, attackRollDegree): sono con ogni probabilità il primo file del worker a toccare una cache lazy (feat/spell/class-features) già costruita dal worker precedente, o artefatti di tempistica del gc; non li ho verificati uno per uno (vedi «Non misurato»).

## CI (`.github/workflows/ci.yml`)
- `ubuntu-latest` (immagine ubuntu-26.04), `timeout-minutes: 30`, `NODE_OPTIONS=--max-old-space-size=6144` per tutto il job (ereditato dai fork).
- Test in due processi: `--shard=1/2` poi `--shard=2/2` (383 + 382 file), poi `test:isolated`, poi build. Nessun parametro sui worker: vale la formula di `vitest.config.ts`.
- Il repo è **privato** (`gh repo view`): i runner standard `ubuntu-latest` per repo privati sono 2 vCPU / 7 GB (dato di piattaforma GitHub, non stampato nel log; da confermare). Con 2 vCPU `maxForks = max(1, min(6, 2-1)) = 1`: un solo fork, che in ogni shard esegue ~383 file in sequenza, insieme al processo principale di vite-node che serve i JSON. Se invece fossero 4 vCPU, 3 fork.
- Ultima corsa verde (run 44114289071): shard 1 = 209 s, shard 2 = 285 s (collect 51 s e 110 s). Il fatto che i due shard durino in modo diverso e che il `collect` raddoppi fa pensare a pressione di memoria/gc nel secondo.
- Un heap limit di 6144 MB su 7 GB di RAM totale lascia poco ai due processi (principale + fork) e a Linux: coerente con «Worker exited unexpectedly» (B483) e «The operation was canceled» (job ucciso dal runner per memoria/inattività) se il fork si avvicina a 6 GB.

## Causa più probabile (con le prove)
1. **File con `vi.resetModules()` reimportano il dataset.** Prova: delta medio 91 MB contro 1 MB; 11/20 dei file peggiori; i quattro componenti `BattleFormTab`, `GearPanelGranted`, `SituationalBattleForm`, `EffectLibraryUi` guadagnano 400-685 MB ciascuno. Con `isolate:false` ogni reimport crea una copia dei moduli del dataset (`pf2e-loader`, `data/index`) che resta raggiungibile finché il registry dei moduli non la rilascia; il gc la libera solo in parte (il dente di sega).
2. **Il carico dei creature (shard `creatures`)** in un solo file (`foundryCreatureToGMMonster.test.ts`) sposta un worker da ≈1,3 a ≈3,4-3,8 GB e ve lo lascia.
3. **Fork unico sul runner CI da 2 vCPU** (da confermare): tutta la pressione sta nello stesso worker; i 6 fork locali la distribuiscono, per questo in locale il problema è meno grave (3 GB) e si manifesta solo come timeout di fetch al caricamento dei file.
- Timeout di `fetch` e «is not a function» a cascata (PR #106, suite locale, questa corsa): causa vicina nota nella config (processo vite-node principale saturato dalle richieste di `import.meta.glob` eager); l'allocazione continua di copie del dataset da `resetModules` aumenta gc e carico del principale. Non provato come causa unica.

## Lotti di correzione proposti (per guadagno/costo)
**Lotto M1 — creature fuori dal worker comune (basso costo, alto guadagno puntuale).**
Spostare `foundryCreatureToGMMonster.test.ts` (e gli altri file che chiamano `loadCreature`/`getCreatureIndex` su tutto l'indice) nella lista `exclude` di `vitest.config.ts` + script `test:isolated`, oppure limitare il test a poche creature con `vi.mock` dell'indice. Prova attesa: picco massimo per worker da ≈3,9 GB a ≈2,9 GB (stesso test misurato con `--logHeapUsage` da solo; poi suite completa: `max gc heap per pid` ≤ 3000 MB). File: `vitest.config.ts`, `package.json` (`test:isolated`), eventualmente `foundryCreatureToGMMonster.test.ts`.

**Lotto M2 — ridurre i `resetModules` più costosi (costo medio, guadagno grande).**
Ordinare i 65 file per delta (tabella sopra) e partire dai 10 peggiori (BattleFormTab, GearPanelGranted, SituationalBattleForm, EffectLibraryUi, grantedItemsShield, CombatantConditions, GMSessionManager.memberActions, SessionPanelRolls, PlayerConditionsRow, WeaponShieldSavedMaterial). Approccio: dove il `resetModules` serve solo a rinfrescare un mock di `firebase`/`localStorage`, sostituire con `vi.doMock` + import dinamico del solo modulo sotto test (non del loader/dataset, che resta in cache) oppure `vi.mock` fissi a livello di file; dove serve davvero stato fresco, spostare il file in `test:isolated`. Prova attesa: delta medio dei file toccati da +350 a <+50 MB (rimisurare con la stessa sonda); somma dei delta RM da 5,9 GB a <2 GB. Rischio maggiore.

**Lotto M3 — CI: sicurezza e osservabilità (costo minimo, guadagno sull'affidabilità).**
Stampare nel job `nproc`, `free -m` e `--logHeapUsage` (o `NODE_OPTIONS=--max-old-space-size=4096` con shard a 3-4 invece di 2) per sapere la risorsa reale; valutare un runner con più memoria o 3-4 shard (`--shard=n/4`) così ogni processo vive meno file. Prova attesa: nessun «Worker exited»/«canceled» in 5 corse consecutive; tempo totale invariato o minore. File: `.github/workflows/ci.yml`.

Ordine consigliato: M3 (misura il runner, una riga) → M1 → M2 a blocchi di 10 file.

## Rischi
- File con `resetModules` dipendono davvero da stato fresco (mock di `firebase`, `localStorage`, `moduleInitOrder`, `i18n/index`, `importCycles`): togliere il reset può far passare test che prima fallivano per stato condiviso, o l'inverso. Per questo `gmItemLibraryCloud`/`gmMonstersCloud` stanno già in `test:isolated`. Ogni modifica va provata sia da sola sia nel gruppo (`npx vitest run a b c …`, cfr. LEZIONI «vi.mock con isolate:false»).
- Spostare file in `test:isolated` aumenta il tempo (ognuno paga ~20 s di caricamento del bundle dati).
- Le soglie `testTimeout`/`hookTimeout` e il tetto fork sono già stati ritoccati più volte: non alzarli ancora come rimedio.

## Non misurato
- Memoria e numero di CPU reali del runner CI (non stampati nei log; dedotto dal tipo di repo, da confermare con `nproc`/`free -m` nel job).
- Il picco reale dentro un file (le misure sono a fine file dopo gc): il momento peggiore può essere maggiore.
- Il perché dei file «no» con +330-600 MB (cache lazy vs gc): servirebbe una corsa con `--poolOptions.forks.singleFork` o un ordine fisso per attribuirli.
- Il rapporto di causa col timeout di `fetch` (solo correlazione).
- Nessuna prova di un fix: l'incarico era solo misura. Una sola corsa (rumore non stimato); i worker assegnano i file in ordine non deterministico, quindi i delta per file cambiano da corsa a corsa.
