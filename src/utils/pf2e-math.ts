/**
 * Pathfinder 2e Core Mathematical Utilities
 * Powers the Leveling System and Stat Calculation
 */

import { hasShieldWarfare } from './guardianSimpleFeats';
import { hasSnipersAim } from './gunslingerSimpleFeats';
import { getEquippedArmorEntry } from './equippedDefense';
import { isEverstandBraced } from './fighterStanceSystem';
import { getPassiveMapStep } from './strikeMap';
import { isRangedWeapon } from './weaponIsRanged';
import { countStrikeRuleDice, hasNoDirectDamage } from './strikeRuleDice';
import { splitExtraDamage, weaponFilterTraits } from './weaponCustomOptions';
import type { WeaponCustomization } from '../types';
import { minimumFlatDamage } from './diceFormula';
import { isBombWeapon, withoutBombRunes } from './baseRunes';
import { Character, BonusSelector } from '../types';
import { getStrikingDiceBonus } from '../data/weaponRunes';
import { ancestries, classes } from '../data';
import { LoadedWeapon } from '../data/pf2e-loader';
import { suppressesFire } from './rangeToggles';
import { weaponStrikeDamageType } from '../data/damageTypes';
import { armorReflex } from './armorReflex';
import { getWornArmorAcDelta } from './armorAlterations';
import { getWeaponProficiencyBonus, getWeaponProficiencyRankForWeapon } from './weaponFamiliarity';
import { calculateWeaponSpecializationBonus, getWeaponSpecializationDamage } from './weaponSpecialization';
import { getRageStrikeDamage, getRageDamageType } from './barbarianRage';
import { isAnimalInstinctStrike } from './barbarianAnimalInstinct';
import { getClassFeatureStrikeDamage, splitStrikeFlat, type ClassFeatureStrikeFlat } from './classFeatureStrikes';
import { getHumbleStrikesDieSteps, stepDamageDie } from './exemplarStrikes';
import { getItemDexCap } from './equipmentRules';
import { getCustomMaxDexCapBonus } from './customEffects';
import { isArmorSuppressedByForm, getUnarmoredDefenseRank } from './acSuppression';
import { getABPBonuses } from './abpBonuses';
import { getAbilityModifier } from './abilityModifier';
import { ProficiencyRank, calculateProficiencyBonusWithVariant } from './proficiencyBonus';
import { canUseDexToDamage } from './rogueRacket';
import { getMagusStudyDamageDie } from './magusStudyStrikes';
import { ignoresImprovisedPenalty } from './improvisedPenalty';
import { hasJoustingTrait, joustingGripDie } from './weaponJousting';
import {
    type ConditionPenaltyParts,
    withStrikeDamageBuffs,
    combineItemBonus,
    combineSelectedBuffs,
    weaponTraitsMatch,
    calculateConditionPenalties,
    type ConditionPenalties,
    getEffectiveConditions,
    getAttackPenaltyParts,
    getDamagePenaltyParts,
    getSavePenaltyParts,
} from './conditionModifiers';
import type { ExistingBonuses } from './optionalRollStore';
import { modifierPool, type BeforeCircumstanceAndStatus } from './modifierPool';

export { ProficiencyRank, calculateProficiencyBonusWithVariant };

export interface CharacterStats {
    str: number;
    dex: number;
    con: number;
    int: number;
    wis: number;
    cha: number;
    level: number; // 1-20
}

export { getAbilityModifier };

export function applyAbilityBoost(currentScore: number): number {
    if (currentScore < 18) {
        return currentScore + 2;
    }
    return currentScore + 1;
}

export { getABPBonuses };

/**
 * The item bonus to AC that comes from the armor itself: the potency rune, or the ABP defense potency.
 * getAC() combines it with item AC buffs (only the highest item bonus counts, see combineItemBonus).
 */
export function getACItemBonus(character: Character): number {
    if (character.variantRules?.automaticBonusProgression) {
        return getABPBonuses(character.level).defense;
    }
    return getArmorRunesFromEquipment(character).potencyRune;
}

/** Manual AC bonus (`ArmorCustomization.bonusAC`) of the worn armor entry; 0 when none. */
export function getEquippedArmorManualAcBonus(character: Character): number {
    if (!character.equippedArmor) return 0;
    const entry = getEquippedArmorEntry(character);
    const bonus = (entry?.customization as { bonusAC?: number } | undefined)?.bonusAC;
    return typeof bonus === 'number' && Number.isFinite(bonus) ? bonus : 0;
}

/** The worn armor's own AC bonus (Studded Leather +2, Breastplate +4): an item bonus in PF2e, so Vapor Form / Body of Air remove it */
export function getArmorBaseAcBonus(character: Character): number {
    let armorBonus = character.armorClass.acBonus || 0;

    // Fallback: if acBonus is not set but itemBonus has a value, it might be the old format
    // where itemBonus was incorrectly storing acBonus. Don't double-count.
    if (armorBonus === 0 && character.armorClass.itemBonus && character.armorClass.itemBonus > 0) {
        // Check if this looks like an armor bonus (typically 1-6 for light/medium/heavy armor)
        // rather than an item bonus (potency rune, typically 1, 2, or 3)
        if (character.armorClass.itemBonus <= 6) {
            armorBonus = character.armorClass.itemBonus;
        }
    }
    // Armored Skirt and the like (lotto H2): the change the worn items make to the armor, read from the catalog every time (never saved)
    return armorBonus + getWornArmorAcDelta(character).acBonus;
}

/** Dexterity cap to AC: the worn armor's (none while Vapor Form / Body of Air is on) and the one of worn items (Bands of Force). Single source for the AC, the stances and Animal Skin. */
export function getAcDexCap(character: Character, armorCap?: number): number {
    // `armorCap` omitted = the saved cap of the worn armor (with the change of the worn items, Armored Skirt: lotto H2, unless the player typed a manual cap);
    // the armor options modal previews another one (override / other armor)
    let cap = armorCap;
    if (cap === undefined) {
        cap = character.armorClass.dexCap;
        const manual = (getEquippedArmorEntry(character)?.customization as { dexCapOverride?: number } | undefined)?.dexCapOverride;
        if (cap !== undefined && cap < 99 && manual === undefined) cap = Math.max(0, cap + getWornArmorAcDelta(character).dexCap);
    }
    // Custom effect «Max Dex armor cap»: it raises (or lowers) the armor's cap, not the one of an item or a stance; without a cap there is nothing to change
    if (cap !== undefined && cap < 99) cap = Math.max(0, cap + getCustomMaxDexCapBonus(character));
    return Math.min(isArmorSuppressedByForm(character) ? 99 : (cap ?? 99), getItemDexCap(character) ?? 99);
}

/**
 * Calculate Armor Class with ABP support
 * @param character Character data
 * AC = 10 + Dex Mod (capped) + Armor Bonus + Proficiency Bonus + Item Bonus
 */
export function calculateACWithABP(character: Character, dexCap = getAcDexCap(character)): number {
    const baseAC = 10;
    const dexMod = getAbilityModifier(character.abilityScores.dex);

    // Vapor Form / Body of Air: the worn armor counts for nothing (no armor bonus, potency, armor Dex cap, manual bonus) and the
    // "Unarmored" proficiency replaces the armor's
    const formOn = isArmorSuppressedByForm(character);

    // Apply dex cap from armor (default to 99 for no cap); items with their own cap (Bands of Force) lower it
    const effectiveDex = Math.min(dexMod, dexCap);

    // Armor bonus from equipped armor (e.g., Studded Leather gives +2)
    const armorBonus = formOn ? 0 : getArmorBaseAcBonus(character);

    // Calculate proficiency bonus
    const rankName = formOn ? getUnarmoredDefenseRank(character) : character.armorClass.proficiency;
    const profBonus = calculateProficiencyBonusWithVariant(
        character.level || 1,
        rankName === 'trained' ? ProficiencyRank.Trained :
            rankName === 'expert' ? ProficiencyRank.Expert :
                rankName === 'master' ? ProficiencyRank.Master :
                    rankName === 'legendary' ? ProficiencyRank.Legendary :
                        ProficiencyRank.Untrained,
        character.variantRules?.proficiencyWithoutLevel
    );

    const itemBonus = formOn ? 0 : getACItemBonus(character);

    // Manual "Bonus AC" typed in the armor options modal (0 when unset: older saves are unchanged)
    const manualBonus = formOn ? 0 : getEquippedArmorManualAcBonus(character);

    // AC = 10 + Dex (capped) + Armor Bonus + Proficiency Bonus + Item Bonus (+ manual bonus)
    return baseAC + effectiveDex + armorBonus + profBonus + itemBonus + manualBonus;
}

/**
 * Calculate maximum Hit Points for a character
 * Formula: Ancestry HP + Class HP + Constitution modifier
 * With Dual Class: Use the higher HP of the two classes
 */
export function calculateMaxHP(character: Character): number {
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    const cls = classes.find(c => c.id === character.classId);

    const ancestryHP = ancestry?.hitPoints || 0;
    let classHP = cls?.hitPoints || 0;

    // Dual Class: Take the higher HP value
    if (character.secondaryClassId) {
        const secondaryCls = classes.find(c => c.id === character.secondaryClassId);
        const secondaryHP = secondaryCls?.hitPoints || 0;
        classHP = Math.max(classHP, secondaryHP);
    }

    const conMod = getAbilityModifier(character.abilityScores.con);

    return ancestryHP + classHP + conMod;
}

/**
 * Ensure character has valid HP values, calculating them if needed
 * This is useful when loading characters or when HP might be 0
 */
export function ensureValidHP(character: Character): Character {
    const maxHP = calculateMaxHP(character);

    // If HP is 0 or current > max, recalculate
    if (character.hitPoints.max === 0 || character.hitPoints.current > character.hitPoints.max) {
        return {
            ...character,
            hitPoints: {
                max: maxHP,
                current: character.hitPoints.current === 0 || character.hitPoints.current > character.hitPoints.max
                    ? maxHP
                    : character.hitPoints.current,
                temporary: character.hitPoints.temporary || 0,
            },
        };
    }

    return character;
}

/**
 * Get the proficiency rank for a specific weapon category
 */
export function getWeaponProficiencyRank(character: Character, weaponCategory: string, weaponGroup?: string): ProficiencyRank {
    const toRank = (p: string | undefined): ProficiencyRank => {
        switch (p) {
            case 'trained': return ProficiencyRank.Trained;
            case 'expert': return ProficiencyRank.Expert;
            case 'master': return ProficiencyRank.Master;
            case 'legendary': return ProficiencyRank.Legendary;
            default: return ProficiencyRank.Untrained;
        }
    };

    const profEntry = character.weaponProficiencies?.find(
        p => p.category === weaponCategory || p.category === 'all'
    );
    let rank = toRank(profEntry?.proficiency);

    // Weapon-group ranks (firearms, crossbows, bombs, Fighter Weapon Mastery/Legend group):
    // stored as `group:<slug>` (simple/martial/unarmed) and `group:<slug>:advanced`
    if (weaponGroup) {
        const key = `group:${weaponGroup.toLowerCase()}${weaponCategory === 'advanced' ? ':advanced' : ''}`;
        const groupEntry = character.weaponProficiencies?.find(p => p.category === key);
        rank = Math.max(rank, toRank(groupEntry?.proficiency));
    }

    return rank;
}

type AbilityKey = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha';

function weaponHasTrait(weapon: { traits: string[] }, trait: string): boolean {
    const t = trait.toLowerCase();
    return (weapon.traits || []).some(x => {
        const l = String(x).toLowerCase();
        return l === t || l.startsWith(t + '-');
    });
}

// Defined in the leaf module weaponIsRanged.ts (import-cycle break); re-exported so existing importers keep working
export { isRangedWeapon };

type AbilityWeapon = Pick<LoadedWeapon, 'traits' | 'range' | 'stabilized'> & Partial<Pick<LoadedWeapon, 'category' | 'group' | 'effectBuffs' | 'attackBonus'>>;

export function strikeAttackSelectors(weapon: AbilityWeapon, ability: AbilityKey): BonusSelector[] {
    const selectors: BonusSelector[] = ['strike-attack', 'attack'];
    if (isRangedWeapon(weapon)) selectors.push('ranged-attack');
    else if (weapon.category === 'unarmed') selectors.push('unarmed-attack');
    selectors.push(`${ability}-attack`);
    return selectors;
}

export function strikeItemBonus(character: Character, weapon: AbilityWeapon, potency = 0): number {
    if (character.variantRules?.automaticBonusProgression) return getABPBonuses(character.level || 1).potency;
    return Math.max(isBombWeapon(weapon) ? 0 : potency, weapon.attackBonus || 0);
}

// The dice window stacks later ticks against exactly the modifiers counted for this ability.
export function rollModifiers(selector: 'attack' | 'damage' | 'skill-athletics', buffs: Character['buffs'], traits: string[],
    selectors: BonusSelector[], penalty: ConditionPenaltyParts, item = 0) {
    const matching = (buffs ?? []).filter(b => !b.condition && selectors.includes(b.selector) && weaponTraitsMatch(b.weaponTraits, traits));
    const existing: ExistingBonuses = matching.map(b => ({ type: b.type, bonus: b.bonus, selector }));
    if (penalty.status < 0) existing.push({ type: 'status', bonus: penalty.status, selector });
    if (penalty.other < 0) existing.push({ type: 'circumstance', bonus: penalty.other, selector });
    if (item > 0) existing.push({ type: 'item', bonus: item, selector });
    return { bonus: combineSelectedBuffs(matching, item, penalty), existing };
}

/** Keep the ordinary ability on a tie, including when a typed bonus absorbs the difference. */
export function abilityImprovement(current: { total: number }, alternative: { total: number }): number {
    return Math.max(0, alternative.total - current.total);
}

// Proficiency, manual adjustments and the improvised penalty are common to both choices.
export function attackContribution(character: Character, weapon: AbilityWeapon, ability: AbilityKey, penalties: ConditionPenalties, potency?: number) {
    const penalty = getAttackPenaltyParts(penalties, ability);
    const kickback = weapon.traits.includes('kickback') && !weapon.stabilized && getAbilityModifier(character.abilityScores.str) < 2
        && !(character.activeToggles?.includes('snipers-aim') && hasSnipersAim(character));
    const { bonus, existing } = rollModifiers('attack', buffsWithWeaponEffects(character, weapon), weaponFilterTraits(weapon),
        strikeAttackSelectors(weapon, ability), kickback ? { ...penalty, other: Math.min(-2, penalty.other) } : penalty, strikeItemBonus(character, weapon, potency));
    const modifier = getAbilityModifier(character.abilityScores[ability] ?? 10);
    return { modifier, total: modifier + bonus, existing };
}

/**
 * Which ability modifier a Strike with this weapon uses for the attack roll.
 * Ranged weapons use Dex; melee (including thrown melee weapons) use Str; finesse uses the better of the two.
 */
export function getWeaponAttackAbility(
    character: Character,
    weapon: AbilityWeapon,
    abilityOverride?: string,
    penalties?: ConditionPenalties,
    potency?: number,
): AbilityKey {
    if (abilityOverride && abilityOverride !== 'auto') return abilityOverride as AbilityKey;
    if (isRangedWeapon(weapon)) return 'dex';
    if (weaponHasTrait(weapon, 'finesse')) {
        const p = penalties ?? calculateConditionPenalties(getEffectiveConditions(character));
        const str = attackContribution(character, weapon, 'str', p, potency);
        const dex = attackContribution(character, weapon, 'dex', p, potency);
        return abilityImprovement(str, dex) > 0 ? 'dex' : 'str';
    }
    return 'str';
}

/**
 * Thief racket ("you can add your Dexterity modifier to the damage roll instead of your Strength modifier" on a melee
 * Strike with a finesse weapon or finesse unarmed attack): true when it applies and Dex is the better modifier.
 * In that case the damage is not Strength-based, so Enfeebled does not apply to it.
 */
export function usesThiefDexDamage(
    character: Character,
    weapon: AbilityWeapon,
    penalties?: ConditionPenalties,
): boolean {
    if (isRangedWeapon(weapon) || !weaponHasTrait(weapon, 'finesse') || !canUseDexToDamage(character)) return false;
    const p = penalties ?? calculateConditionPenalties(getEffectiveConditions(character));
    return getAbilityModifier(character.abilityScores.dex) + damageModifiers(character, weapon, 'dexterity', p).bonus
        > getAbilityModifier(character.abilityScores.str) + damageModifiers(character, weapon, 'strength', p).bonus;
}

export function damageModifiers(character: Character, weapon: AbilityWeapon, kind: WeaponAbilityDamageKind, penalties: ConditionPenalties) {
    const buffs = withStrikeDamageBuffs(buffsWithWeaponEffects(character, weapon), !isRangedWeapon(weapon), kind);
    return rollModifiers('damage', buffs, weaponFilterTraits(weapon), ['damage'], getWeaponDamagePenaltyParts(penalties, kind));
}

/** Damage follows the ability added to damage, independently of the attack roll (Player Core pp. 442–443). */
export function getWeaponDamagePenaltyParts(penalties: ConditionPenalties, kind: WeaponAbilityDamageKind) {
    if (kind === 'dexterity') return { status: penalties.dexBased, other: 0 };
    return getDamagePenaltyParts(penalties, kind === 'strength' || kind === 'propulsive');
}

/**
 * Flat damage bonus from ability scores for a weapon (before runes/customization):
 * Str for melee and thrown, none for ranged, except propulsive (half Str if positive, full if negative).
 */
export function getWeaponAbilityDamage(
    character: Character,
    weapon: { traits: string[]; range: number | null }
): number {
    return getWeaponAbilityDamageParts(character, weapon).value;
}

/** Which ability the damage of a Strike adds: Strength, the Thief's Dexterity, half Strength on a propulsive weapon, or none (a ranged weapon). */
export type WeaponAbilityDamageKind = 'strength' | 'dexterity' | 'propulsive' | 'none';

/**
 * The ability part of a Strike's damage with the decision that gave it (so the summary's label and the value come from the same place):
 * `getWeaponAbilityDamage` is its value.
 */
export function getWeaponAbilityDamageParts(
    character: Character,
    weapon: AbilityWeapon,
    penalties?: ConditionPenalties,
): { value: number; kind: WeaponAbilityDamageKind } {
    const strMod = getAbilityModifier(character.abilityScores.str);
    // Rogue, Thief racket: Dex instead of Str on a melee Strike with a finesse weapon
    if (usesThiefDexDamage(character, weapon, penalties)) return { value: getAbilityModifier(character.abilityScores.dex), kind: 'dexterity' };
    if (!isRangedWeapon(weapon)) return { value: strMod, kind: 'strength' };
    if (weaponHasTrait(weapon, 'thrown')) return { value: strMod, kind: 'strength' };
    if (weaponHasTrait(weapon, 'propulsive')) {
        return { value: strMod > 0 ? Math.floor(strMod / 2) : strMod, kind: 'propulsive' };
    }
    return { value: 0, kind: 'none' };
}

/** Equipped-weapon data that changes the attack roll: potency rune, manual bonus, attack-ability override. */
export type WeaponAttackSource = { instanceId?: string; runes?: { potencyRune?: number }; customization?: { bonusAttack?: number; attackAbilityOverride?: string } };

/**
 * The attack bonus of a Strike with this weapon, before the Multiple Attack Penalty. THE one place this number is computed:
 * the weapon row on the sheet (WeaponsPanel), the dice window and `calculateWeaponAttack` all use it.
 * Ability + weapon proficiency + (highest of potency rune / the weapon's own item bonus (bombs moderate+) | ABP potency, competing with item attack buffs) + manual bonus,
 * with condition penalties stacked with the buffs by type.
 */
export function getWeaponAttackBonus(character: Character, weapon: LoadedWeapon, equippedWeapon?: WeaponAttackSource): number {
    const abilityOverride = equippedWeapon?.customization?.attackAbilityOverride;
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    const potency = equippedWeapon?.runes?.potencyRune;
    const attackAbility = getWeaponAttackAbility(character, weapon, abilityOverride, penalties, potency);

    // Get proficiency bonus
    const profRank = getWeaponProficiencyRankForWeapon(character, equippedWeapon?.instanceId ? { ...weapon, instanceId: equippedWeapon.instanceId } : weapon);
    const profBonus = getWeaponProficiencyBonus(character, weapon.category, profRank);

    // Add manual attack bonus override from customization
    const manualBonus = equippedWeapon?.customization?.bonusAttack || 0;

    // An improvised weapon of an item (the Torch): -2 item penalty to the attack roll (Player Core, «Improvised Weapons»); Weapon Improviser Dedication (its AdjustModifier suppresses it) and the Magus's Resurgent Maelstrom have none
    const improvisedPenalty = weapon.tags?.includes('improvised') && !ignoresImprovisedPenalty(character) ? -2 : 0;
    return profBonus + manualBonus + improvisedPenalty + attackContribution(character, weapon, attackAbility, penalties, potency).total;
}

/** The sheet's buffs plus the ones the active effects put on this weapon (`LoadedWeapon.effectBuffs`, weaponChoiceEffects.ts): one stacking by type */
export function buffsWithWeaponEffects(character: Pick<Character, 'buffs'>, weapon: Pick<LoadedWeapon, 'effectBuffs'>): Character['buffs'] {
    return weapon.effectBuffs?.length ? [...(character.buffs ?? []), ...weapon.effectBuffs] : character.buffs;
}

/**
 * Calculates the attack bonuses for a specific weapon with MAP (Multiple Attack Penalty)
 * Returns array of 3 numbers: [first attack, second attack, third attack]
 *
 * @param character Character data
 * @param weapon Weapon to calculate attack bonus for
 * @param equippedWeapon Optional equipped weapon data with runes and customization
 * @returns Array of 3 attack bonuses accounting for MAP
 */
export function calculateWeaponAttack(
    character: Character,
    weapon: LoadedWeapon,
    equippedWeapon?: WeaponAttackSource
): [number, number, number] {
    const baseAttackBonus = getWeaponAttackBonus(character, weapon, equippedWeapon);

    // Calculate MAP (Multiple Attack Penalty)
    // Agile weapons: 0, -4, -8 (Agile Grace: 0, -3, -6); other weapons: 0, -5, -10
    const step = getPassiveMapStep(character, weapon.traits);
    const map1 = 0;
    const map2 = -step;
    const map3 = -2 * step;

    return [
        baseAttackBonus + map1,
        baseAttackBonus + map2,
        baseAttackBonus + map3,
    ];
}

/**
 * Does a Strike with this weapon gain the extra dice of striking (the rune, or the automatic bonus progression's Devastating Attacks)?
 * Only a weapon with ONE damage die of its own, as Foundry (weapon document, preparation: `inherentDiceNumber === 1`) and the rune's text: a striking
 * rune increases "the weapon damage dice it deals to two instead of one" (GM Core), Devastating Attacks "deal two damage dice instead of one". A weapon
 * with more own dice (bombs, the Ankylostar, the 4d8 roots of Forest's Heart, whose feat also says "don't gain additional damage from striking runes")
 * does not grow. A damage without dice ("1", "3": the Acid Flask, the blowgun) or an unknown one gains none either: Foundry adds them only when the weapon
 * has a die (`die ? dice : 0`, document.ts:438).
 * The Bestial Mutagen's claw and jaws gain none either, whatever their quality: «Striking runes don't modify the damage caused by these attacks» (the
 * description of every Bestial Mutagen).
 */
export function weaponGainsStrikingDice(weapon: { id?: string; damage?: string; group?: string | null }): boolean {
    if (ignoresStrikingRunes(weapon)) return false;
    const own = /^(\d+)d\d+/.exec(String(weapon.damage ?? ''));
    return !!own && Number(own[1]) === 1;
}

/** The ids of the Bestial Mutagen's claw and jaws Strikes (alchemistPhysicalMutagens.ts) start with this. */
const BESTIAL_MUTAGEN_STRIKE_PREFIX = 'bestial-mutagen-';

/**
 * A Strike whose damage the striking runes do not modify at all, neither with dice nor through a class feature's formula (Runic Optimization): the
 * Bestial Mutagen's claw and jaws («Striking runes don't modify the damage caused by these attacks»).
 */
export function ignoresStrikingRunes(weapon: { id?: string; group?: string | null }): boolean {
    return !!weapon.id?.startsWith(BESTIAL_MUTAGEN_STRIKE_PREFIX);
}

/**
 * An alchemical bomb (weapon group bomb). Player Core / GM Core: «As consumables, bombs can't have runes etched onto them, have talismans attached
 * to them, or benefit from runes granted in other ways (such as from spells or from items that replicate runes from other items)»: whatever rune is
 * stored on the entry (builder mode keeps it), it has no effect, striking included, also for a bomb with one damage die (Alchemist's Fire, Lesser).
 * The automatic bonus progression's Devastating Attacks is not a rune («your weapon and unarmed Strikes deal two damage dice instead of one») and
 * Foundry gives it to any weapon with one die, bombs too: it still applies (see `getStrikingGrade`).
 */
// (defined in baseRunes.ts, next to the other readers of a weapon's runes, so the weapon's name can use it too)
export { isBombWeapon, withoutBombRunes };

/**
 * The GRADE of striking the Strike's weapon has (0-3): the automatic bonus progression's table (GM Core: devastating attacks, two dice from level 4,
 * three from 12, four from 19) or the striking rune. It is what `@weapon.system.runes.striking` means in the rules (Runic Optimization): it does not
 * depend on whether the weapon's own dice let it add dice (`getStrikingDice`).
 */
export function getStrikingGrade(character: Character, strikingRune?: string, weapon?: { id?: string; group?: string | null }): number {
    if (weapon && ignoresStrikingRunes(weapon)) return 0;
    if (character.variantRules?.automaticBonusProgression) return getABPBonuses(character.level || 1).striking;
    // A bomb has no runes: the stored one does nothing
    return weapon && isBombWeapon(weapon) ? 0 : getStrikingDiceBonus(strikingRune);
}

/**
 * THE one place the extra DICE of striking of a Strike are computed (the roll, the summary of the damage, the dice window, the feats that count
 * weapon dice): the grade (`getStrikingGrade`), and nothing for a weapon that does not gain them (`weaponGainsStrikingDice`).
 */
export function getStrikingDice(character: Character, weapon: { id?: string; damage?: string; group?: string | null }, strikingRune?: string): number {
    return weaponGainsStrikingDice(weapon) ? getStrikingGrade(character, strikingRune, weapon) : 0;
}

/**
 * Calculates the damage string for a specific weapon
 * Handles: STR bonus, Propulsive, Thrown, Two-Hand toggle, Striking runes, Customization
 *
 * @param character Character data
 * @param weapon Weapon to calculate damage for
 * @param isTwoHanded Whether two-hand-d* trait is active
 * @param equippedWeapon Optional equipped weapon data with runes and customization
 * @returns Damage string (e.g., "1d8 + 3" or "2d6 + 1")
 */
export function calculateWeaponDamage(
    character: Character,
    weapon: LoadedWeapon,
    isTwoHanded: boolean = false,
    equippedWeapon?: WeaponDamageEquipped
): string {
    const parts = getWeaponDamageParts(character, weapon, isTwoHanded, equippedWeapon);
    if (!parts) return hasNoDirectDamage(weapon.damage) || fireBaseSuppressed(character, weapon, equippedWeapon) ? '' : weapon.damage;
    return minimumFlatDamage(formatWeaponDamageParts(parts));
}

/** The equipped-weapon data the damage reads: the striking rune, the manual bonus and the Magus's improvised flag. */
export type WeaponDamageEquipped = { instanceId?: string; runes?: { strikingRune?: string; propertyRunes?: string[] }; customization?: WeaponCustomization };

/** PC 292, 409. A typed amount on a hit supplies Strike damage even when the bomb
 * has none. Precision can then increase it. Its dice never become weapon dice. */
export function customStrikeBase(damage: string, customization?: WeaponCustomization) {
    if (!hasNoDirectDamage(damage)) return;
    const remaining = splitExtraDamage(customization);
    const die = remaining.dice.findIndex(d => d.damageType !== 'precision');
    if (die >= 0) return { ...remaining.dice.splice(die, 1)[0], remaining };
    const flat = remaining.flat.findIndex(f => f.damageType !== 'precision' && f.value > 0);
    if (flat >= 0) return { ...remaining.flat.splice(flat, 1)[0], remaining };
}

/** "1d8 + 3" / "1d8 - 1" / "1d8": the dice and the fixed bonus as the roll writes them. */
export function formatWeaponDamage(dice: string, fixed: number): string {
    if (fixed > 0) return `${dice} + ${fixed}`;
    if (fixed < 0) return `${dice} - ${Math.abs(fixed)}`;
    return dice;
}

/**
 * The parts of the damage of a Strike, as `calculateWeaponDamage` builds them: THE one place the dice and the fixed bonus are computed. The roll formats
 * them; the summary of the damage on the card (damageBreakdown.ts) reads the numbers from here and lists them one by one.
 */
export interface WeaponDamageParts {
    /** The base is fire underwater. Independent damage types still apply. */
    baseSuppressed?: boolean;
    customBase?: ReturnType<typeof customStrikeBase>;
    /** A numeric weapon base (blowgun) contributes to fixed instead of rolling dice. */
    baseFixed: number;
    /** The weapon's own dice (`1` of `1d8`), before the striking dice */
    ownDice: number;
    /** The die the weapon rolls in this grip, with every step the roll applies (two-hand, jousting, Magus study, Shield Warfare, Everstand Stance, Humble Strikes) */
    die: number;
    /** Extra weapon dice of striking (the rune or the automatic bonus progression; none for a weapon that does not gain them) */
    strikingDice: number;
    /** The grade of the striking rune (or of the progression), apart from the dice it adds (Runic Optimization) */
    strikingGrade: number;
    /** The dice the roll rolls: own plus striking */
    diceCount: number;
    /** The ability part: Strength, the Thief's Dexterity, half Strength on a propulsive weapon, none on other ranged weapons */
    ability: number;
    abilityKind: WeaponAbilityDamageKind;
    /** Weapon Specialization / Greater Weapon Specialization */
    specialization: number;
    /** Barbarian Rage (halved for agile) */
    rage: number;
    /** The class features' flat damage, listed one by one (Precise Strike, Arcane Cascade...) and as the roll stacks it (`sumStrikeFlat`) */
    classFeatures: ClassFeatureStrikeFlat[];
    /** What the class features add to the Strike's OWN total: the flat of the Strike's type (and precision), after the stacking rules; the other types are in `typedOther` */
    classFeaturesTotal: number;
    /** Flat damage of other damage types (class features and the Rage of an instinct whose type is not the weapon's), NOT in `fixed` */
    typedOther: Array<{ damageType: string; value: number }>;
    /** The damage buffs net of the condition penalty (only the worst status penalty counts) */
    buffs: number;
    /** The manual bonus of the weapon's customization */
    custom: number;
    /** The fixed bonus: the sum of the parts above */
    fixed: number;
}

/** Keep the manual adjustment visible on a flat weapon, just as on its card. */
export function formatWeaponDamageParts(parts: WeaponDamageParts): string {
    if (parts.baseSuppressed) return '';
    if (parts.customBase && 'dice' in parts.customBase) return formatWeaponDamage(parts.customBase.dice, parts.fixed);
    if (!parts.die) return formatWeaponDamage(String(parts.fixed - parts.custom), parts.custom);
    return formatWeaponDamage(`${parts.diceCount}d${parts.die}`, parts.fixed);
}

export function fireBaseSuppressed(character: Character, weapon: LoadedWeapon, equipped?: WeaponDamageEquipped) {
    return suppressesFire(character, equipped?.runes)
        && (customStrikeBase(weapon.damage, equipped?.customization)?.damageType
            ?? weaponStrikeDamageType(weapon, equipped?.customization?.customDamageType)) === 'fire';
}

/** Null for no direct damage or an unrecognised formula. */
export function getWeaponDamageParts(
    character: Character,
    weapon: LoadedWeapon,
    isTwoHanded: boolean = false,
    equippedWeapon?: WeaponDamageEquipped
): WeaponDamageParts | null {
    // Parse base damage dice
    const damageMatch = weapon.damage.match(/^(\d+)d(\d+)$/);
    const customBase = customStrikeBase(weapon.damage, equippedWeapon?.customization);
    if (!customBase && !damageMatch && (!/^\d+$/.test(weapon.damage) || hasNoDirectDamage(weapon.damage))) return null;

    const baseFixed = customBase ? ('value' in customBase ? customBase.value : 0) : damageMatch ? 0 : Number(weapon.damage);
    const dieSize = damageMatch ? Number(damageMatch[2]) : 0;

    // Handle Two-Hand trait (e.g., two-hand-d8: changes damage die to d8)
    let actualDieSize = dieSize;
    // The one increase the die can get (weaponDie.ts) may be in the weapon's own die already; a die the grip or a study sets takes that one's place, and has none in it
    let increased = weapon.dieIncreased === true;
    const twoHandTrait = weapon.traits.find(t => t.toLowerCase().startsWith('two-hand-d'));
    if (isTwoHanded && twoHandTrait) {
        const twoHandDieMatch = twoHandTrait.match(/two-hand-d(\d+)/);
        if (twoHandDieMatch) {
            actualDieSize = parseInt(twoHandDieMatch[1]);
            increased = weapon.twoHandDieIncreased === true;
        }
    }
    // Jousting trait: in one hand the weapon rolls the trait's die (the lance is d8 in two hands, d6 in one)
    if (!isTwoHanded && hasJoustingTrait(weapon.traits)) {
        actualDieSize = joustingGripDie(actualDieSize, weapon.traits, isTwoHanded);
        increased = false;
    }
    const studyDie = getMagusStudyDamageDie(character, weapon, actualDieSize, { hands: isTwoHanded ? 2 : 1, improvised: equippedWeapon?.customization?.improvised });
    if (studyDie !== actualDieSize) {
        actualDieSize = studyDie;
        increased = false;
    }

    // One step however many sources ask for it: «You can't increase your weapon damage die size more than once» (Player Core).
    // Shield Warfare (Guardian): shield bash / boss / spikes; Everstand Stance (Fighter): shield boss / spikes while braced behind an equipped shield;
    // Humble Strikes (Exemplar): simple weapons
    const name = weapon.name.trim();
    if (!increased && ((hasShieldWarfare(character) && /^shield (bash|boss|spikes)$/i.test(name))
        || (isEverstandBraced(character) && /^shield (boss|spikes)$/i.test(name))
        || getHumbleStrikesDieSteps(character, weapon) > 0)) actualDieSize = stepDamageDie(actualDieSize, 1);

    // Extra weapon dice of striking (the rune or the automatic bonus progression), only for a weapon with one die of its own
    const strikingBonus = getStrikingDice(character, weapon, equippedWeapon?.runes?.strikingRune);
    // The grade of the rune (or of the progression), apart from the dice it adds: the class features' formulas read the grade (Runic Optimization)
    const strikingGrade = getStrikingGrade(character, equippedWeapon?.runes?.strikingRune, weapon);
    // The extra weapon dice of the loaded ammunition (Magnetic Shot: lotto H6) are dice of the weapon itself, next to the striking ones: counted AFTER the striking rule
    // looked at the weapon (a weapon with more than one die of its own gets no striking dice)
    const ownDice = damageMatch ? Number(damageMatch[1]) + (weapon.ammoExtraDice ?? 0) : 0;
    const diceCount = ownDice + strikingBonus;

    // Ability: Str for melee/thrown, none for ranged, propulsive: half Str if positive, full if negative
    const penalties = calculateConditionPenalties(getEffectiveConditions(character));
    const abilityPart = getWeaponAbilityDamageParts(character, weapon, penalties);

    // Weapon Specialization / Greater Weapon Specialization (expert+ in this weapon)
    // A Strike that grants it (major Bestial Mutagen) has it from expert, and greater (twice) when the character already has it from the class
    const proficiencyRank = getWeaponProficiencyRankForWeapon(character, equippedWeapon?.instanceId ? { ...weapon, instanceId: equippedWeapon.instanceId } : weapon);
    const ownSpecialization = getWeaponSpecializationDamage(character, proficiencyRank);
    const specialization = !weapon.grantsWeaponSpecialization ? ownSpecialization
        : calculateWeaponSpecializationBonus(character.level || 1, proficiencyRank, { spec: 1, greater: null }) * (ownSpecialization > 0 ? 2 : 1);

    // Barbarian Rage: +2 on melee Strikes (halved for agile)
    const rageBonus = getRageStrikeDamage(character, {
        isRanged: isRangedWeapon(weapon),
        isThrown: weaponHasTrait(weapon, 'thrown'),
        isAgile: weaponHasTrait(weapon, 'agile'),
        isAnimalAttack: isAnimalInstinctStrike(weapon.id),
    });

    // Class features with Strike damage rules (Precise Strike, Arcane Cascade, Overdrive...)
    const allFeatures = getClassFeatureStrikeDamage(character, { ...weapon, ...(equippedWeapon?.instanceId ? { instanceId: equippedWeapon.instanceId } : {}), damageDice: countStrikeRuleDice(weapon, strikingBonus), strikingBonus, strikingGrade }).flat;
    if (weapon.traits.includes('kickback')) allFeatures.push({ name: 'Kickback', value: 1, bonusType: 'untyped' });
    // Flat damage of a type OTHER than the Strike's (Arcane Cascade's force, the Rage of a spirit / draconic / elemental instinct) is not in the total: resistances, weaknesses and
    // immunities work per type, so it is a value of its own with its type (`typedOther`: the roll reports it as `typedExtras`). The stacking rules count the whole list first.
    const weaponDamageType = customBase?.damageType ?? weaponStrikeDamageType(weapon, equippedWeapon?.customization?.customDamageType);
    const noFire = suppressesFire(character, equippedWeapon?.runes);
    const classFeatures = noFire ? allFeatures.filter(f => f.damageType !== 'fire') : allFeatures;
    const flatSplit = splitStrikeFlat(classFeatures, weaponDamageType);
    const classFeaturesTotal = flatSplit.same.reduce((n, f) => n + f.value, 0);
    const rageType = rageBonus > 0 ? getRageDamageType(character, weaponDamageType) : weaponDamageType;
    const rage = noFire && rageType === 'fire' ? 0 : rageBonus;
    const typedOther = [...flatSplit.other, ...(rage > 0 && rageType !== weaponDamageType ? [{ damageType: rageType, value: rage }] : [])];
    if (noFire && weaponDamageType === 'fire') {
        return {
            baseSuppressed: true, customBase, baseFixed: 0, ownDice: 0, die: 0, strikingDice: 0, strikingGrade, diceCount: 0,
            ability: 0, abilityKind: 'none', specialization: 0, rage, typedOther, classFeaturesTotal: 0,
            classFeatures: classFeatures.filter(f => !!f.damageType), buffs: 0, custom: 0, fixed: 0,
        };
    }
    const rageInTotal = rageType === weaponDamageType ? rage : 0;

    // Active damage buffs (e.g. Inspire Courage, Heroism-like effects)
    // together with Clumsy or Enfeebled: only the worst status penalty counts
    const buffs = damageModifiers(character, weapon, abilityPart.kind, penalties).bonus;

    // Add manual damage bonus override from customization
    const custom = equippedWeapon?.customization?.bonusDamage || 0;

    return {
        ...(customBase && { customBase }),
        baseFixed, ownDice, die: damageMatch ? actualDieSize : 0, strikingDice: strikingBonus, strikingGrade, diceCount,
        ability: abilityPart.value, abilityKind: abilityPart.kind, specialization, rage,
        classFeatures, classFeaturesTotal, buffs, custom, typedOther,
        fixed: baseFixed + abilityPart.value + specialization + rageInTotal + classFeaturesTotal + buffs + custom,
    };
}

/**
 * Get armor runes from the equipped armor in the equipment array
 * @param character Character data
 * @returns Object with potencyRune and resilientRune values
 */
function getArmorRunesFromEquipment(character: Character): { potencyRune: number; resilientRune: number } {
    // Default values (no runes)
    let potencyRune = 0;
    let resilientRune = 0;

    // Find the equipped armor in the equipment array
    if (character.equippedArmor && character.equipment) {
        const equippedArmorItem = getEquippedArmorEntry(character);

        if (equippedArmorItem?.runes) {
            const runes = equippedArmorItem.runes as { potencyRune?: number; resilientRune?: number };
            potencyRune = runes.potencyRune || 0;
            resilientRune = runes.resilientRune || 0;
        }
    }

    return { potencyRune, resilientRune };
}

/** Also used when comparing a situational item bonus with the one already in a save. */
export function getSaveItemBonus(character: Character): number {
    if (character.variantRules?.automaticBonusProgression) return getABPBonuses(character.level).resilient;
    // Vapor Form / Body of Air suppress the armor's rune.
    return isArmorSuppressedByForm(character) ? 0 : getArmorRunesFromEquipment(character).resilientRune;
}

/**
 * Calculate Saving Throw modifier
 * @param character Character data
 * @param saveType 'fortitude' | 'reflex' | 'will'
 * @returns Saving throw modifier
 */
export function calculateSavingThrow(
    character: Character,
    saveType: 'fortitude' | 'reflex' | 'will',
    options?: BeforeCircumstanceAndStatus
): number {
    const proficiency = character.saves?.[saveType] || 'untrained';
    const profBonus = calculateProficiencyBonusWithVariant(
        character.level || 1,
        proficiency === 'untrained' ? ProficiencyRank.Untrained :
            proficiency === 'trained' ? ProficiencyRank.Trained :
                proficiency === 'expert' ? ProficiencyRank.Expert :
                    proficiency === 'master' ? ProficiencyRank.Master :
                        ProficiencyRank.Legendary,
        character.variantRules?.proficiencyWithoutLevel
    );

    let abilityMod = 0;
    if (saveType === 'fortitude') {
        abilityMod = getAbilityModifier(character.abilityScores.con || 10);
    } else if (saveType === 'reflex') {
        abilityMod = armorReflex(character).dex;
    } else if (saveType === 'will') {
        abilityMod = getAbilityModifier(character.abilityScores.wis || 10);
    }

    const itemBonus = getSaveItemBonus(character);

    const saveAbility = saveType === 'fortitude' ? 'con' : saveType === 'reflex' ? 'dex' : 'wis';
    const condPenalty = getSavePenaltyParts(saveAbility, calculateConditionPenalties(getEffectiveConditions(character)));

    // Save buffs (Heroism, Bless-like effects...); the resilient rune competes with item buffs (highest item bonus only),
    // and the condition penalty (Frightened, Fatigued...) stacks with buff penalties by type (status never adds up)
    const pool = modifierPool(character.buffs, condPenalty, options);
    const buffBonus = combineItemBonus(itemBonus, pool.buffs, saveType, undefined, pool.penalty);

    return profBonus + abilityMod + buffBonus;
}

/**
 * Extract damage formula from FoundryVTT-style description with @Damage tags
 * @param description The HTML description containing @Damage[...] tags
 * @returns Array of damage formulas or null if not found
 */
export function extractDamageFromDescription(description: string): string[] | null {
    // Match @Damage[...] tags
    // (the closing bracket is found by depth: "@Damage[(1[splash])[cold]]" holds nested brackets)
    const contents: string[] = [];
    const tagStart = /@Damage\[/g;
    for (let m = tagStart.exec(description); m; m = tagStart.exec(description)) {
        let depth = 1;
        let i = m.index + m[0].length;
        const from = i;
        let stopped = false;
        for (; i < description.length && depth > 0; i++) {
            const ch = description[i];
            if (ch === '[') depth++;
            else if (ch === ']') depth--;
            // A missing "]" must not swallow the rest of the description: stop at the next annotation ("@Damage[", "@UUID["…) or HTML tag
            else if (ch === '<' || (ch === '@' && /^@[A-Za-z]+\[/.test(description.slice(i, i + 24)))) { stopped = true; break; }
        }
        if (stopped) {
            // Old behaviour for the broken tag: up to its first "]", if there is one before the stop
            const firstClose = description.indexOf(']', from);
            if (firstClose > from && firstClose < i) contents.push(description.slice(from, firstClose));
            tagStart.lastIndex = i;
        } else {
            if (depth === 0 && i - 1 > from) contents.push(description.slice(from, i - 1));
            tagStart.lastIndex = Math.max(i, tagStart.lastIndex);
        }
    }

    if (contents.length === 0) return null;

    // Extract damage formulas from matches
    const damageFormulas: string[] = [];

    for (const damageContent of contents) {

        // First, remove any trailing options like |options:area-damage
        const withoutOptions = damageContent.split('|')[0];

        // Split by comma for multiple damage types (e.g., "2d4[slashing],2d4[piercing]")
        // But handle the case where comma is inside brackets
        const damageParts: string[] = [];
        let currentPart = '';
        let bracketDepth = 0;

        for (let i = 0; i < withoutOptions.length; i++) {
            const char = withoutOptions[i];

            // Parentheses count too: ternary(gte(@actor.level,20),17,13) and max(12,@actor.level) hold commas
            if (char === '[' || char === '(') {
                bracketDepth++;
                currentPart += char;
            } else if (char === ']' || char === ')') {
                bracketDepth--;
                currentPart += char;
            } else if (char === ',' && bracketDepth === 0) {
                // Comma at top level = separator
                if (currentPart.trim()) {
                    damageParts.push(currentPart.trim());
                }
                currentPart = '';
            } else {
                currentPart += char;
            }
        }

        // Add the last part
        if (currentPart.trim()) {
            damageParts.push(currentPart.trim());
        }

        // Clean each part: remove damage type brackets
        for (const part of damageParts) {
            let cleaned = part;
            // Remove the damage type / trait groups in brackets (innermost first, "(1[splash])[cold]" -> "(1)")
            for (let guard = 0; guard < 8 && /\[[^[\]]*\]/.test(cleaned); guard++) cleaned = cleaned.replace(/\[[^[\]]*\]/g, '');
            cleaned = cleaned.replace(/\[.*$/, '').trim(); // unbalanced leftovers: drop from the bracket on
            // A bare number in parentheses ("(1)") is just the number
            cleaned = cleaned.replace(/^\(\s*(-?\d+(?:\.\d+)?)\s*\)$/, '$1');

            if (cleaned && !damageFormulas.includes(cleaned)) {
                damageFormulas.push(cleaned);
            }
        }
    }

    return damageFormulas.length > 0 ? damageFormulas : null;
}

/**
 * Simplify a FoundryVTT formula by replacing actor references with actual values
 * @param formula The formula (e.g., "(floor((@actor.level -1)/2)+1)d4")
 * @param character The character data
 * @returns Simplified formula (e.g., "3d4")
 */
export function simplifyFoundryFormula(formula: string, character: Character): string {
    const level = character.level || 1;

    let result = formula;

    // Handle floor expressions with addition/subtraction: floor((@actor.level - 1)/2) + 2
    // Pattern 1: (floor((@actor.level X Y)/Z) ± W) - handles parenthesized expressions
    // Pattern 2: floor((@actor.level X Y)/Z) ± W - handles non-parenthesized expressions
    // Both patterns capture: floor((@actor.level ± num1) / div) ± num2

    // First handle the parenthesized version: (floor((@actor.level X Y)/Z) ± W)
    // A dice count can never be negative: "(-3)d6" is 0 dice. The last two replace-callback arguments are offset and string.
    const emit = (value: number, args: unknown[], matchLength: number): string => {
        const whole = args[args.length - 1] as string;
        const offset = args[args.length - 2] as number;
        return value < 0 && /^d\d/.test(whole.slice(offset + matchLength)) ? '0' : String(value);
    };

    const floorWithMathParensRegex = /\(\s*floor\s*\(\s*\(\s*@actor\.level\s*([-+])\s*(\d+)\s*\)\s*\/\s*(\d+)\s*\)\s*([-+])\s*(\d+)\s*\)/gi;
    result = result.replace(floorWithMathParensRegex, (...args) => {
        const [match, op1, num1, divisor, op2, num2] = args as string[];
        const n1 = parseInt(num1, 10);
        const div = parseInt(divisor, 10);
        const n2 = parseInt(num2, 10);

        // Calculate floor((level ± num1) / divisor) ± num2
        const innerLevel = op1 === '-' ? level - n1 : level + n1;
        const floorResult = Math.floor(innerLevel / div);
        const finalResult = op2 === '+' ? floorResult + n2 : floorResult - n2;

        return emit(finalResult, args, match.length);
    });

    // Then handle the non-parenthesized version: floor((@actor.level X Y)/Z) ± W
    const floorMathNoParensRegex = /floor\s*\(\s*\(\s*@actor\.level\s*([-+])\s*(\d+)\s*\)\s*\/\s*(\d+)\s*\)\s*([-+])\s*(\d+)/gi;
    result = result.replace(floorMathNoParensRegex, (...args) => {
        const [match, op1, num1, divisor, op2, num2] = args as string[];
        const n1 = parseInt(num1, 10);
        const div = parseInt(divisor, 10);
        const n2 = parseInt(num2, 10);

        // Calculate floor((level ± num1) / divisor) ± num2
        const innerLevel = op1 === '-' ? level - n1 : level + n1;
        const floorResult = Math.floor(innerLevel / div);
        const finalResult = op2 === '+' ? floorResult + n2 : floorResult - n2;

        return emit(finalResult, args, match.length);
    });

    // Handle simple floor expressions like: floor((@actor.level - 1)/2)
    result = result.replace(/floor\s*\(\s*\(\s*@actor\.level\s*([-+])\s*(\d+)\s*\)\s*\/\s*(\d+)\s*\)/gi, (...args) => {
        const [match, op, num, divisor] = args as string[];
        const n = parseInt(num, 10);
        const div = parseInt(divisor, 10);
        const levelValue = op === '-' ? level - n : level + n;
        return emit(Math.floor(levelValue / div), args, match.length);
    });

    // Replace @actor.level
    result = result.replace(/@actor\.level/gi, String(level));

    // Replace ability modifiers
    // (both "@actor.abilities.str.mod" and "@actor.system.abilities.str.mod" spellings occur in the data)
    result = result.replace(/@actor\.(?:system\.)?abilities\.(str|dex|con|int|wis|cha)\.mod/gi, (match) => {
        const ability = match.split('.').slice(-2)[0];
        const score = character.abilityScores[ability.toLowerCase() as keyof typeof character.abilityScores] || 10;
        return String(getAbilityModifier(score));
    });

    // Evaluate leftover ceil/floor/round over plain arithmetic, e.g. "(ceil(10/2))d4" -> "5d4", and the plain
    // parenthesized arithmetic around them, e.g. "(floor((14-12)/2)+3)" -> "(floor(2/2)+3)" -> "(1+3)" -> "4" (innermost first)
    const evalArithmetic = (expr: string): number | null => {
        if (!/^[\d\s+\-*/.]+$/.test(expr)) return null;
        // Removing the parentheses of a negative leaves "5--1" / "5+-1" ("--" is a SyntaxError in JS): normalize the signs
        let signed = expr;
        for (let guard = 0; guard < 8 && /[-+]\s*[-+]/.test(signed); guard++) {
            signed = signed.replace(/-\s*-/g, '+').replace(/\+\s*-/g, '-').replace(/-\s*\+/g, '-').replace(/\+\s*\+/g, '+');
        }
        try {
            const value = Function(`"use strict"; return (${signed});`)() as number;
            return Number.isFinite(value) ? value : null;
        } catch {
            return null;
        }
    };
    const NUM = String.raw`-?\d+(?:\.\d+)?`;
    const ternaryRegex = new RegExp(String.raw`ternary\(\s*(gte|gt|lte|lt|eq)\(\s*(${NUM})\s*,\s*(${NUM})\s*\)\s*,\s*(${NUM})\s*,\s*(${NUM})\s*\)`, 'gi');
    // (each side may be plain arithmetic, e.g. "max(8,0-4)" or "max(2,-4*2+2)": no parentheses or calls inside)
    const minMaxRegex = /\b(max|min)\s*\(\s*([\d\s+\-*/.]+?)\s*,\s*([\d\s+\-*/.]+?)\s*\)/gi;
    // Passes resolve the innermost call first, so nested ternary/max/floor take one pass per nesting level
    for (let pass = 0; pass < 12; pass++) {
        const before = result;
        // ternary(gte(18,20),17,13) once its arguments are plain numbers: "(ternary(...))d6" -> "(13)d6"; a nested ternary
        // in a branch resolves on a later pass
        result = result.replace(ternaryRegex, (...args) => {
            const [match, op, a, b, ifTrue, ifFalse] = args as string[];
            const x = Number(a);
            const y = Number(b);
            const holds = { gte: x >= y, gt: x > y, lte: x <= y, lt: x < y, eq: x === y }[op.toLowerCase() as 'gte'];
            return emit(Number(holds ? ifTrue : ifFalse), args, match.length);
        });
        // max(3,5) / min(1,-1) over plain numbers (a negative side is fine)
        result = result.replace(minMaxRegex, (...args) => {
            const [match, fn, a, b] = args as string[];
            const x = evalArithmetic(a);
            const y = evalArithmetic(b);
            if (x === null || y === null) return match;
            const value = fn.toLowerCase() === 'max' ? Math.max(x, y) : Math.min(x, y);
            return emit(value, args, match.length);
        });
        // "max(1,(0))" / "2*(2)": parentheses around a bare number, as a function argument or as a factor (not "floor(5)", not "(5)d4")
        result = result.replace(/([,(*/+-]\s*)\(\s*(-?\d+(?:\.\d+)?)\s*\)(?!\s*d\d)/g, '$1$2');
        result = result.replace(/\b(ceil|floor|round)\(\s*([\d\s+\-*/.]+?)\s*\)/gi, (...args) => {
            const [match, fn, expr] = args as string[];
            const value = evalArithmetic(expr);
            if (value === null) return match;
            const f = fn.toLowerCase();
            return emit(f === 'ceil' ? Math.ceil(value) : f === 'floor' ? Math.floor(value) : Math.round(value), args, match.length);
        });
        // Intermediate values keep their decimals ((13/2)+(13/2) is 13, not 12): rounding happens once, below
        // (a leading minus is allowed: "(-4+5)d6", the intermediate of "(@actor.level-12+5)d6" at level 8)
        result = result.replace(/\(\s*(-?\s*\d+(?:\.\d+)?\s*[-+*/][\d\s+\-*/.]*)\)/g, (...args) => {
            const [match, expr] = args as string[];
            const value = evalArithmetic(expr);
            return value === null ? match : emit(value, args, match.length);
        });
        // A product / quotient of two plain numbers left outside a fully numeric parenthesis: "5d6+5*4" -> "5d6+20", "5*4" -> "20" (B326).
        // Not after a "d" ("1d6*2" is dice times a number) and not before one ("2*3d6" is 2 times 3 dice); decimals are kept
        result = result.replace(/(?<![\d.d])(\d+(?:\.\d+)?)\s*([*/])\s*(\d+(?:\.\d+)?)(?![\d.]|\s*d\d)/g, (match, a: string, op: string, b: string) => {
            const y = Number(b);
            if (op === '/' && y === 0) return match;
            return String(op === '*' ? Number(a) * y : Number(a) / y);
        });
        if (result === before) break;
    }
    // What is left with decimals is a division that did not come out even (odd level / 2): PF2e rounds down
    result = result.replace(/-?\d+\.\d+/g, m => String(Math.floor(Number(m))));
    // Strip parentheses wrapping a bare number: "(5)d4" -> "5d4" (a negative dice count is 0 dice)
    result = result.replace(/\(\s*(-?\d+)\s*\)(?=d\d)/g, (_, n: string) => (Number(n) < 0 ? '0' : n));
    // A sign in front of a negative value: "2d6+-4" -> "2d6-4", "2d6--4" -> "2d6+4"
    result = result.replace(/\+\s*-\s*(?=\d)/g, '-').replace(/-\s*-\s*(?=\d)/g, '+');

    // Clean up whitespace but keep necessary spacing for readability
    result = result.replace(/\s+/g, ' ').trim();

    return result;
}

