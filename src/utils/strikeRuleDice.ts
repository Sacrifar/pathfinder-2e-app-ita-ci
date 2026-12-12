/**
 * The always-on dice a Strike's damage gets from rules and class features, in ONE place (lotto G0, B1).
 * The roll window (`weaponStrikeView.ts`) adds them to the damage it rolls, and the card / the print / the options preview
 * (`damageBreakdown.ts`) must show the same dice: both read this function, so the number on the card is the number the player rolls.
 *  - `applied`: DamageDice rules that hold on the sheet now (Envenom Strike switched on, Blade of Law…) and the Custom Pack extra damage (`getAppliedDamageDice`);
 *  - `classStrike.dice`: the class features' dice (Offensive Boost of the Inventor, Mated Birds, Megaton Strike…), read on the weapon as it is rolled
 *    (`getGripStrikeWeapon`: the die of the grip, the striking dice and grade).
 */
import type { Character, WeaponCustomization, WeaponRunes } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { getStrikingDice, getStrikingGrade, getWeaponDamageParts, isRangedWeapon } from './pf2e-math';
import { getGripStrikeWeapon } from './weaponCalculations';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { getAppliedDamageDice } from './situationalEffects';

export interface StrikeRuleDice {
    /** The weapon as the class features read it: grip die, dice count, striking dice and grade */
    strikeWeapon: ReturnType<typeof getGripStrikeWeapon>;
    classStrike: ReturnType<typeof getClassFeatureStrikeDamage>;
    applied: ReturnType<typeof getAppliedDamageDice>;
}

/** `weapon` carries the Strike's effective traits already (`getStrikeTraits`). */
export function getStrikeRuleDice(
    character: Character,
    weapon: LoadedWeapon,
    isTwoHanded: boolean,
    equipped: { instanceId?: string; runes?: WeaponRunes; customization?: WeaponCustomization },
): StrikeRuleDice {
    // The same numbers the roll uses; a weapon whose damage has no dice (a flat bomb) has no parts: its leading number, no die
    const parts = getWeaponDamageParts(character, weapon, isTwoHanded, equipped);
    const damageDice = parts?.diceCount ?? (parseInt(/^\s*(\d+)/.exec(weapon.damage)?.[1] ?? '1', 10) || 1);
    // The Strike keeps the inventory entry it is built from (the armor innovation's Offensive Boost reaches one chosen entry)
    const strikeWeapon = getGripStrikeWeapon(
        character, equipped.instanceId ? { ...weapon, instanceId: equipped.instanceId } : weapon, isTwoHanded,
        { damageDice, strikingBonus: getStrikingDice(character, weapon, equipped.runes?.strikingRune), strikingGrade: getStrikingGrade(character, equipped.runes?.strikingRune, weapon) },
        { customization: equipped.customization },
    );
    const classStrike = getClassFeatureStrikeDamage(character, strikeWeapon);
    const applied = getAppliedDamageDice(character, { ranged: isRangedWeapon(weapon), weaponDie: parts ? `d${parts.die}` : undefined, weaponTraits: weapon.traits, weapon: { name: weapon.name, ruleSlug: weapon.ruleSlug, tags: weapon.tags, baseItem: weapon.baseItem } });
    return { strikeWeapon, classStrike, applied };
}
