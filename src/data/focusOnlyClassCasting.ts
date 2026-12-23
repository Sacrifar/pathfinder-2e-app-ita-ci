/**
 * Tradition and key attribute of the classes whose only spells are focus spells (Ranger warden, Monk qi, Champion devotion).
 * One source of truth for recalcSpells (the single spellcasting block) and spellSources (the derived source registry), read
 * through `getFocusOnlyClassCasting`; this file imports no value (types only), so both can import it without a cycle.
 *
 * Known limit: a Ranger Vindicator is divine (recalcSpells overrides it on the block); the registry, when a caster dedication
 * holds the block, still reads the primal value from here.
 */

import type { Character } from '../types/character';

export type FocusOnlyTradition = 'arcane' | 'divine' | 'occult' | 'primal';
export type FocusOnlyKeyAbility = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';
type FocusOnlyCasting = { tradition: FocusOnlyTradition; keyAbility: FocusOnlyKeyAbility };

export const FOCUS_ONLY_CLASS_CASTING: Record<string, FocusOnlyCasting> = {
    Ranger: { tradition: 'primal', keyAbility: 'wis' },
    Monk: { tradition: 'divine', keyAbility: 'wis' }, // the tradition is the player's choice (monkQiTradition); divine until chosen
    Champion: { tradition: 'divine', keyAbility: 'cha' },
};

/** The table entry as this character has it: the Monk decides whether its qi spells are divine or occult (Player Core 2). */
export function getFocusOnlyClassCasting(character: Pick<Character, 'monkQiTradition'>, className: string): FocusOnlyCasting | undefined {
    const casting = FOCUS_ONLY_CLASS_CASTING[className];
    return casting && className === 'Monk' && character.monkQiTradition ? { ...casting, tradition: character.monkQiTradition } : casting;
}
