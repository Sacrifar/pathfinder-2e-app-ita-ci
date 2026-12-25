/**
 * «(1d4+@item.system.damage.dice)» (Spider Gun) for a weapon of the inventory: its dice with the character's runes.
 * Without an entry (Browse, weapon picker) the annotation stays and the parser says it in words.
 * Annotations with a {label} (Drake Rifle, Hydrocannon) already say it in words and stay as they are.
 */
import type { Character, EquippedItem, WeaponRunes } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getStrikingDice } from './pf2e-math';
import { countStrikeRuleDice } from './strikeRuleDice';

const UNLABELLED = /(@Damage\[\(\d+d\d+\s*\+\s*)@item\.system\.damage\.dice(\)\[[^\]]+\]\])(?!\{)/g;

export function withWeaponDice(html: string, character: Character, weapon: LoadedWeapon, entry: EquippedItem): string {
    if (!html.includes('@item.system.damage.dice')) return html;
    const rune = (entry.runes as WeaponRunes | undefined)?.strikingRune;
    const added = Math.max(getStrikingDice(character, weapon, rune), getStrikingDice(character, weapon, weapon.baseRunes?.strikingRune));
    return html.replace(UNLABELLED, `$1${countStrikeRuleDice(weapon, added)}$2`);
}
