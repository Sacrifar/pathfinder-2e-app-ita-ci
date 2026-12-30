/**
 * The elemental property runes the player switches on («flaming»: +1d6 fire, only when the player says so) are a switch PER WEAPON (lotto G0, B5).
 * `character.activeConditionalDamage` holds entries of two shapes:
 *  - `<weaponKey>|<runeId>`: the rune is on for THAT weapon (`weaponKey` = `itemKey` of the Strike's inventory entry);
 *  - `<runeId>` alone: the old shape (before B5), which counted for every weapon with that rune; still read, and turned into keyed entries the first time
 *    the player touches that rune (so a sheet saved by an older version keeps looking the same until then).
 * Everything that shows or rolls the damage asks `activeRunesOf(active, weaponKey)` and gets the rune ids as the damage code has always known them.
 */

import { suppressesFire } from './rangeToggles';
import type { Character, WeaponRunes } from '../types';
import { PROPERTY_RUNES } from '../data/weaponRunes';

/** Only the damage projection changes. Keep etched runes and the player's switches. */
export function damageRunes(character: Character, runes?: WeaponRunes): WeaponRunes | undefined {
    if (!runes?.propertyRunes || !suppressesFire(character, runes)) return runes;
    return { ...runes, propertyRunes: runes.propertyRunes.filter(id => PROPERTY_RUNES[id]?.damage?.type !== 'fire') };
}

export const conditionalDamageKey = (weaponKey: string, runeId: string): string => `${weaponKey}|${runeId}`;

/** The rune ids switched on for the weapon `weaponKey` (an old unkeyed entry counts for every weapon). */
export function activeRunesOf(active: readonly string[] | undefined, weaponKey: string): string[] {
    const prefix = `${weaponKey}|`;
    const out: string[] = [];
    for (const entry of active ?? []) {
        if (!entry.includes('|')) out.push(entry);
        else if (entry.startsWith(prefix)) out.push(entry.slice(prefix.length));
    }
    return out;
}

/** The dice of the runes switched on for the weapon `weaponKey`, each with its damage type, in the order the roll adds them. */
export function activeElementalParts(runes: WeaponRunes | undefined, active: readonly string[] | undefined, weaponKey: string): Array<{ damageType: string; dice: string }> {
    const on = activeRunesOf(active, weaponKey);
    return (runes?.propertyRunes ?? []).filter(id => PROPERTY_RUNES[id]?.damage && on.includes(id)).map(id => ({ damageType: PROPERTY_RUNES[id].damage!.type, dice: PROPERTY_RUNES[id].damage!.dice }));
}

/** The dice of the elemental runes switched on for the weapon `weaponKey`, as the roll adds them to the damage ("1d6" or "1d6+1d6"; '' when none). */
export function activeElementalDice(runes: WeaponRunes | undefined, active: readonly string[] | undefined, weaponKey: string): string {
    return activeElementalParts(runes, active, weaponKey).map(p => p.dice).join('+');
}

/** The elemental damage types of those runes (the dice of the roll window take their colour from them). */
export function activeElementalTypes(runes: WeaponRunes | undefined, active: readonly string[] | undefined, weaponKey: string): string[] {
    const on = activeRunesOf(active, weaponKey);
    return (runes?.propertyRunes ?? [])
        .filter(id => PROPERTY_RUNES[id]?.damage && on.includes(id))
        .map(id => PROPERTY_RUNES[id].damage!.type)
        .filter(type => ['fire', 'cold', 'acid', 'electricity', 'sonic'].includes(type));
}

/**
 * The list after the player toggles `runeId` on the weapon `weaponKey`. `otherKeysWithRune` = the keys of the OTHER weapons that carry the same rune: an old
 * unkeyed entry is replaced by one keyed entry for each of them, so switching the rune off here does not switch it off there.
 */
export function toggleRuneOf(active: readonly string[] | undefined, weaponKey: string, runeId: string, otherKeysWithRune: readonly string[]): string[] {
    const wasOn = activeRunesOf(active, weaponKey).includes(runeId);
    let next = [...(active ?? [])];
    if (next.includes(runeId)) {
        next = next.filter(e => e !== runeId);
        for (const key of [weaponKey, ...otherKeysWithRune]) {
            const entry = conditionalDamageKey(key, runeId);
            if (!next.includes(entry)) next.push(entry);
        }
    }
    const mine = conditionalDamageKey(weaponKey, runeId);
    return wasOn ? next.filter(e => e !== mine) : (next.includes(mine) ? next : [...next, mine]);
}
