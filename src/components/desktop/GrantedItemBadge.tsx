import { formatMessage } from '../../utils/formatMessage';
import React from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import type { Character, EquippedItem } from '../../types';
import { grantedInactiveLevel, grantedSourceName } from '../../utils/grantedItemsLabels';
import { isGrantedInventoryItem, isInactiveGrantedItem } from '../../utils/grantedItems';

interface GrantedItemBadgeProps {
    character: Pick<Character, 'feats' | 'level'>;
    item: Pick<EquippedItem, 'grantedBy' | 'grantedInactive'>;
}

/**
 * Small label next to the name of an inventory entry put there by a feat / heritage / background ("Granted by …") and,
 * when the source is not active (below its level), the "Inactive (level N)" tag. Nothing for a hand-added item.
 */
export const GrantedItemBadge: React.FC<GrantedItemBadgeProps> = ({ character, item }) => {
    const { t, language } = useLanguage();
    if (!isGrantedInventoryItem(item)) return null;
    const source = grantedSourceName(item, language);
    const level = grantedInactiveLevel(character, item);
    return (
        <>
            <span className="granted-badge">
                {source ? formatMessage(t('grantedItem.grantedBy'), { source }) : t('grantedItem.grantedByUnknown')}
            </span>
            {isInactiveGrantedItem(item) && (
                <span className="granted-badge inactive" title={t('grantedItem.inactiveTitle')}>
                    {level !== undefined ? t('grantedItem.inactiveLevel').replace('{level}', String(level)) : t('grantedItem.inactive')}
                </span>
            )}
        </>
    );
};
