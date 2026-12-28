import { useBackToClose } from '../../hooks/useBackToClose';
import { Icon } from '../common/Icon';
import React, { useState, useMemo, useEffect } from 'react';
import { useLanguage, useLocalizedName } from '../../hooks/useLanguage';
import { Character, EquippedItem, MaterialGrade, ReinforcingRune, ShieldCustomization, SpecialMaterial } from '../../types';
import { getWeaponShieldMaterialOptions } from '../../utils/armorMaterialOptions';
import { getMaterialUpgradeCost, isMaterialPriceMissing } from '../../utils/materialCost';
import { applyShieldMaterialStats, effectiveMaterialGrade, missingShieldMaterial, reconcileShieldCurrentHp } from '../../utils/customMaterials';
import { isCustomId } from '../../utils/customPack';
import { CustomMaterialGradePicker } from './CustomMaterialGradePicker';
import { officialMaterialPrice } from '../../data/materialPrices';
import { LoadedShield } from '../../data/pf2e-loader';
import {
    SHIELD_FUNDAMENTAL_RUNES,
    SHIELD_PROPERTY_RUNES,
} from '../../data/shieldRunes';
import { getShieldDraftStats, getShieldSavedMaxHp, lowestShieldHp } from '../../utils/shieldStats';
import { canAfford, formatAmount, formatCurrency, getCurrencyUnits } from '../../utils/currency';

interface ShieldOptionsModalProps {
    character: Character;
    shield: LoadedShield;
    equippedShield: EquippedItem;
    onClose: () => void;
    onSave: (updatedItem: EquippedItem) => void;
    onBuyRunes?: (updatedItem: EquippedItem, costGp: number) => void;
}

export const ShieldOptionsModal: React.FC<ShieldOptionsModalProps> = ({
    character,
    shield,
    equippedShield,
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
    const [reinforcingRune, setReinforcingRune] = useState<ReinforcingRune | undefined>(
        (equippedShield.runes as { reinforcingRune?: ReinforcingRune })?.reinforcingRune
    );
    // A shield can't have property runes (GM Core): none can be added. One saved in the past stays, and can be removed
    const [propertyRunes, setPropertyRunes] = useState<string[]>(
        (equippedShield.runes as { propertyRunes?: string[] })?.propertyRunes || []
    );

    const [customName, setCustomName] = useState<string>(
        (equippedShield.customization as ShieldCustomization)?.customName || ''
    );
    const [hardnessOverride, setHardnessOverride] = useState<number | undefined>(
        (equippedShield.customization as ShieldCustomization)?.hardnessOverride
    );
    const [maxHPOverride, setMaxHPOverride] = useState<number | undefined>(
        (equippedShield.customization as ShieldCustomization)?.maxHPOverride
    );
    // The live HP of the worn shield (damage taken in play) wins over the value saved when it was last stowed
    const isWornShield = character.equippedShield === equippedShield.id
        && (!character.equippedShieldInstanceId || !equippedShield.instanceId || character.equippedShieldInstanceId === equippedShield.instanceId);
    // (a shield implement saved at 0 HP shows 1, as in the Defense panel; a sheet with no HP written has a whole shield: the panel hands its maximum over)
    const writtenHp = isWornShield ? character.shieldState?.currentHp : undefined;
    const liveHp = Number.isFinite(writtenHp) ? Math.max(lowestShieldHp(character), writtenHp!) : undefined;
    const [currentHP, setCurrentHP] = useState<number>(
        liveHp ?? (equippedShield.customization as ShieldCustomization)?.currentHP ?? applyShieldMaterialStats({ hardness: shield.hardness, maxHp: shield.hp }, (equippedShield.customization as ShieldCustomization)?.material, (equippedShield.customization as ShieldCustomization)?.materialGrade).maxHp
    );
    // The user typed the current HP by hand: it is kept as typed (otherwise it follows a change of the maximum)
    const [hpTouched, setHpTouched] = useState(false);
    const [broken, setBroken] = useState<boolean>(
        (equippedShield.customization as ShieldCustomization)?.broken || false
    );

    const savedShield = equippedShield.customization as ShieldCustomization | undefined;
    const [material, setMaterial] = useState<SpecialMaterial | undefined>(savedShield?.material);
    const [gradePick, setGradePick] = useState<MaterialGrade | undefined>(savedShield?.materialGrade);
    const materialGrade = effectiveMaterialGrade(material, gradePick, savedShield?.material, savedShield?.materialGrade, 'shield', shield.name, character.level);
    // Level and price shown beside a material: those of the grade choosing it would start from
    const optionInfo = (mat: { id: string; level: number; price: number }) => officialMaterialPrice(mat.id,
        effectiveMaterialGrade(mat.id, undefined, savedShield?.material, savedShield?.materialGrade, 'shield', shield.name, character.level), 'shield', shield.bulk, shield.name) ?? mat;
    // Homebrew materials with shield data replace the base Hardness / HP (official ones keep the shield's own)
    const baseStats = useMemo(
        () => applyShieldMaterialStats({ hardness: shield.hardness, maxHp: shield.maxHp }, material, materialGrade),
        [shield.hardness, shield.maxHp, material, materialGrade],
    );
    const availableMaterials = useMemo(
        // saved material (not the one being edited): a legacy material saved on the item stays in the list
        () => getWeaponShieldMaterialOptions(savedShield?.material),
        [savedShield?.material],
    );

    // Sync state with props when equippedShield changes
    useEffect(() => {
        const newRunes = equippedShield.runes as { reinforcingRune?: ReinforcingRune; propertyRunes?: string[] } | undefined;
        setReinforcingRune(newRunes?.reinforcingRune);
        setPropertyRunes(newRunes?.propertyRunes || []);
    }, [equippedShield.runes]);

    useEffect(() => {
        const newCustomization = equippedShield.customization as ShieldCustomization | undefined;
        setCustomName(newCustomization?.customName || '');
        setHardnessOverride(newCustomization?.hardnessOverride);
        setMaxHPOverride(newCustomization?.maxHPOverride);
        setCurrentHP(liveHp ?? newCustomization?.currentHP ?? applyShieldMaterialStats({ hardness: shield.hardness, maxHp: shield.hp }, newCustomization?.material, newCustomization?.materialGrade).maxHp);
        setHpTouched(false);
        setBroken(newCustomization?.broken || false);
        setMaterial(newCustomization?.material);
        setGradePick(newCustomization?.materialGrade);
    }, [equippedShield.customization, shield.hp, shield.hardness, liveHp]);

    // Calculate cost of new runes
    const runeCost = useMemo(() => {
        let cost = 0;

        // Reinforcing rune cost
        const oldReinforcing = (equippedShield.runes as { reinforcingRune?: ReinforcingRune })?.reinforcingRune;
        // Only a step up is bought (the difference of the prices): going down costs nothing and gives nothing back
        const reinforcingOrder = SHIELD_FUNDAMENTAL_RUNES.reinforcing.map(r => r.value);
        if (reinforcingRune && reinforcingOrder.indexOf(reinforcingRune) > (oldReinforcing ? reinforcingOrder.indexOf(oldReinforcing) : -1)) {
            const reinforcingRuneData = SHIELD_FUNDAMENTAL_RUNES.reinforcing.find(r => r.value === reinforcingRune);
            const oldReinforcingRuneData = oldReinforcing ? SHIELD_FUNDAMENTAL_RUNES.reinforcing.find(r => r.value === oldReinforcing) : null;
            if (reinforcingRuneData) {
                cost += reinforcingRuneData.price - (oldReinforcingRuneData?.price || 0);
            }
        }

        // Special material cost (only when newly changed)
        cost += getMaterialUpgradeCost(savedShield?.material, material, { oldGrade: savedShield?.materialGrade, newGrade: materialGrade, bulk: shield.bulk, kind: 'shield', basePrice: shield.priceGp, itemName: shield.name });
        return cost;
    }, [reinforcingRune, equippedShield.runes, material, materialGrade, savedShield?.material, savedShield?.materialGrade, shield.bulk, shield.priceGp, shield.name]);

    // «Buy» cannot charge a material without a listed price: it stays off while one is being added, and the window says why
    const materialUnpriced = isMaterialPriceMissing(savedShield?.material, material);
    const unpricedNote = t('weaponOptions.unpricedMaterialBuy').replace('{button}', t('actions.saveFree'));

    // Calculate shield stats with reinforcing rune
    // (same source as the Defense panel: item toggle such as the expanded Sapling Shield, Throwing Shield, Blessed Shield)
    const shieldStats = useMemo(() => {
        const draft: EquippedItem = {
            ...equippedShield,
            runes: { ...(equippedShield.runes as object | undefined), reinforcingRune } as EquippedItem['runes'],
            customization: { ...savedShield, material, materialGrade, hardnessOverride, maxHPOverride } as EquippedItem['customization'],
        };
        const stats = getShieldDraftStats(character, { id: shield.id, hardness: shield.hardness, maxHp: shield.maxHp }, draft);
        return { hardness: stats.hardness, maxHP: stats.maxHp };
    }, [character, equippedShield, shield.id, shield.hardness, shield.maxHp, reinforcingRune, savedShield, material, materialGrade, hardnessOverride, maxHPOverride]);

    // Maximum HP the shield had when the dialog was opened (to tell "was at full HP" from "was damaged")
    // (same source as the maximum shown: Blessed Shield and the built-in rune count here too)
    const savedMaxHP = useMemo(
        () => getShieldSavedMaxHp(character, { id: shield.id, hardness: shield.hardness, maxHp: shield.maxHp }, equippedShield),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [equippedShield.id, equippedShield.instanceId]);
    // A shield at full HP stays full at the new maximum (material / rune / override change); a damaged one keeps its damage
    // The field left empty is not a number: the HP stay the ones the window was opened with
    const hpEmptied = Number.isNaN(currentHP);
    const unknownMax = missingShieldMaterial({ material });
    const originalHP = hpEmptied ? liveHp ?? savedShield?.currentHP ?? undefined : currentHP;
    const effectiveCurrentHP = hpTouched && !hpEmptied ? currentHP
        : unknownMax ? originalHP ?? savedMaxHP
        : reconcileShieldCurrentHp(originalHP, savedMaxHP, shieldStats.maxHP);

    const handleSaveGive = () => {
        const updatedItem: EquippedItem = {
            ...equippedShield,
            runes: {
                reinforcingRune: reinforcingRune,
                propertyRunes: propertyRunes.length > 0 ? propertyRunes : undefined,
            },
            customization: {
                ...equippedShield.customization,
                material,
                materialGrade,
                customName: customName || undefined,
                hardnessOverride: hardnessOverride,
                maxHPOverride: maxHPOverride,
                currentHP: effectiveCurrentHP,
                broken: broken,
            },
        };
        onSave(updatedItem);
        onClose();
    };

    const handleSaveBuy = () => {
        // Check if character can afford the runes
        if (!canAfford(character, runeCost)) {
            alert(`${t('errors.insufficientFunds') || 'Insufficient funds'}: ${formatCurrency(character.currency, units)} < ${formatAmount(runeCost, language)} ${gp}`);
            return;
        }

        const updatedItem: EquippedItem = {
            ...equippedShield,
            runes: {
                reinforcingRune: reinforcingRune,
                propertyRunes: propertyRunes.length > 0 ? propertyRunes : undefined,
            },
            customization: {
                ...equippedShield.customization,
                material,
                materialGrade,
                customName: customName || undefined,
                hardnessOverride: hardnessOverride,
                maxHPOverride: maxHPOverride,
                currentHP: effectiveCurrentHP,
                broken: broken,
            },
        };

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
                        {customName || getLocalizedName(shield)} - {t('shield.options') || 'Shield Options'}
                    </h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close') || 'Close'}><Icon name="close" /></button>
                </div>

                <div className="modal-content">
                    <div className="modal-two-columns">
                        {/* Left Column */}
                        <div className="modal-column-left">
                            {/* Shield Stats Display */}
                            <div className="options-section">
                                <h3>{t('shield.currentStats')}</h3>
                                <div className="shield-stats-grid">
                                    <div className="shield-stat">
                                        <span className="stat-label">{t('shield.currentHP') || 'Current HP'}:</span>
                                        <span className="stat-value">{effectiveCurrentHP} / {unknownMax ? '?' : shieldStats.maxHP}</span>
                                    </div>
                                    <div className="shield-stat">
                                        <span className="stat-label">{t('ui.hardness')}:</span>
                                        <span className="stat-value">{shieldStats.hardness}</span>
                                    </div>
                                    {broken && (
                                        <div className="shield-stat broken-status">
                                            <span className="stat-value">{t('shield.broken') || 'BROKEN'}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Fundamental Runes */}
                            <div className="options-section">
                                <h3>{t('weapons.fundamentalRunes') || 'Fundamental Runes'}</h3>

                                <div className="option-row rune-tier">
                                    <label htmlFor="shield-reinforcing">{t('shield.reinforcingRune') || 'Reinforcing Rune'}</label>
                                    <select
                                        id="shield-reinforcing"
                                        value={reinforcingRune || 'none'}
                                        onChange={(e) => setReinforcingRune(
                                            e.target.value === 'none' ? undefined : parseInt(e.target.value) as ReinforcingRune
                                        )}
                                        className="option-select"
                                    >
                                        <option value="none">{t('weapons.none') || 'None'}</option>
                                        {SHIELD_FUNDAMENTAL_RUNES.reinforcing.map(rune => (
                                            <option key={rune.value} value={rune.value}>
                                                {getLocalizedName(rune)} ({t('shield.reinforcingStats').replace('{hardness}', String(rune.hardnessIncrease)).replace('{hp}', String(rune.maxHPIncrease))} - {t('weaponOptions.levelAbbr')} {rune.level}, {rune.price} {gp})
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Property runes saved before: only to remove them (a shield can't have property runes) */}
                            {propertyRunes.length > 0 && (
                                <div className="options-section">
                                    <h3>{t('shield.propertyRunes') || 'Property Runes'}</h3>
                                    <div className="selected-runes-summary">
                                        {propertyRunes.map(runeId => {
                                            const rune = SHIELD_PROPERTY_RUNES[runeId];
                                            const name = rune ? getLocalizedName(rune) : runeId;
                                            return (
                                                <span key={runeId} className="selected-rune-tag">
                                                    {name}
                                                    <button
                                                        className="remove-tag-btn"
                                                        aria-label={`${t('actions.remove') || 'Remove'}: ${name}`}
                                                        onClick={() => setPropertyRunes(propertyRunes.filter(id => id !== runeId))}
                                                    >
                                                        <Icon name="close" />
                                                    </button>
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="modal-column-right">
                            {/* Advanced Customization */}
                            <div className="options-section">
                                <h3>{t('shield.advancedCustomization') || 'Advanced Customization'}</h3>

                                <div className="option-row">
                                    <label>{t('shield.customName') || 'Custom Name'}</label>
                                    <input
                                        type="text"
                                        value={customName}
                                        onChange={(e) => setCustomName(e.target.value)}
                                        placeholder={getLocalizedName(shield)}
                                        className="option-input"
                                    />
                                </div>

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
                                <CustomMaterialGradePicker material={material} grade={materialGrade} bulk={shield.bulk} kind="shield" itemName={shield.name} onChange={setGradePick} />
                                {materialUnpriced && <p role="note">{unpricedNote}</p>}

                                <div className="option-row">
                                    <label>{t('shield.hardnessOverride') || 'Hardness Override'}</label>
                                    <input
                                        type="number"
                                        value={hardnessOverride ?? ''}
                                        onChange={(e) => setHardnessOverride(e.target.value ? parseInt(e.target.value) : undefined)}
                                        placeholder={baseStats.hardness.toString()}
                                        className="option-input"
                                    />
                                </div>

                                <div className="option-row">
                                    <label>{t('shield.maxHPOverride') || 'Max HP Override'}</label>
                                    <input
                                        type="number"
                                        value={maxHPOverride ?? ''}
                                        onChange={(e) => setMaxHPOverride(e.target.value ? parseInt(e.target.value) : undefined)}
                                        placeholder={baseStats.maxHp.toString()}
                                        className="option-input"
                                    />
                                </div>

                                <div className="option-row">
                                    <label>{t('shield.currentHP') || 'Current HP'}</label>
                                    <input
                                        type="number"
                                        value={hpEmptied ? '' : effectiveCurrentHP}
                                        onChange={(e) => { setHpTouched(true); setCurrentHP(parseInt(e.target.value)); }}
                                        max={unknownMax ? undefined : shieldStats.maxHP}
                                        min={0}
                                        className="option-input"
                                    />
                                </div>

                                <div className="option-row">
                                    <label className="checkbox-label">
                                        <input
                                            type="checkbox"
                                            checked={broken}
                                            onChange={(e) => setBroken(e.target.checked)}
                                        />
                                        {t('shield.broken') || 'Broken'}
                                    </label>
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

export default ShieldOptionsModal;
