import { useBackToClose } from '../../hooks/useBackToClose';
import { Icon } from '../common/Icon';
import React, { useState, useMemo, useEffect } from 'react';
import { localizeTrait } from '../../utils/traitLabel';
import { runeLevelLabel, runeRarityLabel } from '../../utils/runeLabels';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { searchWithFormerNames } from '../../data/formerItalianNames';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';
import { formatDistance } from '../../utils/formatDistance';
import { Character, EquippedItem, ResilientRune, ArmorCustomization, SpecialMaterial, MaterialGrade } from '../../types';
import { LoadedArmor } from '../../data/pf2e-loader';
import {
    ARMOR_FUNDAMENTAL_RUNES,
    ARMOR_PROPERTY_RUNES,
    getMaxArmorPropertyRunes,
    getArmorPropertyRuneSlots,
} from '../../data/armorRunes';
import { getArmorMaterialOptions, isMaterialRestrictedForArmor } from '../../utils/armorMaterialOptions';
import { selectableEquipmentEntries } from '../../utils/equipmentSelection';
import { canAfford, formatAmount, formatCurrency, getCurrencyUnits } from '../../utils/currency';
import { formatBulk } from '../../utils/bulk';
import { getMaterialUpgradeCost, isMaterialPriceMissing } from '../../utils/materialCost';
import { effectiveMaterialGrade } from '../../utils/customMaterials';
import { isCustomId } from '../../utils/customPack';
import { CustomMaterialGradePicker } from './CustomMaterialGradePicker';
import { officialMaterialPrice } from '../../data/materialPrices';
import { getArmorClassBreakdown } from '../../utils/armorClassBreakdown';
import { buildArmorOptionsItem } from '../../utils/armorOptionsItem';
import { getBulkReader } from '../../utils/encumbrance';
import { RuneCardCheck } from './RuneCardCheck';
import { ENERGY_RUNES, RUNE_ENERGY_TYPES } from '../../data/armorRuneEffects';
import { runeDamageTypeLabel } from '../../utils/runeLabels';

interface ArmorOptionsModalProps {
    character: Character;
    armor: LoadedArmor;
    equippedArmor: EquippedItem;
    onClose: () => void;
    onSave: (updatedItem: EquippedItem) => void;
    onBuyRunes?: (updatedItem: EquippedItem, costGp: number) => void;
}

export const ArmorOptionsModal: React.FC<ArmorOptionsModalProps> = ({
    character,
    armor,
    equippedArmor,
    onClose,
    onSave,
    onBuyRunes,
}) => {
    useBackToClose(true, onClose);
    const { t, language } = useLanguage();
    const units = getCurrencyUnits(t);
    const gp = units.gp;
    const getLocalizedName = useLocalizedName();

    // Local state for form fields
    const [potencyRune, setPotencyRune] = useState<number>(
        (equippedArmor.runes as { potencyRune?: number })?.potencyRune || 0
    );
    const [resilientRune, setResilientRune] = useState<ResilientRune | undefined>(
        (equippedArmor.runes as { resilientRune?: ResilientRune })?.resilientRune
    );
    const [propertyRunes, setPropertyRunes] = useState<string[]>(
        (equippedArmor.runes as { propertyRunes?: string[] })?.propertyRunes || []
    );
    // Damage type of each Energy-Resistant / Energy-Absorbing rune
    const [energyTypes, setEnergyTypes] = useState<Record<string, string>>(
        (equippedArmor.runes as { energyTypes?: Record<string, string> })?.energyTypes || {}
    );

    const [customName, setCustomName] = useState<string>(
        (equippedArmor.customization as ArmorCustomization)?.customName || ''
    );
    const [bonusAC, setBonusAC] = useState<number | undefined>(
        (equippedArmor.customization as ArmorCustomization)?.bonusAC
    );
    const [checkPenaltyOverride, setCheckPenaltyOverride] = useState<number | undefined>(
        (equippedArmor.customization as ArmorCustomization)?.checkPenaltyOverride
    );
    const [speedPenaltyOverride, setSpeedPenaltyOverride] = useState<number | undefined>(
        (equippedArmor.customization as ArmorCustomization)?.speedPenaltyOverride
    );
    const [dexCapOverride, setDexCapOverride] = useState<number | undefined>(
        (equippedArmor.customization as ArmorCustomization)?.dexCapOverride
    );
    const savedCustomization = equippedArmor.customization as ArmorCustomization | undefined;
    const [material, setMaterial] = useState<SpecialMaterial | undefined>(savedCustomization?.material);
    // The grade belongs to the saved material: changing material drops it
    const [gradePick, setGradePick] = useState<MaterialGrade | undefined>(savedCustomization?.materialGrade);
    const materialGrade = effectiveMaterialGrade(material, gradePick, savedCustomization?.material, savedCustomization?.materialGrade, 'armor', undefined, character.level);
    // Level and price shown beside a material: those of the grade choosing it would start from
    const optionInfo = (mat: { id: string; level: number; price: number }) => officialMaterialPrice(mat.id,
        effectiveMaterialGrade(mat.id, undefined, savedCustomization?.material, savedCustomization?.materialGrade, 'armor', undefined, character.level), 'armor', armor.bulk) ?? mat;
    const [bulkOverride, setBulkOverride] = useState<number | undefined>(savedCustomization?.bulkOverride);

    // Search state for property runes
    const [runeSearch, setRuneSearch] = useState('');
    const findFormer = useFormerNames();

    // Sync state with props when equippedArmor changes
    useEffect(() => {
        const newRunes = equippedArmor.runes as { potencyRune?: number; resilientRune?: ResilientRune; propertyRunes?: string[]; energyTypes?: Record<string, string> } | undefined;
        setPotencyRune(newRunes?.potencyRune || 0);
        setResilientRune(newRunes?.resilientRune);
        setPropertyRunes(newRunes?.propertyRunes || []);
        setEnergyTypes(newRunes?.energyTypes || {});
    }, [equippedArmor.runes]);

    useEffect(() => {
        const newCustomization = equippedArmor.customization as ArmorCustomization | undefined;
        setCustomName(newCustomization?.customName || '');
        setBonusAC(newCustomization?.bonusAC);
        setCheckPenaltyOverride(newCustomization?.checkPenaltyOverride);
        setSpeedPenaltyOverride(newCustomization?.speedPenaltyOverride);
        setDexCapOverride(newCustomization?.dexCapOverride);
        setMaterial(newCustomization?.material);
        setGradePick(newCustomization?.materialGrade);
        setBulkOverride(newCustomization?.bulkOverride);
    }, [equippedArmor.customization]);

    // Calculate cost of new runes
    const runeCost = useMemo(() => {
        let cost = 0;

        // Potency rune cost
        const oldPotency = (equippedArmor.runes as { potencyRune?: number })?.potencyRune || 0;
        if (potencyRune > oldPotency) {
            const potencyRuneData = ARMOR_FUNDAMENTAL_RUNES.potency.find(r => r.value === potencyRune);
            const oldPotencyRuneData = ARMOR_FUNDAMENTAL_RUNES.potency.find(r => r.value === oldPotency);
            if (potencyRuneData) {
                cost += potencyRuneData.price - (oldPotencyRuneData?.price || 0);
            }
        }

        // Resilient rune cost
        const oldResilient = (equippedArmor.runes as { resilientRune?: ResilientRune })?.resilientRune;
        // Only a step up is bought (the difference of the prices): going down costs nothing and gives nothing back
        const resilientOrder = ARMOR_FUNDAMENTAL_RUNES.resilient.map(r => r.value);
        if (resilientRune && resilientOrder.indexOf(resilientRune) > (oldResilient ? resilientOrder.indexOf(oldResilient) : -1)) {
            const resilientRuneData = ARMOR_FUNDAMENTAL_RUNES.resilient.find(r => r.value === resilientRune);
            const oldResilientRuneData = oldResilient ? ARMOR_FUNDAMENTAL_RUNES.resilient.find(r => r.value === oldResilient) : null;
            if (resilientRuneData) {
                cost += resilientRuneData.price - (oldResilientRuneData?.price || 0);
            }
        }

        // Property runes cost (newly added ones only)
        const oldPropertyRunes = (equippedArmor.runes as { propertyRunes?: string[] })?.propertyRunes || [];
        const newPropertyRunes = propertyRunes.filter(r => !oldPropertyRunes.includes(r));
        for (const runeId of newPropertyRunes) {
            const rune = ARMOR_PROPERTY_RUNES[runeId];
            if (rune) cost += rune.price;
        }

        // Special material cost (only when newly changed)
        cost += getMaterialUpgradeCost(savedCustomization?.material, material, { oldGrade: savedCustomization?.materialGrade, newGrade: materialGrade, bulk: armor.bulk, kind: 'armor', basePrice: armor.priceGp });

        return cost;
    }, [potencyRune, resilientRune, propertyRunes, equippedArmor.runes, material, materialGrade, savedCustomization?.material, savedCustomization?.materialGrade, armor.bulk, armor.priceGp]);

    // «Buy» cannot charge a material without a listed price: it stays off while one is being added, and the window says why
    const materialUnpriced = isMaterialPriceMissing(savedCustomization?.material, material);
    const unpricedNote = t('weaponOptions.unpricedMaterialBuy').replace('{button}', t('actions.saveFree'));

    // Materials the player can pick (the SAVED one stays visible even if no longer offered, also after picking another; duskwood only on wooden armor)
    const availableMaterials = useMemo(
        () => getArmorMaterialOptions(armor.group, savedCustomization?.material),
        [armor.group, savedCustomization?.material]
    );

    // Read-only AC preview with the values currently typed in the form
    const acBreakdown = useMemo(
        () => getArmorClassBreakdown(character, armor, { potencyRune, bonusAC, dexCapOverride }),
        [character, armor, potencyRune, bonusAC, dexCapOverride]
    );
    const fmt = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
    // The worn armor's Bulk, the same as in the backpack, item detail, print and total (QA n260)
    const wornBulk = getBulkReader(character).unit(equippedArmor);

    // Get all property runes sorted by level (one no longer sold stays listed only while this armor has it)
    const allPropertyRunes = useMemo(() => {
        return selectableEquipmentEntries(Object.values(ARMOR_PROPERTY_RUNES), propertyRunes).sort((a, b) => {
            if (a.level !== b.level) return a.level - b.level;
            return (a.nameIt || a.name).localeCompare(b.nameIt || b.name);
        });
    }, [propertyRunes]);

    const maxPropertyRunes = useMemo(() => {
        return getMaxArmorPropertyRunes(potencyRune);
    }, [potencyRune]);

    // Filter runes by search
    const filteredRunes = useMemo(() => {
        if (!runeSearch) return allPropertyRunes;
        const search = runeSearch.toLowerCase();
        return searchWithFormerNames(allPropertyRunes, runeSearch, rune =>
            rune.name.toLowerCase().includes(search) ||
            !!rune.nameIt?.toLowerCase().includes(search) ||
            !!rune.description?.toLowerCase().includes(search) ||
            !!rune.descriptionIt?.toLowerCase().includes(search), 'equipment', findFormer);
    }, [allPropertyRunes, runeSearch, findFormer]);

    // Slots, not runes: one rune can fill two (Forgefather's Seal)
    const usedSlots = getArmorPropertyRuneSlots(propertyRunes);
    const fits = (runeId: string) => usedSlots + getArmorPropertyRuneSlots([runeId]) <= maxPropertyRunes;

    // Toggle property rune selection
    const togglePropertyRune = (runeId: string) => {
        const isSelected = propertyRunes.includes(runeId);
        if (isSelected) {
            // Remove the rune
            setPropertyRunes(propertyRunes.filter(id => id !== runeId));
        } else {
            // Add the rune if under limit
            if (fits(runeId)) {
                setPropertyRunes([...propertyRunes, runeId]);
            }
        }
    };

    const buildUpdatedItem = (): EquippedItem => buildArmorOptionsItem(equippedArmor, armor, {
        potencyRune, resilientRune, propertyRunes, energyTypes, material, materialGrade, customName,
        bonusAC, checkPenaltyOverride, speedPenaltyOverride, dexCapOverride, bulkOverride,
    });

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
            <div className="weapon-options-modal armor-options-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>
                        {customName || getLocalizedName(armor)} - {t('armor.options') || 'Armor Options'}
                    </h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close') || 'Close'}><Icon name="close" /></button>
                </div>

                <div className="modal-content">
                    <div className="modal-two-columns">
                        {/* Left Column */}
                        <div className="modal-column-left">
                            {/* Base armor info (read-only) */}
                            <div className="options-section armor-base-info">
                                <h3>{t('armor.baseInfo') || 'Base Armor'}</h3>
                                <dl className="armor-info-grid">
                                    <div><dt>{t('browse.category') || 'Category'}</dt><dd>{t(`label.${armor.category}`) || armor.category}</dd></div>
                                    <div><dt>{t('armor.group') || 'Group'}</dt><dd>{armor.group ? (t(`armorGroup.${armor.group}`) !== `armorGroup.${armor.group}` ? t(`armorGroup.${armor.group}`) : armor.group) : '-'}</dd></div>
                                    <div><dt>{t('browse.price') || 'Price'}</dt><dd>{formatAmount(armor.priceGp, language)} {gp}</dd></div>
                                    <div><dt>{t('browse.bulk') || 'Bulk'}</dt><dd>{formatBulk(wornBulk)}</dd></div>
                                    <div><dt>{t('browse.acBonus') || 'AC Bonus'}</dt><dd>{fmt(armor.acBonus)}</dd></div>
                                    <div><dt>{t('ui.dexCap') || 'Dex Cap'}</dt><dd>{armor.dexCap >= 99 ? '-' : fmt(armor.dexCap)}</dd></div>
                                    <div><dt>{t('armor.checkPenaltyShort') || 'Check'}</dt><dd>{armor.checkPenalty ? -Math.abs(armor.checkPenalty) : 0}</dd></div>
                                    <div><dt>{t('armor.speedPenaltyShort') || 'Speed'}</dt><dd>{formatDistance(armor.speedPenalty ? -Math.abs(armor.speedPenalty) : 0, language)}</dd></div>
                                    <div><dt>{t('armor.strengthRequired') || 'Strength Required'}</dt><dd>{armor.strength > 0 ? fmt(armor.strength) : '-'}</dd></div>
                                </dl>
                            </div>

                            {/* AC summary (read-only) */}
                            <div className="options-section armor-ac-summary">
                                <h3>{t('armor.acSummary') || 'AC Summary'}</h3>
                                <dl className="armor-info-grid">
                                    <div><dt>{t('stats.base') || 'Base'}</dt><dd>{acBreakdown.base}</dd></div>
                                    <div>
                                        <dt>{t('ui.dexAbbr') || 'DEX'}{acBreakdown.dexCap < 99 ? ` (${t('ui.dexCap') || 'Dex Cap'} ${acBreakdown.dexCap})` : ''}</dt>
                                        <dd>{fmt(acBreakdown.dex)}</dd>
                                    </div>
                                    <div><dt>{t('stats.proficiency') || 'Prof'}</dt><dd>{fmt(acBreakdown.proficiency)}</dd></div>
                                    <div><dt>{t('stats.armor') || 'Armor'}</dt><dd>{fmt(acBreakdown.armorBonus)}</dd></div>
                                    <div><dt>{t('armor.itemBonusRune') || 'Item (potency)'}</dt><dd>{fmt(acBreakdown.itemBonus)}</dd></div>
                                    {acBreakdown.manualBonus !== 0 && (
                                        <div><dt>{t('armor.bonusAC') || 'Bonus AC'}</dt><dd>{fmt(acBreakdown.manualBonus)}</dd></div>
                                    )}
                                    <div className="armor-ac-total"><dt>{t('armor.acTotal') || 'AC (no conditions)'}</dt><dd>{acBreakdown.total}</dd></div>
                                    {acBreakdown.totalWithShield !== undefined && (
                                        <div><dt>{t('armor.acWithShield') || 'With raised shield'}</dt><dd>{acBreakdown.totalWithShield}</dd></div>
                                    )}
                                </dl>
                                <p className="armor-ac-hint">{t('armor.acSummaryHint') || 'Preview with the values in this form. Conditions, stances and buffs are not included.'}</p>
                            </div>

                            {/* Fundamental Runes */}
                            <div className="options-section">
                                <h3>{t('weapons.fundamentalRunes') || 'Fundamental Runes'}</h3>

                                <div className="option-row">
                                    <label htmlFor="armor-potency">{t('armor.potencyRune') || 'Armor Potency Rune'}</label>
                                    <select
                                        id="armor-potency"
                                        value={potencyRune}
                                        onChange={(e) => setPotencyRune(parseInt(e.target.value))}
                                        className="option-select"
                                    >
                                        <option value={0}>{t('weapons.none') || 'None'}</option>
                                        {ARMOR_FUNDAMENTAL_RUNES.potency.map(rune => {
                                            const cost = `(${runeLevelLabel(t, rune.level)}, ${rune.price} ${gp})`;
                                            // The field already names the rune. Put the distinguishing bonus first, even for Mythic.
                                            const name = getLocalizedName(rune);
                                            const tier = name.includes(`+${rune.value}`) ? `+${rune.value}` : `+${rune.value} · ${name}`;
                                            return <option key={rune.value} value={rune.value} title={`${name} ${cost}`}>{tier} {cost}</option>;
                                        })}
                                    </select>
                                </div>

                                <div className="option-row rune-tier">
                                    <label htmlFor="armor-resilient">{t('armor.resilientRune') || 'Resilient Rune'}</label>
                                    <select
                                        id="armor-resilient"
                                        value={resilientRune || 'none'}
                                        onChange={(e) => setResilientRune(
                                            e.target.value === 'none' ? undefined : parseInt(e.target.value) as ResilientRune
                                        )}
                                        className="option-select"
                                    >
                                        <option value="none">{t('weapons.none') || 'None'}</option>
                                        {ARMOR_FUNDAMENTAL_RUNES.resilient.map(rune => (
                                            <option key={rune.value} value={rune.value}>
                                                {getLocalizedName(rune)} ({runeLevelLabel(t, rune.level)}, {rune.price} {gp})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Material & Physical */}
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
                                                {language === 'it' && mat.nameIt ? mat.nameIt : mat.name} {mat.price > 0 || isCustomId(mat.id) ? `(${t('armor.levelAbbr')} ${optionInfo(mat).level}, ${formatAmount(optionInfo(mat).price, language)} ${gp})` : `(${t('weaponOptions.priceNotListed')})`}
                                                {isMaterialRestrictedForArmor(mat.id, armor.group) ? ` — ${t('armor.materialWoodOnly')}` : ''}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <CustomMaterialGradePicker material={material} grade={materialGrade} bulk={armor.bulk} kind="armor" onChange={setGradePick} />
                                {materialUnpriced && <p role="note">{unpricedNote}</p>}

                                <div className="option-row">
                                    <label>{t('weapons.bulkOverride') || 'Bulk Override'}</label>
                                    <input
                                        type="number"
                                        value={bulkOverride ?? ''}
                                        onChange={(e) => {
                                            const v = parseFloat(e.target.value);
                                            setBulkOverride(Number.isFinite(v) && v >= 0 ? v : undefined);
                                        }}
                                        placeholder={armor.bulk.toString()}
                                        className="option-input" autoComplete="off"
                                        step="0.1"
                                        min="0"
                                    />
                                </div>
                            </div>

                            {/* Advanced Customization */}
                            <div className="options-section">
                                <h3>{t('armor.advancedCustomization') || 'Advanced Customization'}</h3>

                                <div className="option-row">
                                    <label>{t('armor.customName') || 'Custom Name'}</label>
                                    <input
                                        type="text"
                                        value={customName}
                                        onChange={(e) => setCustomName(e.target.value)}
                                        placeholder={getLocalizedName(armor)}
                                        className="option-input" autoComplete="off"
                                    />
                                </div>

                                <div className="option-row">
                                    <label>{t('armor.bonusAC') || 'Bonus AC'}</label>
                                    <input
                                        type="number"
                                        value={bonusAC ?? ''}
                                        onChange={(e) => setBonusAC(e.target.value ? parseInt(e.target.value) : undefined)}
                                        placeholder="+0"
                                        className="option-input" autoComplete="off"
                                    />
                                </div>

                                <div className="option-row">
                                    <label>{t('armor.checkPenaltyOverride') || 'Check Penalty Override'}</label>
                                    <input
                                        type="number"
                                        value={checkPenaltyOverride ?? ''}
                                        onChange={(e) => setCheckPenaltyOverride(e.target.value ? parseInt(e.target.value) : undefined)}
                                        placeholder={armor.checkPenalty.toString()}
                                        className="option-input" autoComplete="off"
                                    />
                                </div>

                                <div className="option-row">
                                    <label>{t('armor.speedPenaltyOverride') || 'Speed Penalty Override'}</label>
                                    <input
                                        type="number"
                                        value={speedPenaltyOverride ?? ''}
                                        onChange={(e) => setSpeedPenaltyOverride(e.target.value ? parseInt(e.target.value) : undefined)}
                                        placeholder={armor.speedPenalty.toString()}
                                        className="option-input" autoComplete="off"
                                    />
                                </div>

                                <div className="option-row">
                                    <label>{t('armor.dexCapOverride') || 'Dex Cap Override'}</label>
                                    <input
                                        type="number"
                                        value={dexCapOverride ?? ''}
                                        onChange={(e) => setDexCapOverride(e.target.value ? parseInt(e.target.value) : undefined)}
                                        placeholder={armor.dexCap.toString()}
                                        className="option-input" autoComplete="off"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Right Column - Property Runes */}
                        <div className="modal-column-right">
                            <div className="options-section options-section-full">
                                <h3>
                                    {t('armor.propertyRunes') || 'Property Runes'} ({usedSlots}/{maxPropertyRunes})
                                </h3>

                                {/* Selected Runes Summary */}
                                {propertyRunes.length > 0 && (
                                    <div className="selected-runes-summary">
                                        <strong>{t('weapons.selected') || 'Selected'}:</strong>
                                        {propertyRunes.map(runeId => {
                                            const rune = ARMOR_PROPERTY_RUNES[runeId];
                                            if (!rune) return null;
                                            return (
                                                <span key={runeId} className="selected-rune-tag">
                                                    {getLocalizedName(rune)}
                                                    <button
                                                        className="remove-tag-btn"
                                                        aria-label={`${t('actions.remove') || 'Remove'}: ${getLocalizedName(rune)}`}
                                                        onClick={() => togglePropertyRune(runeId)}
                                                    >
                                                        <Icon name="close" />
                                                    </button>
                                                </span>
                                            );
                                        })}
                                        <div className="rune-total-price">
                                            {t('weapons.totalPrice') || 'Total Price'}: {propertyRunes.reduce((sum, runeId) => sum + (ARMOR_PROPERTY_RUNES[runeId]?.price || 0), 0)} {gp}
                                        </div>
                                    </div>
                                )}

                                {propertyRunes.filter(runeId => ENERGY_RUNES[runeId]).map(runeId => (
                                    <div key={runeId} className="option-row">
                                        <label htmlFor={`armor-rune-energy-${runeId}`}>{t('armor.runeEnergy').replace('{rune}', getLocalizedName(ARMOR_PROPERTY_RUNES[runeId]))}</label>
                                        <select
                                            id={`armor-rune-energy-${runeId}`}
                                            className="option-input"
                                            value={energyTypes[runeId] ?? ''}
                                            onChange={(e) => setEnergyTypes({ ...energyTypes, [runeId]: e.target.value })}
                                        >
                                            <option value="">—</option>
                                            {RUNE_ENERGY_TYPES.map(type => <option key={type} value={type}>{runeDamageTypeLabel(t, type)}</option>)}
                                        </select>
                                    </div>
                                ))}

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
                                        const canSelect = !isSelected && !fits(rune.id);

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
                                                            {getLocalizedName(rune)}
                                                            <FormerNameNote find={findFormer} category="equipment" item={rune} query={runeSearch} />
                                                        </span>
                                                        <span className="rune-meta">
                                                            {runeLevelLabel(t, rune.level)} • {rune.price} {gp} • {runeRarityLabel(t, rune.rarity)}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="rune-description">
                                                    {t('language') === 'it' && rune.descriptionIt ? rune.descriptionIt : rune.description}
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
                </div>
            </div>
        </div>
    );
};

export default ArmorOptionsModal;
