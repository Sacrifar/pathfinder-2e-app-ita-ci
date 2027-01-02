import { matchesText } from '../../utils/searchText';
import { selectionRow } from './selectionRow';
import { Icon } from '../common/Icon';
import { weaponGroupLabel } from '../../utils/characterChoices';
import { buildWeaponEquipmentItem, buyWeaponForCharacter } from '../../utils/sheetCharacterActions';
import { applyWeaponInnovation } from '../../utils/inventorWeapon';
import { needsWeaponImplementChoice } from '../../utils/thaumaturgeImplement';
import { applyDeadlySimplicity } from '../../utils/clericWeapon';
import { useBackToClose } from '../../hooks/useBackToClose';
import { DamageFormula, DamageTypeIcon } from '../common/DamageFormula';
import { strikeTraitText, traitNameIt } from '../../utils/traitLabel';
import React, { useState, useMemo, useCallback, useSyncExternalStore } from 'react';
import { armedDamageType, getArmedModifiers, subscribeArmedModifiers } from '../../utils/optionalRollStore';
import { damageTitleWithArmedType } from '../../utils/armedDamageTitle';
import { useLanguage, useLocalizedName, useLocalizedDescription } from '../../hooks/useLanguage';
import { distanceNumber, formatDistance } from '../../utils/formatDistance';
import { BrowserFiltersToggle } from './BrowserFiltersToggle';
import { useDiceRoller } from '../../hooks/useDiceRoller';
import { Character, EquippedItem, WeaponCustomization, WeaponRunes } from '../../types';
import { getWeapons, LoadedWeapon } from '../../data/pf2e-loader';
import { getAbilityModifier, getWeaponProficiencyRank, ProficiencyRank } from '../../utils/pf2e-math';
import { getWeaponProficiencyBonus } from '../../utils/weaponFamiliarity';
import { getPassiveMapStep } from '../../utils/strikeMap';
import { WeaponOptionsModal } from './WeaponOptionsModal';
import { getEquippedWeaponDisplayName } from '../../utils/weaponName';
import { getTactics } from '../../data/tactics';
import { getFolioTacticIds, getMaxPreparedTactics, getPreparedTacticIds, hasDedicationTactics, hasTactics, tacticTierKey } from '../../utils/commanderTactics';
import { togglePreparedTacticOnCharacter } from '../../utils/sheetCharacterActions';
import { BANNER_STOP_KEY, bannerStop } from '../../utils/tacticBannerAura';
import { ActionIcon } from '../../utils/actionIcons';
import { WeaponRollData } from '../../types/dice';
import { applyWeaponOwnDamageType } from '../../utils/weaponOwnRules';
import OptionalModifierTicks from '../common/OptionalModifierTicks';
import PersistentStrikeButtons from '../common/PersistentStrikeButtons';
import SpellstrikeRow from './SpellstrikeRow';
import EldritchShotRow from './EldritchShotRow';
import { isEldritchShotWeapon } from '../../utils/eldritchShotStrike';
import { getWeaponOptionalModifiers } from '../../utils/weaponOptionalModifiers';
import { GHOST_TOUCH_NAME_SUFFIX, hasSpiritRageGhostTouch } from '../../utils/barbarianRage';
import { getRangerStrikeReminders } from '../../utils/rangerWeaponEffects';
import { getSupportCompanions } from '../../utils/companionSupport';
import { isCompanionSupporting, setCompanionSupport } from '../../utils/companionSupportState';
import { getWeaponRange, hasRangeIncrement } from '../../utils/weaponRange';
import { buildWeaponStrikeViews } from '../../utils/weaponStrikeView';
import { hasRangerPreyCritSpec, isRangerPreyCritSpecOn, RANGER_CRIT_SPEC_TOGGLE } from '../../utils/rangerWeaponEffects';
import { hasBardCompositionCritSpec, isBardCompositionOn, BARD_COMPOSITION_TOGGLE } from '../../utils/bardComposition';
import { hasUnderseaPrivateerCritSpec, isUnderseaPrivateerCritSpecOn, UNDERSEA_PRIVATEER_TOGGLE } from '../../utils/underseaPrivateer';
import { getStrikeAttackBonus, getEquippedStrikeItems, getStrikeLine, SHIELD_BASH_NAME, deriveRuleExtraDamage, applyWeaponEffects } from '../../utils/strikeData';
import { getWeaponEffectRunes } from '../../utils/weaponChoiceEffects';
import { withVirtualRunes } from '../../utils/grantedStrikeAlterations';
import { getEffectiveToggles, setSituationToggle } from '../../utils/situationalToggles';
import { spendSingleUseStrikeToggles } from '../../utils/strikeTraitSpend';
import { canAfford, deductCurrency, formatAmount, formatCurrency, getCurrencyUnits } from '../../utils/currency';
import { calculateDamageBreakdown, formatDamageInline, getElementalRuneDisplays } from '../../utils/damageBreakdown';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { isMindWeapon } from '../../utils/mindSmithWeapon';
import { FOURBERIE_STANCE, getAvailableStrikeStances, getActiveStrikeStance, setStrikeStance, stanceHintKey } from '../../utils/grantedUnarmedStrikes';
import { fusionBlock, singleStanceBlock } from '../../utils/fuseStance';
import { getFourberie, strikeDisplayName, type EquippedStrikeItem } from '../../utils/strikeData';
import { setFeatPlanChoice } from '../../utils/featPlanChoices';
import { hasBespellStrikes, getBespellDamageType, BESPELL_DAMAGE_TYPES } from '../../utils/bespellStrikes';
import { applyWeaponCustomOptions, hasLargeWeaponClumsy, LARGE_WEAPON_NO_CLUMSY_TOGGLE } from '../../utils/weaponCustomOptions';
import { getEffectiveWieldedHands } from '../../utils/weaponGrip';
import { STERLING_DYNAMO_STRIKE_ID, getActiveDynamoConfig, getAvailableDynamoConfigs, setDynamoConfig } from '../../utils/dinamoModular';
import { applyMonkStrikeAlterations, hasPerfectedForm, getAttackMinD20, PERFECTED_FORM_TOGGLE } from '../../utils/monkStrikeAlterations';
import { applyAgileShieldGripTrait } from '../../utils/agileShieldGripTrait';
import { FIST_WEAPON_ID, HANDWRAPS_ID, getHandwrapsItem } from '../../utils/fistStrike';
import { HolyHealingControl } from './HolyHealingControl';

import { moveInventoryItem } from '../../utils/equipmentOrder';
import { itemKey, matchesItemKey } from '../../utils/equipmentInstance';
import { activeElementalDice, activeElementalTypes, activeRunesOf, toggleRuneOf } from '../../utils/conditionalDamage';
import { removeWeaponCopy, stowWeaponCopy, toggleCombinationMode, toggleWeaponGrip, toggleWeaponSupport } from '../../utils/weaponInventory';
import { confirmGrantedRemoval, inactiveUseButtonProps, wieldActiveWeaponCopy } from '../../utils/grantedItemsLabels';
import { isInactiveGrantedItem, isShelvedSeed } from '../../utils/grantedItemsActive';
import { GrantedItemBadge } from './GrantedItemBadge';
import { matchesRemasterAlias } from '../../data/remasterAliases';
import { isInNameOfToday, searchCatalog } from '../../data/formerItalianNames';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';
import { CustomGearModal } from './CustomGearModal';
import { getCustomGearRevision, missingCustomGear } from '../../utils/customGear';
import { InvestToggle } from './InvestToggle';
import { ammoOptionLabel, compatibleAmmoOptions, setLoadedAmmo } from '../../utils/loadedAmmo';
import { JOTUN_STANCE_TOGGLE, hasJotunBattleStance, isJotunBattleStanceOn, jotunStanceName } from '../../utils/strikeReach';
import { isInvestableWeaponOrArmor } from './InvestToggleLogic';
import { weaponStrikeDamageType } from '../../data/damageTypes';
import { deckWeaponKind } from '../../utils/criticalDeck';

/** The damage of a Strike card: the title follows the damage type an armed tick sets (Dazing Blow: bludgeoning), as the roll does */
const StrikeDamageValue: React.FC<{ damageText: string; baseType?: string; scopeKey: string; language: string }> = ({ damageText, baseType, scopeKey, language }) => {
    const armed = useSyncExternalStore(subscribeArmedModifiers, getArmedModifiers, getArmedModifiers);
    const armedType = armed.length ? armedDamageType(scopeKey) : undefined;
    return <span className="damage-value" title={damageTitleWithArmedType(damageText, baseType, armedType, language)}><DamageFormula text={damageText} language={language} /></span>;
};

interface WeaponsPanelProps {
    character: Character;
    onCharacterUpdate: (character: Character) => void;
    touchControls?: boolean;
    editModeToggle?: boolean;
}

export const WeaponsPanel: React.FC<WeaponsPanelProps> = React.memo(({
    character,
    onCharacterUpdate,
    touchControls = false,
    editModeToggle = false,
}) => {
    const { t, language } = useLanguage();
    const stanceId = React.useId();
    const [editing, setEditing] = useState(false);
    const showTools = !editModeToggle || editing;
    const categoryLabel = (category: string): string => {
        const key = `weaponProficiency.${category}`;
        const v = t(key);
        return v === key ? category : v;
    };
    const ln = useLocalizedName();
    const ld = useLocalizedDescription();
    const traitTr = (base: string) => {
        const key = `traits.${base}`;
        const v = t(key);
        if (v && v !== key) return v;
        return language === 'it' ? traitNameIt(base) : undefined;
    };
    const { openDiceBoxWithWeapon } = useDiceRoller();
    const [showBrowser, setShowBrowser] = useState(false);
    useBackToClose(showBrowser, () => setShowBrowser(false));

    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<'all' | 'simple' | 'martial' | 'advanced'>('all');
    const [selectedWeapon, setSelectedWeapon] = useState<LoadedWeapon | null>(null);
    const useOwned = selectedWeapon && character.equipment.some(e => e.id === selectedWeapon.id && !isInactiveGrantedItem(e));

    // Weapon Options Modal state
    const [showOptionsModal, setShowOptionsModal] = useState(false);
    const [selectedEquippedWeapon, setSelectedEquippedWeapon] = useState<{
        weapon: LoadedWeapon;
        equippedItem: EquippedItem;
    } | null>(null);

    // Track which weapons are two-handed (for two-hand-d* trait)

    // No longer need expandedDamageBreakdown state - damage is shown inline

    // Load all weapons from pf2e data
    const [showGearForm, setShowGearForm] = useState(false);
    const gearRevision = getCustomGearRevision();
    const allWeapons = useMemo(() => getWeapons(), [gearRevision]); // eslint-disable-line react-hooks/exhaustive-deps

    // Filter weapons based on search and category (optimized with search normalization)
    const searchQueryNormalized = useMemo(() => searchQuery.toLowerCase().trim(), [searchQuery]);

    const findFormer = useFormerNames();
    const filteredWeapons = useMemo(() => {
        // Shield Bash is shown as a virtual attack when a shield is equipped, not as a purchasable weapon
        let weapons = allWeapons.filter(w => w.name !== SHIELD_BASH_NAME);

        // Filter by category
        if (categoryFilter !== 'all') {
            weapons = weapons.filter(w => w.category === categoryFilter);
        }

        // Filter by search (optimized with pre-lowercased query)
        if (searchQueryNormalized) {
            weapons = searchCatalog(weapons, searchQueryNormalized, w =>
                isInNameOfToday(w, searchQueryNormalized) ||
                matchesRemasterAlias('equipment', w.name, searchQueryNormalized) ||
                w.traits.some(t => matchesText(t, searchQueryNormalized)) ||
                matchesText(w.group, searchQueryNormalized), 'equipment', findFormer);
        }

        return weapons.slice(0, 50); // Limit for performance
    }, [allWeapons, categoryFilter, searchQueryNormalized, findFormer]);

    // Toggle handlers - optimized with useCallback to prevent unnecessary re-renders
    // The grip lives on the equipment entry (wielded.hands) so other calculations (Magus Inexorable Iron) can read it
    // Identified by itemKey (instanceId): several copies of the same weapon keep their own grip
    const toggleTwoHand = useCallback((weaponKey: string) => {
        onCharacterUpdate({
            ...character,
            equipment: toggleWeaponGrip(character.equipment, weaponKey),
        });
    }, [character, onCharacterUpdate]);

    // toggleConditionalDamage is kept for elemental rune toggles

    // The switch is per weapon (conditionalDamage.ts): the other weapons with the same rune keep their own state
    const toggleConditionalDamage = useCallback((weaponKey: string, conditionalId: string, otherKeysWithRune: string[]) => {
        onCharacterUpdate({
            ...character,
            activeConditionalDamage: toggleRuneOf(character.activeConditionalDamage, weaponKey, conditionalId, otherKeysWithRune),
        });
    }, [character, onCharacterUpdate]);

    // Calculate attack bonus for a weapon
    const calculateAttackBonus = useCallback((weapon: LoadedWeapon, mapPenalty: number = 0, runesOverride?: WeaponRunes, equippedItem?: EquippedItem): number => {
        return getStrikeAttackBonus(character, weapon, mapPenalty, runesOverride, equippedItem);
    }, [character]);

    // Get elemental damage from active property runes
    const getElementalDamage = useCallback((weaponRunes: WeaponRunes | undefined, weaponKey: string): string =>
        activeElementalDice(weaponRunes, character.activeConditionalDamage, weaponKey), [character.activeConditionalDamage]);

    // Helper to get active elemental types from runes (for dice coloring)
    const getActiveElementalTypes = useCallback((weaponRunes: WeaponRunes | undefined, weaponKey: string): string[] =>
        activeElementalTypes(weaponRunes, character.activeConditionalDamage, weaponKey), [character.activeConditionalDamage]);

    // Handle opening dicebox with weapon data (including active elemental damage)
    const handleOpenWeaponDiceBox = useCallback((baseWeapon: LoadedWeapon, item: EquippedStrikeItem, isTwoHanded: boolean) => {
        const equippedItem = item as EquippedItem;
        const weaponCustomization = equippedItem.customization as WeaponCustomization | undefined;
        // The Strike's numbers (attack, damage, ticks, degree rules): one builder (weaponStrikeView.ts), called twice for a melee weapon that can be thrown
        // The thrown Strike of a melee weapon that can be thrown is a ranged Strike (Dexterity, ranged-attack and ranged-damage selectors, item:ranged...): the same builder on the weapon as it is when thrown
        const { weapon, weaponRunes, view, range: weaponRange, thrown: thrownView } = buildWeaponStrikeViews(character, baseWeapon, equippedItem, isTwoHanded, runes => getElementalDamage(runes, itemKey(equippedItem)));
        const isAgile = weapon.traits.includes('agile');

        // Get active elemental types for dice coloring
        const activeElementalTypes = getActiveElementalTypes(weaponRunes, itemKey(equippedItem));

        const name = { en: strikeDisplayName(item, weaponRunes, { language: 'en', t }), it: strikeDisplayName(item, weaponRunes, { language: 'it', t }) };
        const weaponData: WeaponRollData = {
            weaponId: weapon.id,
            scopeKey: itemKey(equippedItem),
            nameParts: [
                weaponCustomization?.customName ? { s: weaponCustomization.customName } : baseWeapon.id === FIST_WEAPON_ID ? { k: 'weapons.fist' } : name,
                ...(hasSpiritRageGhostTouch(character) ? [GHOST_TOUCH_NAME_SUFFIX] : []),
            ],
            weaponName: `${name[language]}${hasSpiritRageGhostTouch(character) ? GHOST_TOUCH_NAME_SUFFIX[language] : ''}`,
            damageType: weaponStrikeDamageType(weapon, weaponCustomization?.customDamageType),
            ...view, // attack bonus, the FULL damage (elemental runes included), ticks, typed bonuses, degree rules, critical data: the melee (or ranged) Strike
            isTwoHanded: isTwoHanded,
            isAgile: isAgile,
            mapStep: getPassiveMapStep(character, weapon.traits),
            element: activeElementalTypes.length > 0 ? activeElementalTypes[0] : undefined,  // Legacy: single element for backward compatibility
            elementalTypes: activeElementalTypes.length > 0 ? activeElementalTypes : undefined,  // Array for per-die coloring
            // The range increment the player declares on the roll (ranged and thrown weapons): the window offers 1-6, the penalty comes from the character's rules
            range: weaponRange,
            // A melee weapon that can be thrown: its thrown Strike (the window takes it for an increment 1-6)
            ...(thrownView ? { thrown: thrownView } : {}),
            attackMinD20: getAttackMinD20(character),
            ...deckWeaponKind(weapon),
        };

        // The opening Strike keeps its snapshot. A second attack in this window no longer has Aim or the reload.
        const afterStrike = spendSingleUseStrikeToggles(character, weapon);
        if (afterStrike && view.isRanged) {
            const next = buildWeaponStrikeViews(afterStrike, baseWeapon, equippedItem, isTwoHanded, runes => getElementalDamage(runes, itemKey(equippedItem)));
            weaponData.subsequentAttack = { attackBonus: next.view.attackBonus, existingBonuses: next.view.existingBonuses, range: next.range };
        }
        openDiceBoxWithWeapon(weaponData);
        if (afterStrike) onCharacterUpdate(afterStrike);
    }, [character, onCharacterUpdate, getElementalDamage, getActiveElementalTypes, openDiceBoxWithWeapon, t, language]);

    // Add weapon to character's inventory (Give - free)
    const handleGiveWeapon = (weapon: LoadedWeapon) => {
        const currentEquipment = character.equipment || [];

        // Check if weapon already exists in equipment
        // Weapon already exists: wield ONE copy (other copies keep their own state)
        const wieldedEquipment = wieldActiveWeaponCopy(currentEquipment, weapon.id, weapon.hands as 1 | 2);
        if (wieldedEquipment) {
            onCharacterUpdate({
                ...character,
                equipment: wieldedEquipment,
            });
        } else {
            // Add the weapon to equipment (free, no currency deduction)
            onCharacterUpdate({
                ...character,
                equipment: [...currentEquipment, buildWeaponEquipmentItem(weapon)],
            });
        }

        setShowBrowser(false);
        setSelectedWeapon(null);
    };

    // Buy weapon (deduct currency): always one more copy, even when one is already owned
    const handleBuyWeapon = (weapon: LoadedWeapon) => {
        const costGp = weapon.priceGp;
        const bought = canAfford(character, costGp) ? buyWeaponForCharacter(character, weapon) : null;
        if (!bought) {
            alert(`${t('errors.insufficientFunds') || 'Insufficient funds'}: ${formatCurrency(character.currency, getCurrencyUnits(t))} < ${formatAmount(costGp, language)} ${getCurrencyUnits(t).gp}`);
            return;
        }
        onCharacterUpdate(bought);

        setShowBrowser(false);
        setSelectedWeapon(null);
    };

    // Remove weapon from character's inventory
    // `weaponKey` is itemKey(item): only that copy goes away, other copies of the same weapon keep their customization
    const handleRemoveWeapon = (weaponKey: string) => {
        const currentEquipment = character.equipment || [];
        // A granted weapon (feat / origin) is given once: deleting it is asked, it will not come back
        const target = currentEquipment.find(item => itemKey(item) === weaponKey);
        if (target && !confirmGrantedRemoval([target], 'delete', t, confirm, language, () => ln(allWeapons.find(w => w.id === target.id) ?? { name: target.name }))) return;
        onCharacterUpdate({
            ...character,
            equipment: removeWeaponCopy(currentEquipment, weaponKey),
        });
    };

    // Stow weapon - remove wielded status but keep in inventory with enhanced name
    const cards = getFourberie(character);
    const handleStowWeapon = (weaponKey: string) => {
        if (cards?.active && itemKey(cards.deck) === weaponKey) {
            onCharacterUpdate(recalculateCharacter(setStrikeStance(character, FOURBERIE_STANCE, false)));
            return;
        }
        onCharacterUpdate({
            ...character,
            equipment: stowWeaponCopy(character.equipment, weaponKey, item => {
                // Get weapon data to generate enhanced name
                const weapon = allWeapons.find(w => w.id === item.id);
                if (!weapon) return undefined;

                // Custom name, otherwise runes (beyond the item's built-in ones) and materials
                return getEquippedWeaponDisplayName(item, ln(weapon), { language });
            }),
        });
    };

    // Open weapon options modal
    const handleOpenOptions = (weapon: LoadedWeapon, strikeItem: EquippedItem) => {
        // The modal edits (and saves) the INVENTORY entry: the Strike's own runes are the final ones (handwraps, granted, virtual from an ItemAlteration) and must not end up in the inventory
        const equippedItem = (character.equipment || []).find(e => matchesItemKey(e, itemKey(strikeItem))) ?? strikeItem;
        setSelectedEquippedWeapon({ weapon, equippedItem });
        setShowOptionsModal(true);
    };

    // Save weapon options
    const handleSaveWeaponOptions = (updatedItem: EquippedItem) => {
        const currentEquipment = character.equipment || [];
        const weapon = allWeapons.find(w => w.id === updatedItem.id);
        if (!weapon) {
            // Weapon not found, just save the item as-is
            onCharacterUpdate({
                ...character,
                equipment: currentEquipment.map(item =>
                    matchesItemKey(item, itemKey(updatedItem)) ? updatedItem : item
                ),
            });
            return;
        }

        // Update the item with the enhanced name (custom name, otherwise runes beyond the built-in ones and materials)
        const itemWithEnhancedName = { ...updatedItem, name: getEquippedWeaponDisplayName(updatedItem, ln(weapon), { language }) };

        // Recalculate: a Large weapon adds a derived clumsy 1 (AC, Reflex, Dex skills)
        onCharacterUpdate(recalculateCharacter({
            ...character,
            equipment: currentEquipment.map(item =>
                matchesItemKey(item, itemKey(updatedItem)) ? itemWithEnhancedName : item
            ),
        }));
    };

    // Buy weapon runes (with currency deduction)
    const handleBuyRunes = (updatedItem: EquippedItem, costGp: number) => {
        const newCurrency = deductCurrency(character, costGp);
        if (!newCurrency) {
            alert(`${t('errors.insufficientFunds') || 'Insufficient funds'}`);
            return;
        }
        const currentEquipment = character.equipment || [];
        const weapon = allWeapons.find(w => w.id === updatedItem.id);
        if (!weapon) {
            // Weapon not found, just save the item as-is
            onCharacterUpdate({
                ...character,
                currency: newCurrency,
                equipment: currentEquipment.map(item =>
                    matchesItemKey(item, itemKey(updatedItem)) ? updatedItem : item
                ),
            });
            return;
        }

        // Update the item with the enhanced name (custom name, otherwise runes beyond the built-in ones and materials)
        const itemWithEnhancedName = { ...updatedItem, name: getEquippedWeaponDisplayName(updatedItem, ln(weapon), { language }) };

        onCharacterUpdate(recalculateCharacter({
            ...character,
            currency: newCurrency,
            equipment: currentEquipment.map(item =>
                matchesItemKey(item, itemKey(updatedItem)) ? itemWithEnhancedName : item
            ),
        }));
    };

    // Format modifier (e.g., -2, +5)
    const formatModifier = (value: number) => {
        return value >= 0 ? `+${value}` : `${value}`;
    };

    // Get proficiency display (name and value)
    const getProficiencyDisplay = (category: string) => {
        const profRank = getWeaponProficiencyRank(character, category);
        const profBonus = getWeaponProficiencyBonus(character, category, profRank);

        const profNames: Record<ProficiencyRank, string> = {
            [ProficiencyRank.Untrained]: t('proficiency.untrained') || 'Untrained',
            [ProficiencyRank.Trained]: t('proficiency.trained') || 'Trained',
            [ProficiencyRank.Expert]: t('proficiency.expert') || 'Expert',
            [ProficiencyRank.Master]: t('proficiency.master') || 'Master',
            [ProficiencyRank.Legendary]: t('proficiency.legendary') || 'Legendary',
        };

        // Calculate proficiency level for TEML badges (1=T, 2=E, 3=M, 4=L)
        const profLevel = profRank;

        // Include ability modifier in displayed value so players see their total attack bonus
        // Use STR for melee weapons, DEX for ranged
        const strMod = getAbilityModifier(character.abilityScores.str);
        const dexMod = getAbilityModifier(character.abilityScores.dex);

        // Use the higher of STR/DEX as a default display value
        // (Most weapon categories have both melee and ranged options)
        const abilityMod = Math.max(strMod, dexMod);

        // Calculate raw proficiency bonus (without level for display)
        const rawProfBonus = profRank * 2;

        const totalBonus = profBonus > 0 ? profBonus + abilityMod : 0;

        return {
            name: profNames[profRank],
            value: totalBonus,
            profLevel,
            abilityMod,
            rawProfBonus
        };
    };

    // Get equipped weapons with full weapon data
    const equippedWeapons = useMemo(() => getEquippedStrikeItems(character, allWeapons, { includeInactive: true }), [character, allWeapons]);
    const supportCompanions = useMemo(() => getSupportCompanions(character), [character]);

    const handwrapsItem = getHandwrapsItem(character);

    // ===== COMMANDER TACTICS SELECTION =====
    const showTactics = hasTactics(character); // Commander (first or second class) or Commander Dedication
    const maxPreparedTactics = showTactics ? getMaxPreparedTactics(character) : 0;
    const preparedTacticIds = showTactics ? getPreparedTacticIds(character) : [];

    // Tactics of the folio the character can use now
    const knownTactics = useMemo(() => {
        const knownIds = getFolioTacticIds(character);
        if (knownIds.length === 0) return [];
        return getTactics().filter(t => knownIds.includes(t.id));
    }, [character]);

    // Toggle tactic preparation
    const handleToggleTactic = (tacticId: string) => {
        const next = togglePreparedTacticOnCharacter(character, tacticId);
        if (next) onCharacterUpdate(next);
    };

    const stances = getAvailableStrikeStances(character);
    const activeToggle = getActiveStrikeStance(character)?.toggle;
    return (
        <div className="weapons-panel">
            <div className="panel-header">
                <h3>{t('tabs.weapons') || 'Weapons'}</h3>
                {editModeToggle && <button type="button" className="header-btn" aria-pressed={editing}
                    onClick={() => setEditing(on => !on)}>
                    {t(editing ? 'phone.finishEditing' : 'actions.edit')}
                </button>}
                <button className="header-btn" onClick={() => setShowBrowser(true)}>
                    + {t('actions.addWeapon') || 'Add Weapon'}
                </button>
            </div>

            {needsWeaponImplementChoice(character) && <p className="empty-state-hint">{t('thaumaturge.chooseWeaponImplement')}</p>}

            {/* ===== WEAPON PROFICIENCIES ===== */}
            <div className="weapon-proficiencies-header">
                <div className="weapon-proficiencies-grid">
                    {[
                        { key: 'simple', label: t('weaponProficiency.simple') || 'Simple' },
                        { key: 'martial', label: t('weaponProficiency.martial') || 'Martial' },
                        { key: 'advanced', label: t('weaponProficiency.advanced') || 'Advanced' },
                        { key: 'unarmed', label: t('weaponProficiency.unarmed') || 'Unarmed' }
                    ].map(({ key, label }) => {
                        const profData = getProficiencyDisplay(key);
                        // Convert internal rank to 1-4 scale for badges
                        // Trained(2) -> 1, Expert(4) -> 2, Master(6) -> 3, Legendary(8) -> 4
                        const badgeCount = profData.profLevel / 2;

                        return (
                            <div key={key} className="weapon-prof-item">
                                <span className="weapon-prof-label">{label}</span>
                                {/* Senza badge attivo (Non addestrato) il rango si legge dal contenitore: title + etichetta accessibile */}
                                <div
                                    className="proficiency-badges"
                                    {...(badgeCount < 1 ? { role: 'group', title: t('proficiency.untrained'), 'aria-label': t('proficiency.untrained') } : {})}
                                >
                                    {(['trained', 'expert', 'master', 'legendary'] as const).map((rank, idx) => (
                                        <span
                                            key={rank}
                                            className={`prof-badge ${idx + 1 <= badgeCount ? 'active' : ''}`}
                                            title={t(`proficiency.${rank}`)}
                                        >
                                            {t(`prof.short.${rank}`)}
                                        </span>
                                    ))}
                                </div>
                                <span className="prof-total">{formatModifier(profData.value)}</span>
                            </div>
                        );
                    })}
                </div>
            </div>


            {/* ===== COMMANDER DAILY TACTICS ===== */}
            {showTactics && (
                <div className="commander-tactics-section">
                    <div className="section-header">
                        <h4>{t('commander.dailyTactics') || 'Daily Tactics'}</h4>
                        <span className="tactics-count">
                            {preparedTacticIds.length} / {maxPreparedTactics}
                        </span>
                    </div>

                    {knownTactics.length === 0 ? (
                        <div className="empty-state-small">
                            <p>{t('commander.noKnownTactics') || 'No tactics selected yet. Go to level selection to choose your tactics.'}</p>
                        </div>
                    ) : (
                        <div className="tactics-slots">
                            {knownTactics.map(tactic => {
                                const isPrepared = preparedTacticIds.includes(tactic.id);
                                const stop = bannerStop(character, tactic);
                                return (
                                    <div
                                        key={tactic.id}
                                        {...selectionRow(isPrepared)}
                                        className={`tactic-slot ${isPrepared ? 'prepared' : ''}`}
                                        onClick={() => handleToggleTactic(tactic.id)}
                                        title={ln(tactic)}
                                    >
                                        <div className="tactic-slot-header">
                                            <span className="tactic-slot-name">{ln(tactic)}</span>
                                            <span className="tactic-slot-action">
                                                <ActionIcon cost={tactic.cost} />
                                            </span>
                                        </div>
                                        <div className="tactic-slot-tier">
                                            {t(tacticTierKey(hasDedicationTactics(character), tactic.tacticTier)) || tactic.tacticTier}
                                        </div>
                                        {stop && <p className="tactic-banner-off">{t(BANNER_STOP_KEY[stop])}</p>}
                                        <div className="tactic-slot-status">
                                            <Icon name={isPrepared ? 'check' : 'empty'} label={isPrepared ? t('commander.prepared') : undefined} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            {cards && <div className="weapon-stance-bar">
                <span>{ln(cards.feat)}</span>
                {allWeapons.filter(w => w.name === 'Dagger' || w.name === 'Dart').map(w => {
                    const value = w.name.toLowerCase();
                    const active = !!cards.active && cards.choice === value;
                    return <button key={w.id} className={`header-btn ${active ? 'active' : ''}`}
                        aria-pressed={active} title={t('featChoice.cardWeapon')} onClick={() => {
                            const next = setStrikeStance(character, FOURBERIE_STANCE, !active);
                            // feats-grezzo: indice della copia efficace nell'elenco completo del piano.
                            const index = character.feats.indexOf(cards.entry);
                            onCharacterUpdate(active ? recalculateCharacter(next)
                                : setFeatPlanChoice(next, index, 'cardWeapon', value));
                        }}>{active && <Icon name="check" />}{ln(w)}</button>;
                })}
            </div>}
            {stances.length > 0 && (
                <div className="weapon-stance-bar">
                    <span>{t('weapons.strikeStance') || 'Stance'}:</span>
                    {stances.map(st => {
                        const active = activeToggle === st.toggle;
                        const reason = active ? undefined : 'parts' in st
                            ? fusionBlock(character, st) : singleStanceBlock(character, st.toggle.slice('stance:'.length));
                        const id = `${stanceId}-${st.toggle}`;
                        return <span className="weapon-stance-option" key={st.toggle}>
                            <button
                                className={`header-btn ${active ? 'active' : ''}`}
                                aria-pressed={active}
                                disabled={!!reason}
                                aria-describedby={reason ? id : undefined}
                                title={'parts' in st ? (language === 'it' ? st.descriptionIt : st.description) : t(stanceHintKey(st))}
                                onClick={() => onCharacterUpdate(recalculateCharacter(setStrikeStance(character, st.toggle, !active)))}
                            >
                                {active && <Icon name="check" />}{language === 'it' ? st.nameIt : st.name}
                            </button>
                            {reason && <small id={id}>{t(reason)}</small>}
                        </span>;
                    })}
                </div>
            )}

            {/* Bespell Strikes: the type of the extra damage (the spell just cast; force by default). The extra damage itself is a tick the player arms on the Strike */}
            {hasBespellStrikes(character) && (
                <div className="weapon-stance-bar" data-testid="bespell-bar">
                    <label title={t('bespell.hint')}>
                        <span>{t('bespell.damageType')}: </span>
                        <select value={getBespellDamageType(character)} data-testid="bespell-type"
                            onChange={e => onCharacterUpdate({ ...character, bespellStrikesType: e.target.value === 'force' ? undefined : e.target.value })}>
                            {BESPELL_DAMAGE_TYPES.map(type => <option key={type} value={type}>{t(`damage.${type}`)}</option>)}
                        </select>
                    </label>
                </div>
            )}

            {character.equipment?.filter(e => e.wielded && missingCustomGear(e.id, 'weapons')).map(item => (
                <div className="weapon-card" key={itemKey(item)}>
                    <span>{t('customPackUi.missing')} · {item.name || item.id}</span>
                    <button className="stow-weapon-btn" onClick={() => handleStowWeapon(itemKey(item))} aria-label={t('actions.stow')}>
                        <Icon name="chest" />
                    </button>
                    <button className="remove-weapon-btn" onClick={() => handleRemoveWeapon(itemKey(item))} aria-label={t('actions.remove')}>
                        <Icon name="trash" />
                    </button>
                </div>
            ))}
            {equippedWeapons.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon" aria-hidden="true"><Icon name="swords" /></div>
                    <p>{t('builder.noWeapons') || 'No weapons equipped.'}</p>
                    <p className="empty-state-hint">
                        {t('builder.addWeaponHint') || 'Add a weapon to calculate attack bonuses.'}
                    </p>
                    <button className="add-btn" onClick={() => setShowBrowser(true)}>
                        + {t('actions.addWeapon') || 'Add Weapon'}
                    </button>
                </div>
            ) : (
                <div className="weapons-list">
                    <SpellstrikeRow character={character} onCharacterUpdate={onCharacterUpdate} />
                    <EldritchShotRow character={character} onCharacterUpdate={onCharacterUpdate}
                        hasBowOrCrossbow={equippedWeapons.some(w => !(w as { grantedInactive?: boolean }).grantedInactive && isEldritchShotWeapon(w.weaponData))} />
                    {equippedWeapons.map((item, itemIndex) => {
                        // The strike items are the inventory entries (plus the synthetic fist / shield bash): the granted flags live on the entry
                        const entry = item as EquippedItem;
                        // Everything a Strike line shows (traits, runes, MAP, attack, name, damage text, crit spec) comes from
                        // utils/strikeData.ts, the same function the print sheet reads
                        const {
                            weapon, isTwoHanded, weaponRunes, secondGloves, weaponCustomization, hasTwoHand, gripTitle, gripNote, isAgile, inactive, baseAttackBonus, attackWithMAP,
                            displayName, alloyNames, traitBadges, damageBreakdown, damageText, hitEffect, critSpecEffect, critSpecEnabled, reachFt,
                        } = getStrikeLine(character, item, { language, t });

                        return (
                            <div key={(item as { instanceId?: string }).instanceId ?? `${item.id}-${itemIndex}`} className={`weapon-card${isInactiveGrantedItem(entry) ? ' granted-inactive' : ''}`}>
                                {/* Header with name, options button, stow button and remove button */}
                                <div className="weapon-header">
                                    <div className="weapon-title-section">
                                        <span className="weapon-name" title={ln(weapon)}>{displayName}{alloyNames}</span>
                                        <GrantedItemBadge character={character} item={entry} />
                                        {showTools && item.isFist && !item.isShieldBash && !isMindWeapon(weapon) && handwrapsItem && (
                                        <button
                                            className="weapon-options-btn"
                                            onClick={() => handleOpenOptions(allWeapons.find(w => w.id === HANDWRAPS_ID) ?? weapon, handwrapsItem)}
                                            title={(t('weapons.handwrapsRunes') || 'Handwraps of Mighty Blows runes') + (handwrapsItem.invested ? '' : ` (${t('weapons.handwrapsNotInvested')})`)}
                                            aria-label={(t('weapons.handwrapsRunes') || 'Handwraps of Mighty Blows runes') + (handwrapsItem.invested ? '' : ` (${t('weapons.handwrapsNotInvested')})`)}
                                        >
                                            <Icon name="settings" />
                                        </button>
                                        )}
                                        {showTools && touchControls && !item.isFist && (() => {
                                            const position = character.equipment.findIndex(entry => itemKey(entry) === itemKey(item));
                                            const weaponPositions = character.equipment.flatMap((entry, index) => entry.wielded && !isShelvedSeed(entry) && allWeapons.some(weapon => weapon.id === entry.id) ? [index] : []);
                                            const order = weaponPositions.indexOf(position);
                                            return <>{([-1, 1] as const).map(direction => <button type="button" key={direction} className="weapon-options-btn" aria-label={`${t(direction < 0 ? 'mobileSheet.moveUp' : 'mobileSheet.moveDown')}: ${displayName}`} disabled={order < 0 || order + direction < 0 || order + direction >= weaponPositions.length} onClick={() => onCharacterUpdate({ ...character, equipment: moveInventoryItem(character.equipment, position, weaponPositions[order + direction]) })}><Icon name={direction < 0 ? 'arrow-up' : 'arrow-down'} /></button>)}</>;
                                        })()}
                                        {!item.isFist && !isInactiveGrantedItem(entry) && isInvestableWeaponOrArmor(item) && (
                                            <InvestToggle item={item} character={character} onCharacterUpdate={onCharacterUpdate} />
                                        )}
                                        {showTools && !item.isFist && (<>
                                        <button
                                            className="weapon-options-btn"
                                            onClick={() => handleOpenOptions(allWeapons.find(w => w.id === item.id) ?? weapon, item)}
                                            {...inactiveUseButtonProps(entry, t, t('weapons.options') || 'Weapon Options')}
                                            aria-label={t('weapons.options') || 'Weapon Options'}
                                        >
                                            <Icon name="settings" />
                                        </button>
                                        <button
                                            className="stow-weapon-btn"
                                            onClick={() => handleStowWeapon(itemKey(item))}
                                            {...inactiveUseButtonProps(entry, t, t('actions.stow') || 'Stow')}
                                            aria-label={t('actions.stow') || 'Stow'}
                                        >
                                            <Icon name="chest" />
                                        </button>
                                        <button
                                            className="remove-weapon-btn"
                                            onClick={() => handleRemoveWeapon(itemKey(item))}
                                            title={t('actions.remove') || 'Remove'}
                                            aria-label={t('actions.remove') || 'Remove'}
                                        >
                                            <Icon name="trash" />
                                        </button>
                                        </>)}
                                    </div>
                                    <div className="weapon-traits">
                                        {/* Custom weapon free-text traits first, then the weapon's own traits, then its materials (strikeData.ts) */}
                                        {traitBadges.map(badge => (
                                            <span key={badge.key} className="weapon-trait">{badge.label}</span>
                                        ))}
                                    </div>
                                    {!item.isFist && weaponCustomization?.isLarge && (
                                        <label className="weapon-stat-row" style={{ display: 'flex', gap: '6px', alignItems: 'center', fontSize: '0.85em' }} title={t('weapons.largeClumsyHint')}>
                                            <input
                                                type="checkbox"
                                                checked={hasLargeWeaponClumsy(character)}
                                                onChange={e => {
                                                    const rest = (character.activeToggles || []).filter(x => x !== LARGE_WEAPON_NO_CLUMSY_TOGGLE);
                                                    onCharacterUpdate(recalculateCharacter({ ...character, activeToggles: e.target.checked ? rest : [...rest, LARGE_WEAPON_NO_CLUMSY_TOGGLE] }));
                                                }}
                                            />
                                            {' '}{t('weapons.largeClumsy')}
                                        </label>
                                    )}
                                    {hasPerfectedForm(character) && (
                                        <label className="weapon-stat-row" title={t('monk.perfectedFormHint')}>
                                            <input
                                                type="checkbox"
                                                checked={(character.activeToggles || []).includes(PERFECTED_FORM_TOGGLE)}
                                                onChange={e => {
                                                    const rest = (character.activeToggles || []).filter(x => x !== PERFECTED_FORM_TOGGLE);
                                                    onCharacterUpdate({ ...character, activeToggles: e.target.checked ? [...rest, PERFECTED_FORM_TOGGLE] : rest });
                                                }}
                                            />
                                            {' '}{t('monk.perfectedForm')}
                                        </label>
                                    )}
                                    {/* Loaded ammunition (loadedAmmo.ts): the ammunition whose own rules change the Strike (Awakened shots, Ghost Ammunition) applies only to the
                                        weapon it is loaded in, picked here; same select markup as the Dynamo configuration (no CSS of its own) */}
                                    {!item.isFist && !item.isGranted && entry.instanceId && (() => {
                                        const options = compatibleAmmoOptions(character, weapon);
                                        const current = character.loadedAmmo?.[entry.instanceId!] ?? '';
                                        if (options.length === 0 && !current) return null;
                                        return (
                                            <label className="weapon-stat-row" title={t('weapons.loadedAmmoHint')}>
                                                {t('weapons.loadedAmmo')}{' '}
                                                <select
                                                    aria-label={t('weapons.loadedAmmo')}
                                                    value={options.includes(current) ? current : ''}
                                                    onChange={e => onCharacterUpdate(recalculateCharacter(setLoadedAmmo(character, entry.instanceId!, e.target.value)))}
                                                >
                                                    <option value="">{current && !options.includes(current) ? t('weapons.loadedAmmoGone') : t('weapons.loadedAmmoNone')}</option>
                                                    {options.map(id => <option key={id} value={id}>{ammoOptionLabel(character, id, language)}</option>)}
                                                </select>
                                            </label>
                                        );
                                    })()}
                                    {/* Modular Dynamo: the configuration that is on (sheet state `dynamo-config:<id>`, none = the initial one); the Strike row, the dice and the print sheet read it */}
                                    {item.id === STERLING_DYNAMO_STRIKE_ID && (() => {
                                        const configs = getAvailableDynamoConfigs(character);
                                        if (configs.length === 0) return null;
                                        return (
                                            <label className="weapon-stat-row" title={t('weapons.dynamoConfigHint')}>
                                                {t('weapons.dynamoConfig')}{' '}
                                                <select
                                                    aria-label={t('weapons.dynamoConfig')}
                                                    value={getActiveDynamoConfig(character)?.id ?? ''}
                                                    onChange={e => onCharacterUpdate(recalculateCharacter(setDynamoConfig(character, e.target.value || null)))}
                                                >
                                                    <option value="">{t('weapons.dynamoConfigInitial')}</option>
                                                    {configs.map(c => <option key={c.id} value={c.id}>{language === 'it' ? c.nameIt : c.nameEn}</option>)}
                                                </select>
                                            </label>
                                        );
                                    })()}
                                </div>

                                {/* Attack section with MAP display */}
                                <div className="weapon-attack-section">
                                    <div className="attack-info-row">
                                        <div className="attack-label">{t('weapons.attack') || 'Attack'}</div>
                                        <div className="attack-bonus-display">
                                            <span className="attack-bonus-value">{attackWithMAP}</span>
                                            {isAgile && (
                                                <span className="agile-indicator" title={t('weapons.agileTrait') || 'Agile: Reduced MAP penalties'}><Icon name="agile" label={t('weapons.agileTrait') || 'Agile: Reduced MAP penalties'} /></span>
                                            )}
                                        </div>
                                    </div>
                                    {/* rangeIsMax: a granted Strike with only a maximum range (Sprite's Spark, quills, Rod of Razors): no increments, so no increment line or range choice */}
                                    {(hasRangeIncrement(weapon) || (weapon.rangeIsMax && (weapon.range ?? 0) > 0)) && (() => {
                                        const range = getWeaponRange(character, weapon, weaponRunes);
                                        return (
                                            <div className="weapon-range-row" style={{ fontSize: '0.85em', margin: '4px 0' }}>
                                                <span>
                                                    <Icon name="target" /> {weapon.rangeIsMax
                                                        ? t('weapons.rangeMaxOnly').replace('{max}', distanceNumber(range.max ?? 0, language))
                                                        : range.increment === null
                                                        ? t('weapons.rangeUnknown')
                                                        : t('weapons.rangeLine').replace('{inc}', distanceNumber(range.increment, language)).replace('{max}', distanceNumber(range.max ?? range.increment, language))}
                                                    {range.farShot && range.increment !== null && ` · ${t('weapons.rangeFarShot')}`}
                                                    {range.impossible && range.increment !== null && ` · ${t('weapons.rangeImpossible')}`}
                                                </span>
                                                {/* The penalties the character ignores or reduces (Hunt Prey, Far Throw, Triangulate...) are applied by the range choice of the attack window */}
                                            </div>
                                        );
                                    })()}
                                    {/* Reach of a melee Strike (size, Jotun's Heart, the reach trait), where a ranged Strike shows its range increment (strikeReach.ts) */}
                                    {reachFt !== null && (
                                        <div className="weapon-stat-row weapon-reach-row">
                                            <span><Icon name="target" /> {t('weapons.reachLine').replace('{n}', distanceNumber(reachFt, language))}</span>
                                        </div>
                                    )}
                                    {/* Jotun's Battle Stance: the stance is a state the player enters (toggle on the card, next to the reach it changes) */}
                                    {reachFt !== null && hasJotunBattleStance(character) && (
                                        <label className="weapon-stat-row crit-spec-row" title={t('weapons.jotunStanceHint')}>
                                            <input
                                                type="checkbox"
                                                checked={isJotunBattleStanceOn(character)}
                                                onChange={e => onCharacterUpdate(recalculateCharacter(setSituationToggle(character, JOTUN_STANCE_TOGGLE, e.target.checked)))}
                                            />
                                            <span>{jotunStanceName(language)}</span>
                                        </label>
                                    )}
                                    {getRangerStrikeReminders(character).map(r => (
                                        <div key={r} style={{ fontSize: '0.85em', margin: '4px 0' }}><Icon name="hierarchy" /> {t(`weapons.rangerReminder.${r}`)}</div>
                                    ))}
                                    {gripNote && <div className="weapon-grip-note"><Icon name="hierarchy" /> {gripNote}</div>}
                                    {secondGloves && <div className="weapon-grip-note" data-testid="second-gloves-note"><Icon name="hierarchy" /> {t('weapons.secondGloves')}</div>}
                                    <div className="weapon-controls">
                                        {weapon.meleeUsage && (
                                            <button className="two-hand-toggle" disabled={inactive}
                                                title={t(weapon.rangedGroup ? 'weapons.switchRanged' : 'weapons.switchMelee')}
                                                onClick={() => onCharacterUpdate({ ...character, equipment: toggleCombinationMode(character.equipment, itemKey(item)) })}>
                                                {t(weapon.rangedGroup ? 'weapons.melee' : 'weapons.ranged')}
                                            </button>
                                        )}
                                        {weapon.traits.includes('kickback') && getAbilityModifier(character.abilityScores.str) < 2 && (
                                            <button className={`two-hand-toggle ${weapon.stabilized ? 'active' : ''}`} disabled={inactive}
                                                aria-pressed={!!weapon.stabilized}
                                                onClick={() => onCharacterUpdate({ ...character, equipment: toggleWeaponSupport(character.equipment, itemKey(item)) })}>
                                                {t('weapons.stabilized')}
                                            </button>
                                        )}
                                        {/* Two-Hand Toggle */}
                                        {hasTwoHand && (
                                            <button
                                                className={`two-hand-toggle ${isTwoHanded ? 'active' : ''}`}
                                                onClick={() => toggleTwoHand(itemKey(item))}
                                                {...inactiveUseButtonProps(entry, t, gripTitle)}
                                                aria-label={inactive ? t('grantedItem.inactiveCannotUse') : gripTitle}
                                            >
                                                {isTwoHanded ? '2H' : '1H'}
                                            </button>
                                        )}

                                        {/* Single Attack Button - opens dicebox with weapon actions */}
                                        <button
                                            className="attack-btn main-attack"
                                            onClick={() => handleOpenWeaponDiceBox(weapon, item, isTwoHanded)}
                                            {...inactiveUseButtonProps(entry, t, `${t('weapons.rollAttack') || 'Roll Attack'}: ${displayName}${alloyNames} ${baseAttackBonus >= 0 ? '+' : ''}${baseAttackBonus}`)}
                                            aria-label={inactive ? t('grantedItem.inactiveCannotUse') : `${t('weapons.rollAttack') || 'Roll Attack'}: ${displayName}${alloyNames} ${baseAttackBonus >= 0 ? '+' : ''}${baseAttackBonus}`}
                                        >
                                            <Icon name="dice-d20" size={20} />
                                        </button>
                                    </div>
                                </div>

                                {/* Damage and stats section */}
                                <div className="weapon-stats-section">
                                    {/* Damage row - inline display with all components */}
                                    {(() => {
                                        // damageBreakdown and damageText come from getStrikeLine (utils/strikeData.ts)
                                        const weaponKey = itemKey(item);
                                        const elementalRunes = getElementalRuneDisplays(damageBreakdown, activeRunesOf(character.activeConditionalDamage, weaponKey));
                                        // The other Strikes that carry the same rune (an old switch with no weapon is turned into one per weapon when this one is touched)
                                        const otherKeysWith = (runeId: string) => equippedWeapons.filter(o => itemKey(o) !== weaponKey && ((o.runes as WeaponRunes | undefined)?.propertyRunes ?? []).includes(runeId)).map(o => itemKey(o));

                                        return (
                                            <>
                                                {hitEffect ? <p>{hitEffect}</p> : <div className="weapon-stat-row damage-row">
                                                    <span className="stat-label">{t('stats.damage') || 'Damage'}:</span>
                                                    <StrikeDamageValue damageText={damageText} baseType={damageBreakdown.base[0]?.damageType} scopeKey={itemKey(item)} language={language} />
                                                </div>}

                                                {(() => {
                                                    const strikeMods = getWeaponOptionalModifiers(character, weapon, weaponRunes, weaponCustomization, itemKey(item), { excludeMap: true, hands: isTwoHanded ? 2 : 1 });
                                                    return (
                                                        <>
                                                            <OptionalModifierTicks compact mods={strikeMods} strike={{ scope: weaponKey }} />
                                                            <PersistentStrikeButtons compact mods={strikeMods} strikeName={`${displayName}${hasSpiritRageGhostTouch(character) ? GHOST_TOUCH_NAME_SUFFIX[language === 'it' ? 'it' : 'en'] : ''}`} />
                                                        </>
                                                    );
                                                })()}

                                                {/* Holy rune: the Hit Points of Holy Healing, once per day (the resolved runes: Blessed Armament too) */}
                                                {!inactive && weaponRunes?.propertyRunes?.includes('holy') && (
                                                    <HolyHealingControl character={character} strikeKey={weaponKey} onCharacterUpdate={onCharacterUpdate} />
                                                )}

                                                {/* Elemental Rune Toggles */}
                                                {elementalRunes.length > 0 && (
                                                    <div className="elemental-runes-row">
                                                        {elementalRunes.map(rune => (
                                                            <label
                                                                key={rune.id}
                                                                className={`elemental-rune-toggle ${rune.isActive ? 'active' : ''}`}
                                                                title={language === 'it' ? rune.nameIt || rune.name : rune.name}
                                                            >
                                                                <input
                                                                    type="checkbox"
                                                                    checked={rune.isActive}
                                                                    onChange={() => toggleConditionalDamage(weaponKey, rune.id, otherKeysWith(rune.id))}
                                                                />
                                                                <span className={`rune-type ${rune.damageType}`}>
                                                                    {rune.dice} <DamageTypeIcon type={rune.damageType} language={language} />
                                                                </span>
                                                            </label>
                                                        ))}
                                                    </div>
                                                )}
                                            </>
                                        );
                                    })()}


                                    {/* Azione Supporto del compagno animale: il beneficio vale per tutti i Colpi fino all'inizio del turno seguente (companionSupport.ts) */}
                                    {!isInactiveGrantedItem(entry) && supportCompanions.map(support => {
                                        const on = isCompanionSupporting(character, support.petId);
                                        const lang = language === 'it' ? 'it' : 'en';
                                        return (
                                            <React.Fragment key={support.petId}>
                                                <label className="weapon-stat-row crit-spec-row" data-testid="companion-support-toggle" title={t('weapons.companionSupportHint')}>
                                                    <input type="checkbox" checked={on} onChange={e => onCharacterUpdate(setCompanionSupport(character, support.petId, e.target.checked))} />
                                                    <span className="crit-spec-effect-text">{t('weapons.companionSupport')}: {support.label[lang]}</span>
                                                </label>
                                                {on && (
                                                    <div className="weapon-stat-row crit-spec-row" data-testid="companion-support-text">
                                                        <Icon name="hierarchy" /> <span className="crit-spec-effect-text">{support.description[lang]}</span>
                                                    </div>
                                                )}
                                            </React.Fragment>
                                        );
                                    })}

                                    {/* Spunte della specializzazione critica che dipendono da una condizione che la scheda non traccia (preda, composizione, acqua) */}
                                    {([
                                        { key: 'ranger', show: hasRangerPreyCritSpec(character), checked: isRangerPreyCritSpecOn(character), toggle: RANGER_CRIT_SPEC_TOGGLE, label: 'weapons.rangerCritSpec' },
                                        { key: 'bard', show: hasBardCompositionCritSpec(character), checked: isBardCompositionOn(character), toggle: BARD_COMPOSITION_TOGGLE, label: 'weapons.bardCritSpec' },
                                        // Solo sulle armi in cui sei esperto: sulle altre la spunta non produrrebbe nulla
                                        { key: 'undersea', show: hasUnderseaPrivateerCritSpec(character, weapon), checked: isUnderseaPrivateerCritSpecOn(character, weapon), toggle: UNDERSEA_PRIVATEER_TOGGLE, label: 'weapons.underseaPrivateerCritSpec' },
                                    ]).filter(row => row.show).map(row => (
                                        <label key={row.key} className="weapon-stat-row crit-spec-row" style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                            <input
                                                type="checkbox"
                                                checked={row.checked}
                                                onChange={e => onCharacterUpdate(recalculateCharacter(setSituationToggle(character, row.toggle, e.target.checked)))}
                                            />
                                            <span>{t(row.label)}</span>
                                        </label>
                                    ))}
                                    {critSpecEffect && (
                                        <div className="weapon-stat-row crit-spec-row" style={{ fontSize: '0.85em' }}>
                                            <Icon name="hierarchy" /> <span className="crit-spec-effect-text">{critSpecEffect}</span>
                                        </div>
                                    )}
                                    {/* Critical Specialization Effect */}
                                    {critSpecEnabled && (
                                        <div className="weapon-stat-row crit-spec-row">
                                            <span className="stat-label">{t('weapons.criticalSpecialization') || 'Crit Spec'}:</span>
                                            <span className="stat-value crit-spec-enabled"><Icon name="check" /> {t('ui.enabled')}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}



            {/* Weapon Browser Modal */}
            {showBrowser && (
                <div className="modal-overlay" onClick={() => setShowBrowser(false)}>
                    <div className="weapon-browser-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{t('browser.weapons') || 'Weapon Browser'}</h3>
                            <button className="modal-close" onClick={() => setShowBrowser(false)} aria-label={t('ui.close') || 'Close'}><Icon name="close" /></button>
                        </div>

                        <div className="browser-filters">
                            <input
                                type="text"
                                placeholder={t('search.placeholder') || 'Search weapons...'}
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                className="search-input"
                            />
                            <BrowserFiltersToggle />
                            <div className="category-filters">
                                {(['all', 'simple', 'martial', 'advanced'] as const).map(cat => (
                                    <button
                                        key={cat}
                                        className={`filter-btn ${categoryFilter === cat ? 'active' : ''}`}
                                        onClick={() => setCategoryFilter(cat)}
                                    >
                                        {cat === 'all' ? t('filters.all') || 'All' : t(`weaponProficiency.${cat}`)}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div className="browser-content">
                            <div className="weapon-list">
                                <button className="header-btn custom-item-create-btn" onClick={() => setShowGearForm(true)}>{t('customItemUi.createWeapon')}</button>
                                {filteredWeapons.map(weapon => (
                                    <div
                                        key={weapon.id}
                                        {...selectionRow(selectedWeapon?.id === weapon.id)}
                                        className={`weapon-list-item ${selectedWeapon?.id === weapon.id ? 'selected' : ''}`}
                                        onClick={() => setSelectedWeapon(weapon)}
                                    >
                                        <span className="weapon-item-name">{ln(weapon)}<FormerNameNote find={findFormer} category="equipment" item={weapon} query={searchQuery} /></span>
                                        <span className="weapon-item-category">{categoryLabel(weapon.category)}</span>
                                        <span className="weapon-item-damage">{weapon.damage}</span>
                                    </div>
                                ))}
                            </div>

                            {selectedWeapon && (
                                <div className="weapon-detail">
                                    <h4>{ln(selectedWeapon)}</h4>
                                    <div className="weapon-detail-grid">
                                        <div className="detail-row">
                                            <span className="detail-label">{t('browse.category')}</span>
                                            <span className="detail-value">{categoryLabel(selectedWeapon.category)}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="detail-label">{t('ui.group')}</span>
                                            <span className="detail-value">{weaponGroupLabel(selectedWeapon.group, language === 'it' ? 'it' : 'en')}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="detail-label">{t('browse.damage')}</span>
                                            <span className="detail-value">{selectedWeapon.damage} <DamageTypeIcon type={selectedWeapon.damageType} language={language} /></span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="detail-label">{t('stats.hands')}</span>
                                            <span className="detail-value">{selectedWeapon.hands}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="detail-label">{t('browse.price')}</span>
                                            <span className="detail-value">{formatAmount(selectedWeapon.priceGp, language)} {getCurrencyUnits(t).gp}</span>
                                        </div>
                                        {hasRangeIncrement(selectedWeapon) && (() => {
                                            const range = getWeaponRange(character, selectedWeapon);
                                            return (
                                                <div className="detail-row">
                                                    <span className="detail-label">{t('ui.range')}</span>
                                                    <span className="detail-value">
                                                        {range.increment === null ? '—' : `${formatDistance(range.increment, language)} (max ${formatDistance(range.max ?? range.increment, language)})`}
                                                        {range.farShot && range.increment !== null && ` · ${t('weapons.rangeFarShot')}`}
                                                    </span>
                                                </div>
                                            );
                                        })()}
                                        {selectedWeapon.rangeIsMax && (selectedWeapon.range ?? 0) > 0 && (
                                            <div className="detail-row">
                                                <span className="detail-label">{t('ui.range')}</span>
                                                <span className="detail-value">{t('weapons.rangeMaxOnly').replace('{max}', distanceNumber(selectedWeapon.range ?? 0, language))}</span>
                                            </div>
                                        )}
                                    </div>
                                    {selectedWeapon.traits.length > 0 && (
                                        <div className="weapon-traits-section">
                                            <span className="detail-label">{t('ui.traits')}</span>
                                            <div className="traits-list">
                                                {selectedWeapon.traits.map(trait => (
                                                    <span key={trait} className="trait-tag">{strikeTraitText(trait, language, t, traitTr)}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    <p className="weapon-description">{ld(selectedWeapon)}</p>
                                    <div className="weapon-action-buttons">
                                        <button
                                            className="buy-weapon-btn"
                                            onClick={() => handleBuyWeapon(selectedWeapon)}
                                            disabled={!canAfford(character, selectedWeapon.priceGp)}
                                            title={`${t('actions.buy') || 'Buy'}: ${formatAmount(selectedWeapon.priceGp, language)} ${getCurrencyUnits(t).gp}`}
                                        >
                                            <Icon name="coins" /> {t('actions.buy') || 'Buy'} ({formatAmount(selectedWeapon.priceGp, language)} {getCurrencyUnits(t).gp})
                                        </button>
                                        <button
                                            className="give-weapon-btn"
                                            onClick={() => handleGiveWeapon(selectedWeapon)}
                                            title={useOwned ? undefined : t('actions.giveHint')}
                                        >
                                            <Icon name={useOwned ? 'check' : 'gift'} /> {useOwned ? t('actions.useOwned') : t('actions.give')}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {showGearForm && (
                <CustomGearModal kind="weapons" onClose={() => setShowGearForm(false)} onSaved={() => setShowGearForm(false)} />
            )}

            {/* Weapon Options Modal */}
            {showOptionsModal && selectedEquippedWeapon && (
                <WeaponOptionsModal
                    character={character}
                    weapon={selectedEquippedWeapon.weapon}
                    equippedWeapon={selectedEquippedWeapon.equippedItem}
                    onClose={() => setShowOptionsModal(false)}
                    onSave={handleSaveWeaponOptions}
                    onBuyRunes={handleBuyRunes}
                    getPreview={draftItem => {
                        // Same chain as equippedWeapons, applied to the options still being edited
                        const def = allWeapons.find(w => w.id === draftItem.id);
                        if (!def) return null;
                        // The damage the weapon's own rules give (Hyldarf's Fang 2d6 fire): the saved item never holds it, the preview derives it like the card does
                        draftItem = { ...draftItem, ruleExtraDamage: deriveRuleExtraDamage(def.rules as Array<Record<string, unknown>> | undefined, { toggles: getEffectiveToggles(character), weaponDamageType: def.damageType }) };
                        const own = applyWeaponOwnDamageType(def, draftItem.ruleChoices);
                        const innovated = draftItem.innovation === 'weapon' ? applyWeaponInnovation(character, own) : own;
                        const altered = applyAgileShieldGripTrait(applyWeaponCustomOptions(
                            applyMonkStrikeAlterations(applyDeadlySimplicity(character, innovated), character),
                            draftItem.customization as WeaponCustomization | undefined
                        ), character);
                        // like the Strike data of the card, the weapon says which inventory entry it is: what a bound weapon (ikon) is matched with
                        const entry = draftItem.instanceId ? { ...altered, instanceId: draftItem.instanceId } : altered;
                        // The active effects on this weapon (weaponChoiceEffects.ts), like the card: their runes, bonuses and damage
                        const ownRunes = draftItem.runes as WeaponRunes | undefined;
                        const target = { instanceId: draftItem.instanceId, unarmed: entry.category === 'unarmed', damageType: entry.damageType, traits: entry.traits ?? [], propertyRunes: ownRunes?.propertyRunes ?? [] };
                        const raised = getWeaponEffectRunes(character, target);
                        const runes = raised.potency > 0 || raised.striking > 0 ? withVirtualRunes(ownRunes, raised) as WeaponRunes | undefined : ownRunes;
                        const { weaponData: effective, ruleExtraDamage } = applyWeaponEffects(character, entry, target, runes, draftItem.ruleExtraDamage);
                        draftItem = { ...draftItem, runes, ...(ruleExtraDamage ? { ruleExtraDamage } : {}) };
                        const activeRunes = activeRunesOf(character.activeConditionalDamage, itemKey(draftItem));
                        const breakdown = calculateDamageBreakdown(character, effective, getEffectiveWieldedHands(character, draftItem, def) === 2, draftItem, activeRunes);
                        return {
                            attack: calculateAttackBonus(effective, 0, runes, draftItem),
                            damage: formatDamageInline(breakdown, activeRunes),
                        };
                    }}
                />
            )}
        </div>
    );
});

export default WeaponsPanel;
