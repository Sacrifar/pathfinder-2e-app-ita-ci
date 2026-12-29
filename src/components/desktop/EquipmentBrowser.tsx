import { matchesText } from '../../utils/searchText';
import { selectionRow } from './selectionRow';
import { Icon } from '../common/Icon';
import { DegreeOfSuccessText } from '../common/DegreeOfSuccessText';
import React, { useState, useMemo, useRef } from 'react';
import '../../styles/mobile-item-browsers.css';
import { useResetScrollOnChange } from '../../hooks/useResetScrollOnChange';
import { strikeTraitText } from '../../utils/traitLabel';
import { useLanguage, useLocalizedName, useLocalizedRawDescription } from '../../hooks/useLanguage';
import { formatDistance } from '../../utils/formatDistance';
import { useBackToClose } from '../../hooks/useBackToClose';
import { BrowserFiltersToggle } from './BrowserFiltersToggle';
import { LoadedArmor, LoadedShield, LoadedGear, getArmor, getShields, getGear, cleanDescriptionForDisplay } from '../../data/pf2e-loader';
import { Character, ShieldCustomization } from '../../types';
import { itemKey } from '../../utils/equipmentInstance';
import { isInactiveGrantedItem } from '../../utils/grantedItemsActive';
import { compareCopyRunes } from '../../utils/grantedItemsLabels';
import { getEquippedShieldDisplayName } from '../../utils/shieldName';
import { canAfford, deductCurrency, formatAmount, formatCurrency, getCurrencyUnits } from '../../utils/currency';
import { formatBulk } from '../../utils/bulk';
import { isTouchDevice } from '../../hooks/useTouchDevice';
import { CustomItemModal } from './CustomItemModal';
import { CustomGearModal } from './CustomGearModal';
import { getCustomGearRevision } from '../../utils/customGear';
import { customItemTotalGp, type CustomItemFormValues } from '../../utils/customItems';
import { matchesRemasterAlias } from '../../data/remasterAliases';
import { isInNameOfToday, searchWithFormerNames } from '../../data/formerItalianNames';
import { useFormerNames } from '../../hooks/useFormerNames';
import { FormerNameNote } from '../common/FormerNameNote';
import { getCatalogShieldStats, getShieldDisplayStats } from '../../utils/shieldStats';
import { getEquippedShieldEntry } from '../../utils/equippedDefense';
import { isShieldBroken } from '../../utils/armorPenalties';
import { missingShieldMaterial } from '../../utils/customMaterials';

interface EquipmentBrowserProps {
    onClose: () => void;
    onEquipArmor: (armor: LoadedArmor) => void;
    onEquipShield: (shield: LoadedShield, entryKey?: string) => void;
    chooseShieldCopy?: boolean;
    onEquipGear: (gear: LoadedGear) => void;
    onBuyArmor?: (armor: LoadedArmor, pay?: boolean) => void;
    onBuyShield?: (shield: LoadedShield, pay?: boolean) => void;
    onBuyGear?: (gear: LoadedGear) => void;
    /** Adds a user-created (homebrew) item to the inventory; pay = deduct its price. */
    onCreateCustom?: (values: CustomItemFormValues, pay: boolean) => void;
    character: Character;
    initialTab?: 'armor' | 'shield' | 'gear';
}

type Tab = 'armor' | 'shield' | 'gear';

export const EquipmentBrowser: React.FC<EquipmentBrowserProps> = ({
    onClose,
    onEquipArmor,
    onEquipShield,
    chooseShieldCopy,
    onEquipGear,
    onBuyArmor,
    onBuyShield,
    onBuyGear,
    onCreateCustom,
    character,
    initialTab = 'armor'
}) => {
    const { t, language } = useLanguage();
    useBackToClose(true, onClose);
    const ln = useLocalizedName();
    const lrd = useLocalizedRawDescription();
    const lab = (raw: string) => {
        const k = 'label.' + raw.toLowerCase().replace(/\s+/g, '-');
        const v = t(k);
        if (v !== k) return v;
        const ck = 'equipment.category.' + raw.toLowerCase();
        const cv = t(ck);
        return cv !== ck ? cv : raw;
    };
    const [activeTab, setActiveTab] = useState<Tab>(initialTab);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedArmor, setSelectedArmor] = useState<LoadedArmor | null>(null);
    const [selectedShield, setSelectedShield] = useState<LoadedShield | null>(null);
    const [shieldKey, setShieldKey] = useState('');
    const held = getEquippedShieldEntry(character);
    // Only the Defense slots reuse inventory entries. The inventory browser always adds a copy.
    const defense = activeTab === 'shield' ? selectedShield : activeTab === 'armor' ? selectedArmor : null;
    const equippedId = activeTab === 'shield' ? character.equippedShield : character.equippedArmor;
    const copies = chooseShieldCopy && activeTab === 'shield' && selectedShield
        ? character.equipment.filter(e => e.id === selectedShield.id && !isInactiveGrantedItem(e)).map(entry => {
            const { hardness, maxHp, brokenThreshold } = getShieldDisplayStats(character, selectedShield, entry);
            const saved = entry === held ? character.shieldState?.currentHp
                : (entry.customization as ShieldCustomization | undefined)?.currentHP;
            const limit = missingShieldMaterial(entry.customization) ? Infinity : maxHp;
            const hp = typeof saved === 'number' && Number.isFinite(saved) ? Math.max(0, Math.min(saved, limit)) : maxHp;
            return { entry, hp, hardness, maxHp, broken: isShieldBroken(hp, brokenThreshold) };
        }) : [];
    // Keep the selector in inventory order. A manual selection wins, then condition, then the held copy.
    const chosen = copies.find(c => itemKey(c.entry) === shieldKey) ?? [...copies].sort((a, b) =>
        Number(a.hp === 0) - Number(b.hp === 0) || Number(a.broken) - Number(b.broken)
        || Number(b.entry === held) - Number(a.entry === held) || compareCopyRunes(a.entry, b.entry, a, b))[0];
    const copyKey = chosen && itemKey(chosen.entry);
    // Older saves can have an equipped item without an inventory entry.
    const legacySlot = defense && equippedId === defense.id && !character.equipment.some(e => e.id === defense.id);
    const useOwned = chooseShieldCopy && defense && (activeTab === 'shield'
        ? (chosen ? chosen.hp > 0 : legacySlot && character.shieldState?.currentHp !== 0)
        : legacySlot || character.equipment.some(e => e.id === defense.id && !isInactiveGrantedItem(e)));
    const [selectedGear, setSelectedGear] = useState<LoadedGear | null>(null);
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [levelFilter, setLevelFilter] = useState<string>('all');
    const [showCustomForm, setShowCustomForm] = useState(false);
    const [showGearForm, setShowGearForm] = useState(false);
    const [, setGearTick] = useState(0);
    const equipmentDetailRef = useRef<HTMLDivElement | null>(null);
    useResetScrollOnChange(
        equipmentDetailRef,
        `${activeTab}:${(activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear)?.id ?? ''}`
    );

    // Load data
    const gearRevision = getCustomGearRevision();
    const allArmor = useMemo(() => getArmor(), [gearRevision]); // eslint-disable-line react-hooks/exhaustive-deps
    const allShields = useMemo(() => getShields().filter(s => !s.temporary), [gearRevision]); // eslint-disable-line react-hooks/exhaustive-deps
    const allGear = useMemo(() => getGear(), []);

    // Filter Logic
    const findFormer = useFormerNames();
    const filteredItems = useMemo(() => {
        const query = searchQuery.toLowerCase();
        const matchesSearch = (item: LoadedArmor | LoadedShield | LoadedGear) => isInNameOfToday(item, query) ||
            matchesRemasterAlias('equipment', item.name, query) ||
            item.traits.some(t => matchesText(t, query));
        const matchesLevel = (item: { level: number }) => levelFilter === 'all' || item.level === parseInt(levelFilter);
        const matchesCategory = (item: { category: string }) => categoryFilter === 'all' || item.category === categoryFilter;

        if (activeTab === 'armor') {
            return searchWithFormerNames(allArmor.filter(item => matchesCategory(item) && matchesLevel(item)), query, matchesSearch, 'equipment', findFormer);
        } else if (activeTab === 'shield') {
            return searchWithFormerNames(allShields.filter(matchesLevel), query, matchesSearch, 'equipment', findFormer);
        } else {
            // gear tab
            return searchWithFormerNames(allGear.filter(item => matchesCategory(item) && matchesLevel(item)), query, matchesSearch, 'equipment', findFormer);
        }
    }, [activeTab, searchQuery, categoryFilter, levelFilter, allArmor, allShields, allGear, findFormer]);

    const handleGive = () => {
        if (activeTab === 'armor' && selectedArmor) {
            if (chooseShieldCopy && !useOwned && onBuyArmor) onBuyArmor(selectedArmor, false);
            else onEquipArmor(selectedArmor);
            onClose();
        } else if (activeTab === 'shield' && selectedShield) {
            if (chooseShieldCopy && !useOwned && onBuyShield && !selectedShield.temporary) onBuyShield(selectedShield, false);
            else onEquipShield(selectedShield, copyKey);
            onClose();
        } else if (activeTab === 'gear' && selectedGear) {
            onEquipGear(selectedGear);
            onClose();
        }
    };

    const handleBuy = () => {
        const selectedItem = activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear;
        if (!selectedItem) return;

        const costGp = selectedItem.priceGp;

        // Check if character can afford it
        if (!canAfford(character, costGp)) {
            alert(`${t('errors.insufficientFunds') || 'Insufficient funds'}: ${formatCurrency(character.currency, getCurrencyUnits(t))} < ${formatAmount(costGp, language)} ${t('currency.gp').toLowerCase()}`);
            return;
        }

        // Call the appropriate buy handler (parent component handles currency deduction)
        if (activeTab === 'armor' && selectedArmor && onBuyArmor) {
            onBuyArmor(selectedArmor);
            onClose();
        } else if (activeTab === 'shield' && selectedShield && onBuyShield) {
            onBuyShield(selectedShield);
            onClose();
        } else if (activeTab === 'gear' && selectedGear && onBuyGear) {
            onBuyGear(selectedGear);
            onClose();
        } else {
            // Fallback to equip if no buy handler provided (for Give mode)
            if (activeTab === 'armor' && selectedArmor) {
                onEquipArmor(selectedArmor);
            } else if (activeTab === 'shield' && selectedShield) {
                onEquipShield(selectedShield, copyKey);
            } else if (activeTab === 'gear' && selectedGear) {
                onEquipGear(selectedGear);
            }
            onClose();
        }
    };

    return (
        <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
            <div className="equipment-browser-modal" onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <h2>{t('browser.equipment') || 'Equipment Browser'}</h2>
                    <button className="modal-close" onClick={onClose} aria-label={t('ui.close') || 'Close'}><Icon name="close" /></button>
                </div>


                <div className="browser-filters">
                    <div className="search-bar">
                        <span className="search-icon" aria-hidden="true"><Icon name="search" /></span>
                        <input
                            type="text"
                            placeholder={t('browser.search') || 'Search...'}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            autoFocus={!isTouchDevice()}
                        />
                    </div>
                    <BrowserFiltersToggle />

                    <div className="category-filters">
                        <div className="filter-tabs">
                            <button
                                className={`filter-tab ${activeTab === 'armor' ? 'active' : ''}`}
                                onClick={() => { setActiveTab('armor'); setCategoryFilter('all'); }}
                            >
                                <span style={{ marginRight: 8 }}><Icon name="armor" /></span> {t('equipment.armor') || 'Armor'}
                            </button>
                            <button
                                className={`filter-tab ${activeTab === 'shield' ? 'active' : ''}`}
                                onClick={() => { setActiveTab('shield'); setCategoryFilter('all'); }}
                            >
                                <span style={{ marginRight: 8 }}><Icon name="shield" /></span> {t('equipment.shield') || 'Shield'}
                            </button>
                            <button
                                className={`filter-tab ${activeTab === 'gear' ? 'active' : ''}`}
                                onClick={() => { setActiveTab('gear'); setCategoryFilter('all'); }}
                            >
                                <span style={{ marginRight: 8 }}><Icon name="backpack" /></span> {t('equipment.gear') || 'Gear'}
                            </button>
                        </div>

                        <div className="filter-row">
                            {activeTab === 'armor' && (
                                <select
                                    value={categoryFilter}
                                    onChange={(e) => setCategoryFilter(e.target.value)}
                                    className="filter-select"
                                >
                                    <option value="all">{t('equipment.category.all') || 'All Categories'}</option>
                                    <option value="light">{t('equipment.category.light') || 'Light'}</option>
                                    <option value="medium">{t('equipment.category.medium') || 'Medium'}</option>
                                    <option value="heavy">{t('equipment.category.heavy') || 'Heavy'}</option>
                                    <option value="unarmored">{t('equipment.category.unarmored') || 'Unarmored'}</option>
                                </select>
                            )}
                            {activeTab === 'gear' && (
                                <select
                                    value={categoryFilter}
                                    onChange={(e) => setCategoryFilter(e.target.value)}
                                    className="filter-select"
                                >
                                    <option value="all">{t('equipment.category.all') || 'All Categories'}</option>
                                    <option value="equipment">{t('equipment.category.adventuringGear') || 'Adventuring Gear'}</option>
                                    <option value="consumable">{t('equipment.category.consumables') || 'Consumables'}</option>
                                    <option value="treasure">{t('equipment.category.treasure') || 'Treasure'}</option>
                                    <option value="backpack">{t('equipment.category.containers') || 'Containers'}</option>
                                    <option value="kit">{t('equipment.category.kits') || 'Kits'}</option>
                                </select>
                            )}
                            <select
                                value={levelFilter}
                                onChange={(e) => setLevelFilter(e.target.value)}
                                className="filter-select"
                            >
                                <option value="all">{t('equipment.allLevels') || 'All Levels'}</option>
                                {[...Array(21).keys()].map(l => (
                                    <option key={l} value={l}>{t('equipment.level') || 'Level'} {l}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                </div>

                <div className="browser-content">
                    {/* LEFT PANEL: List */}
                    <div className="equipment-list">
                        {activeTab === 'gear' && onCreateCustom && (
                            <button className="header-btn custom-item-create-btn" onClick={() => setShowCustomForm(true)}>
                                + {t('customItem.create')}
                            </button>
                        )}
                        {(activeTab === 'armor' || activeTab === 'shield') && (
                            <button className="header-btn custom-item-create-btn" onClick={() => setShowGearForm(true)}>
                                {t(activeTab === 'armor' ? 'customItemUi.createArmor' : 'customItemUi.createShield')}
                            </button>
                        )}
                        {filteredItems.map((item: LoadedArmor | LoadedShield | LoadedGear) => {
                            const isSelected = activeTab === 'armor'
                                ? (selectedArmor?.id === item.id)
                                : activeTab === 'shield'
                                    ? (selectedShield?.id === item.id)
                                    : (selectedGear?.id === item.id);

                            return (
                                <div
                                    key={item.id}
                                    {...selectionRow(isSelected)}
                                    className={`equipment-list-item ${isSelected ? 'selected' : ''}`}
                                    onClick={() => {
                                        if (activeTab === 'armor') setSelectedArmor(item as LoadedArmor);
                                        else if (activeTab === 'shield') setSelectedShield(item as LoadedShield);
                                        else setSelectedGear(item as LoadedGear);
                                    }}
                                >
                                    <span className="equipment-item-name">{ln(item)}<FormerNameNote find={findFormer} category="equipment" item={item} query={searchQuery} /></span>
                                    <div className="equipment-item-meta">
                                        <span className="equipment-item-category">
                                            {activeTab === 'armor'
                                                ? lab((item as LoadedArmor).category)
                                                : activeTab === 'shield'
                                                    ? lab('shield')
                                                    : lab((item as LoadedGear).category)}
                                        </span>
                                        <span className="feat-item-level">{t('ui.levelShort')} {item.level}</span>
                                        <span className="feat-item-cost">{formatAmount(item.priceGp, language)} {t('currency.gp').toLowerCase()}</span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* RIGHT PANEL: Details */}
                    <div className="equipment-detail" ref={equipmentDetailRef}>

                        {(activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear) ? (
                            <div className="browser-detail-panel">
                                <div className="feat-detail-header">
                                    <h3>{(() => { const sel = activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear; return sel ? ln(sel) : undefined; })()}</h3>
                                    <div className="feat-badges">
                                        <span className={`rarity-badge ${(activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear)?.rarity}`}>
                                            {lab((activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear)?.rarity ?? '')}
                                        </span>
                                        <span className="level-badge">
                                            {t('equipment.level')} {(activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear)?.level}
                                        </span>
                                    </div>
                                </div>

                                <div className="feat-traits">
                                    {(activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear)?.traits.map(tr => (
                                        <span key={tr} className="trait-tag">{strikeTraitText(tr, language, t)}</span>
                                    ))}
                                </div>

                                <div className="equipment-stats-grid">
                                    <div className="stat-box">
                                        <label>{t('browse.price')}</label>
                                        <span>{formatAmount((activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear)?.priceGp ?? 0, language)} {t('currency.gp').toLowerCase()}</span>
                                    </div>
                                    <div className="stat-box">
                                        <label>{t('browse.bulk')}</label>
                                        <span>{formatBulk((activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear)?.bulk)}</span>
                                    </div>

                                    {activeTab === 'armor' && selectedArmor && (
                                        <>
                                            <div className="stat-box">
                                                <label>{t('browse.acBonus')}</label>
                                                <span>+{selectedArmor.acBonus}</span>
                                            </div>
                                            <div className="stat-box">
                                                <label>{t('ui.speedPenalty')}</label>
                                                <span>{formatDistance(selectedArmor.speedPenalty, language)}</span>
                                            </div>
                                            <div className="stat-box">
                                                <label>{t('ui.dexCap')}</label>
                                                <span>{selectedArmor.dexCap === 99 ? '-' : selectedArmor.dexCap}</span>
                                            </div>
                                            <div className="stat-box">
                                                <label>{t('ui.checkPenalty')}</label>
                                                <span>{selectedArmor.checkPenalty}</span>
                                            </div>
                                            <div className="stat-box">
                                                <label>{t('ui.strength')}</label>
                                                <span>{selectedArmor.strength || '-'}</span>
                                            </div>
                                            <div className="stat-box">
                                                <label>{t('ui.group')}</label>
                                                <span>{selectedArmor.group ? (t(`armorGroup.${selectedArmor.group}`) !== `armorGroup.${selectedArmor.group}` ? t(`armorGroup.${selectedArmor.group}`) : selectedArmor.group) : '-'}</span>
                                            </div>
                                        </>
                                    )}

                                    {activeTab === 'shield' && selectedShield && (
                                        <>
                                            <div className="stat-box">
                                                <label>{t('browse.acBonus')}</label>
                                                <span>+{selectedShield.acBonus}</span>
                                            </div>
                                            <div className="stat-box">
                                                <label>{t('browse.hardness')}</label>
                                                <span>{getCatalogShieldStats(selectedShield).hardness}</span>
                                            </div>
                                            <div className="stat-box">
                                                <label>{t('ui.hpBtLabel')}</label>
                                                <span>{getCatalogShieldStats(selectedShield).maxHp} ({getCatalogShieldStats(selectedShield).brokenThreshold})</span>
                                            </div>
                                            <div className="stat-box">
                                                <label>{t('ui.speedPenalty')}</label>
                                                <span>{formatDistance(selectedShield.speedPenalty, language)}</span>
                                            </div>
                                        </>
                                    )}

                                    {activeTab === 'gear' && selectedGear && (
                                        <>
                                            <div className="stat-box">
                                                <label>{t('browse.category')}</label>
                                                <span style={{ textTransform: 'capitalize' }}>{lab(selectedGear.category)}</span>
                                            </div>
                                            <div className="stat-box">
                                                <label>{t('ui.quantity')}</label>
                                                <span>{selectedGear.qty || 1}</span>
                                            </div>
                                        </>
                                    )}
                                </div>

                                <p className="feat-description">
                                    <DegreeOfSuccessText text={(() => { const sel = activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear; return sel ? cleanDescriptionForDisplay(lrd(sel), language, character.level) : ''; })()} />
                                </p>

                                {selectedShield && copies.length > 1 && (
                                    <label>
                                        {t('defense.shieldCopy')}
                                        <select className="shield-copy-select" value={copyKey} onChange={e => setShieldKey(e.target.value)}>
                                            {copies.map(({ entry, hp, broken }, index) => {
                                                const status = hp === 0 ? t('ui.destroyed') : broken ? t('shield.broken') : '';
                                                return <option key={itemKey(entry)} value={itemKey(entry)}>
                                                    {index + 1}. {getEquippedShieldDisplayName(entry, ln(selectedShield), { language })}
                                                    {` · ${hp} ${t('stats.hpShort')}`}
                                                    {entry === held && ` · ${t('status.worn')}`}
                                                    {status && ` · ${status}`}
                                                </option>;
                                            })}
                                        </select>
                                    </label>
                                )}
                                <div className="feat-actions">
                                    <button
                                        className="buy-btn"
                                        onClick={handleBuy}
                                        disabled={!canAfford(character, (activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear)?.priceGp || 0)}
                                    >
                                        <Icon name="coins" /> {t('actions.buy') || 'Buy'} ({formatAmount((activeTab === 'armor' ? selectedArmor : activeTab === 'shield' ? selectedShield : selectedGear)?.priceGp || 0, language)} {t('currency.gp').toLowerCase()})
                                    </button>
                                    <button className="give-btn" onClick={handleGive} title={useOwned ? undefined : t('actions.giveHint')}>
                                        <Icon name={useOwned ? 'check' : 'gift'} /> {useOwned ? t('actions.useOwned') : t('actions.give')}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="empty-state">
                                <p>{t('browser.selectItem') || 'Select an item to view details'}</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            {showGearForm && (activeTab === 'armor' || activeTab === 'shield') && (
                <CustomGearModal
                    kind={activeTab === 'armor' ? 'armors' : 'shields'}
                    onClose={() => setShowGearForm(false)}
                    onSaved={() => { setShowGearForm(false); setGearTick(n => n + 1); }}
                />
            )}
            {showCustomForm && onCreateCustom && (
                <CustomItemModal
                    allowPay
                    onClose={() => setShowCustomForm(false)}
                    onSave={(values, pay) => {
                        const total = customItemTotalGp(values);
                        if (pay && !deductCurrency(character, total)) {
                            alert(`${t('errors.insufficientFunds') || 'Insufficient funds'}: ${formatCurrency(character.currency, getCurrencyUnits(t))} < ${formatAmount(total, language)} ${t('currency.gp').toLowerCase()}`);
                            return;
                        }
                        onCreateCustom(values, pay);
                        setShowCustomForm(false);
                        onClose();
                    }}
                />
            )}
        </div>
    );
};
