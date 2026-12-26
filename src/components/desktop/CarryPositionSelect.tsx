/**
 * Carrying-position selector of an inventory item (Ready / Worn / stowed in a container). Click and keyboard path to what drag and
 * drop does on desktop (D01: the Throwing Shield only counts while «Worn»); also used on touch. The value is derived from the section the
 * item is LISTED in (`getItemSection`), so an item that is only invested (worn section) does not read «Ready». An invested item cannot be
 * moved to Ready or into a container (`isCarryMoveBlocked`, same rule as drag and drop): the investiture, counted in the limit of 10,
 * goes with it, so it is uninvested first. The reason is shown as text (aria-describedby on the select), not as a title of an option.
 */
import React from 'react';
import type { EquippedItem } from '../../types';
import { useLanguage } from '../../hooks/useLanguage';
import { getItemSection, isCarryMoveBlocked, type InventorySection } from '../../utils/inventoryData';

export interface CarryContainerOption {
    key: string;
    name: string;
}

interface CarryPositionSelectProps {
    item: EquippedItem;
    inDefense?: boolean;
    /** Display name of the item (aria-label) */
    itemName: string;
    containers: CarryContainerOption[];
    onMove: (section: InventorySection, containerId?: string) => void;
    /** Visible «Position» label before the select (item detail); the inline list variant has none */
    showLabel?: boolean;
}

export const CarryPositionSelect: React.FC<CarryPositionSelectProps> = ({ item, inDefense, itemName, containers, onMove, showLabel = false }) => {
    const { t } = useLanguage();
    const section = getItemSection(item, inDefense);
    const value = section === 'worn' ? 'worn' : section === 'stowed' ? `container:${item.containerId}` : 'ready';
    const locked = isCarryMoveBlocked(item, 'ready');
    const hintId = `carry-hint-${item.instanceId ?? item.id}`;
    const select = (
        <select
            aria-label={`${t('mobileSheet.carryPosition')}: ${itemName}`}
            aria-describedby={locked ? hintId : undefined}
            value={value}
            onClick={event => event.stopPropagation()}
            onChange={event => {
                const target = event.currentTarget.value;
                if (target.startsWith('container:')) onMove('stowed', target.slice(10));
                else onMove(target as InventorySection);
            }}
        >
            <option value="ready" disabled={locked}>{t('inventory.ready')}</option>
            <option value="worn">{t('status.worn')}</option>
            {containers.map(container =>
                <option key={container.key} value={`container:${container.key}`} disabled={locked}>{t('actions.stow')}: {container.name}</option>
            )}
        </select>
    );
    const hint = locked ? <span className="carry-position-hint" id={hintId}>{t('gear.carryInvestedHint')}</span> : null;
    return showLabel
        ? <label className="carry-position-field"><span className="carry-position-label">{t('gear.carryPositionLabel')}</span>{select}{hint}</label>
        : <>{select}{hint}</>;
};
