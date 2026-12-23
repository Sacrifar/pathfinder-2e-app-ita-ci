import { Icon } from '../common/Icon';
import { getEquippedArmorEntry } from '../../utils/equippedDefense';
import { getEffectiveFeats } from '../../utils/featSlotUsage';
import { PlanChoiceModal } from './PlanChoiceModal';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import React, { useState, useMemo, useRef, useCallback, lazy } from 'react';
// `Suspense` of this file = the one that also stops a missing-chunk error of a lazy modal / browser (old build after a deploy: notice instead of the full-screen error, lotto H9b)
import { ChunkSuspense as Suspense } from '../common/ChunkBoundary';
import { getSaveDegreeAdjustments, describeSaveAdjustment } from '../../utils/saveDegreeUpgrades';
import { buildSaveRollDegree } from '../../utils/saveRollDegree';
import { showSpellsTab } from '../../utils/spellsTabVisibility';
import { TopBar } from './TopBar';
import { usePhoneInterface } from '../mobile-nuova/usePhoneInterface';
import { LevelSidebar } from './LevelSidebar';
import { MainMenu } from './MainMenu';
import { CharacterTabs, TabId } from './CharacterTabs';
import { CombatColumn } from './CombatColumn';
import { SheetInitiativePanel } from './SheetInitiativePanel';
import { SurvivalHeader } from './SurvivalHeader';
import { getFeatModifiers } from '../../utils/activeFeatBonuses';
import { getOracleMagicalHealingPenalty } from '../../utils/oracleCurseEffects';

// Lazy panels shared with SheetTabContent: sheetPanels.tsx
import {
    WeaponsPanel, ImpulsePanel, DefensePanel, GearPanel, ResourcesPanel, SpellsPanel, PetsPanel, BattleFormTab,
    BiographyPanel, CraftingPanel, FeatsPanel, ActionsPanel, TacticsPanel, LoadingFallback,
} from './sheetPanels';
import { SheetTabContent } from './SheetTabContent';
import { useLevelChangeNotice } from '../../hooks/useLevelChangeNotice';
import { useShortColumn } from '../../hooks/useShortColumn';
import {
    applyHpChange, addConditionToCharacter, removeConditionFromCharacter, setConditionValueOnCharacter, addBuffToCharacter,
    setBuffDuration, removeBuffFromCharacter, togglePreparedTacticOnCharacter, addGearToCharacter, buyGearForCharacter,
    addCustomItemToCharacter, addDefenseItemToCharacter,
} from '../../utils/sheetCharacterActions';

// Lazy load panels - caricate solo quando necessarie
const MobileSheet = lazy(() => import('../mobile/MobileSheet'));
const DetailModal = lazy(() => import('./DetailModal').then(m => ({ default: m.DetailModal })));
const ActionDetailContent = lazy(() => import('./DetailModal').then(m => ({ default: m.ActionDetailContent })));
const RestModal = lazy(() => import('./RestModal').then(m => ({ default: m.RestModal })));
const ConditionBrowser = lazy(() => import('./ConditionBrowser').then(m => ({ default: m.ConditionBrowser })));
const BuffBrowser = lazy(() => import('./BuffBrowser').then(m => ({ default: m.BuffBrowser })));
const EquipmentBrowser = lazy(() => import('./EquipmentBrowser').then(m => ({ default: m.EquipmentBrowser })));
const DeityBrowser = lazy(() => import('./DeityBrowser').then(m => ({ default: m.DeityBrowser })));
const CustomPackModal = lazy(() => import('./CustomPackModal').then(m => ({ default: m.CustomPackModal })));
const CustomSlotsModal = lazy(() => import('./CustomSlotsModal').then(m => ({ default: m.CustomSlotsModal })));
const VariantRulesPanel = lazy(() => import('./VariantRulesPanel').then(m => ({ default: m.VariantRulesPanel })));
// const TacticBrowser = lazy(() => import('./TacticBrowser').then(m => ({ default: m.TacticBrowser })));
const SkillActionsModal = lazy(() => import('./SkillActionsModal').then(m => ({ default: m.SkillActionsModal })));

// ActiveConditions e CharacterTabs devono rimanere non-lazy per performance
import { ActiveConditions } from './ActiveConditions';
import { TurnControls } from './TurnControls';
import { ClassModalHost } from './ClassModalHost';
import { RageToggle } from './RageToggle';
import { ArchetypeRageNotice } from './RageTempHpLockNotice';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';
import { getOptionalRollModifiers } from '../../utils/situationalEffects';
import { hasCompanionSource, hasCraftingTab, hasRitualsTab } from '../../utils/sheetTabs';
import { hasBattleFormTab } from '../../utils/battleFormTab';

import { RichTextEditor } from '../common/RichTextEditor';

import type { Deity } from '../../types/deity';
import { LoadedCondition, LoadedGear, LoadedArmor, LoadedShield, getArmor, getFeatById } from '../../data/pf2e-loader';
import { getArmorPenalties } from '../../utils/armorPenalties';
import { getEffectiveArmorPenalties } from '../../utils/inventorArmor';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { Character, Proficiency, Buff, type ActiveEffect } from '../../types';
import { removeLibraryEffect, setActiveEffectRounds } from '../../utils/compositionDuration';
import { setSpiritHp } from '../../utils/spiritEffects';
import { useMutagenAction } from '../../hooks/useMutagenAction';
import { activateDrunkEffect } from '../../utils/mutagenDrink';
import { renewAllyTempHp } from '../../utils/allyEffects';
import { setToughToKillUsed } from '../../utils/guardianToughToKill';
import { ancestries, classes, heritages } from '../../data';
import { getBoostBackground } from '../../utils/backgroundBoosts';
import { calculateConditionPenalties, getEffectiveConditions } from '../../utils/conditionModifiers';
import { type CustomItemFormValues } from '../../utils/customItems';
import { calculateSavingThrow } from '../../utils/pf2e-math';
import { useCharacterMenuActions } from '../../hooks/useCharacterMenuActions';
import { ActionNotice } from '../common/ActionNotice';
import { ShareQrModal } from '../common/ShareQrModal';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { applyCustomBuffDef, appliedCustomBuffIdOfBuff, removeAppliedCustomBuff } from '../../utils/customBuffLibrary';
import type { CustomBuffDef } from '../../types/customPack';
import { getAncestrySizeOptions, getCharacterSize } from '../../utils/recalcMovementSenses';
const CharacterChoiceModal = lazy(() => import('./CharacterChoiceModal').then(m => ({ default: m.CharacterChoiceModal })));
import type { CharacterChoiceKind } from './CharacterChoiceModal';
import { useChoiceSummary } from './CharacterChoiceModal';

import { buildLevelSections, selectInlinePlanChoice } from './levelSections';
import { useWarmPlanCharacter } from '../../hooks/useWarmPlanCharacter';
import { getMaxPreparedTactics, hasTactics } from '../../utils/commanderTactics';
import { hasClassFeatureOf } from '../../utils/classFeatureOf';
import { calculateSkills, getSheetDefenses, getClassDC, getPerceptionMod } from '../../utils/sheetStats';

interface ActionData {
    id: string;
    name: string;
    cost?: '1' | '2' | '3' | 'free' | 'reaction';
    description: string;
    rawDescription?: string;
    traits: string[];
    skill?: string;
}

interface DesktopCharacterLayoutProps {
    mobile?: boolean;
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    onOpenSelection: (type: string, targetLevel?: number, slotIndex?: number) => void;
    onOpenFeatBrowser?: (featId: string, entryLevel?: number, entryIndex?: number) => void;
}

/**
 * Access to impulses: Kineticist class, or an ACTIVE Kineticist Dedication. A Dedication picked in an archetype slot with
 * Free Archetype off is inactive (getActiveFeats), so it gives no Impulses tab.
 */
export function characterHasImpulses(character: Character): boolean {
    // Dual Class: the Kineticist may be the second class
    if (hasClassFeatureOf(character, 'Kineticist')) return true;
    return getEffectiveFeats(character).some(feat => {
        const featName = getFeatById(feat.featId)?.name?.toLowerCase() || '';
        return featName.includes('kineticist dedication');
    });
}

// Memoized: the sheet page re-renders when its selection modals open or close, which must not re-render the whole sheet.
export const DesktopCharacterLayout = React.memo(function DesktopCharacterLayout({
    character,
    onCharacterUpdate,
    onOpenSelection,
    onOpenFeatBrowser,
    mobile = false,
}: DesktopCharacterLayoutProps) {
    const { t, language } = useLanguage();
    const getName = useLocalizedName();
    const choiceSummary = useChoiceSummary();
    const handleMutagenAction = useMutagenAction(character, onCharacterUpdate);
    const [activeTab, setActiveTab] = useState<TabId>('weapons');
    const [columnRef, columnShort, backToTabStart] = useShortColumn();
    const [activeDetailsTab, setActiveDetailsTab] = useState<'biography' | 'notes'>('biography');
    const [menuOpen, setMenuOpen] = useState(false);
    const [planVisible, setPlanVisible] = useState<boolean>(() => {
        try {
            return localStorage.getItem('pf2e-plan-visible') !== 'false';
        } catch {
            return true;
        }
    });
    const togglePlanVisible = () => {
        const next = !planVisible;
        setPlanVisible(next);
        try {
            localStorage.setItem('pf2e-plan-visible', String(next));
        } catch { /* storage unavailable */ }
    };
    const [selectedAction, setSelectedAction] = useState<ActionData | null>(null);
    const [showConditionBrowser, setShowConditionBrowser] = useState(false);
    const [showBuffBrowser, setShowBuffBrowser] = useState(false);
    const [showEquipmentBrowser, setShowEquipmentBrowser] = useState(false);
    const [showRestModal, setShowRestModal] = useState(false);
    const [showClassModal, setShowClassModal] = useState(false);
    const [mobileTabRequest, setMobileTabRequest] = useState<{ tab: 'form'; nonce: number }>();
    const [planChoice, setPlanChoice] = useState<PlanChoice | null>(null);
    // A plan dropdown applies its pick to the sheet's current character (the plan may still show an older one); the callback stays
    // stable so the memoized sidebar is not re-rendered by it
    const latestCharacter = useRef(character);
    latestCharacter.current = character;
    const latestUpdate = useRef(onCharacterUpdate);
    latestUpdate.current = onCharacterUpdate;
    const pickPlanChoice = useCallback((slot: PlanChoice, value: string) => latestUpdate.current(selectInlinePlanChoice(slot, latestCharacter.current, value)), []);
    const [choiceModal, setChoiceModal] = useState<{ kind: CharacterChoiceKind; level?: number; slotIndex?: number } | null>(null);
    const [showVariantRules, setShowVariantRules] = useState(false);
    const [showCustomSlots, setShowCustomSlots] = useState(false);
    const [showCustomPack, setShowCustomPack] = useState(false);
    const [showDeityBrowser, setShowDeityBrowser] = useState(false);
    const [skillActionsModal, setSkillActionsModal] = useState<{ skillName: string; proficiency: Proficiency } | null>(null);
    // NOTE: TacticBrowser is now handled via onOpenSelection mechanism
    // const [showTacticBrowser, setShowTacticBrowser] = useState(false);
    // const [tacticsLevel, setTacticsLevel] = useState(1);

    // Lookup entity names
    const selectedAncestry = ancestries.find(a => a.id === character.ancestryId);
    const selectedClass = classes.find(c => c.id === character.classId);
    const selectedBackground = getBoostBackground(character.backgroundId);
    const selectedHeritage = heritages.find(h => h.id === character.heritageId);
    // Dual Class: the Rage switch belongs to the Barbarian, first or second class
    const hasBarbarian = useMemo(() => hasClassFeatureOf(character, 'Barbarian'), [character]);
    const showTacticsPanel = useMemo(() => hasTactics(character), [character]);
    // Size from ancestry / size choice / heritage and feat CreatureSize rules
    const acOptionalModifiers = useMemo(() => getOptionalRollModifiers(character, 'ac'), [character]);
    const characterSize = useMemo(() => getCharacterSize(character), [character]);
    const ancestrySizeOptions = useMemo(() => getAncestrySizeOptions(character.ancestryId), [character.ancestryId]);
    const selectedSecondaryClass = character.secondaryClassId
        ? classes.find(c => c.id === character.secondaryClassId)
        : null;

    const featNameLookup = (id: string) => {
        const f = getFeatById(id);
        return f?.name;
    };

    const ancestryName = selectedAncestry ? getName(selectedAncestry) : '';
    const className = selectedClass ? getName(selectedClass) : '';
    const secondaryClassName = selectedSecondaryClass ? getName(selectedSecondaryClass) : null;
    const backgroundName = selectedBackground ? getName(selectedBackground) : '';
    const heritageName = selectedHeritage ? getName(selectedHeritage) : '';

    // Combine class names for Dual Class
    const displayClassName = character.variantRules?.dualClass && secondaryClassName
        ? `${className} / ${secondaryClassName}`
        : className;

    // Calculate condition penalties once
    const conditionPenalties = useMemo(() => calculateConditionPenalties(getEffectiveConditions(character)), [character]);
    const armorPenaltyInfo = useMemo(() => {
        try {
            const armorData = character.equippedArmor ? getArmor().find(a => a.id === character.equippedArmor) : null;
            const armorItem = getEquippedArmorEntry(character);
            const custom = armorItem?.customization as { checkPenaltyOverride?: number; speedPenaltyOverride?: number } | undefined;
            return getEffectiveArmorPenalties(character, armorData ?? undefined, custom);
        } catch {
            return getArmorPenalties(0, null);
        }
    }, [character]);

    // Sheet statistics (src/utils/sheetStats.ts), recomputed only when the character changes
    const calculatedSkills = useMemo(() => calculateSkills(character, conditionPenalties, armorPenaltyInfo), [character, conditionPenalties, armorPenaltyInfo]);
    // modificatori per nome in minuscolo, per la variante «tramite Esibizione» delle azioni di abilità (Versatile Performance)
    const skillModifiersByName = useMemo(() => Object.fromEntries(calculatedSkills.map(s => [s.name.toLowerCase(), s.modifier])), [calculatedSkills]);
    const classDC = useMemo(() => getClassDC(character, selectedClass, conditionPenalties), [character, selectedClass, conditionPenalties]);
    const perceptionMod = useMemo(() => getPerceptionMod(character, conditionPenalties), [character, conditionPenalties]);
    const { ac, defenseBonuses } = useMemo(() => getSheetDefenses(character, conditionPenalties), [character, conditionPenalties]);

    // Build level sections for sidebar - NOW VARIANT-AWARE
    // The plan costs hundreds of ms (prerequisites + recalculations) and nothing else waits for it: it follows the character
    // in a low-priority render, and a plan that is not cached yet is computed in slices (the old plan stays until it is ready),
    // so toggles, level changes and typing paint first. It is skipped while the desktop plan is hidden.
    const sectionsNeeded = mobile || planVisible;
    const planCharacter = useWarmPlanCharacter(character, { t, language, getName }, sectionsNeeded);
    const buildSections = useMemo(() => sectionsNeeded ? buildLevelSections({
        character: planCharacter, t, language, getName, choiceSummary, ancestryName, className, secondaryClassName, backgroundName,
        heritageName, selectedAncestry, selectedBackground, selectedClass, onOpenSelection, onOpenFeatBrowser,
        openChoiceModal: setChoiceModal,
        onOpenPlanChoice: setPlanChoice,
    }) : [], [sectionsNeeded, planCharacter, ancestryName, className, secondaryClassName, backgroundName, heritageName, getName, onOpenSelection, onOpenFeatBrowser, choiceSummary, language, selectedAncestry, selectedBackground, selectedClass, t]);

    // The single point where the level changes (top bar +/−, plan sidebar +/−, mobile level field): hooks/useLevelChangeNotice.ts
    const changeLevel = useLevelChangeNotice({
        character, onCharacterUpdate, buildSections, planCharacter, sectionsNeeded,
        sectionsInput: {
            t, language, getName, choiceSummary, ancestryName, className, secondaryClassName, backgroundName,
            heritageName, selectedAncestry, selectedBackground, selectedClass, onOpenSelection, onOpenFeatBrowser,
            openChoiceModal: setChoiceModal,
            onOpenPlanChoice: setPlanChoice,
        },
    });

    const handleRest = () => {
        // Open the Rest & Recovery modal
        setShowRestModal(true);
    };

    // HP Handler
    // (pure updates: utils/sheetCharacterActions.ts)
    const handleHPChange = (newHP: { current: number; temporary?: number }, event?: 'damage' | 'healing') => {
        onCharacterUpdate(applyHpChange(character, newHP, event));
    };

    // Condition Handlers
    const handleAddCondition = (condition: LoadedCondition, chosenValue?: number) => {
        const next = addConditionToCharacter(character, condition, chosenValue);
        if (next) onCharacterUpdate(next);
        setShowConditionBrowser(false);
    };

    const handleRemoveCondition = (conditionId: string) => {
        onCharacterUpdate(removeConditionFromCharacter(character, conditionId));
    };

    const handleUpdateConditionValue = (conditionId: string, value: number) => {
        onCharacterUpdate(setConditionValueOnCharacter(character, conditionId, value));
    };

    // Buff handlers
    const handleAddBuff = (buff: Buff) => {
        onCharacterUpdate(addBuffToCharacter(character, buff));
        setShowBuffBrowser(false);
    };

    // Effect library: switched on from the buff browser, switched off only by its remove button
    const handleAddEffect = (effect: ActiveEffect) => {
        onCharacterUpdate(activateDrunkEffect(character, effect));
        setShowBuffBrowser(false);
    };

    const handleRemoveEffect = (effectInstanceId: string) => {
        onCharacterUpdate(removeLibraryEffect(character, effectInstanceId));
    };

    const handleSetEffectRounds = (effectInstanceId: string, rounds: number) => {
        onCharacterUpdate(setActiveEffectRounds(character, effectInstanceId, rounds));
    };

    const handleSetSpiritHp = (effectInstanceId: string, hp: number) => {
        onCharacterUpdate(setSpiritHp(character, effectInstanceId, hp));
    };


    // Applicati al personaggio completo: ActiveConditions puo' ricevere una copia ridotta (mobile: `buffs: []`)
    const handleRenewAllyTempHp = (effectInstanceId: string) => {
        const next = renewAllyTempHp(character, { effectId: effectInstanceId, includeUnconfirmed: true });
        if (next !== character) onCharacterUpdate(next);
    };
    const handleToughToKillChange = (used: boolean) => {
        onCharacterUpdate(setToughToKillUsed(character, used));
    };

    // Library buff: its effects are snapshotted on the character and derived by recalculateCharacter
    const handleApplyLibraryBuff = (def: CustomBuffDef) => {
        onCharacterUpdate(recalculateCharacter(applyCustomBuffDef(character, def)));
        setShowBuffBrowser(false);
    };

    const handleRemoveAppliedBuff = (instanceId: string) => {
        onCharacterUpdate(recalculateCharacter(removeAppliedCustomBuff(character, instanceId)));
    };

    const handleRemoveBuff = (buffId: string) => {
        // A bonus derived from an applied library buff goes away with the whole buff
        const appliedId = appliedCustomBuffIdOfBuff(character, { id: buffId });
        if (appliedId) { handleRemoveAppliedBuff(appliedId); return; }
        onCharacterUpdate(removeBuffFromCharacter(character, buffId));
    };

    const handleUpdateBuffDuration = (buffId: string, duration: number) => {
        onCharacterUpdate(setBuffDuration(character, buffId, duration));
    };

    // Deity handlers
    const handleSelectDeity = (deity: Deity) => {
        onCharacterUpdate({
            ...character,
            deityId: deity.id,
        });
        setShowDeityBrowser(false);
    };

    // Tactics handlers
    const _handleAddTactic = (_tactic: { id: string }) => {
        const currentTactics = character.tactics || { known: [], prepared: [] };
        const newKnown = [...currentTactics.known, _tactic.id];

        // Auto-add to prepared if we have room
        const newPrepared = [...currentTactics.prepared];
        if (newPrepared.length < getMaxPreparedTactics(character) && !newPrepared.includes(_tactic.id)) {
            newPrepared.push(_tactic.id);
        }

        onCharacterUpdate({
            ...character,
            tactics: {
                ...currentTactics,
                known: newKnown,
                prepared: newPrepared,
            },
        });
    };

    const handleTogglePreparedTactic = (tacticId: string) => {
        const next = togglePreparedTacticOnCharacter(character, tacticId);
        if (next) onCharacterUpdate(next);
    };

    // Equipment handlers for gear (pure updates: utils/sheetCharacterActions.ts)
    const handleEquipGear = (gear: LoadedGear) => {
        onCharacterUpdate(addGearToCharacter(character, gear));
        setShowEquipmentBrowser(false);
    };

    const insufficientFunds = () => alert(t('errors.insufficientFunds') || 'Insufficient funds');

    const handleBuyGear = (gear: LoadedGear) => {
        const next = buyGearForCharacter(character, gear);
        if (!next) { insufficientFunds(); return; }
        onCharacterUpdate(next);
        setShowEquipmentBrowser(false);
    };

    const handleCreateCustomItem = (values: CustomItemFormValues, pay: boolean) => {
        const next = addCustomItemToCharacter(character, values, pay);
        if (!next) { insufficientFunds(); return; }
        onCharacterUpdate(next);
        setShowEquipmentBrowser(false);
    };

    // Armor/shield added from the Gear browser go to the inventory (equip them from Defense)
    const addDefenseItemToInventory = (item: LoadedArmor | LoadedShield, buy: boolean) => {
        const next = addDefenseItemToCharacter(character, item, buy);
        if (!next) { insufficientFunds(); return; }
        onCharacterUpdate(next);
        setShowEquipmentBrowser(false);
    };

    // Helper for proficiency bonus
    const _getProficiencyBonus = (prof: Proficiency, level: number) => {
        switch (prof) {
            case 'trained': return 2 + level;
            case 'expert': return 4 + level;
            case 'master': return 6 + level;
            case 'legendary': return 8 + level;
            default: return 0;
        }
    };

    // Menu handlers for Export & Sharing
    const {
        handleExportJSON,
        handleImportJSON,
        handleCopyStatBlock,
        handlePrintPDF,
        handleShareLink,
        handleShareQr,
        shareQrUrl,
        closeShareQr,
    } = useCharacterMenuActions(character, onCharacterUpdate);

    // The Form tab exists while a battle form is on or the character has a source of one; it drops back to Weapons when it disappears
    const formTabVisible = hasBattleFormTab(character);
    React.useEffect(() => {
        if (activeTab === 'form' && !formTabVisible) setActiveTab('weapons');
    }, [activeTab, formTabVisible]);

    const hasImpulses = (): boolean => characterHasImpulses(character);

    const saveAdjustments = getSaveDegreeAdjustments(character);
    const saveDegreeNotes = {
        fortitude: describeSaveAdjustment(saveAdjustments.fortitude, t, language),
        reflex: describeSaveAdjustment(saveAdjustments.reflex, t, language),
        will: describeSaveAdjustment(saveAdjustments.will, t, language),
    };

    const phone = usePhoneInterface(mobile);
    const newPhoneSheet = phone.current === 'nuova';
    const mobileImpulses = mobile && hasImpulses() && (
        <ImpulsePanel character={character} onCharacterUpdate={onCharacterUpdate} blastsFirst={newPhoneSheet} />
    );
    const mobileConditions = mobile && <ActiveConditions
        character={{ ...character, buffs: [] }}
        onRemoveCondition={handleRemoveCondition}
        onUpdateConditionValue={handleUpdateConditionValue}
        onRemoveBuff={handleRemoveBuff}
        onRemoveEffect={handleRemoveEffect}
        onUpdateBuffDuration={handleUpdateBuffDuration}
        onToughToKillChange={handleToughToKillChange}
        onRenewAllyTempHp={handleRenewAllyTempHp}
        onSetEffectRounds={handleSetEffectRounds}
        onSetSpiritHp={handleSetSpiritHp}
        onMutagenAction={handleMutagenAction}
    />;
    return (
        <div className={mobile ? 'mobile-sheet-host' : 'desktop-layout'}>
            <ActionNotice />
            {mobile ? (
                <Suspense resetKey={character.id} fallback={<p className="sheet-loading" role="status">{t('sheet.loadingPanel')}</p>}>
                <MobileSheet
                    variant={phone.current}
                    impulses={newPhoneSheet && mobileImpulses}
                    onHPChange={handleHPChange}
                    classDC={classDC}
                    acModifiers={acOptionalModifiers}
                    defenseBonuses={defenseBonuses}
                    activeConditions={mobileConditions}
                    saveNotes={saveDegreeNotes}
                    character={character}
                    onCharacterUpdate={onCharacterUpdate}
                    onLevelChange={changeLevel}
                    onOpenSelection={onOpenSelection}
                    onMenuClick={() => setMenuOpen(true)}
                    onClassClick={() => setShowClassModal(true)}
                    onRest={handleRest}
                    sections={buildSections}
                    skills={calculatedSkills}
                    ac={ac}
                    perception={perceptionMod}
                    requestedTab={mobileTabRequest}
                    panels={{
                        about: <>
                            <BiographyPanel
                                character={character}
                                onBiographyUpdate={biography => onCharacterUpdate({ ...character, biography })}
                                onDeitySelect={() => setShowDeityBrowser(true)}
                                onSanctificationChange={sanctification => onCharacterUpdate(recalculateCharacter({ ...character, sanctification }))}
                            />
                            <RichTextEditor
                                value={character.notes || ''}
                                onChange={notes => onCharacterUpdate({ ...character, notes })}
                                placeholder={t('notes.startTyping')}
                                maxLength={10000}
                            />
                        </>,
                        defense: <>
                            {!newPhoneSheet && <TurnControls character={character} onCharacterUpdate={onCharacterUpdate} />}
                            {!newPhoneSheet && mobileConditions}
                            <SituationalEffectsPanel character={character} onCharacterUpdate={onCharacterUpdate}
                                acModifiers={newPhoneSheet ? acOptionalModifiers : undefined} />
                            <DefensePanel character={character} ac={ac} onCharacterUpdate={onCharacterUpdate} />
                        </>,
                        offense: <>
                            {!newPhoneSheet && <CombatColumn
                                heroPoints={character.heroPoints ?? 1}
                                classDC={classDC}
                                perception={perceptionMod}
                                character={character}
                                onCharacterUpdate={onCharacterUpdate}
                                skills={[]}
                                initiativeSkills={calculatedSkills}
                                buffs={character.buffs}
                                onHeroPointChange={heroPoints => onCharacterUpdate({ ...character, heroPoints })}
                            />}
                            <WeaponsPanel character={character} onCharacterUpdate={onCharacterUpdate} touchControls editModeToggle={newPhoneSheet} />
                            <SheetInitiativePanel character={character} />
                            {!newPhoneSheet && mobileImpulses}
                        </>,
                        gear: <>
                            <GearPanel
                                character={character}
                                onAddGear={() => setShowEquipmentBrowser(true)}
                                onCharacterUpdate={onCharacterUpdate}
                                touchControls
                                compactTools={newPhoneSheet}
                            />
                            <ResourcesPanel character={character} onCharacterUpdate={onCharacterUpdate} />
                            {hasCraftingTab(character) && <details className="mobile-crafting-section">
                                <summary>{t('tabs.crafting') || 'Crafting'}</summary>
                                <CraftingPanel character={character} onCharacterUpdate={onCharacterUpdate} />
                            </details>}
                        </>,
                        spells: <SpellsPanel character={character} onCharacterUpdate={onCharacterUpdate} />,
                        pets: <PetsPanel character={character} onCharacterUpdate={onCharacterUpdate} />,
                        form: <BattleFormTab character={character} onCharacterUpdate={onCharacterUpdate} />,
                        // feats-grezzo: posizione della voce cliccata nella lista salvata
                        feats: <FeatsPanel character={character} hideBrowse detailFirst onFeatClick={feat => onOpenFeatBrowser?.(feat.featId, feat.level, character.feats.indexOf(feat))} />,
                        actions: <>
                            {newPhoneSheet && <TurnControls character={character} onCharacterUpdate={onCharacterUpdate} />}
                            {hasBarbarian
                                ? <RageToggle character={character} onCharacterUpdate={onCharacterUpdate} />
                                : <ArchetypeRageNotice character={character} onCharacterUpdate={onCharacterUpdate} />}
                            <ActionsPanel character={character} onActionClick={setSelectedAction} onCharacterUpdate={onCharacterUpdate} collapsibleFilters={newPhoneSheet} />
                            {showTacticsPanel && <TacticsPanel character={character} onTogglePreparedTactic={handleTogglePreparedTactic} onCharacterUpdate={onCharacterUpdate} />}
                        </>,
                    }}
                    onAddCondition={() => setShowConditionBrowser(true)}
                    onAddBuff={() => setShowBuffBrowser(true)}
                    onSkillClick={skill => setSkillActionsModal({ skillName: skill.name, proficiency: skill.proficiency })}
                />
                </Suspense>
            ) : <>
            <TopBar
                characterName={character.name || t('character.unnamed')}
                className={displayClassName || t('character.noClass')}
                level={character.level || 1}
                xp={character.xp}
                size={characterSize}
                sizeOptions={ancestrySizeOptions}
                ancestrySize={character.ancestrySize}
                onAncestrySizeChange={(size) => onCharacterUpdate(recalculateCharacter({ ...character, ancestrySize: size as Character['ancestrySize'] }))}
                speed={character.speed.land}
                otherSpeeds={character.speed}
                hinderingPenalty={armorPenaltyInfo.hinderingPenalty}
                conditionalSpeeds={character.conditionalSpeeds}
                senses={character.senses}
                senseDetails={character.senseDetails}
                languages={character.languages}
                abilityScores={{
                    str: character.abilityScores.str || 10,
                    dex: character.abilityScores.dex || 10,
                    con: character.abilityScores.con || 10,
                    int: character.abilityScores.int || 10,
                    wis: character.abilityScores.wis || 10,
                    cha: character.abilityScores.cha || 10,
                }}
                onMenuClick={() => setMenuOpen(!menuOpen)}
                onRestClick={handleRest}
                onClassClick={() => setShowClassModal(true)}
                onNameChange={(newName) => {
                    onCharacterUpdate({
                        ...character,
                        name: newName,
                    });
                }}
                onLevelChange={changeLevel}
            />

            <div className="desktop-main">
                {/* Column 1: Level Sidebar - Origins & Progression */}
                <button
                    type="button"
                    className="modal-btn modal-btn-secondary"
                    style={{ position: 'absolute', zIndex: 5, left: 4, bottom: 4, padding: '2px 8px', fontSize: 12 }}
                    onClick={togglePlanVisible}
                >
                    <Icon name="format-list-bulleted" /> {planVisible ? t('plan.hide') : t('plan.show')}
                </button>
                {planVisible && <LevelSidebar
                    sections={buildSections}
                    onPickPlanChoice={pickPlanChoice}
                    planStale={planCharacter !== character}
                    currentLevel={character.level || 1}
                    onLevelChange={changeLevel}
                />}

                {/* Column 2: Combat Column - Character Sheet */}
                <CombatColumn
                    heroPoints={character.heroPoints ?? 1}
                    classDC={classDC}
                    perception={perceptionMod}
                    character={character}
                    onCharacterUpdate={onCharacterUpdate}
                    skills={calculatedSkills}
                    buffs={character.buffs}
                    onSkillClick={(skillName) => {
                        const skill = calculatedSkills.find(s => s.name === skillName);
                        if (skill) {
                            setSkillActionsModal({ skillName, proficiency: skill.proficiency });
                        }
                    }}
                    onHeroPointChange={(newHeroPoints) => {
                        const updatedCharacter = {
                            ...character,
                            heroPoints: newHeroPoints,
                        };
                        onCharacterUpdate(updatedCharacter);
                    }}
                />

                {/* Column 3: Content Area - Status & Management */}
                <div ref={columnRef} className={columnShort ? 'desktop-content is-short' : 'desktop-content'}>
                    {/* Survival Header - AC, HP, Saving Throws */}
                    <SurvivalHeader
                        negativeHealing={character.generalStats?.negativeHealing}
                        magicalHealingPenalty={getOracleMagicalHealingPenalty(character)}
                        buffs={defenseBonuses}
                        ac={ac}
                        acOptionalModifiers={acOptionalModifiers}
                        hp={{
                            current: character.hitPoints.current,
                            max: character.hitPoints.max,
                            temporary: character.hitPoints.temporary
                        }}
                        fortitude={calculateSavingThrow(character, 'fortitude')}
                        reflex={calculateSavingThrow(character, 'reflex')}
                        will={calculateSavingThrow(character, 'will')}
                        fortitudeModifiers={getFeatModifiers(character, 'fortitude')}
                        reflexModifiers={getFeatModifiers(character, 'reflex')}
                        willModifiers={getFeatModifiers(character, 'will')}
                        saveDegreeNotes={saveDegreeNotes}
                        buildSaveRoll={(save, used) => buildSaveRollDegree(character, save, used)}
                        onRest={handleRest}
                        onAddCondition={() => setShowConditionBrowser(true)}
                        onAddBuff={() => setShowBuffBrowser(true)}
                        onHPChange={handleHPChange}
                    />

                    <TurnControls character={character} onCharacterUpdate={onCharacterUpdate} />

                    <ActiveConditions
                        character={character}
                        onRemoveCondition={handleRemoveCondition}
                        onUpdateConditionValue={handleUpdateConditionValue}
                        onRemoveBuff={handleRemoveBuff}
                        onRemoveEffect={handleRemoveEffect}
                        onUpdateBuffDuration={handleUpdateBuffDuration}
                        onToughToKillChange={handleToughToKillChange}
                        onRenewAllyTempHp={handleRenewAllyTempHp}
                        onSetEffectRounds={handleSetEffectRounds}
                        onSetSpiritHp={handleSetSpiritHp}
                        onMutagenAction={handleMutagenAction}
                    />

                    <SituationalEffectsPanel character={character} onCharacterUpdate={onCharacterUpdate} />

                    <CharacterTabs
                        activeTab={activeTab}
                        onTabChange={tab => { backToTabStart(); setActiveTab(tab); }}
                        hasSpells={showSpellsTab(character, 'desktop')}
                        hasPets={hasCompanionSource(character, featNameLookup)}
                        hasForm={formTabVisible}
                        hasCrafting={hasCraftingTab(character)}
                        hasRituals={hasRitualsTab(character)}
                        hasImpulses={hasImpulses()}
                    />

                    <div className="tab-content">
                        <div className="main-content-area">
                            <SheetTabContent
                                activeTab={activeTab}
                                activeDetailsTab={activeDetailsTab}
                                onDetailsTabChange={setActiveDetailsTab}
                                character={character}
                                onCharacterUpdate={onCharacterUpdate}
                                ac={ac}
                                formTabVisible={formTabVisible}
                                isBarbarian={hasBarbarian}
                                onAddGear={() => setShowEquipmentBrowser(true)}
                                onActionClick={setSelectedAction}
                                onTogglePreparedTactic={handleTogglePreparedTactic}
                                onOpenFeatBrowser={onOpenFeatBrowser}
                                onDeitySelect={() => setShowDeityBrowser(true)}
                            />
                        </div>
                    </div>
                </div>
            </div>

            </>}
            {/* Class / archetype mechanics modal */}
            {planChoice && <PlanChoiceModal key={planChoice.id} choice={planChoice} character={character} onCharacterUpdate={onCharacterUpdate} onClose={() => setPlanChoice(null)} />}
            {choiceModal && (
                <Suspense fallback={null}>
                    <CharacterChoiceModal
                        kind={choiceModal.kind}
                        level={choiceModal.level}
                        slotIndex={choiceModal.slotIndex}
                        character={character}
                        onCharacterUpdate={onCharacterUpdate}
                        onClose={() => setChoiceModal(null)}
                    />
                </Suspense>
            )}
            <ClassModalHost
                character={character}
                isOpen={showClassModal}
                onClose={() => setShowClassModal(false)}
                onCharacterUpdate={onCharacterUpdate}
                onOpenFormTab={() => { setActiveTab('form'); setMobileTabRequest(prev => ({ tab: 'form', nonce: (prev?.nonce ?? 0) + 1 })); setShowClassModal(false); }}
            />

            {/* Action Detail Modal (always mounted: the boundary resets with the action) */}
            <Suspense fallback={<LoadingFallback />} resetKey={selectedAction?.name ?? ''}>
                <DetailModal
                    isOpen={selectedAction !== null}
                    onClose={() => setSelectedAction(null)}
                    title={selectedAction?.name || ''}
                >
                    {selectedAction && (
                        <Suspense fallback={<LoadingFallback />}>
                            <ActionDetailContent
                                name={selectedAction.name}
                                cost={selectedAction.cost}
                                description={selectedAction.description}
                                rawDescription={selectedAction.rawDescription}
                                traits={selectedAction.traits}
                                skill={selectedAction.skill}
                            />
                        </Suspense>
                    )}
                </DetailModal>
            </Suspense>

            {/* Condition Browser Modal */}
            {
                showConditionBrowser && (
                    <Suspense fallback={<LoadingFallback />}>
                        <ConditionBrowser
                            onClose={() => setShowConditionBrowser(false)}
                            onAdd={handleAddCondition}
                        />
                    </Suspense>
                )
            }

            {/* Buff Browser Modal */}
            {
                showBuffBrowser && (
                    <Suspense fallback={<LoadingFallback />}>
                        <BuffBrowser
                            onClose={() => setShowBuffBrowser(false)}
                            onAddBuff={handleAddBuff}
                            character={character}
                            onAddEffect={handleAddEffect}
                            onApplyLibraryBuff={handleApplyLibraryBuff}
                            onRemoveAppliedBuff={handleRemoveAppliedBuff}
                        />
                    </Suspense>
                )
            }

            {/* Equipment Browser Modal */}
            {
                showEquipmentBrowser && (
                    <Suspense fallback={<LoadingFallback />}>
                        <EquipmentBrowser
                            onClose={() => setShowEquipmentBrowser(false)}
                            onEquipArmor={(a) => addDefenseItemToInventory(a, false)}
                            onEquipShield={(sh) => addDefenseItemToInventory(sh, false)}
                            onEquipGear={handleEquipGear}
                            onBuyArmor={(a) => addDefenseItemToInventory(a, true)}
                            onBuyShield={(sh) => addDefenseItemToInventory(sh, true)}
                            onBuyGear={handleBuyGear}
                            onCreateCustom={handleCreateCustomItem}
                            character={character}
                            initialTab="gear"
                        />
                    </Suspense>
                )
            }

            {/* Rest & Recovery Modal */}
            {
                showRestModal && (
                    <Suspense fallback={<LoadingFallback />}>
                        <RestModal
                            character={character}
                            onClose={() => setShowRestModal(false)}
                            onCharacterUpdate={onCharacterUpdate}
                        />
                    </Suspense>
                )
            }

            {/* Variant Rules Modal */}
            {
                showVariantRules && (
                    <Suspense fallback={<LoadingFallback />}>
                        <VariantRulesPanel
                            character={character}
                            onClose={() => setShowVariantRules(false)}
                            onCharacterUpdate={onCharacterUpdate}
                        />
                    </Suspense>
                )
            }

            {/* Custom Pack: homebrew feats/heritages/specials/backgrounds; effects change derived stats */}
            {showCustomPack && (
                <Suspense fallback={<LoadingFallback />}>
                    <CustomPackModal
                        onClose={() => setShowCustomPack(false)}
                        onChanged={() => onCharacterUpdate(recalculateCharacter({ ...character }))}
                    />
                </Suspense>
            )}

            {/* Custom slots (Pathbuilder "Custom" menu) */}
            {showCustomSlots && (
                <Suspense fallback={<LoadingFallback />}>
                    <CustomSlotsModal
                        character={character}
                        onClose={() => setShowCustomSlots(false)}
                        onChange={(patch) => onCharacterUpdate(recalculateCharacter({ ...character, ...patch }))}
                    />
                </Suspense>
            )}

            {/* Deity Browser Modal */}
            {
                showDeityBrowser && (
                    <Suspense fallback={<LoadingFallback />}>
                        <DeityBrowser
                            onSelectDeity={handleSelectDeity}
                            onClose={() => setShowDeityBrowser(false)}
                        />
                    </Suspense>
                )
            }

            {/* Skill Actions Modal */}
            {
                skillActionsModal && (
                    <Suspense fallback={<LoadingFallback />}>
                        <SkillActionsModal
                            isOpen={skillActionsModal !== null}
                            onClose={() => setSkillActionsModal(null)}
                            skillName={skillActionsModal.skillName}
                            characterProficiency={skillActionsModal.proficiency}
                            character={character}
                            skillModifiers={skillModifiersByName}
                        />
                    </Suspense>
                )
            }

            {/* Tactics Browser Modal - Now handled via CharacterSheetPage selection mechanism */}
            {/* 
                showTacticBrowser && (
                    <Suspense fallback={<LoadingFallback />}>
                        <TacticBrowser
                            characterLevel={character.level}
                            knownTactics={character.tactics?.known || []}
                            maxSelections={3}
                            onAdd={handleAddTactic}
                            onClose={() => setShowTacticBrowser(false)}
                        />
                    </Suspense>
                )
            */}

            {/* Main Menu */}
            {menuOpen && (
                <MainMenu
                    mobile={mobile}
                    phoneInterface={phone}
                    isOpen={menuOpen}
                    character={character}
                    onClose={() => setMenuOpen(false)}
                    onExportJSON={handleExportJSON}
                    onImportJSON={handleImportJSON}
                    onCopyStatBlock={handleCopyStatBlock}
                    onPrintPDF={handlePrintPDF}
                    onShareLink={handleShareLink}
                    onShareQr={handleShareQr}
                    onShowVariantRules={() => setShowVariantRules(true)}
                    onShowCustomSlots={() => setShowCustomSlots(true)}
                    onShowCustomPack={() => setShowCustomPack(true)}
                />
            )}
            {shareQrUrl && <ShareQrModal url={shareQrUrl} onClose={closeShareQr} />}
        </div >
    );
});

export default DesktopCharacterLayout;
