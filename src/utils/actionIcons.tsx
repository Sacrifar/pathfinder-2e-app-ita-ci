/**
 * Action Icons
 * Le icone sono quelle SVG del catalogo (src/icons), rese da <Icon>.
 */
import { Icon } from '../components/common/Icon';
import { useLanguage } from '../hooks/useLanguage';
import type { IconName } from '../icons/names';
import { ACTION_COST_LABEL_KEY, type ActionCost } from './actionCostLabels';

export const ACTION_ICONS: Record<'single' | 'double' | 'triple' | 'free' | 'reaction', IconName> = {
    single: 'action-one',
    double: 'action-two',
    triple: 'action-three',
    free: 'action-free',
    reaction: 'reaction',
};

/**
 * Equipment Icons Constants
 * Maps equipment types to their catalog icon names
 */
export const EQUIPMENT_ICONS: Record<'armor' | 'shield' | 'shieldHardness' | 'shieldHealth', IconName> = {
    armor: 'armor',
    shield: 'shield',
    shieldHardness: 'shield-hardness',
    shieldHealth: 'shield-hp',
};

/**
 * Get the catalog icon name for a given action cost
 */
export function getActionIconName(cost: ActionCost): IconName {
    switch (cost) {
        case '1': return ACTION_ICONS.single;
        case '2': return ACTION_ICONS.double;
        case '3': return ACTION_ICONS.triple;
        case 'free': return ACTION_ICONS.free;
        case 'reaction': return ACTION_ICONS.reaction;
    }
}

/**
 * Component to display action icon
 */
export function ActionIcon({ cost, className = '' }: { cost: ActionCost; className?: string }) {
    const { t } = useLanguage();
    return (
        <Icon
            name={getActionIconName(cost)}
            size="1.15em"
            label={t(ACTION_COST_LABEL_KEY[cost])}
            className={`action-icon ${className}`.trim()}
        />
    );
}

/**
 * Component to display feat action icon (handles passive feats too)
 */
export function FeatActionIcon({ actionType, actionCost, className = '' }: {
    actionType: 'passive' | 'free' | 'reaction' | 'action';
    actionCost: number | null;
    className?: string;
}) {
    let cost: '1' | '2' | '3' | 'free' | 'reaction' = 'free';

    if (actionType === 'passive') {
        return null;
    }

    if (actionType === 'reaction') {
        cost = 'reaction';
    } else if (actionType === 'free') {
        cost = 'free';
    } else if (actionCost === 1) {
        cost = '1';
    } else if (actionCost === 2) {
        cost = '2';
    } else if (actionCost === 3) {
        cost = '3';
    }

    return <ActionIcon cost={cost} className={className} />;
}

/**
 * Component to display equipment icon. Armatura, scudo e PF dello scudo hanno sempre il testo accanto: icone decorative.
 * La durezza sta davanti a un numero nudo, quindi ha un nome.
 */
export function EquipmentIcon({ type, className = '' }: { type: 'armor' | 'shield' | 'shieldHardness' | 'shieldHealth'; className?: string }) {
    const { t } = useLanguage();
    return (
        <Icon
            name={EQUIPMENT_ICONS[type]}
            size={20}
            label={type === 'shieldHardness' ? t('ui.hardness') : undefined}
            className={`equipment-icon ${className}`.trim()}
        />
    );
}
