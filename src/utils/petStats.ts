/**
 * Pet Statistics Calculator
 * Automatically calculates stats for familiars, animal companions, and eidolons
 * based on master's stats and pet level
 */

import { getEidolonFeatEffects } from './eidolonFeats';
import { getEidolonSkills } from './eidolonSkills';
import { getDedicationEidolon, hasExpertCombatEidolon, hasInitialEidolonAbility } from './summonerDedication';
import { getWeaponSpecializationDamage } from './weaponSpecialization';
import { Pet, PetAbility, FamiliarData, AnimalCompanionData, EidolonData, Character, type AbilityName } from '../types/character';
import {
    computeEidolonCombat,
    getEidolonAbilities,
    getEidolonAttributes,
    getEidolonById,
    type ArchetypeEidolon,
    type EidolonAttributes,
    type PetCombat,
} from '../data/pets';
import { getAC } from './sheetStats';
import { calculateSavingThrow, getAbilityModifier } from './pf2e-math';
import { calculateConditionPenalties } from './conditionModifiers';
import { getSpellSources } from './spellSources';
import { hasAlchemicalFamiliar } from './alchemicalFamiliar';
import { calculateCompanionStats } from './companionStats';
import { getDruidFamiliarAbilityBonus } from './druidGaps';
import { followCompanionMaxHp } from './companionHp';
import { getFamiliarAbilityLimit } from './runesmithFamiliar';
import { computeFamiliarEffects, familiarSkillLevel } from './familiarEffects';

// ============ Pet narrowing ============

// Pet.data is a union; these narrow it by pet.type
export type FamiliarPet = Pet & { type: 'familiar'; data: FamiliarData };
export type AnimalCompanionPet = Pet & { type: 'animal-companion'; data: AnimalCompanionData };
export type EidolonPet = Pet & { type: 'eidolon'; data: EidolonData };

export function isFamiliarPet(pet: Pet): pet is FamiliarPet {
    return pet.type === 'familiar';
}

export function isAnimalCompanionPet(pet: Pet): pet is AnimalCompanionPet {
    return pet.type === 'animal-companion';
}

export function isEidolonPet(pet: Pet): pet is EidolonPet {
    return pet.type === 'eidolon';
}

// ============ Familiar Calculations ============

/**
 * Calculate familiar statistics
 * Familiars derive most stats from their master
 */
export function calculateFamiliarStats(
    familiar: FamiliarPet,
    master: Character
): Partial<FamiliarData> & {
    hp: number; ac: number; saves: { fortitude: number; reflex: number; will: number }; perception: number; stealth: number;
    acrobatics: number; otherSkills: number; hitPoints: { current: number; max: number };
} {
    const masterLevel = master.level || 1;

    // Familiar HP = 5 × master level (+2 per level with Tough, chosen or always on)
    const hp = 5 * masterLevel + computeFamiliarEffects(familiar.data, master).hpBonus;

    // AC and saves (Player Core p. 259): the owner's numbers, as the sheet computes them, before circumstance and status bonuses or penalties
    const before = { beforeCircumstanceAndStatus: true };
    const ac = getAC(master, calculateConditionPenalties([]), before);
    const saves = {
        fortitude: calculateSavingThrow(master, 'fortitude', before),
        reflex: calculateSavingThrow(master, 'reflex', before),
        will: calculateSavingThrow(master, 'will', before),
    };

    // Perception and Stealth (and Acrobatics): 3 + level, or the spellcasting attribute modifier + level if higher
    const perception = getFamiliarKeyModifier(master);
    const stealth = perception;

    // Count available abilities
    const baseAbilities = getFamiliarAbilityLimit(master);
    const additionalAbilities = countFamiliarFeats(master);
    const totalAbilities = baseAbilities + additionalAbilities;

    return {
        hp,
        ac,
        saves,
        perception,
        stealth,
        acrobatics: perception,
        // «just your level as its modifier for other skill checks» (Player Core p. 259)
        otherSkills: familiarSkillLevel(master),
        hitPoints: { current: followCompanionMaxHp(familiar.data.hitPoints, hp), max: hp },
        masterAbilitiesCount: totalAbilities,
        familiarAbilitiesCount: familiar.data.selectedAbilities?.length ?? 0,
    };
}

/** The familiar with `change` HP added or taken, between 0 and its maximum; the maximum is saved with them so full HP follow it */
export function changeFamiliarHp(familiar: FamiliarPet, master: Character, change: number): FamiliarPet {
    const { current, max } = calculateFamiliarStats(familiar, master).hitPoints;
    return { ...familiar, data: { ...familiar.data, hitPoints: { current: Math.max(0, Math.min(max, current + change)), max } } };
}

// ============ Animal Companion & Eidolon Calculations ============

/** Combat statistics of an animal companion or eidolon, derived from the master's level */
export interface PetCombatStats extends PetCombat {
    hitPoints: {
        current: number;
        max: number;
    };
    attributes: Partial<EidolonAttributes>;
    abilities: PetAbility[];  // Companion senses, support benefit, maneuver, specializations; eidolon abilities
    /** Traits the card shows: of the type (unicorn, drake…, or those typed for a Custom Pack companion or eidolon), of the auspice and mascot specializations, of Immortal Ruin */
    addedTraits?: string[];
    /** Animal companions: weaknesses of the card (auspice mount: 5 to unholy or holy) */
    weaknesses?: { type: string; value: number }[];
}

export { calculateCompanionStats };

/** Numeric rank of an expert (getWeaponSpecializationDamage) */
const EXPERT_RANK_VALUE = 4;

/**
 * Statistics of the eidolon of a Summoner Dedication (undefined without it): trained in unarmed attacks and unarmored
 * defense, the summoner's Perception and save ranks. Expert Combat Eidolon: expert unarmed attacks, expert unarmored defense
 * if the summoner is, and weapon specialization (+2 as an expert, never the greater one) if the summoner has it.
 */
export function getArchetypeEidolon(master: Character): ArchetypeEidolon | undefined {
    if (!getDedicationEidolon(master)) return undefined;
    const expert = hasExpertCombatEidolon(master);
    const unarmored = master.armorProficiencies?.find(p => p.category === 'unarmored')?.proficiency;
    return {
        attacks: expert ? 'expert' : 'trained',
        defense: expert && unarmored && unarmored !== 'untrained' && unarmored !== 'trained' ? 'expert' : 'trained',
        perception: master.perception,
        fortitude: master.saves.fortitude,
        reflex: master.saves.reflex,
        will: master.saves.will,
        specializationDamage: expert && getWeaponSpecializationDamage(master, EXPERT_RANK_VALUE) > 0 ? 2 : 0,
        initialAbility: hasInitialEidolonAbility(master),
    };
}

/**
 * Calculate eidolon statistics from its template, ability boosts and the summoner's level
 */
export function calculateEidolonStats(
    eidolon: EidolonPet,
    master: Character
): PetCombatStats | null {
    const eidolonData = eidolon.data;
    const template = getEidolonById(eidolonData.type);
    if (!template) return null;

    // The eidolon's level equals the summoner's
    const eidolonLevel = master.level || eidolonData.level || 1;

    const boosts = eidolonData.abilityBoosts ?? {};
    const options = {
        proficiencyWithoutLevel: master.variantRules?.proficiencyWithoutLevel,
        keyAttribute: eidolonData.keyAttribute,
        transcendenceBoost: eidolonData.transcendenceBoost,
        primaryDamageType: eidolonData.primaryDamageType,
        primaryTrait: eidolonData.primaryTrait,
        secondaryDamageType: eidolonData.secondaryDamageType,
        size: eidolonData.size,
        effects: getEidolonFeatEffects(master, eidolonData, template.id),
        archetype: getArchetypeEidolon(master),
    };
    const attributes = getEidolonAttributes(template, eidolonLevel, boosts, options);

    return {
        ...computeEidolonCombat(template, eidolonLevel, boosts, options),
        ...(template.cardTraits?.length ? { addedTraits: template.cardTraits } : {}),
        attributes,
        // The summoner's skill proficiencies with the eidolon's attributes
        skills: getEidolonSkills(master, attributes),
        // Initial, symbiosis (7) and transcendence (17) abilities up to the eidolon's level; the archetype eidolon
        // only has the initial one, with Initial Eidolon Ability
        abilities: !options.archetype ? getEidolonAbilities(template, eidolonLevel)
            : options.archetype.initialAbility ? getEidolonAbilities(template, 1) : [],
        // The summoner and the eidolon share a single Hit Point pool (Secrets of Magic)
        hitPoints: {
            current: master.hitPoints.current,
            max: master.hitPoints.max,
        },
    };
}

// ============ Helper Functions ============

/**
 * The attribute modifier a familiar may use for Perception, Acrobatics and Stealth instead of 3: Intelligence for the alchemical familiar
 * (Player Core 2), otherwise the owner's spellcasting attribute (the class first, then a dedication; focus spells count too, innate spells don't).
 */
function getFamiliarAttributeModifier(master: Character): number {
    const modifier = (ability: AbilityName) => getAbilityModifier(master.abilityScores?.[ability] ?? 10);
    if (hasAlchemicalFamiliar(master)) return modifier('int');
    const source = getSpellSources(master).find(s => s.kind !== 'innate');
    return source ? modifier(source.keyAbility) : 0;
}

/** Modifier of a familiar's Perception, Acrobatics and Stealth; the level drops with Proficiency Without Level (GM Core) */
export function getFamiliarKeyModifier(master: Character): number {
    return familiarSkillLevel(master) + Math.max(3, getFamiliarAttributeModifier(master));
}

/**
 * Count familiar feats that grant additional abilities
 */
function countFamiliarFeats(character: Character): number {
    // Druid: Leshy Familiar (plant/fungus ability outside the limit) and Leshy Familiar Secrets (+1 per day)
    return getDruidFamiliarAbilityBonus(character);
}
