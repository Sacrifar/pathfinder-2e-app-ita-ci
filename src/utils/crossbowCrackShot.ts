import type { Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { activeEquipment } from './grantedItemsActive';
import { itemKey } from './equipmentInstance';

export function heldCrossbows(character: Character) {
    return activeEquipment(character.equipment).flatMap(item => {
        if (!item.wielded || item.wielded.melee) return [];
        const weapon = getWeapons().find(w => w.id === item.id);
        return weapon?.group === 'crossbow' ? [{ key: itemKey(item), weapon, item }] : [];
    });
}

/** Older activations have no target. Resolve them like a new activation, to the first held crossbow. */
export function crackShotApplies(character: Character, key?: string) {
    const target = character.crackShotInstanceId ?? heldCrossbows(character)[0]?.key;
    return !!target && target === key;
}
