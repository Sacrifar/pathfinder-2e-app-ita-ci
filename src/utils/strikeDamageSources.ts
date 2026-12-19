/**
 * The parts of a Strike's damage, in ONE place (lotto K1, MAPPA D1): the numbers of the roll (`getWeaponDamageParts`), the always-on dice of the rules
 * and the class features (`getStrikeRuleDice`) and the extra damage of the weapon's customization and rules (`splitExtraDamage`, `partitionExtraFlat`).
 * The card / the print (`damageBreakdown.ts`, which lists them one by one) and the roll window (`weaponStrikeView.ts`, which writes them as a formula)
 * both start from this result, so the two can no longer assemble the damage in different ways.
 */
import type { Character, WeaponCustomization, WeaponExtraDamage, WeaponRunes } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { weaponStrikeDamageType } from '../data/damageTypes';
import { getWeaponDamageParts, formatWeaponDamage, isRangedWeapon, type WeaponDamageParts } from './pf2e-math';
import { getEffectMeleeExtraDamage } from './recalcEffects';
import { getStrikeRuleDice, type StrikeRuleDice } from './strikeRuleDice';
import { partitionExtraFlat, splitExtraDamage } from './weaponCustomOptions';

export interface StrikeDamageEquipped {
    instanceId?: string;
    runes?: WeaponRunes;
    customization?: WeaponCustomization;
    /** The extra damage the rules give to every Strike of the item (`ruleExtraDamage` of the Strike item) */
    ruleExtraDamage?: ReadonlyArray<WeaponExtraDamage>;
}

export interface StrikeDamageSources {
    /** Null for a weapon whose damage has no die (a flat bomb): `weapon.damage` is then the whole base damage */
    parts: WeaponDamageParts | null;
    /** The roll's own dice and fixed bonus written as the roll writes them ("1d8 + 3"); `weapon.damage` for a flat weapon */
    baseDamage: string;
    /** The manual bonus of a flat weapon (0 for a weapon with parts: there it is inside `parts.fixed`) */
    flatCustom: number;
    ruleDice: StrikeRuleDice;
    /** The rules' and class features' always-on dice, in the order they are rolled */
    ruleDiceList: Array<{ name: string; dice: string; damageType?: string }>;
    /** Custom and rule extra damage of the Strike: dice and flat of their own type */
    customExtra: ReturnType<typeof splitExtraDamage>;
    /** The type the Strike's own flat is counted in: the customization's, else the weapon's */
    effectiveType: string;
    /** The flat extras of the Strike's own type (in its total) and of another type (listed apart) */
    extraFlat: ReturnType<typeof partitionExtraFlat>;
}

/** `weapon` carries the Strike's effective traits already (`getStrikeTraits`). */
export function getStrikeDamageSources(character: Character, weapon: LoadedWeapon, isTwoHanded: boolean, equipped: StrikeDamageEquipped): StrikeDamageSources {
    const own = { ...(equipped.instanceId ? { instanceId: equipped.instanceId } : {}), runes: equipped.runes, customization: equipped.customization };
    const parts = getWeaponDamageParts(character, weapon, isTwoHanded, own);
    const ruleDice = getStrikeRuleDice(character, weapon, isTwoHanded, own);
    // Decided here, not on the Strike item: the thrown Strike of a melee weapon is a ranged one and shares the item
    const meleeExtra = isRangedWeapon(weapon) ? [] : getEffectMeleeExtraDamage(character);
    const customExtra = splitExtraDamage(equipped.customization, [...(equipped.ruleExtraDamage ?? []), ...meleeExtra]);
    const effectiveType = weaponStrikeDamageType(weapon, equipped.customization?.customDamageType);
    const flatCustom = parts ? 0 : equipped.customization?.bonusDamage || 0;
    return {
        parts,
        // A flat weapon (bomb) has no parts: only the player's manual bonus applies to it, like on the other weapons
        baseDamage: parts ? formatWeaponDamage(`${parts.diceCount}d${parts.die}`, parts.fixed) : (/^\d+$/.test(weapon.damage) ? formatWeaponDamage(weapon.damage, flatCustom) : weapon.damage),
        flatCustom,
        ruleDice,
        ruleDiceList: [...ruleDice.applied, ...ruleDice.classStrike.dice],
        customExtra,
        effectiveType,
        extraFlat: partitionExtraFlat(customExtra.flat, effectiveType),
    };
}
