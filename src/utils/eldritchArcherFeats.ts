/**
 * Eldritch Archer feats: Enchanting Shot (bow or crossbow Strike, +2d6 mental on a hit; 3d6 with a greater striking
 * rune, 4d6 with a major striking rune: Foundry `max(2, weapon dice)`).
 */
import type { Character } from '@/types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { getStrikingDice } from './pf2e-math';
import { countStrikeRuleDice } from './strikeRuleDice';
import type { OptionalRollModifier } from './situationalEffects';

const ENCHANTING_SHOT_IDS = ['enchanting-shot', 'm8iP2OCzit9WUrMD']; // slug, Foundry _id

export interface EnchantingShotWeapon {
    group?: string | null;
    id?: string;
    /** The weapon's damage ("1d8"): its own dice count decides whether striking adds dice (getStrikingDice) */
    damage?: string;
}

export function hasEnchantingShot(character: Character): boolean {
    return getEffectiveFeats(character).some(f => ENCHANTING_SHOT_IDS.includes(f.featId));
}

/**
 * Mental damage dice of Enchanting Shot for a weapon with the given striking rune: `max(2, weapon dice)`. The weapon dice are the Strike's own: the
 * weapon's dice (one when the damage is unknown) plus the extra dice of striking, the rune or the automatic bonus progression (which used to be ignored
 * here), through the one function of the roll (getStrikingDice).
 */
export function getEnchantingShotDice(strikingRune: string | undefined, ctx: { character: Character; weapon: EnchantingShotWeapon }): number {
    const striking = getStrikingDice(ctx.character, ctx.weapon, strikingRune);
    return Math.max(2, countStrikeRuleDice({ damage: ctx.weapon.damage ?? '1' }, striking));
}

/** Optional per-roll damage tick for Enchanting Shot; empty unless the character has the feat and the weapon is a bow or crossbow. */
export function getEnchantingShotModifiers(character: Character, weapon: EnchantingShotWeapon, runes?: { strikingRune?: string }): OptionalRollModifier[] {
    if (!hasEnchantingShot(character)) return [];
    const group = String(weapon.group || '').toLowerCase();
    if (group !== 'bow' && group !== 'crossbow') return [];
    return [{
        id: 'eldritch-archer:enchanting-shot:damage', name: 'Enchanting Shot', bonus: 0, dice: `${getEnchantingShotDice(runes?.strikingRune, { character, weapon })}d6`,
        bonusType: 'untyped', selectors: ['damage'], conditions: ['enchanting-shot'], source: 'Enchanting Shot',
        // critical hit: the target is also Stunned 1 (no save); a reminder only, the damage is unchanged
        reminderKey: 'situational.enchantingShotCrit',
    }];
}
