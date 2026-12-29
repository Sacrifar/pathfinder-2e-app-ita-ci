/**
 * Sacred Form with the deity's favored weapon (Player Core 2, p. 250): «If you have a deity, you can have the weapon take the form of your
 * deity's favored weapon and use its damage die size, damage type, and traits. If the favored weapon is a simple weapon with 1d4 or 1d6 damage
 * die, the weapon damage dice are one size larger than normal, though the spirit damage is unchanged. You can also use your attack modifier with
 * this favored weapon if it's higher than that given by the spell.» Damage bonus +8 (+6 ranged); 8th rank +15 (+12 ranged), and a Medium or
 * smaller caster's attacks gain 10-foot reach, «or 15-foot reach if you're using a favored weapon with reach».
 *
 * The pick lives on the character (`sacredFormWeapon`, the favored weapon's slug): absent = the generic sacred armament. A pick the current
 * deity does not allow is ignored, never cleared (builder mode). The spirit die is the form's own extra die, applied by battleFormView.
 *
 * Offered: every favored weapon the sheet has weapon data with a damage die for, plus the fist (the character's own). Natural attacks (jaws,
 * claw, fangs, nails), alchemical bombs and the blowgun have no weapon die to read, so they are not offered.
 */

import type { AbilityName, BonusSelector, Character, EquippedItem, WeaponRunes } from '../types/character';
import type { BattleFormStrike } from '../data/battleForms';
import { getDeityById } from '../data/deities';
import { getWeapons, type LoadedWeapon } from '../data/pf2e-loader';
import { withBaseRunes } from './baseRunes';
import { getSyncretismFavoredWeaponIds } from './clericSyncretism';
import { FIST_WEAPON_ID, getFistWeapon, getHandwrapsRunes } from './fistStrike';
import { foundrySlug } from './foundrySlug';
import { getWeaponAttackBonus } from './pf2e-math';
import { asThrownWeapon, getBaseRangeIncrement, MAX_RANGE_INCREMENTS } from './weaponRange';

export const SACRED_ARMAMENT_SLUG = 'sacred-armament';
export const SACRED_ARMAMENT_THROWN_SLUG = 'sacred-armament-thrown';

/** «damage bonus is +8 (or +6 for a ranged attack)»; «Heightened (8th) ... damage bonus +15 (+12 for a ranged attack)» (the Foundry effect has only the melee one) */
const RANGED_DAMAGE_BONUS = { base: 6, heightened: 12 };
const HEIGHTENED_RANK = 8;

const DIE_SIZES = [4, 6, 8, 10, 12];

export interface SacredFormWeaponOption {
    /** Favored weapon slug of the deity (`longsword`, `fist`) */
    id: string;
    name: string;
    nameIt?: string;
    weapon: LoadedWeapon;
}

/** One Strike of the favored weapon, ready for the form view: the form's numbers with the weapon's die, type and traits */
export interface SacredWeaponStrike {
    slug: string;
    strike: BattleFormStrike;
    weapon: { id: string; name: string; nameIt?: string; thrown?: true };
    /** «your attack modifier with this favored weapon» */
    ownAttack: number;
    attackSelectors: BonusSelector[];
    attackAbility: AbilityName;
    /** The damage is Strength-based (melee, thrown, propulsive): Enfeebled applies */
    usesStrength: boolean;
    unarmed: boolean;
}

/** The weapon data of a favored weapon slug, only when it has a damage die */
function favoredWeaponData(character: Character, id: string): LoadedWeapon | undefined {
    if (id === FIST_WEAPON_ID) return getFistWeapon(character);
    const weapons = getWeapons();
    const found = weapons.find(w => w.baseItem === id && foundrySlug(w.name) === id) ?? weapons.find(w => foundrySlug(w.name) === id);
    return found && /^\d+d\d+$/.test(found.damage) ? found : undefined;
}

/** The favored weapons the sacred armament can take the form of; empty without a deity */
export function getSacredFormWeaponOptions(character: Character): SacredFormWeaponOption[] {
    if (!character.deityId) return [];
    const favored = (getDeityById(character.deityId)?.favoredWeapons ?? []).map(w => w.id);
    return [...new Set([...favored, ...getSyncretismFavoredWeaponIds(character)])].flatMap(id => {
        const weapon = favoredWeaponData(character, id);
        return weapon ? [{ id, name: weapon.name, ...(weapon.nameIt ? { nameIt: weapon.nameIt } : {}), weapon }] : [];
    });
}

/** The saved pick, when the character's deity still allows it */
export function getSacredFormWeaponPick(character: Character): SacredFormWeaponOption | undefined {
    if (!character.sacredFormWeapon) return undefined;
    return getSacredFormWeaponOptions(character).find(o => o.id === character.sacredFormWeapon);
}

/** The character with the pick saved (undefined = generic armament) */
export function setSacredFormWeapon(character: Character, id: string | undefined): Character {
    const { sacredFormWeapon: _previous, ...rest } = character;
    return (id ? { ...rest, sacredFormWeapon: id } : rest) as Character;
}

/** The copy of the favored weapon in use (held first, then worn): its runes and own adjustments count for «your attack modifier with this favored weapon» */
function copyInUse(character: Character, id: string): EquippedItem | undefined {
    const weapons = getWeapons();
    const copies = (character.equipment ?? []).filter(e => {
        const def = weapons.find(w => w.id === e.id);
        return !!def && (def.baseItem ?? foundrySlug(def.name)) === id;
    });
    return copies.find(e => e.wielded) ?? copies.find(e => e.worn);
}

function ownAttackWith(character: Character, id: string, weapon: LoadedWeapon): number {
    if (id === FIST_WEAPON_ID) return getWeaponAttackBonus(character, weapon, { runes: getHandwrapsRunes(character) });
    const copy = copyInUse(character, id);
    if (!copy) return getWeaponAttackBonus(character, weapon);
    return getWeaponAttackBonus(character, weapon, {
        instanceId: copy.instanceId,
        runes: withBaseRunes(copy).runes as WeaponRunes | undefined,
        customization: copy.customization as { bonusAttack?: number; attackAbilityOverride?: string } | undefined,
    });
}

/** «simple weapon with 1d4 or 1d6 damage die»: one size larger */
function armamentDie(weapon: LoadedWeapon): string {
    const faces = Number(/d(\d+)$/.exec(weapon.damage)?.[1]);
    const larger = weapon.category === 'simple' && (faces === 4 || faces === 6);
    return `d${larger ? DIE_SIZES[DIE_SIZES.indexOf(faces) + 1] : faces}`;
}

/**
 * The Strikes of the picked favored weapon, from the form's own `sacred-armament` Strike at this rank. A melee weapon that can be thrown
 * gets a second, ranged Strike. `enlarged`: the form made the character Large from Medium or smaller (8th rank).
 */
export function getSacredWeaponStrikes(
    character: Character, pick: SacredFormWeaponOption, armament: BattleFormStrike, rank: number, enlarged: boolean,
): SacredWeaponStrike[] {
    const { id, weapon } = pick;
    const unarmed = weapon.category === 'unarmed';
    const die = armamentDie(weapon);
    const rangedBonus = rank >= HEIGHTENED_RANK ? RANGED_DAMAGE_BONUS.heightened : RANGED_DAMAGE_BONUS.base;
    const names = { id, name: pick.name, ...(pick.nameIt ? { nameIt: pick.nameIt } : {}) };

    const build = (slug: string, used: LoadedWeapon, increment: number | undefined, traits: string[], thrown: boolean): SacredWeaponStrike => {
        const ranged = increment !== undefined;
        return {
            slug,
            strike: {
                ...armament,
                // The sacred armament takes no own modifier; the favored weapon does («if it's higher than that given by the spell»)
                ownIfHigher: true,
                damage: {
                    ...armament.damage,
                    die,
                    damageType: weapon.damageType,
                    modifier: ranged ? rangedBonus : armament.damage?.modifier ?? 0,
                },
                traits,
                range: ranged ? { increment, max: increment * MAX_RANGE_INCREMENTS } : null,
            },
            weapon: { ...names, ...(thrown ? { thrown: true as const } : {}) },
            ownAttack: ownAttackWith(character, id, used),
            attackSelectors: ['strike-attack', 'attack', ...(ranged ? ['ranged-attack'] : unarmed ? ['unarmed-attack'] : []) as BonusSelector[]],
            attackAbility: ranged ? 'dex' : 'str',
            usesStrength: !ranged || thrown || weapon.traits.some(t => /^(thrown|propulsive)/.test(t)),
            unarmed,
        };
    };

    if (weapon.range) return [build(SACRED_ARMAMENT_SLUG, weapon, weapon.range, [...weapon.traits], false)];

    // Reach of the enlarged form: 10 feet, 15 with a favored weapon that has reach
    const hasReach = weapon.traits.includes('reach');
    const meleeTraits = enlarged ? [...weapon.traits.filter(t => t !== 'reach'), hasReach ? 'reach-15' : 'reach-10'] : [...weapon.traits];
    const strikes = [build(SACRED_ARMAMENT_SLUG, weapon, undefined, meleeTraits, false)];
    // «make a ranged Strike with a thrown weapon»: the ranged damage bonus and the weapon's thrown increment
    const increment = getBaseRangeIncrement(weapon).value;
    if (increment && weapon.traits.some(t => /^thrown/.test(t))) {
        strikes.push(build(SACRED_ARMAMENT_THROWN_SLUG, asThrownWeapon(weapon), increment, [...weapon.traits], true));
    }
    return strikes;
}
