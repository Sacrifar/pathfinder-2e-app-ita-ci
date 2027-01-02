import type { Character } from '../types';
import { getAbilityModifier } from './abilityModifier';
import { isArmorSuppressedByForm } from './acSuppression';
import { hasMightyBulwark } from './guardianSimpleFeats';
import { getEffectiveEquippedArmor } from './inventorArmor';
import { hasArmorBreakActive } from './armorBreak';

/** The +4 from Mighty Bulwark is already in buffs. Optional replacements
 * subtract the contribution actually included in the ordinary Reflex save. */
export function armorReflex(character: Character) {
    const armor = character.equippedArmor && !isArmorSuppressedByForm(character)
        ? getEffectiveEquippedArmor(character) : undefined;
    const worn = armor?.category === 'unarmored' ? undefined : armor;
    const bulwark = worn?.traits?.some(t => t.toLowerCase() === 'bulwark');
    const mighty = bulwark && hasMightyBulwark(character);
    const dex = mighty ? 0 : getAbilityModifier(character.abilityScores?.dex || 10);
    const bulwarkValue = (mighty ? 4 : 3) - (bulwark && hasArmorBreakActive(character) ? 1 : 0);
    return { armor: worn, bulwark, mighty, dex, bulwarkValue, included: mighty ? bulwarkValue : dex };
}
