import { useBackToClose } from '../../hooks/useBackToClose';
import { Icon } from '../common/Icon';
import React, { useState, useMemo, useEffect } from 'react';
import { selectableEquipmentEntries } from '../../utils/equipmentSelection';
import { localizeTrait } from '../../utils/traitLabel';
import { CustomTermWarning } from './CustomTermWarning';
import { runeDamageTypeLabel, runeDiceBonusLabel, runeLevelLabel, runeRarityLabel } from '../../utils/runeLabels';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { Character, EquippedItem, MaterialGrade, StrikingRune, SpecialMaterial, AbilityOverride, WeaponRunes, WeaponCustomization, WeaponExtraDamage, WeaponProficiencyOverride } from '../../types';
import { LoadedWeapon } from '../../data/pf2e-loader';
import {
    DEFAULT_EXTRA_DAMAGE_TYPE,
    EXTRA_DAMAGE_KINDS,
    EXTRA_DAMAGE_TYPES,
    MAX_INCREASE_DICE_STEPS,
    PROFICIENCY_OVERRIDE_ORDER,
    buildExtraDamageAmount,
    getLargeWeaponBulk,
    parseDamageAmount,
    splitFreeTraitText,
    type ExtraDamageKind,
} from '../../utils/weaponCustomOptions';
import { localizeSpellDamage } from '../../utils/spellText';
import { customDamageTypeFromText, customDamageTypeText } from '../../utils/customDamageType';
import { isBombWeapon, weaponGainsStrikingDice } from '../../utils/pf2e-math';
import {
    FUNDAMENTAL_RUNES,
    PROPERTY_RUNES,
    getMaxPropertyRunes,
} from '../../data/weaponRunes';
import { getWeaponShieldMaterialOptions } from '../../utils/armorMaterialOptions';
import { canAfford, formatAmount, formatCurrency, getCurrencyUnits } from '../../utils/currency';
import { getMaterialItemPrice, getMaterialUpgradeCost, isMaterialPriceMissing } from '../../utils/materialCost';
import { applyCustomMaterialBulk, effectiveMaterialGrade } from '../../utils/customMaterials';
import { isCustomId } from '../../utils/customPack';
import { CustomMaterialGradePicker } from './CustomMaterialGradePicker';
import { officialMaterialPrice } from '../../data/materialPrices';
import { getEnhancedWeaponName } from '../../utils/weaponName';
import { weaponRunesBeyondBase, withoutBombRunes } from '../../utils/baseRunes';
import { getItemDefaultPicks, getItemRuleChoices } from '../../utils/itemRuleChoices';
import { itemChoiceFlagLabel, itemChoiceOptions } from '../../utils/choiceLabel';
import { DamageFormula } from '../common/DamageFormula';
import { RuneCardCheck } from './RuneCardCheck';
import { searchWithFormerNames } from '../../data/formerItalianNames';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';

interface WeaponOptionsModalProps {
    character: Character;
    weapon: LoadedWeapon;
    equippedWeapon: EquippedItem;
    onClose: () => void;
    onSave: (updatedItem: EquippedItem) => void;
    onBuyRunes?: (updatedItem: EquippedItem, costGp: number) => void;
    /** Read-only result of the sheet's own attack/damage calculation for the draft options */
    getPreview?: (item: EquippedItem) => { attack: number; damage: string } | null;
}

export const WeaponOptionsModal: React.FC<WeaponOptionsModalProps> = ({
    character,
    weapon,
    equippedWeapon,
    onClose,
    onSave,
    onBuyRunes,
    getPreview,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const units = getCurrencyUnits(t);
    const gp = units.gp;
    const getLocalizedName = useLocalizedName();

    // Cast runes and customization to weapon-specific types
    const weaponRunes = equippedWeapon.runes as WeaponRunes | undefined;
    const weaponCustomization = equippedWeapon.customization as WeaponCustomization | undefined;

    // Local state for form fields
    const [potencyRune, setPotencyRune] = useState<number>(weaponRunes?.potencyRune || 0);
    const [strikingRune, setStrikingRune] = useState<StrikingRune | undefined>(weaponRunes?.strikingRune);
    const [propertyRunes, setPropertyRunes] = useState<string[]>(weaponRunes?.propertyRunes || []);

    const [material, setMaterial] = useState<SpecialMaterial | undefined>(weaponCustomization?.material);
    const [gradePick, setGradePick] = useState<MaterialGrade | undefined>(weaponCustomization?.materialGrade);
    const materialGrade = effectiveMaterialGrade(material, gradePick, weaponCustomization?.material, weaponCustomization?.materialGrade, 'weapon', undefined, character.level);
    const [isLarge, setIsLarge] = useState<boolean>(weaponCustomization?.isLarge || false);
    // Level and price shown beside a material: those of the grade choosing it would start from, doubled for a Large weapon
    // by the same calculation as the sale and «Buy»
    const optionInfo = (mat: { id: string; level: number; price: number }) => {
        const grade = effectiveMaterialGrade(mat.id, undefined, weaponCustomization?.material, weaponCustomization?.materialGrade, 'weapon', undefined, character.level);
        const official = officialMaterialPrice(mat.id, grade, 'weapon', weapon.bulk);
        return official ? { level: official.level, price: getMaterialItemPrice(mat.id, grade, { kind: 'weapon', bulk: weapon.bulk }, isLarge ? 2 : 1) } : mat;
    };
    const [bulkOverride, setBulkOverride] = useState<number | undefined>(weaponCustomization?.bulkOverride);

    // Custom weapon options (utils/weaponCustomOptions.ts)
    const [increaseDiceSteps, setIncreaseDiceSteps] = useState<number>(weaponCustomization?.increaseDiceSteps || 0);
    const [extraDamage, setExtraDamage] = useState<WeaponExtraDamage[]>(weaponCustomization?.extraDamage || []);
    const [newExtraQuantity, setNewExtraQuantity] = useState<string>('1');
    const [newExtraKind, setNewExtraKind] = useState<ExtraDamageKind>('bonus');
    const [newExtraType, setNewExtraType] = useState<string>(DEFAULT_EXTRA_DAMAGE_TYPE);
    const [proficiencyOverride, setProficiencyOverride] = useState<WeaponProficiencyOverride | 'auto'>(weaponCustomization?.proficiencyOverride || 'auto');
    const [extraTraits, setExtraTraits] = useState<string[]>(weaponCustomization?.extraTraits || []);
    const [traitInput, setTraitInput] = useState('');
    const [itemLevel, setItemLevel] = useState<number | undefined>(weaponCustomization?.itemLevel);

    // Modes the weapon's own rules ask for (Chimera's Claw head): same picks as the gear detail, stored on the inventory entry
    const modeChoices = useMemo(() => getItemRuleChoices(weapon.rules), [weapon.rules]);
    const modeDefaults = useMemo(() => getItemDefaultPicks(weapon.rules), [weapon.rules]);
    const [ruleChoices, setRuleChoices] = useState<Record<string, string>>(equippedWeapon.ruleChoices ?? {});
    useEffect(() => { setRuleChoices(equippedWeapon.ruleChoices ?? {}); }, [equippedWeapon.ruleChoices]);
    const modeFlagLabel = (flag: string) => itemChoiceFlagLabel(flag, t);

    // Sync state with props when equippedWeapon changes
    useEffect(() => {
        const newWeaponRunes = equippedWeapon.runes as WeaponRunes | undefined;
        setPotencyRune(newWeaponRunes?.potencyRune || 0);
        setStrikingRune(newWeaponRunes?.strikingRune);
        setPropertyRunes(newWeaponRunes?.propertyRunes || []);
    }, [equippedWeapon.runes]);

    useEffect(() => {
        const newWeaponCustomization = equippedWeapon.customization as WeaponCustomization | undefined;
        setMaterial(newWeaponCustomization?.material);
        setGradePick(newWeaponCustomization?.materialGrade);
        setIsLarge(newWeaponCustomization?.isLarge || false);
        setBulkOverride(newWeaponCustomization?.bulkOverride);
        setIncreaseDiceSteps(newWeaponCustomization?.increaseDiceSteps || 0);
        setExtraDamage(newWeaponCustomization?.extraDamage || []);
        setProficiencyOverride(newWeaponCustomization?.proficiencyOverride || 'auto');
        setExtraTraits(newWeaponCustomization?.extraTraits || []);
        setItemLevel(newWeaponCustomization?.itemLevel);
    }, [equippedWeapon.customization]);

    // Calculate cost of new runes
    const runeCost = useMemo(() => {
        let cost = 0;

        // Potency rune cost
        const oldPotency = weaponRunes?.potencyRune || 0;
        if (potencyRune > oldPotency) {
            const potencyRuneData = FUNDAMENTAL_RUNES.potency.find(r => r.value === potencyRune);
            const oldPotencyRuneData = FUNDAMENTAL_RUNES.potency.find(r => r.value === oldPotency);
            if (potencyRuneData) {
                cost += potencyRuneData.price - (oldPotencyRuneData?.price || 0);
            }
        }

        // Striking rune cost
        const strikingRuneOrder = FUNDAMENTAL_RUNES.striking.map(r => r.value);
        const oldStrikingIndex = weaponRunes?.strikingRune ? strikingRuneOrder.indexOf(weaponRunes.strikingRune) : -1;
        const newStrikingIndex = strikingRune ? strikingRuneOrder.indexOf(strikingRune) : -1;
        if (newStrikingIndex > oldStrikingIndex) {
            const strikingRuneData = FUNDAMENTAL_RUNES.striking.find(r => r.value === strikingRune);
            const oldStrikingRuneData = weaponRunes?.strikingRune ? FUNDAMENTAL_RUNES.striking.find(r => r.value === weaponRunes.strikingRune) : null;
            if (strikingRuneData) {
                cost += strikingRuneData.price - (oldStrikingRuneData?.price || 0);
            }
        }

        // Property runes cost (newly added ones only)
        const oldPropertyRunes = weaponRunes?.propertyRunes || [];
        const newPropertyRunes = propertyRunes.filter(r => !oldPropertyRunes.includes(r));
        for (const runeId of newPropertyRunes) {
            const rune = PROPERTY_RUNES[runeId];
            if (rune) cost += rune.price;
        }

        // Special material cost (only when newly changed)
        const itemContext = { kind: 'weapon' as const, bulk: weapon.bulk, basePrice: weapon.priceGp || 0 };
        cost += getMaterialUpgradeCost(weaponCustomization?.material, material, { ...itemContext, multiplier: weaponCustomization?.isLarge ? 2 : 1, oldGrade: weaponCustomization?.materialGrade, newGrade: materialGrade });

        // Large weapon: price x2 (the extra price is paid once, when the weapon becomes Large)
        if (isLarge && !weaponCustomization?.isLarge) cost += getMaterialItemPrice(material, materialGrade, itemContext, 2) - getMaterialItemPrice(material, materialGrade, itemContext);

        return cost;
    }, [potencyRune, strikingRune, propertyRunes, weaponRunes, material, materialGrade, weaponCustomization?.material, weaponCustomization?.materialGrade, weaponCustomization?.isLarge, isLarge, weapon.priceGp, weapon.bulk]);

    // Get all property runes sorted by level
    const allPropertyRunes = useMemo(() => {
        return selectableEquipmentEntries(Object.values(PROPERTY_RUNES), propertyRunes).sort((a, b) => {
            if (a.level !== b.level) return a.level - b.level;
            return (a.nameIt || a.name).localeCompare(b.nameIt || b.name);
        });
    }, [propertyRunes]);

    const maxPropertyRunes = useMemo(() => {
        return getMaxPropertyRunes(potencyRune);
    }, [potencyRune]);

    // Toggle property rune selection
    const togglePropertyRune = (runeId: string) => {
        const isSelected = propertyRunes.includes(runeId);
        if (isSelected) {
            // Remove the rune
            setPropertyRunes(propertyRunes.filter(id => id !== runeId));
        } else {
            // Add the rune if under limit
            if (propertyRunes.length < maxPropertyRunes) {
                setPropertyRunes([...propertyRunes, runeId]);
            }
        }
    };

    // Filter runes by search
    const [runeSearch, setRuneSearch] = useState('');
    const findFormer = useFormerNames();
    const filteredRunes = useMemo(() => {
        if (!runeSearch) return allPropertyRunes;
        const search = runeSearch.toLowerCase();
        return searchWithFormerNames(allPropertyRunes, runeSearch, rune =>
            rune.name.toLowerCase().includes(search) ||
            !!rune.nameIt?.toLowerCase().includes(search) ||
            !!rune.description?.toLowerCase().includes(search) ||
            !!rune.descriptionIt?.toLowerCase().includes(search), 'equipment', findFormer);
    }, [allPropertyRunes, runeSearch, findFormer]);

    // «Buy» cannot charge a material without a listed price: it stays off while one is being added, and the window says why
    const materialUnpriced = isMaterialPriceMissing(weaponCustomization?.material, material);
    const unpricedNote = t('weaponOptions.unpricedMaterialBuy').replace('{button}', t('actions.saveFree'));

    // Get all available materials sorted by level. Keyed on the SAVED material (like armor/shields), not the one being edited:
    // a legacy material saved on the item (e.g. mithral) must stay in the list after the select changes.
    const savedMaterial = weaponCustomization?.material;
    const availableMaterials = useMemo(() => {
        return getWeaponShieldMaterialOptions(savedMaterial);
    }, [savedMaterial]);

    const [attackAbilityOverride, setAttackAbilityOverride] = useState<AbilityOverride>(
        weaponCustomization?.attackAbilityOverride || 'auto'
    );
    const [customName, setCustomName] = useState<string>(weaponCustomization?.customName || '');
    const [bonusAttack, setBonusAttack] = useState<number | undefined>(weaponCustomization?.bonusAttack);
    const [bonusDamage, setBonusDamage] = useState<number | undefined>(weaponCustomization?.bonusDamage);
    // The field holds the text as the player reads and types it; it becomes the stored value only when the item is built
    const [customDamageType, setCustomDamageType] = useState<string>(() => customDamageTypeText(weaponCustomization?.customDamageType, language));

    const [improvised, setImprovised] = useState<boolean>(weaponCustomization?.improvised || false);
    const [criticalSpecialization, setCriticalSpecialization] = useState<boolean>(
        weaponCustomization?.criticalSpecialization || false
    );

    // Calculate dynamic weapon name that updates as user modifies runes
    const dynamicWeaponName = useMemo(() => {
        // If user has set a custom name, use it
        if (customName) return customName;

        // Otherwise, generate enhanced name with current rune selections
        const currentRunes: WeaponRunes = {
            potencyRune: potencyRune > 0 ? potencyRune : undefined,
            strikingRune: strikingRune,
            propertyRunes: propertyRunes.length > 0 ? propertyRunes : undefined,
        };

        const currentCustomization: WeaponCustomization = {
            material: material,
            materialGrade,
            isLarge,
        };

        // a specific item's built-in runes are already part of its name
        return getEnhancedWeaponName(getLocalizedName(weapon), withoutBombRunes(weapon, weaponRunesBeyondBase(weapon.id, currentRunes)), currentCustomization, { language });
    }, [customName, weapon.id, weapon.name, weapon.nameIt, getLocalizedName, potencyRune, strikingRune, propertyRunes, material, materialGrade, isLarge, language]);

    const validExtraDamage = extraDamage.filter(entry => entry.damageType && parseDamageAmount(entry.amount));

    // Item as it would be saved: the same object feeds Give, Buy and the read-only preview
    const buildUpdatedItem = (): EquippedItem => ({
        ...equippedWeapon,
        // The extra damage a rule of the weapon gives (derived by strikeData.ts) is never saved with the item
        ruleExtraDamage: undefined,
        ...(modeChoices.length > 0 ? { ruleChoices: Object.keys(ruleChoices).length > 0 ? ruleChoices : undefined } : {}),
        // Ingombro: l'override manuale vince; un'arma Large raddoppia quello base (Leggero -> 1); gli ingombri leggono item.bulk
        bulk: bulkOverride ?? applyCustomMaterialBulk(material, isLarge ? getLargeWeaponBulk(weapon.bulk) : weapon.bulk),
        runes: {
            potencyRune: potencyRune > 0 ? potencyRune : undefined,
            strikingRune: strikingRune,
            propertyRunes: propertyRunes.length > 0 ? propertyRunes : undefined,
        },
        customization: {
            // Keeps fields this modal does not edit (linked ammunition...)
            ...(weaponCustomization ?? {}),
            material,
            materialGrade,
            isLarge: isLarge || undefined,
            bulkOverride: bulkOverride,
            attackAbilityOverride: attackAbilityOverride !== 'auto' ? attackAbilityOverride : undefined,
            customName: customName || undefined,
            bonusAttack: bonusAttack,
            bonusDamage: bonusDamage,
            customDamageType: customDamageTypeFromText(customDamageType),
            criticalSpecialization: criticalSpecialization || undefined,
            improvised: improvised || undefined,
            increaseDiceSteps: increaseDiceSteps > 0 ? increaseDiceSteps : undefined,
            extraDamage: validExtraDamage.length > 0 ? validExtraDamage : undefined,
            proficiencyOverride: proficiencyOverride !== 'auto' ? proficiencyOverride : undefined,
            extraTraits: extraTraits.length > 0 ? extraTraits : undefined,
            itemLevel: itemLevel,
        },
    });

    // The preview is the Strike as it will roll: the damage a rule of the weapon gives stays in it (only the SAVED item drops it)
    const preview = getPreview?.({ ...buildUpdatedItem(), ruleExtraDamage: equippedWeapon.ruleExtraDamage });

    const newExtraAmount = buildExtraDamageAmount(parseInt(newExtraQuantity, 10), newExtraKind);
    const extraDamageLabel = (entry: WeaponExtraDamage) => {
        const parsed = parseDamageAmount(entry.amount);
        const amount = parsed?.kind === 'flat' && parsed.value > 0 ? `+${parsed.value}` : entry.amount;
        const type = localizeSpellDamage(entry.damageType, language);
        return `${amount} ${type.charAt(0).toUpperCase()}${type.slice(1)}`;
    };

    const addExtraDamage = () => {
        if (!newExtraAmount) return;
        setExtraDamage([...extraDamage, { id: `extra-${Date.now().toString(36)}-${extraDamage.length}`, amount: newExtraAmount, damageType: newExtraType }]);
        setNewExtraQuantity('1');
    };

    // Additional traits are free text, kept exactly as typed (case, brackets, symbols); commas separate entries
    const addExtraTrait = () => {
        const pieces = splitFreeTraitText(traitInput).filter(piece => !extraTraits.includes(piece));
        if (pieces.length === 0) return;
        setExtraTraits([...extraTraits, ...Array.from(new Set(pieces))]);
        setTraitInput('');
    };

    const handleSaveGive = () => {
        onSave(buildUpdatedItem());
        onClose();
    };

    const handleSaveBuy = () => {
        // Check if character can afford the runes
        if (!canAfford(character, runeCost)) {
            alert(`${t('errors.insufficientFunds') || 'Insufficient funds'}: ${formatCurrency(character.currency, units)} < ${formatAmount(runeCost, language)} ${gp}`);
            return;
        }

        const updatedItem = buildUpdatedItem();

        // Use the onBuyRunes callback if available, otherwise fall back to onSave
        if (onBuyRunes) {
            onBuyRunes(updatedItem, runeCost);
        } else {
            onSave(updatedItem);
        }
        onClose();
    };

    return (
        <div className="modal-overlay" onClick={onClose}>
            <div className="weapon-options-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>
                        {dynamicWeaponName} - {t('weapons.options') || 'Weapon Options'}
                    </h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close') || 'Close'}><Icon name="close" /></button>
                </div>

                <div className="modal-content">
                    <div className="modal-two-columns">
                        {/* Left Column */}
                        <div className="modal-column-left">
                            {/* Weapon modes (Chimera's Claw head, ...) */}
                            {modeChoices.length > 0 && (
                                <div className="options-section">
                                    <h3>{t('gear.itemChoices')}</h3>
                                    {modeChoices.map(choice => (
                                        <div className="option-row" key={choice.flag}>
                                            <label>{modeFlagLabel(choice.flag)}</label>
                                            <select
                                                value={ruleChoices[choice.flag] ?? modeDefaults[choice.flag] ?? ''}
                                                onChange={(e) => {
                                                    const value = e.target.value;
                                                    setRuleChoices(prev => {
                                                        const next = { ...prev };
                                                        if (value) next[choice.flag] = value; else delete next[choice.flag];
                                                        return next;
                                                    });
                                                }}
                                                className="option-select"
                                            >
                                                {!modeDefaults[choice.flag] && <option value="">{t('ui.selectPlaceholder')}</option>}
                                                {itemChoiceOptions(choice.options, language, t).map(option => (
                                                    <option key={option.value} value={option.value}>{option.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* Fundamental Runes */}
                            <div className="options-section">
                                <h3>{t('weapons.fundamentalRunes') || 'Fundamental Runes'}</h3>

                                <div className="option-row">
                                    <label>{t('weapons.potencyRune') || 'Potency Rune'}</label>
                                    <select
                                        value={potencyRune}
                                        onChange={(e) => setPotencyRune(parseInt(e.target.value))}
                                        className="option-select"
                                    >
                                        <option value={0}>{t('weapons.none') || 'None'}</option>
                                        {FUNDAMENTAL_RUNES.potency.map(rune => (
                                            <option key={rune.value} value={rune.value}>
                                                {language === 'it' && rune.nameIt ? rune.nameIt : rune.name} ({runeLevelLabel(t, rune.level)}, {rune.price} {gp})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {isBombWeapon(weapon) && <div className="rune-meta" role="note">{t('weapons.strikingNoEffectBomb')}</div>}

                                <div className="option-row">
                                    <label>{t('weapons.strikingRune') || 'Striking Rune'}</label>
                                    <select
                                        value={strikingRune || 'none'}
                                        onChange={(e) => setStrikingRune(e.target.value === 'none' ? undefined : e.target.value as StrikingRune)}
                                        className="option-select"
                                    >
                                        <option value="none">{t('weapons.none') || 'None'}</option>
                                        {FUNDAMENTAL_RUNES.striking.map(rune => (
                                            <option key={rune.value} value={rune.value}>
                                                {language === 'it' && rune.nameIt ? rune.nameIt : rune.name} ({runeDiceBonusLabel(t, rune.diceBonus)} - {runeLevelLabel(t, rune.level)}, {rune.price} {gp})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                {/* Striking adds dice only to a weapon with one die of its own (bombs, the Ankylostar, flat damage...): the rune does nothing here */}
                                {/* A bomb has no runes at all (Player Core: «As consumables, bombs can't have runes etched onto them»): its own note, whatever its dice */}
                                {isBombWeapon(weapon)
                                    ? <div className="rune-meta" role="note">{t('weapons.strikingNoEffectBomb')}</div>
                                    : !weaponGainsStrikingDice(weapon) && <div className="rune-meta" role="note">{t('weapons.strikingNoEffect')}</div>}
                            </div>

                            {/* Material & Physical Properties */}
                            <div className="options-section">
                                <h3>{t('weapons.materialPhysical') || 'Material & Physical'}</h3>

                                <div className="option-row">
                                    <label>{t('weapons.material') || 'Material'}</label>
                                    <select
                                        value={material || 'none'}
                                        onChange={(e) => { setMaterial(e.target.value === 'none' ? undefined : e.target.value as SpecialMaterial); setGradePick(undefined); }}
                                        className="option-select"
                                    >
                                        <option value="none">{t('weapons.none') || 'None'}</option>
                                        {isCustomId(material) && !availableMaterials.some(mat => mat.id === material) &&
                                            <option value={material}>{t('customPackUi.missing')} · {material}</option>}
                                        {availableMaterials.map(mat => (
                                            <option key={mat.id} value={mat.id}>
                                                {language === 'it' && mat.nameIt ? mat.nameIt : mat.name} {mat.price > 0 || isCustomId(mat.id) ? `(${t('weaponOptions.levelAbbr')} ${optionInfo(mat).level}, ${formatAmount(optionInfo(mat).price, language)} ${gp})` : `(${t('weaponOptions.priceNotListed')})`}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <CustomMaterialGradePicker material={material} grade={materialGrade} bulk={weapon.bulk} kind="weapon" multiplier={isLarge ? 2 : 1} onChange={setGradePick} />
                                {materialUnpriced && <p role="note">{unpricedNote}</p>}

                                <div className="option-row">
                                    <label className="checkbox-label">
                                        <input
                                            type="checkbox"
                                            checked={isLarge}
                                            onChange={(e) => setIsLarge(e.target.checked)}
                                        />
                                        {t('weapons.isLarge') || 'Large Weapon'}
                                    </label>
                                    {isLarge && (
                                        <span style={{ fontSize: '0.8em', opacity: 0.8 }}>
                                            {t('weaponOptions.largeSurcharge')} · {t('weapons.largeClumsy')}
                                        </span>
                                    )}
                                </div>

                                <div className="option-row">
                                    <label>{t('weapons.bulkOverride') || 'Bulk Override'}</label>
                                    <input
                                        type="number"
                                        value={bulkOverride ?? ''}
                                        onChange={(e) => {
                                            const v = parseFloat(e.target.value);
                                            setBulkOverride(Number.isFinite(v) && v >= 0 ? v : undefined);
                                        }}
                                        placeholder={(isLarge ? getLargeWeaponBulk(weapon.bulk) : weapon.bulk).toString()}
                                        className="option-input"
                                        step="0.1"
                                        min="0"
                                    />
                                </div>
                            </div>

                            {/* Advanced Customization */}
                            <div className="options-section">
                                <h3>{t('weapons.advancedCustomization') || 'Advanced'}</h3>

                                <div className="option-row">
                                    <label>{t('weapons.attackAbility') || 'Attack Ability'}</label>
                                    <select
                                        value={attackAbilityOverride}
                                        onChange={(e) => setAttackAbilityOverride(e.target.value as AbilityOverride)}
                                        className="option-select"
                                    >
                                        <option value="auto">{t('weapons.auto') || 'Auto (Default)'}</option>
                                        <option value="str">{t('ability.str') || 'STR'}</option>
                                        <option value="dex">{t('ability.dex') || 'DEX'}</option>
                                        <option value="con">{t('ability.con') || 'CON'}</option>
                                        <option value="int">{t('ability.int') || 'INT'}</option>
                                        <option value="wis">{t('ability.wis') || 'WIS'}</option>
                                        <option value="cha">{t('ability.cha') || 'CHA'}</option>
                                    </select>
                                </div>

                                <div className="option-row">
                                    <label>{t('weapons.customName') || 'Custom Name'}</label>
                                    <input
                                        type="text"
                                        value={customName}
                                        onChange={(e) => setCustomName(e.target.value)}
                                        placeholder={getLocalizedName(weapon)}
                                        className="option-input"
                                    />
                                </div>

                                <div className="option-row">
                                    <label>{t('weapons.bonusAttack') || 'Bonus Attack'}</label>
                                    <input
                                        type="number"
                                        value={bonusAttack ?? ''}
                                        onChange={(e) => setBonusAttack(e.target.value ? parseInt(e.target.value) : undefined)}
                                        placeholder="+0"
                                        className="option-input"
                                    />
                                </div>

                                <div className="option-row">
                                    <label>{t('weapons.bonusDamage') || 'Bonus Damage'}</label>
                                    <input
                                        type="number"
                                        value={bonusDamage ?? ''}
                                        onChange={(e) => setBonusDamage(e.target.value ? parseInt(e.target.value) : undefined)}
                                        placeholder="+0"
                                        className="option-input"
                                    />
                                </div>

                                <div className="option-row">
                                    <label>{t('weapons.customDamageType') || 'Custom Damage Type'}</label>
                                    <input
                                        type="text"
                                        value={customDamageType}
                                        onChange={(e) => setCustomDamageType(e.target.value)}
                                        placeholder={localizeSpellDamage(weapon.damageType, language)}
                                        className="option-input"
                                    />
                                </div>

                                <div className="option-row">
                                    <label className="checkbox-label">
                                        <input
                                            type="checkbox"
                                            checked={criticalSpecialization}
                                            onChange={(e) => setCriticalSpecialization(e.target.checked)}
                                        />
                                        {t('weapons.criticalSpecialization') || 'Critical Specialization'}
                                    </label>
                                </div>

                                <div className="option-row">
                                    <label className="checkbox-label" title={t('weapons.improvisedHint')}>
                                        <input
                                            type="checkbox"
                                            checked={improvised}
                                            onChange={(e) => setImprovised(e.target.checked)}
                                        />
                                        {t('weapons.improvised')}
                                    </label>
                                </div>
                            </div>

                            {/* Custom weapon: every stat of a homebrew weapon */}
                            <div className="options-section">
                                <h3>{t('weaponOptions.customSection')}</h3>

                                <div className="option-row" title={t('weaponOptions.increaseDiceHint')}>
                                    <label>{t('weaponOptions.increaseDice')}</label>
                                    <select
                                        value={increaseDiceSteps}
                                        onChange={(e) => setIncreaseDiceSteps(parseInt(e.target.value, 10))}
                                        className="option-select"
                                    >
                                        {Array.from({ length: MAX_INCREASE_DICE_STEPS + 1 }, (_, steps) => (
                                            <option key={steps} value={steps}>{steps === 0 ? t('weapons.none') : `+${steps}`}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="option-row" style={{ alignItems: 'flex-start' }}>
                                    <label>{t('weaponOptions.extraDamage')}</label>
                                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                            <input
                                                type="number"
                                                value={newExtraQuantity}
                                                onChange={(e) => setNewExtraQuantity(e.target.value)}
                                                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addExtraDamage(); } }}
                                                aria-label={t('weaponOptions.extraDamageQuantity')}
                                                className="option-input"
                                                style={{ minWidth: 0, flex: '0 0 56px' }}
                                            />
                                            <select
                                                value={newExtraKind}
                                                onChange={(e) => setNewExtraKind(e.target.value as ExtraDamageKind)}
                                                aria-label={t('weaponOptions.extraDamageKind')}
                                                className="option-select"
                                                style={{ minWidth: 0, flex: '2 1 130px' }}
                                            >
                                                {EXTRA_DAMAGE_KINDS.map(kind => (
                                                    <option key={kind} value={kind}>{kind === 'bonus' ? t('weaponOptions.damageBonus') : kind}</option>
                                                ))}
                                            </select>
                                            <select
                                                value={newExtraType}
                                                onChange={(e) => setNewExtraType(e.target.value)}
                                                aria-label={t('weapons.customDamageType')}
                                                className="option-select"
                                                style={{ minWidth: 0, flex: '1 1 90px' }}
                                            >
                                                {EXTRA_DAMAGE_TYPES.map(type => {
                                                    const label = localizeSpellDamage(type, language);
                                                    return <option key={type} value={type}>{label.charAt(0).toUpperCase() + label.slice(1)}</option>;
                                                })}
                                            </select>
                                            <button type="button" className="give-btn" style={{ flex: '0 0 auto', padding: '8px 12px' }} onClick={addExtraDamage} disabled={!newExtraAmount}>
                                                {t('weaponOptions.add')}
                                            </button>
                                        </div>
                                        {extraDamage.length > 0 && (
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                                {extraDamage.map(entry => (
                                                    <span key={entry.id} className="selected-rune-tag">
                                                        {extraDamageLabel(entry)}
                                                        <button
                                                            type="button"
                                                            className="remove-tag-btn"
                                                            aria-label={`${t('weaponOptions.remove')}: ${extraDamageLabel(entry)}`}
                                                            onClick={() => setExtraDamage(extraDamage.filter(other => other.id !== entry.id))}
                                                        >
                                                            <Icon name="close" />
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="option-row">
                                    <label>{t('weaponOptions.proficiencyOverride')}</label>
                                    <select
                                        value={proficiencyOverride}
                                        onChange={(e) => setProficiencyOverride(e.target.value as WeaponProficiencyOverride | 'auto')}
                                        className="option-select"
                                    >
                                        <option value="auto">{t('weapons.none')}</option>
                                        {PROFICIENCY_OVERRIDE_ORDER.map(rank => (
                                            <option key={rank} value={rank}>{t(`proficiency.${rank}`)}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="option-row" style={{ alignItems: 'flex-start' }}>
                                    <label>{t('weaponOptions.additionalTraits')}</label>
                                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
                                        <div style={{ display: 'flex', gap: 8 }}>
                                            <input
                                                type="text"
                                                value={traitInput}
                                                onChange={(e) => setTraitInput(e.target.value)}
                                                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addExtraTrait(); } }}
                                                placeholder={t('weaponOptions.addTrait')}
                                                title={t('weaponOptions.addTraitHint')}
                                                aria-label={t('weaponOptions.additionalTraits')}
                                                className="option-input"
                                                style={{ minWidth: 0 }}
                                            />
                                            <button type="button" className="give-btn" style={{ flex: '0 0 auto', padding: '8px 12px' }} onClick={addExtraTrait} disabled={splitFreeTraitText(traitInput).length === 0}>
                                                {t('weaponOptions.add')}
                                            </button>
                                        </div>
                                        <CustomTermWarning traits={[...extraTraits, ...splitFreeTraitText(traitInput)]} />
                                        {extraTraits.length > 0 && (
                                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                                {extraTraits.map(trait => (
                                                    <span key={trait} className="selected-rune-tag">
                                                        {trait}
                                                        <button
                                                            type="button"
                                                            className="remove-tag-btn"
                                                            aria-label={`${t('weaponOptions.remove')}: ${trait}`}
                                                            onClick={() => setExtraTraits(extraTraits.filter(other => other !== trait))}
                                                        >
                                                            <Icon name="close" />
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="option-row">
                                    <label>{t('weaponOptions.itemLevel')}</label>
                                    <input
                                        type="number"
                                        value={itemLevel ?? ''}
                                        onChange={(e) => {
                                            const v = parseInt(e.target.value, 10);
                                            setItemLevel(Number.isFinite(v) && v >= 0 ? v : undefined);
                                        }}
                                        min="0"
                                        className="option-input"
                                    />
                                </div>

                                {preview && (
                                    <div className="rune-total-price" aria-live="polite">
                                        <strong>{t('weaponOptions.preview')}</strong>{' — '}
                                        {t('weaponOptions.previewAttack')}: {preview.attack >= 0 ? '+' : ''}{preview.attack}
                                        {' · '}
                                        {t('weaponOptions.previewDamage')}: <DamageFormula text={localizeSpellDamage(preview.damage, language)} language={language} />
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right Column - Property Runes */}
                        <div className="modal-column-right">
                            <div className="options-section options-section-full">
                                <h3>
                                    {t('weapons.propertyRunes') || 'Property Runes'} ({propertyRunes.length}/{maxPropertyRunes})
                                </h3>
                                {isBombWeapon(weapon) && <div className="rune-meta" role="note">{t('weapons.strikingNoEffectBomb')}</div>}

                                {/* Selected Runes Summary */}
                                {propertyRunes.length > 0 && (
                                    <div className="selected-runes-summary">
                                        <strong>{t('weapons.selected') || 'Selected'}:</strong>
                                        {propertyRunes.map(runeId => {
                                            const rune = PROPERTY_RUNES[runeId];
                                            if (!rune) return null;
                                            return (
                                                <span key={runeId} className="selected-rune-tag">
                                                    {language === 'it' && rune.nameIt ? rune.nameIt : rune.name}
                                                    <button
                                                        className="remove-tag-btn"
                                                        aria-label={`${t('actions.remove') || 'Remove'}: ${language === 'it' && rune.nameIt ? rune.nameIt : rune.name}`}
                                                        onClick={() => togglePropertyRune(runeId)}
                                                    >
                                                        <Icon name="close" />
                                                    </button>
                                                </span>
                                            );
                                        })}
                                        <div className="rune-total-price">
                                            {t('weapons.totalPrice') || 'Total Price'}: {propertyRunes.reduce((sum, runeId) => sum + (PROPERTY_RUNES[runeId]?.price || 0), 0)} {gp}
                                        </div>
                                    </div>
                                )}

                                {/* Search */}
                                <input
                                    type="text"
                                    value={runeSearch}
                                    onChange={(e) => setRuneSearch(e.target.value)}
                                    placeholder={t('weapons.searchRunes') || 'Search runes...'}
                                    className="rune-search-input"
                                />

                                {/* Rune List */}
                                <div className="property-runes-list property-runes-list-tall">
                                    {filteredRunes.map(rune => {
                                        const isSelected = propertyRunes.includes(rune.id);
                                        const canSelect = !isSelected && propertyRunes.length >= maxPropertyRunes;

                                        return (
                                            <div
                                                key={rune.id}
                                                className={`property-rune-card ${isSelected ? 'selected' : ''} ${canSelect ? 'disabled' : ''}`}
                                                onClick={() => !canSelect && togglePropertyRune(rune.id)}
                                            >
                                                <div className="rune-card-header">
                                                    <RuneCardCheck checked={isSelected} disabled={canSelect} onChange={() => togglePropertyRune(rune.id)} />
                                                    <div className="rune-name-info">
                                                        <span className="rune-name">
                                                            {language === 'it' && rune.nameIt ? rune.nameIt : rune.name}
                                                            <FormerNameNote find={findFormer} category="equipment" item={rune} query={runeSearch} />
                                                        </span>
                                                        <span className="rune-meta">
                                                            {runeLevelLabel(t, rune.level)} • {rune.price} {gp} • {runeRarityLabel(t, rune.rarity)}
                                                            {rune.damage && ` • ${rune.damage.dice} ${runeDamageTypeLabel(t, rune.damage.type)}`}
                                                            {rune.persistentDamage && ` • ${rune.persistentDamage.dice} ${runeDamageTypeLabel(t, rune.persistentDamage.type)} (${t('spell.persistentDamage').toLowerCase()})`}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="rune-description">
                                                    {language === 'it' && rune.descriptionIt ? rune.descriptionIt : rune.description}
                                                </div>
                                                {rune.traits && rune.traits.length > 0 && (
                                                    <div className="rune-traits">
                                                        {rune.traits.map(trait => (
                                                            <span key={trait} className="trait-tag">{localizeTrait(trait, language, t)}</span>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                    {filteredRunes.length === 0 && (
                                        <div className="no-runes-found">
                                            {t('weapons.noRunesFound') || 'No runes found'}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Actions: fuori dall'area scrollabile, sempre in fondo al modale */}
                <div className="modal-actions">
                    <button className="cancel-btn" onClick={onClose}>
                        {t('actions.cancel') || 'Cancel'}
                    </button>
                    <button className="give-btn" onClick={handleSaveGive} title={t('actions.saveFreeHint')}>
                        <Icon name="gift" /> {t('actions.saveFree')}
                    </button>
                    <button
                        className="buy-btn"
                        onClick={handleSaveBuy}
                        disabled={runeCost <= 0 || materialUnpriced || !canAfford(character, runeCost)}
                        title={materialUnpriced ? unpricedNote : runeCost > 0 ? `${t('actions.buy') || 'Buy'}: ${formatAmount(runeCost, language)} ${gp}` : t('actions.noNewRunes') || 'No new runes to buy'}
                    >
                        <Icon name="coins" /> {t('actions.buy') || 'Buy'} ({formatAmount(runeCost, language)} {gp})
                    </button>
                    {runeCost > 0 && !canAfford(character, runeCost) && (
                        <span role="alert" className="insufficient-funds">
                            {t('errors.insufficientFunds') || 'Insufficient funds'}
                        </span>
                    )}
                </div>
            </div>
        </div>
    );
};

export default WeaponOptionsModal;
