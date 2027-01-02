import type { Character } from '../types';
import { getEquippedArmorEntry } from './equippedDefense';
import { hasArmorBreak } from './guardianSimpleFeats';
import { isArmorSuppressedByForm } from './acSuppression';

export function armorBreakKey(character: Character) {
    return getEquippedArmorEntry(character)?.instanceId ?? character.equippedArmor;
}

/** The broken state survives healing, changing armor and a temporary drop in level. */
export function hasArmorBreakActive(character: Character): boolean {
    const state = character.guardianTaunt;
    if (!state?.armorBreakActive || !character.equippedArmor || !hasArmorBreak(character)) return false;
    const key = armorBreakKey(character);
    return !!key && (!state.brokenArmorKeys || state.brokenArmorKeys.includes(key)) && !isArmorSuppressedByForm(character);
}
