/**
 * The parts of a Strike's damage, in ONE place (lotto K1, MAPPA D1): the numbers of the roll (`getWeaponDamageParts`), the always-on dice of the rules
 * and the class features (`getStrikeRuleDice`) and the extra damage of the weapon's customization and rules (`splitExtraDamage`, `partitionExtraFlat`).
 * The card / the print (`damageBreakdown.ts`, which lists them one by one) and the roll window (`weaponStrikeView.ts`, which writes them as a formula)
 * both start from this result, so the two can no longer assemble the damage in different ways.
 */
import type { Character, WeaponCustomization, WeaponExtraDamage, WeaponRunes } from '../types';
import type { LoadedWeapon } from '../data/pf2e-loader';
import { weaponStrikeDamageType } from '../data/damageTypes';
import { suppressesFire } from './rangeToggles';
import { fireBaseSuppressed, getWeaponDamageParts, formatWeaponDamageParts, getStrikingDice, getStrikingGrade, isRangedWeapon, type WeaponDamageParts } from './pf2e-math';
import { getEffectMeleeExtraDamage } from './recalcEffects';
import { countStrikeRuleDice, hasNoDirectDamage } from './strikeRuleDice';
import { getGripStrikeWeapon } from './weaponCalculations';
import { getClassFeatureStrikeDamage } from './classFeatureStrikes';
import { getAppliedDamageDice } from './situationalEffects';
import { partitionExtraFlat, splitExtraDamage, weaponFilterTraits } from './weaponCustomOptions';

export interface StrikeRuleDice {
    /** The weapon as the class features read it: grip die, dice count, striking dice and grade */
    strikeWeapon: ReturnType<typeof getGripStrikeWeapon>;
    classStrike: ReturnType<typeof getClassFeatureStrikeDamage>;
    applied: ReturnType<typeof getAppliedDamageDice>;
}

/** `weapon` carries the Strike's effective traits already (`getStrikeTraits`). */
function getStrikeRuleDice(
    character: Character,
    weapon: LoadedWeapon,
    isTwoHanded: boolean,
    equipped: { instanceId?: string; runes?: WeaponRunes; customization?: WeaponCustomization },
    parts: WeaponDamageParts | null,
): StrikeRuleDice {
    const strikingBonus = getStrikingDice(character, weapon, equipped.runes?.strikingRune);
    const damageDice = countStrikeRuleDice(weapon, strikingBonus);
    // The Strike keeps the inventory entry it is built from (the armor innovation's Offensive Boost reaches one chosen entry)
    const strikeWeapon = getGripStrikeWeapon(
        character, equipped.instanceId ? { ...weapon, instanceId: equipped.instanceId } : weapon, isTwoHanded,
        { damageDice, strikingBonus, strikingGrade: getStrikingGrade(character, equipped.runes?.strikingRune, weapon) },
        { customization: equipped.customization },
    );
    if (!parts && (hasNoDirectDamage(weapon.damage) || fireBaseSuppressed(character, weapon, equipped))) return { strikeWeapon, classStrike: { flat: [], dice: [], optional: [] }, applied: [] };
    const classStrike = getClassFeatureStrikeDamage(character, strikeWeapon);
    const applied = getAppliedDamageDice(character, { ranged: isRangedWeapon(weapon), weaponDie: parts?.die ? `d${parts.die}` : undefined, weaponTraits: weaponFilterTraits(weapon), weapon: { name: weapon.name, ruleSlug: weapon.ruleSlug, tags: weapon.tags, baseItem: weapon.baseItem } });
    if (suppressesFire(character, equipped.runes)) {
        const keep = (d: { damageType?: string }) => d.damageType !== 'fire' && (!parts?.baseSuppressed || !!d.damageType);
        return { strikeWeapon, classStrike: { ...classStrike, flat: classStrike.flat.filter(keep), dice: classStrike.dice.filter(keep) },
            applied: applied.filter(keep) };
    }
    return { strikeWeapon, classStrike, applied };
}

export interface StrikeDamageEquipped {
    instanceId?: string;
    runes?: WeaponRunes;
    customization?: WeaponCustomization;
    /** The extra damage the rules give to every Strike of the item (`ruleExtraDamage` of the Strike item) */
    ruleExtraDamage?: ReadonlyArray<WeaponExtraDamage>;
}

export interface StrikeDamageSources {
    /** Null for an unrecognised formula or no direct damage. */
    parts: WeaponDamageParts | null;
    /** The roll's base including the fixed bonus ("1d8 + 3" or "2"). */
    baseDamage: string;
    /** A custom amount supplies the Strike's damage on a hit. */
    onHitOnly?: boolean;
    ruleDice: StrikeRuleDice;
    /** The rules' and class features' always-on dice, in the order they are rolled */
    ruleDiceList: Array<{ name: string; dice: string; damageType?: string; weaponDie?: boolean }>;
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
    const ruleDice = getStrikeRuleDice(character, weapon, isTwoHanded, own, parts);
    if (!parts && (hasNoDirectDamage(weapon.damage) || fireBaseSuppressed(character, weapon, equipped))) {
        return { parts, baseDamage: '', effectiveType: weapon.damageType, ruleDice, ruleDiceList: [],
            customExtra: { dice: [], flat: [] }, extraFlat: { same: [], other: [] } };
    }
    // Decided here, not on the Strike item: the thrown Strike of a melee weapon is a ranged one and shares the item
    const meleeExtra = isRangedWeapon(weapon) ? [] : getEffectMeleeExtraDamage(character);
    // The custom base has already consumed one player entry. Rules still add their own damage.
    const remaining = parts?.customBase?.remaining;
    const extras = splitExtraDamage(remaining ? undefined : equipped.customization, [...(equipped.ruleExtraDamage ?? []), ...meleeExtra]);
    const customExtra = remaining ? {
        dice: [...remaining.dice, ...extras.dice],
        flat: [...remaining.flat, ...extras.flat],
    } : extras;
    if (suppressesFire(character, equipped.runes)) {
        customExtra.dice = customExtra.dice.filter(d => d.damageType !== 'fire');
        customExtra.flat = customExtra.flat.filter(d => d.damageType !== 'fire');
    }
    const effectiveType = parts?.customBase?.damageType ?? weaponStrikeDamageType(weapon, equipped.customization?.customDamageType);
    return {
        parts,
        baseDamage: parts ? formatWeaponDamageParts(parts) : weapon.damage,
        onHitOnly: !!parts?.customBase,
        ruleDice,
        ruleDiceList: [...ruleDice.applied, ...ruleDice.classStrike.dice],
        customExtra,
        effectiveType,
        extraFlat: partitionExtraFlat(customExtra.flat, effectiveType),
    };
}
