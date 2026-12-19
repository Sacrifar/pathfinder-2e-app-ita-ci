import { getEquippedArmorEntry, getEquippedShieldEntry } from '../../utils/equippedDefense';
import { deactivateHardlightBarrier, getBarrierBraceletKey } from '../../utils/hardlightBuckler';
import { getShieldDisplayStats } from '../../utils/shieldStats';
import { getShieldBlockNotes } from '../../utils/emblazonShield';
import { dropTakeCoverWhenLowered } from '../../utils/itemToggleStats';
import { getArmorCardAcBonus, getRaisedShieldAcBonus } from '../../utils/sheetStats';
import { isEverstandBraced, EVERSTAND_HARDNESS_BONUS } from '../../utils/fighterStanceSystem';
import { useBackToClose } from '../../hooks/useBackToClose';
import { Icon } from '../common/Icon';
import { InvestToggle } from './InvestToggle';
import { equipAndInvestArmor, isInvestableWeaponOrArmor } from './InvestToggleLogic';
import React, { useState, useMemo } from 'react';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { formatDistance } from '../../utils/formatDistance';
import { Character, Resistance, Immunity, EquippedItem, ShieldCustomization, ArmorCustomization, DefenseEntrySource } from '../../types';
import { EquipmentBrowser } from './EquipmentBrowser';
import { LoadedArmor, LoadedShield, getArmor, getShields, getBackgrounds } from '../../data/pf2e-loader';
import { ArmorOptionsModal } from './ArmorOptionsModal';
import { ShieldOptionsModal } from './ShieldOptionsModal';
import { EquipmentIcon } from '../../utils/actionIcons';
import { deductCurrency } from '../../utils/currency';
import { getEquippedArmorDisplayName } from '../../utils/armorName';
import { getEquippedShieldDisplayName } from '../../utils/shieldName';
import { applyHeavyConstruction, getEffectiveArmorPenalties } from '../../utils/inventorArmor';
import { remainingStealthPenalty } from '../../utils/armorPenalties';
import { generateId } from '../../utils/uuid';
import { upsertEquipmentItem } from '../../utils/upsertEquipmentItem';
import { buyDefenseCopy } from '../../utils/sheetCharacterActions';
import { pickEquippableCopy } from '../../utils/grantedItemsLabels';
import { isInactiveGrantedItem } from '../../utils/grantedItemsActive';
import { equipShieldFromInventory, shieldStateWithSavedHp, renameEquipmentEntry, keepEquippedDefenseItem } from '../../utils/defenseEquip';
import { calculateProficiencyBonusWithVariant, ProficiencyRank } from '../../utils/pf2e-math';
import { applyWornArmorAlterations } from '../../utils/armorAlterations';
import { doubleVsText, localizeDefenseType, regenerationDeactivatedText } from '../../utils/defenseTypeLabel';
import { listArmorItemProficiencies } from '../../utils/armorItemProficiency';
import { StealDeathControl } from './pets/StealDeathControl';

/** Stored damage/condition types are lowercase slugs like the derived ones ("Fire" -> "fire"); the label is capitalised on display */
const normalizeDefenseType = (type: string) => type.trim().toLowerCase().replace(/\s+/g, '-');

// The name saved on an armor / shield entry is English, like every other entry's (some places show it as it is: tooltip, text export):
// Defense, inventory and print recompose it in the sheet's language
const STORED_NAME = { language: 'en' } as const;

interface BackgroundDefenseChoice {
    flag: string;
    options: string[];
}

/** Background ChoiceSets whose pick is the type of one of its Resistance/Weakness/Immunity rules (Energy Scarred) */
function getBackgroundDefenseChoices(backgroundId: string | undefined): BackgroundDefenseChoice[] {
    const background = backgroundId ? getBackgrounds().find(b => b.id === backgroundId) : undefined;
    const rules = Array.isArray(background?.rules) ? (background!.rules as Array<Record<string, unknown>>) : [];
    const referenced = new Set<string>();
    for (const r of rules) {
        if (r.key !== 'Resistance' && r.key !== 'Weakness' && r.key !== 'Immunity') continue;
        for (const t of Array.isArray(r.type) ? r.type : [r.type]) {
            const m = typeof t === 'string' ? t.match(/rulesSelections\.([\w-]+)\}$/) : null;
            if (m) referenced.add(m[1]);
        }
    }
    return rules
        // ChoiceSets gated by another pick (Magical Experiment's energies) wait for the background choices UI (Batch 4.9)
        .filter(r => r.key === 'ChoiceSet' && !r.predicate && typeof r.flag === 'string' && referenced.has(r.flag) && Array.isArray(r.choices))
        .map(r => ({
            flag: r.flag as string,
            options: (r.choices as Array<{ value?: unknown }>).map(c => c?.value).filter((v): v is string => typeof v === 'string'),
        }));
}

interface DefensePanelProps {
    character: Character;
    ac: number;
    onCharacterUpdate: (character: Character) => void;
}

export const DefensePanel: React.FC<DefensePanelProps> = React.memo(({
    character,
    ac: _ac,
    onCharacterUpdate,
}) => {
    const { t, language } = useLanguage();
    const ln = useLocalizedName();
    const [showBrowser, setShowBrowser] = useState(false);
    const [browserTab, setBrowserTab] = useState<'armor' | 'shield'>('armor');
    const [showResistancesModal, setShowResistancesModal] = useState(false);

    useBackToClose(showResistancesModal, () => setShowResistancesModal(false));

    // Options modals state
    const [showArmorOptionsModal, setShowArmorOptionsModal] = useState(false);
    const [showShieldOptionsModal, setShowShieldOptionsModal] = useState(false);
    const [selectedArmorItem, setSelectedArmorItem] = useState<EquippedItem | null>(null);
    const [selectedShieldItem, setSelectedShieldItem] = useState<EquippedItem | null>(null);

    // Resolve equipped items
    const equippedArmor = useMemo(() => {
        if (!character.equippedArmor) return null;
        try {
            const armorList = getArmor();
            return applyHeavyConstruction(character, applyWornArmorAlterations(character, armorList.find(a => a.id === character.equippedArmor))) || null;
        } catch {
            return null;
        }
    }, [character]);

    // A carried shield whose inventory entry is an inactive granted one is not carried (the recalculation stows it; this
    // keeps the slot honest for a state not recalculated yet): no raise / block / HP controls, no AC
    const equippedShield = useMemo(() => {
        if (!character.equippedShield) return null;
        if (isInactiveGrantedItem(getEquippedShieldEntry(character) ?? {})) return null;
        try {
            const shieldList = getShields();
            return shieldList.find(s => s.id === character.equippedShield) || null;
        } catch {
            return null;
        }
    }, [character]);

    // Get EquippedItem with runes for armor/shield from equipment array
    const getArmorEquippedItem = (): EquippedItem | null => {
        if (!character.equippedArmor || !character.equipment) return null;
        return getEquippedArmorEntry(character) || null;
    };

    const getShieldEquippedItem = (): EquippedItem | null => {
        if (!character.equippedShield || !character.equipment) return null;
        return getEquippedShieldEntry(character) || null;
    };

    // Armor check/speed penalties and Strength requirement
    const armorPenalties = getEffectiveArmorPenalties(
        character,
        equippedArmor ?? undefined,
        (getArmorEquippedItem()?.customization as { checkPenaltyOverride?: number; speedPenaltyOverride?: number } | undefined)
    );

    // Noisy armor: the penalty that stays on Stealth even when the Strength requirement is met
    const remainingStealth = remainingStealthPenalty(armorPenalties);

    // Get display names with rune enhancements (like weapons)
    const armorEquippedItem = getArmorEquippedItem();
    const shieldEquippedItem = getShieldEquippedItem();
    // Durezza / PF max: material, reinforcing rune (also the built-in one) and Blessed Shield, as in "Shield Options"
    const shieldStats = equippedShield ? getShieldDisplayStats(character, equippedShield, shieldEquippedItem) : null;
    const shieldRaisedBonus = getRaisedShieldAcBonus(character, equippedShield);

    const armorDisplayName = armorEquippedItem && equippedArmor
        ? getEquippedArmorDisplayName(armorEquippedItem, ln(equippedArmor), { language: t('language') as 'en' | 'it' })
        : equippedArmor ? ln(equippedArmor) : '';

    const shieldDisplayName = shieldEquippedItem && equippedShield
        ? getEquippedShieldDisplayName(shieldEquippedItem, ln(equippedShield), { language: t('language') as 'en' | 'it' })
        : equippedShield ? ln(equippedShield) : '';

    // The inventory entry of the same item (runes, customization, saved shield HP) stays and is honoured
    // An inactive granted entry (its feat / origin is above the character's level) cannot be worn: with only that copy
    // the action is refused, with an active copy too the active one is used.
    // «Add for free» of an item not owned yet: like «Buy» without paying, so it has its inventory entry (and its HP when it leaves)
    const freeCopy = (item: LoadedArmor | LoadedShield, slot: 'armor' | 'shield') => {
        const owned = (character.equipment || []).some(e => e.id === item.id)
            || (slot === 'armor' ? character.equippedArmor : character.equippedShield) === item.id;
        return owned || ('temporary' in item && item.temporary) ? null : buyDefenseCopy(character, item, slot, false);
    };

    const handleEquipArmor = (armor: LoadedArmor) => {
        const copy = pickEquippableCopy(character.equipment, armor.id);
        if (copy.blocked) { alert(t('grantedItem.inactiveCannotUse')); return; }
        const added = freeCopy(armor, 'armor');
        // Wearing an investable armor invests it (B26); at the investiture limit it is worn and the player is told
        const invested = equipAndInvestArmor(added?.character ?? character, armor, added?.entryKey ?? copy.entryKey);
        if (invested.limit !== undefined) alert((t('gear.investedLimitReachedN') || 'Invested limit ({n}) reached. Uninvest an item first.').replace('{n}', String(invested.limit)));
        onCharacterUpdate(invested.character);
        setShowBrowser(false);
    };

    const handleEquipShield = (shield: LoadedShield) => {
        const copy = pickEquippableCopy(character.equipment, shield.id);
        if (copy.blocked) { alert(t('grantedItem.inactiveCannotUse')); return; }
        const added = freeCopy(shield, 'shield');
        onCharacterUpdate(equipShieldFromInventory(added?.character ?? character, shield, added?.entryKey ?? copy.entryKey));
        setShowBrowser(false);
    };

    // «Buy» is always one more copy (also with one owned already, or only an inactive granted one), and that copy is the one equipped
    const handleBuyArmor = (armor: LoadedArmor) => {
        const bought = buyDefenseCopy(character, armor, 'armor');
        if (!bought) {
            alert(`${t('errors.insufficientFunds') || 'Insufficient funds'}`);
            return;
        }
        const invested = equipAndInvestArmor(bought.character, armor, bought.entryKey);
        if (invested.limit !== undefined) alert((t('gear.investedLimitReachedN') || 'Invested limit ({n}) reached. Uninvest an item first.').replace('{n}', String(invested.limit)));
        onCharacterUpdate(invested.character);
        setShowBrowser(false);
    };

    const handleBuyShield = (shield: LoadedShield) => {
        const bought = buyDefenseCopy(character, shield, 'shield');
        if (!bought) {
            alert(`${t('errors.insufficientFunds') || 'Insufficient funds'}`);
            return;
        }
        onCharacterUpdate(equipShieldFromInventory(bought.character, shield, bought.entryKey));
        setShowBrowser(false);
    };

    const handleUnequipArmor = () => {
        // Taken off, not deleted: an armor without an inventory entry (older save) gets one
        const kept = keepEquippedDefenseItem(character, 'armor');
        onCharacterUpdate({
            ...kept,
            equippedArmor: undefined,
            equippedArmorInstanceId: undefined,
            armorClass: {
                ...kept.armorClass,
                acBonus: 0,  // Remove armor bonus
                itemBonus: 0,
                dexCap: 99
            }
        });
    };

    // The Hardlight barrier is not stowed or unequipped like a shield: taking it down ends it (the shield it replaced comes back)
    const barrierBraceletKey = getBarrierBraceletKey(character);
    const handleEndBarrier = () => {
        if (barrierBraceletKey) onCharacterUpdate(deactivateHardlightBarrier(character, barrierBraceletKey));
    };

    const handleUnequipShield = () => {
        if (barrierBraceletKey) { handleEndBarrier(); return; }
        // Taken off, not deleted: the damage stays on the shield's inventory entry (created for a shield without one)
        onCharacterUpdate({
            ...keepEquippedDefenseItem(character, 'shield'),
            equippedShield: undefined,
            equippedShieldInstanceId: undefined,
            shieldState: undefined
        });
    };

    // Stow armor - remove from equipped slot but keep in inventory with enhanced name
    const handleStowArmor = () => {
        if (!equippedArmor) return;

        // An armor without an inventory entry (older save) gets one, with its own instanceId, as when it is taken off
        const kept = keepEquippedDefenseItem(character, 'armor');
        const armorInEquipment = getEquippedArmorEntry(kept);
        // Only the copy that was worn (the one found by id) takes the enhanced name: other copies keep their own
        const updatedEquipment = armorInEquipment
            ? renameEquipmentEntry(kept.equipment || [], armorInEquipment,
                getEquippedArmorDisplayName(armorInEquipment, equippedArmor.name, STORED_NAME))
            : kept.equipment;

        onCharacterUpdate({
            ...kept,
            equippedArmor: undefined,
            equippedArmorInstanceId: undefined,
            equipment: updatedEquipment,
            armorClass: {
                ...kept.armorClass,
                acBonus: 0,
                itemBonus: 0,
                dexCap: 99
            }
        });
    };

    const handleStowShield = () => {
        if (!equippedShield) return;
        if (barrierBraceletKey) { handleEndBarrier(); return; }

        // A shield without an inventory entry gets one, with its own instanceId; the damage taken stays on the stowed
        // shield (restored when it is equipped again)
        const kept = keepEquippedDefenseItem(character, 'shield');
        const shieldInEquipment = getEquippedShieldEntry(kept);
        // Only the copy that was carried (the one found by id) takes the enhanced name: other copies keep their own
        const updatedEquipment = shieldInEquipment
            ? renameEquipmentEntry(kept.equipment || [], shieldInEquipment,
                getEquippedShieldDisplayName(shieldInEquipment, equippedShield.name, STORED_NAME))
            : kept.equipment;

        onCharacterUpdate({
            ...kept,
            equippedShield: undefined,
            equippedShieldInstanceId: undefined,
            equipment: updatedEquipment,
            shieldState: undefined
        });
    };

    // Handlers for armor/shield options
    const handleOpenArmorOptions = () => {
        if (!equippedArmor) return;

        // An armor without an inventory entry (older save) gets the same one as «Stow», with its own instanceId; the inventory
        // receives it only when the window saves
        const equippedItem = getEquippedArmorEntry(keepEquippedDefenseItem(character, 'armor'));
        if (!equippedItem) return;

        setSelectedArmorItem(equippedItem);
        setShowArmorOptionsModal(true);
    };

    // Il tetto di Destrezza dell'armatura indossata segue l'override salvato nel modale (stesso criterio del GearPanel)
    const armorClassWithOverrides = (customization: ArmorCustomization | undefined) => ({
        ...character.armorClass,
        // Saved cap = the catalog one (or the manual override): the change of the worn items (Armored Skirt) is added when it is read, never saved
        ...(equippedArmor ? { dexCap: customization?.dexCapOverride ?? (getArmor().find(a => a.id === equippedArmor.id)?.dexCap ?? equippedArmor.dexCap) } : {}),
    });

    const handleSaveArmorOptions = (updatedItem: EquippedItem) => {

        // Generate enhanced name with runes and materials
        const armorCustomization = updatedItem.customization as ArmorCustomization | undefined;

        const enhancedName = armorCustomization?.customName ||
            getEquippedArmorDisplayName(updatedItem, equippedArmor?.name || '', STORED_NAME);

        const itemWithEnhancedName = { ...updatedItem, name: enhancedName };

        // Solo la copia modificata (instanceId): le altre copie con lo stesso id non cambiano
        const updatedEquipment = upsertEquipmentItem(character.equipment, itemWithEnhancedName);

        onCharacterUpdate({
            ...character,
            equipment: updatedEquipment,
            armorClass: armorClassWithOverrides(armorCustomization),
        });
        setShowArmorOptionsModal(false);
    };

    const handleBuyArmorRunes = (updatedItem: EquippedItem, costGp: number) => {
        const newCurrency = deductCurrency(character, costGp);
        if (!newCurrency) {
            alert(`${t('errors.insufficientFunds') || 'Insufficient funds'}`);
            return;
        }


        // Generate enhanced name with runes and materials
        const armorCustomization = updatedItem.customization as ArmorCustomization | undefined;

        const enhancedName = armorCustomization?.customName ||
            getEquippedArmorDisplayName(updatedItem, equippedArmor?.name || '', STORED_NAME);

        const itemWithEnhancedName = { ...updatedItem, name: enhancedName };

        // Solo la copia modificata (instanceId): le altre copie con lo stesso id non cambiano
        const updatedEquipment = upsertEquipmentItem(character.equipment, itemWithEnhancedName);

        onCharacterUpdate({
            ...character,
            currency: newCurrency,
            equipment: updatedEquipment,
            armorClass: armorClassWithOverrides(armorCustomization),
        });
        setShowArmorOptionsModal(false);
    };

    const handleOpenShieldOptions = () => {
        if (!equippedShield) return;

        // As for the armor: a shield without an inventory entry gets one with its own instanceId, saved only with the window
        let equippedItem = getEquippedShieldEntry(keepEquippedDefenseItem(character, 'shield'));
        if (!equippedItem) return;

        // The modal edits the live HP of the equipped shield (shieldState), not a stale saved value
        if (character.shieldState) {
            equippedItem = {
                ...equippedItem,
                customization: { ...(equippedItem.customization as ShieldCustomization | undefined), currentHP: character.shieldState.currentHp },
            };
        }

        setSelectedShieldItem(equippedItem);
        setShowShieldOptionsModal(true);
    };

    const handleSaveShieldOptions = (updatedItem: EquippedItem) => {

        // Generate enhanced name with runes and materials
        const shieldCustomization = updatedItem.customization as ShieldCustomization | undefined;

        const enhancedName = shieldCustomization?.customName ||
            getEquippedShieldDisplayName(updatedItem, equippedShield?.name || '', STORED_NAME);

        const itemWithEnhancedName = { ...updatedItem, name: enhancedName };

        // Solo la copia modificata (instanceId): le altre copie con lo stesso id non cambiano
        const updatedEquipment = upsertEquipmentItem(character.equipment, itemWithEnhancedName);

        onCharacterUpdate({
            ...character,
            equipment: updatedEquipment,
            shieldState: shieldStateWithSavedHp(character.shieldState, shieldCustomization),
        });
        setShowShieldOptionsModal(false);
    };

    const handleBuyShieldRunes = (updatedItem: EquippedItem, costGp: number) => {
        const newCurrency = deductCurrency(character, costGp);
        if (!newCurrency) {
            alert(`${t('errors.insufficientFunds') || 'Insufficient funds'}`);
            return;
        }


        // Generate enhanced name with runes and materials
        const shieldCustomization = updatedItem.customization as ShieldCustomization | undefined;

        const enhancedName = shieldCustomization?.customName ||
            getEquippedShieldDisplayName(updatedItem, equippedShield?.name || '', STORED_NAME);

        const itemWithEnhancedName = { ...updatedItem, name: enhancedName };

        // Solo la copia modificata (instanceId): le altre copie con lo stesso id non cambiano
        const updatedEquipment = upsertEquipmentItem(character.equipment, itemWithEnhancedName);

        onCharacterUpdate({
            ...character,
            currency: newCurrency,
            equipment: updatedEquipment,
            shieldState: shieldStateWithSavedHp(character.shieldState, shieldCustomization),
        });
        setShowShieldOptionsModal(false);
    };

    // Toggle Raise Shield action (+2 AC)
    const handleToggleRaiseShield = () => {
        if (!character.shieldState) return;
        // A broken shield cannot be raised (no AC bonus)
        if (isShieldBroken && !character.shieldState.raised) return;
        onCharacterUpdate(dropTakeCoverWhenLowered({
            ...character,
            shieldState: {
                ...character.shieldState,
                raised: !character.shieldState.raised
            }
        }));
    };

    // Damage shield (reduce HP)
    const handleDamageShield = (damage: number) => {
        if (!character.shieldState || !equippedShield) return;
        const newHp = Math.max(0, character.shieldState.currentHp - damage);
        const becomesBroken = newHp <= (shieldStats?.brokenThreshold ?? 0);
        onCharacterUpdate(dropTakeCoverWhenLowered({
            ...character,
            shieldState: {
                ...character.shieldState,
                currentHp: newHp,
                // A shield that breaks stops being raised
                raised: becomesBroken ? false : character.shieldState.raised
            }
        }));
    };

    // Repair shield (restore HP)
    const handleRepairShield = (amount: number) => {
        if (!character.shieldState || !equippedShield) return;
        const newHp = Math.min(shieldStats?.maxHp ?? 0, character.shieldState.currentHp + amount);
        onCharacterUpdate({
            ...character,
            shieldState: {
                ...character.shieldState,
                currentHp: newHp
            }
        });
    };

    // Get shield state values
    const shieldCurrentHp = character.shieldState?.currentHp ?? shieldStats?.maxHp ?? 0;
    const shieldMaxHp = shieldStats?.maxHp ?? 0;
    const shieldHardness = shieldStats?.hardness ?? 0;
    const shieldBrokenThreshold = shieldStats?.brokenThreshold ?? 0;
    const isShieldBroken = shieldCurrentHp <= shieldBrokenThreshold && shieldMaxHp > 0;
    const isShieldDestroyed = shieldCurrentHp <= 0 && shieldMaxHp > 0;
    const isShieldRaised = !!equippedShield && (character.shieldState?.raised ?? false) && !isShieldBroken;

    // Labels for resistance/immunity types and the source of derived entries
    const typeLabel = (type: string) => localizeDefenseType(type, t, language);
    const sourceLabel = (source: DefenseEntrySource) =>
        source.kind === 'rune' ? `${t('defense.sourceRune')}: ${ln(source)}` : ln(source);
    const backgroundDefenseChoices = useMemo(() => getBackgroundDefenseChoices(character.backgroundId), [character.backgroundId]);
    const handleBackgroundChoice = (flag: string, value: string) => {
        const backgroundChoices = { ...(character.backgroundChoices || {}) };
        if (value) backgroundChoices[flag] = value;
        else delete backgroundChoices[flag];
        onCharacterUpdate({ ...character, backgroundChoices });
    };
    const weaknesses = character.weaknesses || [];
    const fastHealing = character.fastHealing || [];
    const regeneration = character.regeneration || [];
    const hasDefenseEntries = (character.resistances?.length ?? 0) + (character.immunities?.length ?? 0) + weaknesses.length + fastHealing.length + regeneration.length > 0;
    const renderEntryMeta = (entry: { origin?: string; source?: DefenseEntrySource; conditional?: boolean; exceptions?: string[]; value?: number; doubleVs?: string[] }) => (
        <>
            {entry.exceptions && entry.exceptions.length > 0 && (
                <span className="defense-entry-note">({t('defense.except')} {entry.exceptions.map(typeLabel).join(', ')})</span>
            )}
            {entry.doubleVs && entry.value !== undefined && (
                <span className="defense-entry-note">{doubleVsText({ value: entry.value, doubleVs: entry.doubleVs }, t, language)}</span>
            )}
            {entry.conditional && <span className="defense-entry-note" title={t('defense.situationalHint')}>{t('defense.situational')}</span>}
            {entry.origin === 'derived' && entry.source && (
                <span className="defense-entry-source" title={t('defense.derivedHint')}>{sourceLabel(entry.source)}</span>
            )}
        </>
    );

    // Handlers for resistances and immunities
    const handleAddResistance = (type: string, value: number) => {
        const newResistance: Resistance = {
            id: generateId(),
            type: normalizeDefenseType(type),
            value,
            origin: 'manual',
        };
        onCharacterUpdate({
            ...character,
            resistances: [...(character.resistances || []), newResistance],
        });
    };

    const handleRemoveResistance = (id: string) => {
        onCharacterUpdate({
            ...character,
            resistances: (character.resistances || []).filter(r => r.id !== id),
        });
    };

    const handleAddImmunity = (type: string) => {
        const newImmunity: Immunity = {
            id: generateId(),
            type: normalizeDefenseType(type),
            origin: 'manual',
        };
        onCharacterUpdate({
            ...character,
            immunities: [...(character.immunities || []), newImmunity],
        });
    };

    const handleRemoveImmunity = (id: string) => {
        onCharacterUpdate({
            ...character,
            immunities: (character.immunities || []).filter(i => i.id !== id),
        });
    };

    const openBrowser = (tab: 'armor' | 'shield') => {
        setBrowserTab(tab);
        setShowBrowser(true);
    };

    // Get proficiency bonus
    // Helper functions (currently unused but kept for potential future use)
    /*
    const getProficiencyBonus = (prof: Proficiency, level: number) => {
        switch (prof) {
            case 'trained': return 2 + level;
            case 'expert': return 4 + level;
            case 'master': return 6 + level;
            case 'legendary': return 8 + level;
            default: return 0;
        }
    };

    const getProficiencyLabel = (prof: Proficiency): string => {
        switch (prof) {
            case 'untrained': return t('prof.short.untrained');
            case 'trained': return t('prof.short.trained');
            case 'expert': return t('prof.short.expert');
            case 'master': return t('prof.short.master');
            case 'legendary': return t('prof.short.legendary');
        }
    };

    const getProficiencyColor = (prof: Proficiency): string => {
        switch (prof) {
            case 'untrained': return 'var(--prof-untrained)';
            case 'trained': return 'var(--prof-trained)';
            case 'expert': return 'var(--prof-expert)';
            case 'master': return 'var(--prof-master)';
            case 'legendary': return 'var(--prof-legendary)';
        }
    };

    // Calculate saving throws
    const getSaveMod = (save: 'fortitude' | 'reflex' | 'will') => {
        const abilityMap = { fortitude: 'con', reflex: 'dex', will: 'wis' } as const;
        const ability = abilityMap[save];
        const abilityScore = character.abilityScores?.[ability] ?? 10;
        const abilityMod = Math.floor((abilityScore - 10) / 2);
        const profBonus = getProficiencyBonus(character.saves?.[save] || 'untrained', character.level || 1);
        return abilityMod + profBonus;
    };

    const formatModifier = (value: number) => {
        return value >= 0 ? `+${value}` : `${value}`;
    };

    // AC breakdown
    const dexMod = Math.floor(((character.abilityScores?.dex ?? 10) - 10) / 2);
    // Armor cap, lowered by items with their own Dex cap (Bands of Force)
    const dexCap = Math.min(character.armorClass?.dexCap ?? 99, getItemDexCap(character) ?? 99);
    const effectiveDex = Math.min(dexMod, dexCap);
    const armorProfBonus = getProficiencyBonus(character.armorClass?.proficiency || 'untrained', character.level || 1);
    const itemBonus = character.armorClass?.itemBonus || 0;

    const saves = [
        { id: 'fortitude', label: t('saves.fortitude') || 'Fortitude', mod: getSaveMod('fortitude'), prof: character.saves?.fortitude || 'untrained', ability: 'CON' },
        { id: 'reflex', label: t('saves.reflex') || 'Reflex', mod: getSaveMod('reflex'), prof: character.saves?.reflex || 'untrained', ability: 'DEX' },
        { id: 'will', label: t('saves.will') || 'Will', mod: getSaveMod('will'), prof: character.saves?.will || 'untrained', ability: 'WIS' },
    ];
    */

    return (
        <div className="defense-panel">
            <div className="panel-header">
                <h3>{t('tabs.defense') || 'Defense'}</h3>
            </div>

            <StealDeathControl character={character} onCharacterUpdate={onCharacterUpdate} />

            {/* ===== ARMOR PROFICIENCIES ===== */}
            <div className="weapon-proficiencies-header">
                <div className="weapon-proficiencies-grid">
                    {([
                        ...([
                            { key: 'unarmored', label: t('armorProficiency.unarmored') || 'Unarmored' },
                            { key: 'light', label: t('armorProficiency.light') || 'Light' },
                            { key: 'medium', label: t('armorProficiency.medium') || 'Medium' },
                            { key: 'heavy', label: t('armorProficiency.heavy') || 'Heavy' },
                        ]).map(row => ({ ...row, rankName: (character.armorProficiencies ?? []).find(p => p.category === row.key || p.category === 'all')?.proficiency })),
                        // The armors with a rank of their own above their category (Armiger's Protection: the Hellknight armors)
                        ...listArmorItemProficiencies(character).map(({ armor, proficiency }) => ({ key: armor.id, label: ln(armor), rankName: proficiency })),
                    ]).map(({ key, label, rankName }) => {
                        const rank = rankName === 'trained' ? ProficiencyRank.Trained
                            : rankName === 'expert' ? ProficiencyRank.Expert
                            : rankName === 'master' ? ProficiencyRank.Master
                            : rankName === 'legendary' ? ProficiencyRank.Legendary
                            : ProficiencyRank.Untrained;
                        const bonus = calculateProficiencyBonusWithVariant(character.level, rank, character.variantRules?.proficiencyWithoutLevel);
                        const badgeCount = rank / 2;
                        return (
                            <div key={key} className="weapon-prof-item">
                                <span className="weapon-prof-label">{label}</span>
                                <div className="proficiency-badges">
                                    {(['trained', 'expert', 'master', 'legendary'] as const).map((prof, idx) => (
                                        <span key={prof} className={`prof-badge ${idx + 1 <= badgeCount ? 'active' : ''}`}>{t('prof.short.' + prof)}</span>
                                    ))}
                                </div>
                                <span className="prof-total">{bonus >= 0 ? `+${bonus}` : `${bonus}`}</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* AC Section - Hidden (already displayed in header) */}
            {/*
            <div className="defense-section">
                <h4>{t('stats.armorClass') || 'Armor Class'}</h4>
                <div className="ac-display">
                    <div className="ac-total">
                        <span className="ac-value">{ac}</span>
                        <span className="ac-label">AC</span>
                    </div>
                    <div className="ac-breakdown">
                        <div className="breakdown-item">
                            <span className="breakdown-label">{t('stats.base') || 'Base'}</span>
                            <span className="breakdown-value">10</span>
                        </div>
                        <div className="breakdown-item">
                            <span className="breakdown-label">{t('ui.dexAbbr')}</span>
                            <span className="breakdown-value">
                                {formatModifier(effectiveDex)}
                                {dexCap < 99 && <span className="dex-cap"> (cap {dexCap})</span>}
                            </span>
                        </div>
                        <div className="breakdown-item">
                            <span className="breakdown-label">{t('stats.proficiency') || 'Prof'}</span>
                            <span className="breakdown-value" style={{ color: getProficiencyColor(character.armorClass?.proficiency || 'untrained') }}>
                                {formatModifier(armorProfBonus)} ({getProficiencyLabel(character.armorClass?.proficiency || 'untrained')})
                            </span>
                        </div>
                        {itemBonus > 0 && (
                            <div className="breakdown-item">
                                <span className="breakdown-label">{t('stats.armor') || 'Armor'}</span>
                                <span className="breakdown-value">{formatModifier(itemBonus)}</span>
                            </div>
                        )}
                    </div>
                </div>
            */}

            {/* Equipment Slots */}
            <div className="defense-section">
                <div className="equipment-slots">
                    {/* Armor Slot */}
                    <div className="equipment-slot">
                        <div className="slot-header">
                            <span className="slot-label"><EquipmentIcon type="armor" /> <span style={{ marginLeft: '4px' }}>{t('equipment.armor') || 'Armor'}</span></span>
                            {equippedArmor && <span className="slot-stats">+{getArmorCardAcBonus(character, equippedArmor)} {t('stats.acShort')}</span>}
                        </div>
                        <div className="slot-content">
                            {equippedArmor ? (
                                <div className="equipped-item-wrapper">
                                    <div className="equipped-item" onClick={() => openBrowser('armor')}>
                                        <span className="item-name" title={ln(equippedArmor)}>{armorDisplayName}</span>
                                        <span className="item-details">{t(`label.${equippedArmor.category}`)} • {t('ui.dexCap')}: {equippedArmor.dexCap === 99 ? '-' : equippedArmor.dexCap}</span>
                                        {(armorPenalties.baseCheckPenalty !== 0 || armorPenalties.baseSpeedPenalty !== 0 || armorPenalties.strengthRequirement > 0) && (
                                            <span
                                                className="item-details armor-penalties"
                                                title={armorPenalties.strengthMet ? (t('armor.strengthMet') || 'Str requirement met') : (t('armor.strengthNotMet') || 'Str requirement not met')}
                                            >
                                                {t('armor.checkPenaltyShort') || 'Check'} {armorPenalties.checkPenalty}
                                                {remainingStealth !== 0 && <span title={t('armor.noisyStealthHint')}>{' • '}{t('armor.stealthShort')} {remainingStealth}</span>}
                                                {' • '}{t('armor.speedPenaltyShort') || 'Speed'} {formatDistance(armorPenalties.speedPenalty, language)}
                                                {armorPenalties.strengthRequirement > 0 && ` • ${t('armor.strengthShort') || 'Str'} +${armorPenalties.strengthRequirement}`}
                                            </span>
                                        )}
                                    </div>
                                    {armorEquippedItem && isInvestableWeaponOrArmor(armorEquippedItem) && (
                                        <InvestToggle item={armorEquippedItem} character={character} onCharacterUpdate={onCharacterUpdate} />
                                    )}
                                    <button
                                        className="options-btn"
                                        onClick={handleOpenArmorOptions}
                                        title={t('armor.options') || 'Armor Options'}
                                        aria-label={t('armor.options') || 'Armor Options'}
                                    >
                                        <Icon name="settings" />
                                    </button>
                                    <button
                                        className="stow-btn"
                                        onClick={handleStowArmor}
                                        title={t('actions.stow') || 'Stow'}
                                        aria-label={t('actions.stow') || 'Stow'}
                                    >
                                        <Icon name="chest" />
                                    </button>
                                    <button className="unequip-btn" onClick={handleUnequipArmor} title={t('actions.unequip') || 'Unequip'} aria-label={t('actions.unequip') || 'Unequip'}>
                                        <Icon name="close" />
                                    </button>
                                </div>
                            ) : (
                                <button className="equip-btn" onClick={() => openBrowser('armor')}>
                                    {t('actions.equipArmor') || 'Equip Armor'}
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Shield Slot */}
                    <div className={`equipment-slot ${isShieldRaised ? 'shield-raised' : ''} ${isShieldBroken ? 'shield-broken' : ''} ${isShieldDestroyed ? 'shield-destroyed' : ''}`}>
                        <div className="slot-header">
                            <span className="slot-label"><EquipmentIcon type="shield" /> <span style={{ marginLeft: '4px' }}>{t('equipment.shield') || 'Shield'}</span></span>
                            {equippedShield && (
                                <span className="slot-stats">
                                    <EquipmentIcon type="shieldHardness" /> {shieldHardness}
                                    {isEverstandBraced(character) && <span className="raised-badge" title={t('defense.everstandHardness')}>+{EVERSTAND_HARDNESS_BONUS} {t('defense.shieldBlockShort')}</span>}
                                    {isShieldRaised && <span className="raised-badge">+{shieldRaisedBonus} {t('stats.acShort')}</span>}
                                </span>
                            )}
                        </div>
                        <div className="slot-content">
                            {equippedShield ? (
                                <div className="shield-slot-content">
                                    <div className="equipped-item-wrapper">
                                        <div className="equipped-item" onClick={() => openBrowser('shield')}>
                                            <span className={`item-name ${isShieldDestroyed ? 'destroyed' : ''}`}>
                                                {shieldDisplayName}
                                                {isShieldBroken && !isShieldDestroyed && <span className="status-badge broken">{t('ui.broken')}</span>}
                                                {isShieldDestroyed && <span className="status-badge destroyed">{t('ui.destroyed')}</span>}
                                            </span>
                                        </div>
                                        {!barrierBraceletKey && (
                                            <button
                                                className="options-btn"
                                                onClick={handleOpenShieldOptions}
                                                title={t('shield.options') || 'Shield Options'}
                                                aria-label={t('shield.options') || 'Shield Options'}
                                            >
                                                <Icon name="settings" />
                                            </button>
                                        )}
                                        {!barrierBraceletKey && (
                                            <button
                                                className="stow-btn"
                                                onClick={handleStowShield}
                                                title={t('actions.stow') || 'Stow'}
                                                aria-label={t('actions.stow') || 'Stow'}
                                            >
                                                <Icon name="chest" />
                                            </button>
                                        )}
                                        <button className="unequip-btn" onClick={handleUnequipShield} title={barrierBraceletKey ? t('hardlight.end') : (t('actions.unequip') || 'Unequip')} aria-label={barrierBraceletKey ? t('hardlight.end') : (t('actions.unequip') || 'Unequip')}>
                                            <Icon name="close" />
                                        </button>
                                    </div>

                                    {/* What else Shield Block stops with this shield, and the shield's own resistance (emblazons) */}
                                    {getShieldBlockNotes(character).map(note => (
                                        <div key={`${note.key}-${note.damageType ?? ''}`} className="defense-entry-note">
                                            {t(note.key).replace('{type}', note.damageType ? typeLabel(note.damageType) : '').replace('{value}', String(note.value ?? ''))}
                                        </div>
                                    ))}

                                    {/* Shield HP Bar */}
                                    <div className="shield-hp-section">
                                        <div className="shield-hp-header">
                                            <span><EquipmentIcon type="shieldHealth" /> {t('stats.hpShort')}: {shieldCurrentHp}/{shieldMaxHp}</span>
                                            <span className="broken-threshold">{t('ui.brokenThresholdShort')} {shieldBrokenThreshold}</span>
                                        </div>
                                        <div className="shield-hp-bar">
                                            <div
                                                className={`shield-hp-fill ${isShieldBroken ? 'broken' : ''} ${isShieldDestroyed ? 'destroyed' : ''}`}
                                                style={{ width: `${(shieldCurrentHp / shieldMaxHp) * 100}%` }}
                                            />
                                        </div>
                                        <div className="shield-hp-controls">
                                            <button
                                                className="hp-btn damage"
                                                onClick={() => handleDamageShield(1)}
                                                disabled={isShieldDestroyed}
                                                title={t('ui.takeDamage1')}
                                            >
                                                −1
                                            </button>
                                            <button
                                                className="hp-btn damage"
                                                onClick={() => handleDamageShield(5)}
                                                disabled={isShieldDestroyed}
                                                title={t('ui.takeDamage5')}
                                            >
                                                −5
                                            </button>
                                            <button
                                                className="hp-btn repair"
                                                onClick={() => handleRepairShield(5)}
                                                disabled={shieldCurrentHp >= shieldMaxHp}
                                                title={t('ui.repair5')}
                                            >
                                                +5
                                            </button>
                                            <button
                                                className="hp-btn repair full"
                                                onClick={() => handleRepairShield(shieldMaxHp)}
                                                disabled={shieldCurrentHp >= shieldMaxHp}
                                                title={t('ui.fullRepair')}
                                            >
                                                {t('defense.shieldRepairFull')}
                                            </button>
                                        </div>
                                    </div>

                                    {/* Raise Shield Button */}
                                    <button
                                        className={`raise-shield-btn ${isShieldRaised ? 'raised' : ''}`}
                                        onClick={handleToggleRaiseShield}
                                        disabled={isShieldBroken || isShieldDestroyed}
                                        title={isShieldRaised ? t('defense.lowerShield') : t('defense.raiseShieldTitle').replace('{bonus}', String(shieldRaisedBonus))}
                                    >
                                        {isShieldRaised ? (
                                            <>
                                                <EquipmentIcon type="shield" /> {t('defense.shieldRaised').replace('{bonus}', String(shieldRaisedBonus))}
                                            </>
                                        ) : (
                                            <><Icon name="arrow-up" /> {t('defense.raiseShield')}</>
                                        )}
                                    </button>
                                </div>
                            ) : (
                                <button className="equip-btn" onClick={() => openBrowser('shield')}>
                                    {t('actions.equipShield') || 'Equip Shield'}
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Saving Throws - Hidden (already displayed in header) */}
            {/*
            <div className="defense-section">
                <h4>{t('stats.savingThrows') || 'Saving Throws'}</h4>
                <div className="saves-grid">
                    {saves.map(save => (
                        <div key={save.id} className="save-card">
                            <div className="save-header">
                                <span className="save-name">{save.label}</span>
                                <span
                                    className="save-prof"
                                    style={{ color: getProficiencyColor(save.prof) }}
                                >
                                    {getProficiencyLabel(save.prof)}
                                </span>
                            </div>
                            <div className="save-modifier">
                                {formatModifier(save.mod)}
                            </div>
                            <div className="save-ability">{save.ability}</div>
                        </div>
                    ))}
                </div>
            </div>
            */}

            {/* Resistances & Immunities */}
            <div className="defense-section">
                <div className="section-header">
                    <h4>{t('defense.resistances') || 'Resistances & Immunities'}</h4>
                    <button
                        className="header-btn"
                        onClick={() => setShowResistancesModal(true)}
                    >
                        + {t('actions.add') || 'Add'}
                    </button>
                </div>

                {backgroundDefenseChoices.map(choice => (
                    <div key={choice.flag} className="defense-background-choice">
                        <label htmlFor={`bg-choice-${choice.flag}`}>{t('defense.backgroundResistanceChoice')}</label>
                        <select
                            id={`bg-choice-${choice.flag}`}
                            value={character.backgroundChoices?.[choice.flag] || ''}
                            onChange={e => handleBackgroundChoice(choice.flag, e.target.value)}
                        >
                            <option value="">{t('defense.selectType') || 'Select type...'}</option>
                            {choice.options.map(option => (
                                <option key={option} value={option}>{typeLabel(option)}</option>
                            ))}
                        </select>
                    </div>
                ))}

                {!hasDefenseEntries ? (
                    <div className="empty-resistances">
                        <span className="text-muted">{t('defense.noResistances') || 'None'}</span>
                    </div>
                ) : (
                    <div className="resistances-list">
                        {/* Resistances */}
                        {(character.resistances || []).map(resistance => (
                            <div key={resistance.id} className={`resistance-item${resistance.conditional ? ' conditional' : ''}`}>
                                <span className="resistance-type">{typeLabel(resistance.type)}</span>
                                <span className="resistance-value">{resistance.value}</span>
                                {renderEntryMeta(resistance)}
                                {resistance.origin !== 'derived' && (
                                    <button
                                        className="remove-btn"
                                        onClick={() => handleRemoveResistance(resistance.id)}
                                        title={t('actions.remove') || 'Remove'}
                                        aria-label={t('actions.remove') || 'Remove'}
                                    >
                                        <Icon name="close" />
                                    </button>
                                )}
                            </div>
                        ))}

                        {/* Immunities */}
                        {(character.immunities || []).map(immunity => (
                            <div key={immunity.id} className={`immunity-item${immunity.conditional ? ' conditional' : ''}`}>
                                <span className="immunity-icon"><EquipmentIcon type="shield" /></span>
                                <span className="immunity-type">{t('defense.immunityTo')} {typeLabel(immunity.type)}</span>
                                {renderEntryMeta(immunity)}
                                {immunity.origin !== 'derived' && (
                                    <button
                                        className="remove-btn"
                                        onClick={() => handleRemoveImmunity(immunity.id)}
                                        title={t('actions.remove') || 'Remove'}
                                        aria-label={t('actions.remove') || 'Remove'}
                                    >
                                        <Icon name="close" />
                                    </button>
                                )}
                            </div>
                        ))}

                        {/* Weaknesses (derived only) */}
                        {weaknesses.map(weakness => (
                            <div key={weakness.id} className={`resistance-item weakness-item${weakness.conditional ? ' conditional' : ''}`}>
                                <span className="resistance-type">{t('defense.weakness')} {typeLabel(weakness.type)}</span>
                                <span className="resistance-value">{weakness.value}</span>
                                {renderEntryMeta(weakness)}
                            </div>
                        ))}

                        {/* Fast healing (derived only) */}
                        {fastHealing.map(entry => (
                            <div key={entry.id} className={`resistance-item${entry.conditional ? ' conditional' : ''}`}>
                                <span className="resistance-type">{t('defense.fastHealing')}</span>
                                <span className="resistance-value">{entry.value}</span>
                                {renderEntryMeta(entry)}
                            </div>
                        ))}

                        {/* Regeneration (derived only) */}
                        {regeneration.map(entry => {
                            const deactivated = regenerationDeactivatedText(entry.deactivatedBy, t, language);
                            return (
                                <div key={entry.id} className={`resistance-item${entry.conditional ? ' conditional' : ''}`}>
                                    <span className="resistance-type">{t('defense.regeneration')}</span>
                                    <span className="resistance-value">{entry.value}</span>
                                    {deactivated && <span className="defense-entry-note">{deactivated}</span>}
                                    {renderEntryMeta(entry)}
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Resistances Modal */}
            {showResistancesModal && (
                <div className="modal-overlay" onClick={() => setShowResistancesModal(false)}>
                    <div className="resistances-modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h3>{t('defense.addResistance') || 'Add Resistance/Immunity'}</h3>
                            <button className="modal-close" onClick={() => setShowResistancesModal(false)} aria-label={t('ui.close') || 'Close'}><Icon name="close" /></button>
                        </div>

                        <div className="modal-content">
                            {/* Resistance Type */}
                            <div className="form-group">
                                <label>{t('defense.type') || 'Type'}</label>
                                <select id="resistance-type">
                                    <option value="">{t('defense.selectType') || 'Select type...'}</option>
                                    <option value="Fire">{t('damage.fire') || 'Fire'}</option>
                                    <option value="Cold">{t('damage.cold') || 'Cold'}</option>
                                    <option value="Electricity">{t('damage.electricity') || 'Electricity'}</option>
                                    <option value="Acid">{t('damage.acid') || 'Acid'}</option>
                                    <option value="Sonic">{t('damage.sonic')}</option>
                                    <option value="Force">{t('damage.force')}</option>
                                    <option value="Spirit">{t('damage.spirit')}</option>
                                    <option value="Vitality">{t('damage.vitality')}</option>
                                    <option value="Void">{t('damage.void')}</option>
                                    <option value="Poison">{t('damage.poison') || 'Poison'}</option>
                                    <option value="Mental">{t('damage.mental') || 'Mental'}</option>
                                    <option value="Physical">{t('damage.physical') || 'Physical'}</option>
                                    <option value="Slashing">{t('damage.slashing') || 'Slashing'}</option>
                                    <option value="Piercing">{t('damage.piercing') || 'Piercing'}</option>
                                    <option value="Bludgeoning">{t('damage.bludgeoning') || 'Bludgeoning'}</option>
                                    <option value="Bleed">{t('damage.bleed')}</option>
                                    <option value="All">{t('damage.allExceptMental') || 'All (except mental)'}</option>
                                </select>
                            </div>

                            {/* Resistance Value */}
                            <div className="form-group">
                                <label>{t('defense.value') || 'Value'}</label>
                                <input
                                    type="number"
                                    id="resistance-value"
                                    min="1"
                                    max="20"
                                    defaultValue="5"
                                />
                            </div>

                            <div className="modal-actions">
                                <button
                                    className="btn-secondary"
                                    onClick={() => {
                                        const typeSelect = document.getElementById('resistance-type') as HTMLSelectElement;
                                        const valueInput = document.getElementById('resistance-value') as HTMLInputElement;
                                        if (typeSelect.value && valueInput.value) {
                                            handleAddResistance(typeSelect.value, parseInt(valueInput.value));
                                            setShowResistancesModal(false);
                                        }
                                    }}
                                >
                                    {t('defense.addResistance') || 'Add Resistance'}
                                </button>
                                <button
                                    className="btn-secondary"
                                    onClick={() => {
                                        const typeSelect = document.getElementById('resistance-type') as HTMLSelectElement;
                                        if (typeSelect.value) {
                                            handleAddImmunity(typeSelect.value);
                                            setShowResistancesModal(false);
                                        }
                                    }}
                                >
                                    {t('defense.addImmunity') || 'Add Immunity'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}


            {
                showBrowser && (
                    <EquipmentBrowser
                        onClose={() => setShowBrowser(false)}
                        onEquipArmor={handleEquipArmor}
                        onEquipShield={handleEquipShield}
                        onEquipGear={() => { }}
                        onBuyArmor={handleBuyArmor}
                        onBuyShield={handleBuyShield}
                        character={character}
                        initialTab={browserTab}
                    />
                )
            }

            {/* Armor Options Modal */}
            {showArmorOptionsModal && selectedArmorItem && equippedArmor && (
                <ArmorOptionsModal
                    character={character}
                    armor={equippedArmor}
                    equippedArmor={selectedArmorItem}
                    onClose={() => setShowArmorOptionsModal(false)}
                    onSave={handleSaveArmorOptions}
                    onBuyRunes={handleBuyArmorRunes}
                />
            )}

            {/* Shield Options Modal */}
            {showShieldOptionsModal && selectedShieldItem && equippedShield && (
                <ShieldOptionsModal
                    character={character}
                    shield={equippedShield}
                    equippedShield={selectedShieldItem}
                    onClose={() => setShowShieldOptionsModal(false)}
                    onSave={handleSaveShieldOptions}
                    onBuyRunes={handleBuyShieldRunes}
                />
            )}
        </div >
    );
});

export default DefensePanel;
