# Choice-modal audit

Branch: `feat/readonly-details-assurance`. Reference: `e5e380f4`. No commit, push, checkout, reset, stash or deployment performed.

## Behavior and rule review

One child slot per permanent choice, including unanswered choices, free/granted feats, repeated feat copies and future-level choices. Both sheets use the same generated rows and picker. Parent feat/origin browsers select immediately. Updates replace the targeted entry immutably and recalculate.

The full bundled descriptions were read for the bespoke conversions and the multi-option cases below; source JSON was not edited. Existing parsed ChoiceSets continue to supply the remaining generic feat choices.

- Natural Skill: two skills; Skill Mastery: two skill increases plus a feat; Fighting Horn and Samsaran Weapon Memory: two selections; Dualborn: two elements.
- Celestial Magic, Fiendish Magic and Methodical Magic: two spells each. Methodical Magic has only one Foundry ChoiceSet; its registry now supplies the two options stated in the description.
- Versatile Mutation: one energy choice for the first acquisition, two for the second, using separate indexed keys even though Foundry repeats a flag.
- Esoterica: one skill and two cantrips; Ghost: bound site plus unfinished business; Exemplar: three initial ikons and Additional Ikon.
- Kinetic Gate: mode, one/two elements, two individual impulses. Threshold: Fork/Expand, then element/junction and impulse in distinct slots. Changing a threshold preserves ordinary class feats at that level.
- Deep Lore, class training, languages, ABP and granted feat choices retain their existing storage; the plan presents individual picks.

## Every desktop modal

| Component | Conversion or reason retained |
| --- | --- |
| `AbilityBoostModal.tsx` | Primary ability-boost plan picker; no selected feat grants a nested choice here. |
| `AlchemistModal.tsx` | Resource, daily-item management and read-only feature displays; no nested permanent build picker. |
| `AnimistModal.tsx` | Animistic practice: one slot; Eternal Guide: one settlement slot. Daily apparitions, primary apparition, Spirit Familiar and Relinquish Control remain session/daily controls. |
| `ArmorOptionsModal.tsx` | Equipment customization/purchase. |
| `BackgroundBoostModal.tsx` | Primary background-boost picker; no nested feat/feature selection. |
| `BarbarianModal.tsx` | Read-only class/feat information; no permanent selection control. |
| `BeastLordModal.tsx` | One united-companion text slot, preserving legacy prefixed choices. |
| `ChampionModal.tsx` | One devotion-spell slot, restricted by the deity font. |
| `CharacterChoiceModal.tsx` | Opened from plan slots. Languages and ABP picks each get separate rows; origin ChoiceSets move to the shared one-field picker. ChoiceRow in class detail modals is read-only. |
| `ClericModal.tsx` | Divine Font is one slot when the deity offers both fonts. Every Domain Initiate copy gets its own domain child slot. |
| `CommanderModal.tsx` | Daily tactic preparation; permanent tactics use the existing primary plan picker. |
| `DeepLoreModal.tsx` | Read-only summary; one spell slot per rank, with future-rank choices retained. Replacing a spell removes the old granted repertoire entry. |
| `DetailModal.tsx` | Shared detail/picker container; no independent build choice. |
| `DragonDiscipleModal.tsx` | One dragon-type slot; legacy type prefixes and damage-only selections remain readable. Updates synchronize the damage choice. |
| `DruidModal.tsx` | Order/feat information remains read-only. Its shared ClassCompanionPanel now delegates companion type and Incredible Companion to plan slots. |
| `EsotericPolymathModal.tsx` | Daily spell preparation and Learn a Spell/book management, explicitly repeatable during play; retained here. |
| `ExemplarModal.tsx` | Three separate initial ikon slots and a fourth for Additional Ikon; moving the divine spark stays in the runtime modal. |
| `FeatInnateSpellModal.tsx` | Superseded in the sheet by one slot per registered spell and one per optional tradition; the sheet no longer mounts this nested modal. |
| `FighterModal.tsx` | Shared ChoiceRow is read-only. Weapon-group choices remain separate plan slots; stance activation stays in the modal. |
| `GhostModal.tsx` | Two distinct text slots: bound site and unfinished business. |
| `GuardianModal.tsx` | Targets, Bodyguard charge, stances and resource tracking are runtime operations. |
| `GunslingerArchetypeModal.tsx` | Way choice moves to the dedication child slot; conditional skill grants use their own slots. |
| `GunslingerModal.tsx` | Read-only way, deed and feat information. |
| `HeritageFeatModal.tsx` | Wrapper unchanged; shared FeatBrowser now selects the parent feat immediately. Its choices appear as child slots. |
| `HeritageSpellModal.tsx` | Superseded in the sheet by the heritage spell/tradition child slot; no automatic second modal after selecting heritage. |
| `IntBonusSkillModal.tsx` | Primary per-level INT bonus-skill picker; no nested secondary selection. |
| `InventorModal.tsx` | Read-only innovation and feat information. |
| `InvestigatorModal.tsx` | Esoterica has three slots: skill, divine cantrip, occult cantrip. |
| `KineticistModal.tsx` | Already read-only. Gate mode, element, impulse and threshold choices are now supplied by the shared plan registry. |
| `LevelUpBoostModal.tsx` | Primary per-level ability-boost picker. |
| `MagusModal.tsx` | Hybrid Study is selected from the existing specialization plan slot; the detail catalogue is read-only. Cascade remains a runtime toggle. |
| `MonkModal.tsx` | Shared ChoiceRow is read-only; Path to Perfection stays in its existing per-level plan slots. Stances stay operational. |
| `NecromancerModal.tsx` | Two independent subclass slots; one additional fascination slot per Widespread Fascination copy. Thrall controls stay operational. |
| `OracleModal.tsx` | Read-only mystery/feat information plus curse/focus resource controls. |
| `PlanChoiceModal.tsx` | New shared single-slot editor, used by both desktop and mobile plan callbacks. |
| `PsychicArchetypeModal.tsx` | Dedication mind and standard psi cantrip have separate slots, plus any skill replacement slot. Focus controls stay operational. |
| `PsychicModal.tsx` | Shared subconscious-mind ChoiceRow is read-only; its existing plan slot remains the editor. Unleash Psyche remains operational. |
| `RangerModal.tsx` | Class/feat information remains read-only. Its shared ClassCompanionPanel now delegates companion type and Incredible Companion to plan slots. |
| `RestModal.tsx` | Healing, spell/focus recovery and daily preparation. |
| `RogueModal.tsx` | Read-only racket/feat information. |
| `RunesmithModal.tsx` | Runic Tattoo moves to one child slot, including removal. Learning runes, etching, diacritics and invoking remain repertoire/daily/runtime operations. |
| `ShieldOptionsModal.tsx` | Equipment customization/purchase. |
| `SkillActionsModal.tsx` | Descriptions, rolls and runtime options; no permanent build choice. |
| `SkillIncreaseModal.tsx` | Primary one-skill increase picker. |
| `SkillOverlapBonusModal.tsx` | Superseded in the sheet by the background/class-overlap bonus-skill slot. |
| `SkillTrainingModal.tsx` | The class skill is read-only here. The plan now has one row per initial free skill-training pick, retaining the same manualSkillTraining storage. |
| `SorcererModal.tsx` | Draconic exemplar / genie type is one child slot under the bloodline. |
| `SummonerModal.tsx` | Read-only eidolon/feat information. |
| `SwashbucklerArchetypeModal.tsx` | Style and associated skill move to separate dedication slots; panache controls stay operational. |
| `SwashbucklerModal.tsx` | Read-only style/feat information plus runtime panache controls. |
| `ThaumaturgeArchetypeModal.tsx` | Implement and trained skill move to separate dedication slots; esoterica resource controls stay operational. |
| `ThaumaturgeModal.tsx` | Read-only implement/vulnerability/feat information. |
| `WeaponOptionsModal.tsx` | Equipment customization/purchase. |
| `WerecreatureArchetypeModal.tsx` | Werecreature type moves to its dedication slot; Change Shape stays operational. |
| `WitchModal.tsx` | One first-hex slot. Patron/lesson selections continue through their plan slots and feat child choices. |
| `WizardModal.tsx` | Separate school and thesis slots preserve both choices. The school catalogue is read-only. |
| `ZodiacSignModal.tsx` | Legacy unused wrapper retained; Zodiac Bound now exposes a background sign slot, preserving backgroundChoice. |

## Other selection surfaces

| Surface | Behavior |
| --- | --- |
| `FeatBrowser` | No embedded choice controls or completion gate; selects the feat immediately. |
| `HeritageBrowser`, `BackgroundBrowser` | Select the origin immediately; skill, Lore, innate spell, sign and static ChoiceSets have plan child slots. |
| `ClassSpecializationBrowser` | No longer mounted or exported by the sheet. Every specialization now uses an individual shared plan child slot; Wizard, Animist, Necromancer and Kineticist retain their dedicated multi-part slots. |
| `KineticistImpulseBrowser`, `KineticistJunctionBrowser` | Legacy definitions remain unused; sheet mounts, selection routes, handlers and barrel/lazy exports were removed. Each impulse, element and junction uses its own plan slot. |
| `ClassCompanionPanel` | Type and Incredible Companion are plan choices; HP and combat controls remain in the panel. |
| `AncestryBrowser`, `ClassBrowser`, `TacticBrowser` | Primary selections, with no nested feat sub-options; retained. |
| `MobileCharacterSheet`, `LevelSidebar`, `levelSections` | Same child rows/callbacks. Removes the mobile-only Assurance picker and old aggregate saved/pending feat-choice rows. |

## Migration

`migrateFeatPlanChoices()` runs at recalculation on loading/import and editing. It preserves legacy positional arrays, raw-id and bare-flag maps, extra unknown values and future-level entries. It restores indexed choices without merging repeated flags, imports stored archetype selections, preserves Wizard thesis/Animist practice, and migrates the old Methodical Magic spell to its first slot. Existing field and prefixed-string storage remains readable. Repeated same-level parents receive stable child-grant ownership when edited so replacing one does not erase another parent's grant.

## Files changed by this task

- `src/components/desktop/AnimistModal.tsx`
- `src/components/desktop/BackgroundBrowser.tsx`
- `src/components/desktop/BeastLordModal.tsx`
- `src/components/desktop/ChampionModal.tsx`
- `src/components/desktop/CharacterChoiceModal.tsx`
- `src/components/desktop/ClassCompanionPanel.tsx`
- `src/components/desktop/ClericModal.tsx`
- `src/components/desktop/DeepLoreModal.tsx`
- `src/components/desktop/DesktopCharacterLayout.tsx`
- `src/components/desktop/DragonDiscipleModal.tsx`
- `src/components/desktop/ExemplarModal.tsx`
- `src/components/desktop/FeatBrowser.tsx`
- `src/components/desktop/GhostModal.tsx`
- `src/components/desktop/GunslingerArchetypeModal.tsx`
- `src/components/desktop/HeritageBrowser.tsx`
- `src/components/desktop/InvestigatorModal.tsx`
- `src/components/desktop/LevelSidebar.tsx`
- `src/components/desktop/MagusModal.tsx`
- `src/components/desktop/NecromancerModal.tsx`
- `src/components/desktop/PlanChoiceModal.tsx`
- `src/components/desktop/PlanChoiceSummary.tsx`
- `src/components/desktop/PsychicArchetypeModal.tsx`
- `src/components/desktop/RunesmithModal.tsx`
- `src/components/desktop/SkillTrainingModal.tsx`
- `src/components/desktop/SorcererModal.tsx`
- `src/components/desktop/SwashbucklerArchetypeModal.tsx`
- `src/components/desktop/ThaumaturgeArchetypeModal.tsx`
- `src/components/desktop/WerecreatureArchetypeModal.tsx`
- `src/components/desktop/WitchModal.tsx`
- `src/components/desktop/WizardModal.tsx`
- `src/components/desktop/levelSections.ts`
- `src/components/mobile/MobileCharacterSheet.tsx`
- `src/data/innateSpellSourcesAncestry.ts`
- `src/i18n/en.ts`
- `src/i18n/it.ts`
- `src/pages/CharacterSheetPage.tsx`
- `src/types/character.ts`
- `src/utils/beastLord.ts`
- `src/utils/characterRecalculator.ts`
- `src/utils/deepLore.ts`
- `src/utils/dragonDisciple.ts`
- `src/utils/featChoiceMigration.ts`
- `src/utils/featChoiceParsing.ts`
- `src/utils/featPlanChoices.ts`
- `src/utils/featSelection.ts`
- `src/utils/featurePlanChoices.ts`
- `src/utils/ghostArchetype.ts`
- `src/utils/kineticistPlanChoices.ts`
- `src/utils/planChoiceTypes.ts`
- `src/utils/planChoices.test.ts`
- `docs/CHOICE-MODALS-AUDIT.md`

Pre-existing changes preserved: `MainMenu.tsx`, `SurvivalHeader.tsx`, `desktop.css`, `mobile-character-sheet.css`, `skill-increase.css`, `actionIcons.tsx`, `characterExport.test.ts`, `types/character.test.ts`. Existing edits in `CharacterSheetPage.tsx`, `types/character.ts`, `i18n/en.ts` and `i18n/it.ts` were retained while extending those files.

## Validation

- Targeted regression batch: 10 files, 119 tests passed. Final `planChoices.test.ts` rerun: 29/29 passed, including the subsequent Eternal Guide and manual-training isolation cases. The final per-file results cover 121 passing tests across 10 files.
- Regression files: `planChoices.test.ts`, `featSelection.test.ts`, `featChoiceParsing.test.ts`, `mobileSheetUpdates.test.ts`, `heritageFeatPick.test.ts`, `characterSelections.test.ts`, `characterChoices.recalc.test.ts`, `animalCompanion.test.ts`, `originGrants.test.ts`, `data/innateSpellSourcesAncestry.test.ts`.
- `MobileCharacterSheet.test.tsx`: blocked before collecting tests by `EPERM` resolving `src/hooks/useLanguage.tsx`.
- `npx tsc -b` (invoked through `npx.cmd` because PowerShell blocks unsigned `.ps1` launchers): blocked with TS6053 for that same existing, unreadable hook. It was not modified. Additional compiler-API diagnostics also encounter the missing-hook cascade; this is not a successful project type check.
- `git diff --check`: passed.
- Browser, phone, end-to-end interaction/layout, and dev-console validation: not verified. No full-suite run or production build.

Final passing test commands:

```powershell
npm.cmd test -- --run src/utils/planChoices.test.ts src/utils/featSelection.test.ts src/utils/featChoiceParsing.test.ts src/utils/mobileSheetUpdates.test.ts src/utils/heritageFeatPick.test.ts src/utils/characterSelections.test.ts src/utils/characterChoices.recalc.test.ts src/utils/animalCompanion.test.ts src/data/innateSpellSourcesAncestry.test.ts src/utils/originGrants.test.ts --silent
npm.cmd test -- --run src/utils/planChoices.test.ts --silent
```

The first command passed all 119 tests then present. The second passed all 29 tests after adding the final two regression cases. Earlier failures in development were corrected before these passing runs. The separate mobile test command failed during module resolution, not in a test assertion.


## Follow-up: specialization routes on desktop and mobile

The earlier registry conversion still left live `CharacterSheetPage` routes to `ClassSpecializationBrowser`, `KineticistImpulseBrowser` and `KineticistJunctionBrowser`, plus an aggregate specialization row in `levelSections`. These routes, handlers, aggregate row and barrel/lazy exports have now been removed. Ordinary specializations also use `getFeaturePlanChoices`, with no dependence on optional display metadata to suppress the old picker. Wizard school/thesis, Animist practice and Necromancer method/fascination continue as independent child slots.

Read the complete bundled descriptions of Kinetic Gate, all four Gate's Threshold features and all six elemental gates. Single Gate exposes one element and two impulses; Dual Gate exposes two distinct elements and two impulses, one per element. The parent mode starts unanswered for a new character. Each threshold exposes its Fork/Expand parent and then exactly two child slots. Expand includes the impulse junction for gates that do not already have it, excludes already acquired junctions, and offers the stated class-feat fallback when no impulse remains available. All labels reuse existing bilingual strings.

Nested insertion now skips only descendants of the targeted parent, keeping specialization subchoices ahead of unrelated class-training siblings. Mobile no longer separates origin rows from their children: level-one rows remain in the same shared plan order as desktop. The existing shared `onOpenPlanChoice` callback opens only the selected slot. The added mobile rendering regression checks parent/child ordering, but could not be collected in this environment.

`migrateKineticistPlanChoices` runs through `migrateFeatPlanChoices` at recalculation/load/import. It infers mode only from saved gates, preserves the existing gate IDs and all feat/choice data, assigns stable ownership to the two initial impulse slots and each threshold impulse, and restores legacy threshold impulses into the corresponding saved threshold. Explicit mode wins. Migration is immutable and idempotent, including future-level choices. Wizard legacy arrays preserve both school and thesis; Animist legacy array/string selections preserve practice. Editing one threshold replaces only its owned impulse/grants; it does not temporarily raise character level or erase ordinary class feats or other thresholds.

Follow-up files: `src/pages/CharacterSheetPage.tsx`, `src/components/desktop/{index.ts,lazyComponents.ts,levelSections.ts}`, `src/components/mobile/{MobileCharacterSheet.tsx,MobileCharacterSheet.test.tsx}`, `src/utils/{featurePlanChoices.ts,kineticistPlanChoices.ts,kineticistPlanMigration.ts,featChoiceMigration.ts,specializationPlan.test.ts}`, and this audit. Prior uncommitted edits were retained.

Validation for this follow-up:

- Targeted batch: **7 files, 72 tests passed**. After the final nested-ordering correction, `specializationPlan.test.ts` + `planChoices.test.ts` passed **44/44** (15 specialization regressions). Together these results cover **73 passing tests across 7 files**.
- `npm.cmd test -- --run src/utils/specializationPlan.test.ts src/utils/planChoices.test.ts src/utils/featSelection.test.ts src/utils/characterSelections.test.ts src/utils/characterChoices.recalc.test.ts src/utils/mobileSheetUpdates.test.ts src/utils/necromancerThralls.test.ts --silent`.
- Final affected-file rerun: `npm.cmd test -- --run src/utils/specializationPlan.test.ts src/utils/planChoices.test.ts --silent`. Earlier relevant runs: 37/37 and 62/62 passed.
- `npm.cmd test -- --run src/components/mobile/MobileCharacterSheet.test.tsx --silent`: blocked before test collection by `EPERM` resolving the existing `src/hooks/useLanguage.tsx`.
- `npx.cmd tsc -b`: blocked by TS6053 for that same inaccessible hook; no successful full type check. A supplemental compiler-API pass reported only the three missing-hook imports in follow-up files; the project still has the missing-hook diagnostic cascade.
- `git diff --check`: passed.
- No browser/phone interaction, layout, end-to-end or dev-console validation. No full suite, commit, push, branch change, reset, stash or deployment.
