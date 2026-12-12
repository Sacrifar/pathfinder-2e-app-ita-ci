import { Icon } from '../common/Icon';
import { RichDescription } from '../common/RichDescription';
import React, { useState, useRef } from 'react';
import { localizeTrait } from '../../utils/traitLabel';
import { useLanguage, useLocalizedName, useLocalizedRawDescription } from '../../hooks/useLanguage';
import { isTouchDevice } from '../../hooks/useTouchDevice';
import { Character, EquippedItem } from '../../types';
import { getArmor, getShields, getGear, getWeapons, LoadedArmor, LoadedShield, LoadedGear, LoadedWeapon } from '../../data';
import { withWeaponDice } from '../../utils/weaponDiceText';
import {
    getInventoryContainers, getWornItems, getReadyItems, getContainerContents, getInventoryItemName, getRecomposedItemName, movedToSection,
    isCarryMoveBlocked, type InventorySection,
} from '../../utils/inventoryData';
import { getItemLevel, getItemUnitPriceGp } from '../../utils/sellItems';
import { DetailModal } from './DetailModal';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { formatBulk, sumBulk } from '../../utils/bulk';
import { formatAmount } from '../../utils/currency';
import { getBulkLimitAddends } from '../../utils/equipmentRules';
import { getBulkReader, getBulkStatus } from '../../utils/encumbrance';
import { getGeneralFeatStats } from '../../utils/generalFeatEffects';
import { InvestToggle } from './InvestToggle';
import { CurrencyEditor } from './CurrencyEditor';
import { CarryPositionSelect } from './CarryPositionSelect';
import { equipAndInvestArmor as equipAndInvestArmorLogic, isInvestableWeaponOrArmor } from './InvestToggleLogic';
import { itemKey, matchesItemKey, isInContainer } from '../../utils/equipmentInstance';
import { equipShieldFromInventory } from '../../utils/defenseEquip';
import { applyCustomItemValues, customItemToFormValues, resolveItemDisplay } from '../../utils/customItems';
import { CustomItemModal } from './CustomItemModal';
import { ItemActivationsSection } from './ItemActivationsSection';
import { GearSellSection } from './GearSellSection';
import { GrantedItemBadge } from './GrantedItemBadge';
import { confirmGrantedRemoval, inactiveUseButtonProps } from '../../utils/grantedItemsLabels';
import { isInactiveGrantedItem } from '../../utils/grantedItems';
import { countInvestedItems } from '../../utils/grantedItemsActive';
import { BulkTracker } from './gear/BulkTracker';
import { HardlightBarrier } from './gear/HardlightBarrier';
import { SpellGrantingConfig } from './gear/SpellGrantingConfig';
import { WayfinderStoneSelect } from './gear/WayfinderStoneSelect';
import { WandConfig } from './gear/WandConfig';
import { ScrollConfig } from './gear/ScrollConfig';
import { ItemRuleChoices } from './gear/ItemRuleChoices';
import { CustomItemMechanics } from './gear/CustomItemMechanics';
import { CustomMaterialBlock } from './gear/CustomMaterialBlock';

type SelectedItem = { data: LoadedWeapon; type: 'weapon' } | { data: LoadedArmor; type: 'armor' } | { data: LoadedShield; type: 'shield' } | { data: LoadedGear; type: 'gear' };

interface GearPanelProps {
    character: Character;
    onAddGear: () => void;
    onCharacterUpdate: (character: Character) => void;
    touchControls?: boolean;
}

interface DragState {
    itemId: string | null;
    sourceSection: InventorySection | null;
    sourceContainerId: string | null;
}

export const GearPanel: React.FC<GearPanelProps> = React.memo(({
    character,
    onAddGear,
    onCharacterUpdate,
    touchControls = false,
}) => {
    const { t, language } = useLanguage();
    // su touch non si può trascinare: i segnaposto delle sezioni vuote non devono dire "trascina"
    const touchDevice = isTouchDevice();
    const ln = useLocalizedName();
    const lrd = useLocalizedRawDescription();
    const [expandedContainers, setExpandedContainers] = useState<Set<string>>(new Set());
    const [dragState, setDragState] = useState<DragState>({
        itemId: null,
        sourceSection: null,
        sourceContainerId: null,
    });
    const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);
    const dragCounter = useRef(0);
    const [selectedItem, setSelectedItem] = useState<SelectedItem | null>(null);
    const [selectedKey, setSelectedKey] = useState<string | null>(null);
    // Homebrew items have no game-data entry: their detail and edit form come from item.custom
    const [selectedCustomKey, setSelectedCustomKey] = useState<string | null>(null);
    const [hardlightError, setHardlightError] = useState<string | null>(null);
    const [editingCustomKey, setEditingCustomKey] = useState<string | null>(null);

    // Load all armor, shield and gear data
    const allArmor = getArmor();
    const allShields = getShields();
    const allGear = getGear();

    // Safety defaults for potentially undefined properties
    const equipment = character.equipment || [];
    const currency = character.currency || { cp: 0, sp: 0, gp: 0, pp: 0 };

    // Identify containers - first check isContainer property, fallback to name matching for backward compatibility
    const containers = getInventoryContainers(equipment);

    // Calculate bulk limits
    const strMod = Math.floor(((character.abilityScores?.str ?? 10) - 10) / 2);
    // Items change the limits (Lifting Belt: encumbered after +1, maximum +1)
    const bulkAddends = getBulkLimitAddends(character);
    // Core rules: encumbered after 5 + Str modifier Bulk, maximum 10 + Str modifier
    const maxBulk = 10 + strMod + bulkAddends.max;
    const encumberedBulk = 5 + strMod + bulkAddends.encumberedAfter;

    // Bulk carried (container reductions, Armored Regiment Training) and the Encumbered / Overloaded state
    const { currentBulk, totalBulkReduction, isEncumbered, isOverloaded } = getBulkStatus(character);

    // Section classification (shared with the print sheet: utils/inventoryData.ts)
    // Filter items by section (excluding weapons with wielded property for weapons panel)
    const wornItems = getWornItems(equipment);
    // The Hardlight barrier's temporary shield lives in the Defense slot, not in the inventory
    const readyItems = getReadyItems(equipment);
    const getContainerItems = (containerId: string) => getContainerContents(equipment, containerId);

    // Toggle container expansion
    const toggleContainer = (containerId: string) => {
        const newExpanded = new Set(expandedContainers);
        if (newExpanded.has(containerId)) {
            newExpanded.delete(containerId);
        } else {
            newExpanded.add(containerId);
        }
        setExpandedContainers(newExpanded);
    };

    // The Bulk of each entry as this character carries it (same numbers in rows, detail, print and total)
    const bulkOf = getBulkReader(character);

    // Calculate container used bulk
    const getContainerUsedBulk = (containerId: string): number => {
        return sumBulk(getContainerItems(containerId).map(bulkOf.total));
    };

    // ===== Drag and Drop Handlers =====
    const handleDragStart = (e: React.DragEvent, item: EquippedItem, section: InventorySection) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', itemKey(item));
        setDragState({
            itemId: itemKey(item),
            sourceSection: section,
            sourceContainerId: item.containerId || null,
        });
        // Add dragging class after a tiny delay for visual feedback
        setTimeout(() => {
            const el = e.target as HTMLElement;
            el.classList.add('dragging');
        }, 0);
    };

    const handleDragEnd = (e: React.DragEvent) => {
        const el = e.target as HTMLElement;
        el.classList.remove('dragging');
        setDragState({ itemId: null, sourceSection: null, sourceContainerId: null });
        setDragOverTarget(null);
        dragCounter.current = 0;
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handleDragEnter = (e: React.DragEvent, targetId: string) => {
        e.preventDefault();
        dragCounter.current++;
        setDragOverTarget(targetId);
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();
        dragCounter.current--;
        if (dragCounter.current === 0) {
            setDragOverTarget(null);
        }
    };

    const handleDrop = (e: React.DragEvent, targetSection: InventorySection, targetContainerId?: string) => {
        e.preventDefault();
        dragCounter.current = 0;
        setDragOverTarget(null);

        if (dragState.itemId) moveItem(dragState.itemId, targetSection, targetContainerId);
    };

    // Used by desktop drag-and-drop and the mobile carrying-position selector.
    const moveItem = (equipmentKey: string, targetSection: InventorySection, targetContainerId?: string) => {

        // Find the item
        const itemIndex = equipment.findIndex(item => matchesItemKey(item, equipmentKey));
        if (itemIndex === -1) return;

        const item = equipment[itemIndex];
        // Invested items stay in «Worn» until uninvested (drag and drop and the selector alike)
        if (isCarryMoveBlocked(item, targetSection)) {
            alert(t('gear.carryInvestedHint'));
            setDragState({ itemId: null, sourceSection: null, sourceContainerId: null });
            return;
        }
        const updatedItem = movedToSection(item, targetSection, targetContainerId);

        // Create new equipment array
        const newEquipment = [...equipment];
        newEquipment[itemIndex] = updatedItem;

        // Update character
        onCharacterUpdate({
            ...character,
            equipment: newEquipment,
        });

        setDragState({ itemId: null, sourceSection: null, sourceContainerId: null });
    };

    // Move item out of container
    const moveOutOfContainer = (itemId: string) => {
        const itemIndex = equipment.findIndex(item => matchesItemKey(item, itemId));
        if (itemIndex === -1) return;

        const newEquipment = [...equipment];
        newEquipment[itemIndex] = {
            ...newEquipment[itemIndex],
            containerId: undefined,
        };

        onCharacterUpdate({
            ...character,
            equipment: newEquipment,
        });
    };

    // Container delete handler
    const deleteContainer = (containerId: string) => {
        const containerItems = getContainerItems(containerId);
        const containerEntry = equipment.find(item => matchesItemKey(item, containerId));
        if (containerEntry && !confirmGrantedRemoval([containerEntry], 'delete', t, confirm, language, getItemDisplayName)) return;

        if (containerItems.length > 0) {
            // Container has items - warn user
            const confirmed = confirm(
                `This container contains ${containerItems.length} item(s). These items will be moved to your inventory. Continue?`
            );
            if (!confirmed) return;

            // Move items out of container first
            const newEquipment = equipment.map(item => {
                if (containerItems.includes(item)) {
                    return { ...item, containerId: undefined };
                }
                return item;
            }).filter(item => !matchesItemKey(item, containerId));

            onCharacterUpdate({
                ...character,
                equipment: newEquipment,
            });
        } else {
            // Container is empty - delete directly
            const confirmed = confirm(
                'Delete this container?'
            );
            if (!confirmed) return;

            const newEquipment = equipment.filter(item => !matchesItemKey(item, containerId));
            onCharacterUpdate({
                ...character,
                equipment: newEquipment,
            });
        }
    };

    // Item quantity handlers
    const adjustItemQuantity = (itemId: string, delta: number) => {
        const itemIndex = equipment.findIndex(item => matchesItemKey(item, itemId));
        if (itemIndex === -1) return;

        const item = equipment[itemIndex];
        const currentQuantity = item.quantity ?? 1;
        const newQuantity = Math.max(0, currentQuantity + delta);

        if (newQuantity === 0) {
            // A granted item (feat / origin) is given once: deleting it is asked, it will not come back
            if (!confirmGrantedRemoval([item], 'delete', t, confirm, language, getItemDisplayName)) return;
            // Remove item when quantity reaches 0
            const newEquipment = equipment.filter(i => !matchesItemKey(i, itemId));
            onCharacterUpdate({
                ...character,
                equipment: newEquipment,
            });
        } else {
            // Update quantity
            const newEquipment = [...equipment];
            newEquipment[itemIndex] = {
                ...newEquipment[itemIndex],
                quantity: newQuantity,
            };
            onCharacterUpdate({
                ...character,
                equipment: newEquipment,
            });
        }
    };

    // Load all weapons data
    const allWeapons = getWeapons();

    // Get item data by id
    const getItemData = (itemId: string) => {
        const weapon = allWeapons.find(w => w.id === itemId);
        if (weapon) return { data: weapon, type: 'weapon' as const };
        const armor = allArmor.find(a => a.id === itemId);
        if (armor) return { data: armor, type: 'armor' as const };
        const shield = allShields.find(s => s.id === itemId);
        if (shield) return { data: shield, type: 'shield' as const };
        const gear = allGear.find(g => g.id === itemId);
        if (gear) return { data: gear, type: 'gear' as const };
        return null;
    };

    // Carrying-position selector (also on desktop: D01, B5): click path to what drag and drop does; label only in the item detail
    const renderCarrySelect = (item: EquippedItem, showLabel = false) => (
        <CarryPositionSelect
            item={item}
            itemName={getItemDisplayName(item)}
            showLabel={showLabel}
            containers={containers.filter(container => itemKey(container) !== itemKey(item) && !isInContainer(container, item)).map(container => ({ key: itemKey(container), name: getItemDisplayName(container) }))}
            onMove={(section, containerId) => moveItem(itemKey(item), section, containerId)}
        />
    );

    const selectedEntry = selectedItem && selectedKey ? equipment.find(e => matchesItemKey(e, selectedKey)) : undefined;

    // Handle item click to show description
    const handleItemClick = (itemId: string, instanceKey: string = itemId) => {
        const entry = equipment.find(e => matchesItemKey(e, instanceKey));
        if (entry?.custom) {
            setSelectedCustomKey(instanceKey);
            return;
        }
        const itemData = getItemData(itemId);
        if (itemData) {
            setSelectedKey(instanceKey);
            setSelectedItem(itemData);
        }
    };

    // Wearing an investable armor invests it (B26); at the investiture limit it is worn and the player is told
    const equipAndInvestArmor = (armor: LoadedArmor, entryKey?: string): Character => {
        const result = equipAndInvestArmorLogic(character, armor, entryKey);
        if (result.limit !== undefined) alert((t('gear.investedLimitReachedN') || 'Invested limit ({n}) reached. Uninvest an item first.').replace('{n}', String(result.limit)));
        return result.character;
    };

    // Restore weapon/armor/shield to equipped slot.
    // The equipment entry (runes, customization, other copies) is never removed: AC, penalties and resistances
    // read it from character.equipment while the item is equipped (see utils/defenseEquip.ts).
    const handleRestoreToDefense = () => {
        if (!selectedItem) return;
        if (selectedEntry && isInactiveGrantedItem(selectedEntry)) return;

        const currentEquipment = character.equipment || [];

        if (selectedItem.type === 'weapon') {
            // Restore the weapon to wielded state: only the selected copy (same id can be owned twice)
            const weapon = selectedItem.data as LoadedWeapon;
            const isTarget = (item: EquippedItem) => (selectedKey ? matchesItemKey(item, selectedKey) : item.id === weapon.id);

            const weaponInEquipment = currentEquipment.find(isTarget);
            if (weaponInEquipment?.wielded) {
                // Already wielded, nothing to do
                setSelectedItem(null);
                return;
            }

            onCharacterUpdate({
                ...character,
                equipment: currentEquipment.map(item =>
                    isTarget(item)
                        ? { ...item, wielded: { hands: weapon.hands as 1 | 2 }, containerId: undefined }
                        : item
                ),
            });
            setSelectedItem(null);
        } else if (selectedItem.type === 'armor') {
            // Check if there's already an equipped armor
            if (character.equippedArmor && character.equippedArmor !== selectedItem.data.id) {
                alert(t('gear.armorAlreadyEquipped'));
                return;
            }

            onCharacterUpdate(equipAndInvestArmor(selectedItem.data as LoadedArmor, selectedKey ?? undefined));
            setSelectedItem(null);
        } else if (selectedItem.type === 'shield') {
            // Check if there's already an equipped shield
            if (character.equippedShield && character.equippedShield !== selectedItem.data.id) {
                alert(t('gear.shieldAlreadyEquipped'));
                return;
            }

            onCharacterUpdate(equipShieldFromInventory(character, selectedItem.data as LoadedShield, selectedKey ?? undefined));
            setSelectedItem(null);
        }
    };

    // Swap armor/shield with Defense slot (the previous one stays in the inventory with its own entry)
    const handleSwapWithDefense = () => {
        if (!selectedItem) return;
        if (selectedEntry && isInactiveGrantedItem(selectedEntry)) return;

        if (selectedItem.type === 'armor') {
            onCharacterUpdate(equipAndInvestArmor(selectedItem.data as LoadedArmor, selectedKey ?? undefined));
            setSelectedItem(null);
        } else if (selectedItem.type === 'shield') {
            onCharacterUpdate(equipShieldFromInventory(character, selectedItem.data as LoadedShield, selectedKey ?? undefined));
            setSelectedItem(null);
        }
    };

    // Get the display name for an item (with rune enhancements for armor/shields)
    const getItemDisplayName = (item: EquippedItem): string => getInventoryItemName(item, t('language') as 'en' | 'it');

    // Render a single gear item
    const renderGearItem =(item: EquippedItem, section: InventorySection, inContainer = false, index = 0) => {
        const isDragging = dragState.itemId === itemKey(item);
        const isContainer = item.isContainer || item.name?.toLowerCase().includes('backpack') || item.name?.toLowerCase().includes('pouch') || item.name?.toLowerCase().includes('bag of');
        const displayName = getItemDisplayName(item);
        const quantity = item.quantity ?? 1;

        // Check if this item is investable (has "invested" trait)
        const gearData = allGear.find(g => g.id === item.id);
        // Stowed weapons/armor with the invested trait (Heroic artifacts) are investable here too
        const isInvestable = gearData?.investable || !!item.custom?.investable || (!gearData && isInvestableWeaponOrArmor(item));
        // Granted by a feat / origin the character does not have at this level: kept, grey, no action but removing it
        const inactive = isInactiveGrantedItem(item);

        return (
            <div
                key={`${itemKey(item)}-${index}`}
                className={`gear-item ${isContainer ? 'container' : ''} ${isDragging ? 'dragging' : ''} ${inactive ? 'granted-inactive' : ''}`}
                aria-disabled={inactive || undefined}
                draggable={!touchControls && !inactive}
                onDragStart={(e) => handleDragStart(e, item, section)}
                onDragEnd={handleDragEnd}
                onClick={() => handleItemClick(item.id, itemKey(item))}
            >
                <div className="gear-info">
                    <span className="gear-drag-handle" aria-hidden="true"><Icon name="drag" /></span>
                    <span className="gear-name">
                        {item.invested && <span className="invested-dot" aria-hidden="true"><Icon name="status-dot" /></span>}
                        {isContainer && <span className="container-icon" aria-hidden="true"><Icon name="chest" /></span>}
                        {displayName}
                        <GrantedItemBadge character={character} item={item} />
                    </span>
                    <span className="gear-bulk">
                        {formatBulk(bulkOf.unit(item), '-')}
                    </span>
                </div>
                <div className="gear-actions">
                    {!inactive && !item.custom && !getItemData(item.id) && renderCarrySelect(item)}
                    {!isContainer && (
                        <div className="gear-quantity">
                            <button
                                className="quantity-btn minus"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    adjustItemQuantity(itemKey(item), -1);
                                }}
                                title={quantity === 1 ? t('gear.removeItem') : t('gear.decreaseQuantity')}
                            >
                                −
                            </button>
                            <span className="quantity-value">{quantity}</span>
                            <button
                                className="quantity-btn plus"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    adjustItemQuantity(itemKey(item), 1);
                                }}
                                title={t('gear.increaseQuantity')}
                                disabled={inactive}
                            >
                                +
                            </button>
                        </div>
                    )}
                    {item.worn && (
                        <span className="gear-status worn">{t('status.worn') || 'Worn'}</span>
                    )}
                    {/* Investment toggle for investable items */}
                    {isInvestable && !inactive && <InvestToggle item={item} character={character} onCharacterUpdate={onCharacterUpdate} />}
                    {inContainer && (
                        <button
                            className="gear-remove-btn"
                            onClick={(e) => {
                                e.stopPropagation();
                                moveOutOfContainer(itemKey(item));
                            }}
                            title={t('inventory.removeFromContainer')}
                            aria-label={t('inventory.removeFromContainer')}
                        >
                            <Icon name="arrow-up" />
                        </button>
                    )}
                </div>
            </div>
        );
    };

    // Render a container with its contents
    const renderContainer = (container: EquippedItem) => {
        const isExpanded = expandedContainers.has(itemKey(container));
        const containerItems = getContainerItems(itemKey(container));
        const usedBulk = getContainerUsedBulk(itemKey(container));
        const capacity = container.capacity || 4; // Default capacity
        const isDragOver = dragOverTarget === `container-${itemKey(container)}`;

        return (
            <div key={itemKey(container)} className="container-section">
                <div
                    className={`container-header ${isExpanded ? 'expanded' : ''}`}
                >
                    <div
                        className="container-info"
                        onClick={() => toggleContainer(itemKey(container))}
                    >
                        <span className="container-toggle" aria-hidden="true"><Icon name={isExpanded ? 'chevron-down' : 'chevron-right'} /></span>
                        <span className="container-icon" aria-hidden="true"><Icon name="chest" /></span>
                        <span className="container-name">{getItemDisplayName(container)}</span>
                    </div>
                    <div className="container-capacity">
                        <span className={usedBulk > capacity ? 'over-capacity' : ''} title={t('browse.bulk')}>
                            {t('gear.containerCapacity').replace('{used}', formatBulk(usedBulk, '0')).replace('{max}', String(capacity))}
                        </span>
                        {container.custom && (
                            <button
                                className="container-delete-btn"
                                onClick={(e) => { e.stopPropagation(); setSelectedCustomKey(itemKey(container)); }}
                                title={t('customItem.badge')}
                                aria-label={t('customItem.badge')}
                            >
                                <Icon name="edit" />
                            </button>
                        )}
                        <button
                            className="container-delete-btn"
                            onClick={(e) => {
                                e.stopPropagation();
                                deleteContainer(itemKey(container));
                            }}
                            title={t('gear.removeContainer')}
                            aria-label={t('gear.removeContainer')}
                        >
                            <Icon name="close" />
                        </button>
                    </div>
                </div>

                {isExpanded && (
                    <div
                        className={`container-contents ${isDragOver ? 'drag-over' : ''}`}
                        onDragOver={handleDragOver}
                        onDragEnter={(e) => handleDragEnter(e, `container-${itemKey(container)}`)}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => handleDrop(e, 'stowed', itemKey(container))}
                    >
                        {containerItems.length === 0 ? (
                            <div className="container-empty">
                                {touchDevice ? t('inventory.emptyContainer') : (t('builder.dropHere') || 'Drop items here')}
                            </div>
                        ) : (
                            containerItems.map((item, i) => renderGearItem(item, 'stowed', true, i))
                        )}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="gear-panel">
            <div className="panel-header">
                <h3>{t('tabs.gear') || 'Gear'}</h3>
                <button className="header-btn" onClick={onAddGear}>
                    + {t('actions.addGear') || 'Add Gear'}
                </button>
            </div>

            {/* Bulk Tracker */}
            <BulkTracker
                currentBulk={currentBulk}
                maxBulk={maxBulk}
                encumberedBulk={encumberedBulk}
                totalBulkReduction={totalBulkReduction}
                isEncumbered={isEncumbered}
                isOverloaded={isOverloaded}
            />

            {/* Currency Section */}
            <CurrencyEditor
                currency={currency}
                onChange={(next) => onCharacterUpdate({ ...character, currency: next })}
            />

            {/* Invested Items */}
            <div className="invested-tracker">
                <span className="invested-label">{t('stats.invested') || 'Invested'}</span>
                <span className="invested-value">
                    {countInvestedItems(equipment)} / {getGeneralFeatStats(character).investitureMax}
                </span>
            </div>

            {/* Worn Section */}
            <div className="inventory-section">
                <div className="section-header">
                    <h4><Icon name="user" size={16} /> {t('inventory.worn') || 'Worn'}</h4>
                    <span className="section-count">{wornItems.length}</span>
                </div>
                <div
                    className={`section-content ${dragOverTarget === 'worn' ? 'drag-over' : ''}`}
                    onDragOver={handleDragOver}
                    onDragEnter={(e) => handleDragEnter(e, 'worn')}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, 'worn')}
                >
                    {wornItems.length === 0 ? (
                        <div className="section-empty">{touchDevice ? t('inventory.emptyWorn') : (t('inventory.dropWorn') || 'Drop worn items here')}</div>
                    ) : (
                        wornItems.map((item, i) => renderGearItem(item, 'worn', false, i))
                    )}
                </div>
            </div>

            {/* Activations of the official items in use (worn, wielded, invested), read from their description */}
            <ItemActivationsSection character={character} />

            {/* Ready Section */}
            <div className="inventory-section">
                <div className="section-header">
                    <h4><Icon name="hand" size={16} /> {t('inventory.ready') || 'Ready'}</h4>
                    <span className="section-count">{readyItems.length}</span>
                </div>
                <div
                    className={`section-content ${dragOverTarget === 'ready' ? 'drag-over' : ''}`}
                    onDragOver={handleDragOver}
                    onDragEnter={(e) => handleDragEnter(e, 'ready')}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, 'ready')}
                >
                    {readyItems.length === 0 ? (
                        <div className="section-empty">{touchDevice ? t('inventory.emptyReady') : (t('inventory.dropReady') || 'Drop ready items here')}</div>
                    ) : (
                        readyItems.map((item, i) => renderGearItem(item, 'ready', false, i))
                    )}
                </div>
            </div>

            {/* Containers Section */}
            {containers.length > 0 && (
                <div className="inventory-section">
                    <div className="section-header">
                        <h4><Icon name="backpack" size={16} /> {t('inventory.stowed') || 'Stowed'}</h4>
                        <span className="section-count">{containers.length}</span>
                    </div>
                    <div className="containers-list">
                        {containers.map((container, i) => <React.Fragment key={`${itemKey(container)}-${i}`}>{renderContainer(container)}</React.Fragment>)}
                    </div>
                </div>
            )}

            {/* Sell: container + Sell button (utils/sellItems.ts) */}
            {equipment.length > 0 && (
                <GearSellSection character={character} onCharacterUpdate={onCharacterUpdate} getItemName={getItemDisplayName} />
            )}

            {/* Empty State - only show if ALL lists are empty */}
            {equipment.length === 0 && (
                <div className="empty-state">
                    <div className="empty-state-icon" aria-hidden="true"><Icon name="backpack" /></div>
                    <p>{t('builder.noGear') || 'No gear in inventory.'}</p>
                    <p className="empty-state-hint">
                        {t('builder.addGearHint') || 'Add equipment, consumables, and treasure.'}
                    </p>
                </div>
            )}

            {/* Custom (homebrew) item detail */}
            {(() => {
                const entry = selectedCustomKey ? equipment.find(e => matchesItemKey(e, selectedCustomKey)) : undefined;
                const display = entry ? resolveItemDisplay(entry, () => undefined) : null;
                if (!entry || !display) return null;
                return (
                    <DetailModal
                        isOpen
                        onClose={() => setSelectedCustomKey(null)}
                        title={getRecomposedItemName(entry, t('language') as 'en' | 'it')}
                        subtitle={`${t(`label.${display.rarity}`)} • ${t('equipment.level')} ${display.level} • ${t('customItem.badge')}`}
                        actions={(
                            <div className="modal-actions-gear">
                                <button className="restore-btn" onClick={() => { setEditingCustomKey(selectedCustomKey); setSelectedCustomKey(null); }}>
                                    {t('actions.edit')}
                                </button>
                            </div>
                        )}
                    >
                        <div className="item-detail-content">
                            <div className="item-carry-position">{renderCarrySelect(entry, true)}</div>
                            {display.traits.length > 0 && (
                                <div className="item-traits">
                                    {display.traits.map(trait => (
                                        <span key={trait} className="trait-badge">{localizeTrait(trait, language, t)}</span>
                                    ))}
                                </div>
                            )}
                            {display.usage && <div className="item-usage">{t('customItem.usageLabel')}: {display.usage}</div>}
                            <p className="item-description">{display.description}</p>
                            <CustomItemMechanics character={character} entry={entry} onCharacterUpdate={onCharacterUpdate} />
                            {display.priceGp > 0 && <div className="item-price">{t('browse.price')}: {formatAmount(display.priceGp, language)} {t('currency.gp').toLowerCase()}</div>}
                            <div className="item-bulk">{t('browse.bulk')}: {formatBulk(display.bulk)}</div>
                            {entry.isContainer && <div className="item-bulk">{t('customItem.capacity')}: {entry.capacity ?? 0}</div>}
                        </div>
                    </DetailModal>
                );
            })()}

            {/* Custom item edit form */}
            {(() => {
                const entry = editingCustomKey ? equipment.find(e => matchesItemKey(e, editingCustomKey)) : undefined;
                if (!entry?.custom) return null;
                return (
                    <CustomItemModal
                        initialValues={customItemToFormValues(entry)}
                        onClose={() => setEditingCustomKey(null)}
                        onSave={values => {
                            // Modifiers/investiture of a homebrew item feed the recalculation
                            onCharacterUpdate(recalculateCharacter({
                                ...character,
                                equipment: equipment.map(e => (matchesItemKey(e, editingCustomKey!) ? applyCustomItemValues(e, values) : e)),
                            }));
                            setEditingCustomKey(null);
                        }}
                    />
                );
            })()}

            {/* Item Detail Modal */}
            {selectedItem && (
                <DetailModal
                    isOpen={!!selectedItem}
                    onClose={() => setSelectedItem(null)}
                    title={selectedEntry ? getItemDisplayName(selectedEntry) : ln(selectedItem.data)}
                    subtitle={`${t(`label.${selectedItem.data.rarity}`) === `label.${selectedItem.data.rarity}` ? selectedItem.data.rarity : t(`label.${selectedItem.data.rarity}`)} • ${t('equipment.level')} ${(selectedEntry && selectedItem.type !== 'gear' ? getItemLevel(selectedEntry) : undefined) ?? selectedItem.data.level}`}
                    actions={(selectedItem.type === 'armor' || selectedItem.type === 'shield' || selectedItem.type === 'weapon') ? (
                        <div className="modal-actions-gear">
                            <button
                                className="restore-btn"
                                onClick={handleRestoreToDefense}
                                {...inactiveUseButtonProps(selectedEntry, t, selectedItem.type === 'weapon' ? (t('actions.wield') || 'Wield') : t('gear.restoreToDefense'))}
                            >
                                {selectedItem.type === 'weapon' ? (t('actions.wield') || 'Wield') : t('gear.restore')} <Icon name="reset" />
                            </button>
                            {selectedItem.type !== 'weapon' && (
                                <button
                                    className="swap-btn"
                                    onClick={handleSwapWithDefense}
                                    {...inactiveUseButtonProps(selectedEntry, t, t('gear.swapWithDefense'))}
                                >
                                    {t('gear.swap')} <Icon name="swap" />
                                </button>
                            )}
                        </div>
                    ) : undefined}
                >
                    <div className="item-detail-content">
                        {/* Also on desktop (D01): drag and drop was the only way to move an item to «Worn» (Throwing Shield needs it worn), with no click or keyboard path */}
                        {selectedEntry && !isInactiveGrantedItem(selectedEntry) && <div className="item-carry-position">{renderCarrySelect(selectedEntry, true)}</div>}
                        {selectedItem.data.traits && selectedItem.data.traits.length > 0 && (
                            <div className="item-traits">
                                {selectedItem.data.traits.map(trait => (
                                    <span key={trait} className="trait-badge">{localizeTrait(trait, language, t)}</span>
                                ))}
                            </div>
                        )}
                        {/* Same rendering as the Browse detail (paragraphs, action icons, save DCs): the flattened text joined the paragraphs (QA n241, FL13) */}
                        <RichDescription className="item-description" html={selectedItem.type === 'weapon' && selectedEntry ? withWeaponDice(lrd(selectedItem.data), character, selectedItem.data as LoadedWeapon, selectedEntry) : lrd(selectedItem.data)} language={language === 'it' ? 'it' : 'en'} characterLevel={character.level} />
                        {selectedItem.type !== 'gear' && <CustomMaterialBlock character={character} entry={selectedEntry} kind={selectedItem.type} onCharacterUpdate={onCharacterUpdate} />}
                        {'priceGp' in selectedItem.data && selectedItem.data.priceGp > 0 && (
                            <div className="item-price">
                                {/* Weapons, armor and shields: the Price of this copy (material, runes), the same number as in the sale */}
                                {t('browse.price')}: {formatAmount(selectedEntry && selectedItem.type !== 'gear' ? getItemUnitPriceGp(selectedEntry) : selectedItem.data.priceGp, language)} {t('currency.gp').toLowerCase()}
                            </div>
                        )}
                        {'bulk' in selectedItem.data && (
                            <div className="item-bulk">
                                {/* The Bulk of this copy (Large weapon, material, override, carried armor), the same as in the backpack and in print (QA n260) */}
                                {t('browse.bulk')}: {formatBulk(selectedEntry ? bulkOf.unit(selectedEntry) : selectedItem.data.bulk)}
                            </div>
                        )}

                        {/* Spell-granting item configuration: weapons, armor and shields cast too (nothing for an item that is not registered) */}
                        <SpellGrantingConfig character={character} itemId={selectedItem.data.id} instanceKey={selectedKey ?? selectedItem.data.id} onCharacterUpdate={onCharacterUpdate} />
                        {/* Wayfinder: the aeon stone in its slot (resonant power, investiture as one item; fix-investiti-2) */}
                        {selectedItem.type === 'gear' && selectedEntry && <WayfinderStoneSelect character={character} wayfinder={selectedEntry} onCharacterUpdate={onCharacterUpdate} />}

                        {/* Wand (generic: the spell it holds, lotto H8; named: its fixed spell and state, lotto I3) */}
                        {selectedItem.type === 'gear' && <WandConfig character={character} itemId={selectedItem.data.id} instanceKey={selectedKey ?? selectedItem.data.id} onCharacterUpdate={onCharacterUpdate} />}
                        {/* Generic scroll: the spell it holds (lotto I3) */}
                        {selectedItem.type === 'gear' && <ScrollConfig character={character} itemId={selectedItem.data.id} instanceKey={selectedKey ?? selectedItem.data.id} onCharacterUpdate={onCharacterUpdate} />}

                        {/* Hardlight Buckler: barrier activation */}
                        {selectedItem.type === 'gear' && (
                            <HardlightBarrier
                                character={character}
                                itemId={selectedItem.data.id}
                                instanceKey={selectedKey ?? selectedItem.data.id}
                                allShields={allShields}
                                error={hardlightError}
                                onErrorChange={setHardlightError}
                                onCharacterUpdate={onCharacterUpdate}
                            />
                        )}

                        {/* Choices the item's rules ask for */}
                        {'rules' in selectedItem.data && <ItemRuleChoices character={character} rules={selectedItem.data.rules} instanceKey={selectedKey ?? selectedItem.data.id} onCharacterUpdate={onCharacterUpdate} />}
                    </div>
                </DetailModal>
            )}
        </div>
    );
});

export default GearPanel;
