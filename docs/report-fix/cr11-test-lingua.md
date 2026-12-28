# CR11: test che mockano `hooks/useLanguage` con `isolate: false`

Branch: `claude/trusting-bun-519380` (worktree dedicato, base `lavoro/correzioni-rapide`). Solo test: nessun codice di produzione, nessun `vitest.config.ts`.

## Metodo di classificazione (sonda deterministica)

Il metodo di CR9 (file sonda + `--sequence.shuffle.files`) dipende dall'ordine. Per averlo deterministico ho usato un `setupFiles` temporaneo (config vitest in scratchpad che estende `vitest.config.ts`, setup file `src/zzprobe-setup.ts`, poi cancellati) che, PRIMA di ogni file di test, importa `DetailModal` e il modulo sotto test: è il caso peggiore reale (un file precedente nello stesso worker ha già caricato quei moduli col `useLanguage`/`react` reali). Validato sul vecchio `LevelSidebar.test.tsx` (7 test su 9 rossi, gli stessi di CR9).

Un test è **fragile** se, con quel precarico, il `vi.mock` non raggiunge un modulo che usa `useLanguage` («useLanguage must be used within a LanguageProvider»).

## Esito per file

Esclusi dal brief (CR9): LevelSidebar, NecromancerModal, PlanChoiceSummary, InventorInvestigatorModals.

| File | Fragile? | Convertito | Come |
|---|---|---|---|
| common/FreeDiceRoller | no (verde con la sonda) | non serve | già `vi.resetModules()` + import dinamico dopo i mock |
| common/SessionRemovedNotice | no | non serve | idem |
| desktop/FeatBrowserEscapeAndLimits | no | non serve | idem |
| desktop/FeatBrowserSortIt | no | non serve | idem |
| desktop/FeatBrowserSourceAndAll | no | non serve | idem |
| desktop/FeatBrowserUnmetPrereq | no | non serve | idem |
| desktop/OracleModal | no | non serve | idem |
| common/EnchantingShotReminder, desktop/ActiveConditions, CraftingPanel, CustomPetEditorLabels, EffectLibraryUi, LanguagePickerModal, SituationalBattleForm, SituationalOnlyIfText, WeaponsPanelShieldBash, pages/BrowsePage | no (nessun `vi.mock` di `useLanguage`: provider reale o import dinamico) | non serve | il grep `hooks/useLanguage'` li trovava solo per l'import del provider |
| desktop/ArmorOptionsModal | sì (4/4 rossi) | sì | provider reale + `localStorage` stubbato; le aspettative sulle chiavi (`weapons.material`…) ora confrontano col testo `en[...]` (`currency.gp` in minuscolo, come fa `getCurrencyUnits`) |
| desktop/RestModal | sì (3/3) | sì | provider reale, `en['rest.medicineRequired']` |
| desktop/WeaponOptionsModalModes | sì (2/2) | sì | provider reale in italiano, `italian['gear.itemChoices']` |
| desktop/EquipmentOptions | sì (4/4) | sì | provider reale in italiano (wrapper locale di `renderToStaticMarkup`) |
| desktop/WeaponShieldSavedMaterial | sì (2/3) | sì | provider reale + `vi.resetModules()` e import dinamico dei modali, perché il file mocka anche `react` (stesso problema di cache) |
| desktop/PlanChoiceModal | sì (11/11) | sì | provider reale, lingua da `localStorage` stubbato (`context.language`) |
| desktop/FeatsPanel.choices | sì (2/3) | sì | provider reale |
| desktop/FeatBrowserAdditionalFeats | sì (5/5) | sì | provider reale (wrapper locale) |
| desktop/FeatBrowserDedicationFollowUp | sì (15/18) | sì | idem |
| desktop/FeatBrowserSlotLevel | sì (2/2) | sì | idem |
| desktop/CustomItemModal | sì (2/2) | sì | provider reale + `vi.resetModules()` + import dinamici (mocka anche `react`, e il dataset/traduzioni vanno caricati sulla stessa istanza dei moduli) |
| desktop/CustomPackModal | sì (3/7) | sì | provider reale (wrapper locale; `localStorage` già stubbato) |
| desktop/CustomSpellEditor | sì (1/2) | sì | provider reale, `pf2e-language='it'` nello store stubbato |
| mobile/MobileCharacterSheet | sì (20/21) | sì | provider reale + `vi.resetModules()` + import dinamici (mocka anche `react` e `useDiceRoller`) |

Nessuna aspettativa è stata rilassata: dove il mock restituiva la chiave, ora si confronta il testo del dizionario; negli altri la lingua e `t` reali producono gli stessi valori del vecchio mock.

Dopo il merge di `lavoro/correzioni-rapide` (che porta CR9) in tutto `src` restano `vi.mock('hooks/useLanguage')` solo nei 7 file già robusti (FreeDiceRoller, SessionRemovedNotice, FeatBrowserEscapeAndLimits/SortIt/SourceAndAll/UnmetPrereq, OracleModal), tutti con `resetModules` + import dinamico.

Nessun helper condiviso nuovo: ogni file usa 2-3 righe (stub di `localStorage` + `LanguageProvider`), come `LanguagePickerModal.test.tsx` e i file di CR9.

## Prove

- Sonda deterministica (precarico di `DetailModal` + modulo sotto test): i 14 file convertiti passano tutti (prima: 1-20 test rossi per file, vedi colonna «Fragile?»). `MobileCharacterSheet` ha richiesto anche il mock di `services/firebase` (il secondo caricamento dopo `resetModules` rilanciava `initializeFirestore`).
- 4 seed (`--pool=forks --poolOptions.forks.singleFork --sequence.shuffle.files --sequence.seed=1..4`) su 35 file (i 14 convertiti, i 7 già robusti, i 4 di CR9, gli 10 con provider reale): 224 test verdi a ogni seed.
- `npx tsc -b` pulito; `npx eslint` sui 14 file pulito.
- Suite completa `npx vitest run` (stato integrato con `lavoro/correzioni-rapide`): 560 file, 7979 test verdi, 4 skipped (preesistenti).

## Non verificato / seguiti

- La sonda non copre un'ipotetica fragilità di altri moduli mockati (`vi.mock` di servizi, `useBackToClose`, `OptionalModifierTicks`): fuori dal brief; il rischio è lo stesso (mock non raggiunge moduli in cache) ma non ha dato rossi.
- Possibile controllo automatico del pattern (grep in `check:delegato` per `vi.mock(.*hooks/useLanguage` senza `resetModules` nello stesso file): non fatto.

## Da ricontrollare nel browser

Nulla: solo test.
