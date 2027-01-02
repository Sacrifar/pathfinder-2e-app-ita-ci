import type { Character } from '../types';
import { getWeapons } from '../data';
import { hasRaiseHaft } from './guardianSimpleFeats';
import { getWeaponProficiencyIndexForWeapon } from './weaponFamiliarity';
import { getEffectiveWieldedHands } from './weaponGrip';
import { wieldedWeapons } from './wieldedWeapons';

/** Read the profile before Raise Haft adds parry to the Strike. */
export function raiseHaftBonus(character: Character): number {
    if (!hasRaiseHaft(character)) return 0;
    let bonus = 0;
    for (const { item, def } of wieldedWeapons(character, getWeapons())) {
        if (!def || getEffectiveWieldedHands(character, item, def) !== 2) continue;
        if (!getWeaponProficiencyIndexForWeapon(character, { ...def, instanceId: item.instanceId })) continue;
        if (def.traits.includes('parry')) return 2;
        bonus = 1;
    }
    return bonus;
}
