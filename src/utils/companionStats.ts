/**
 * Statistics of an animal companion (re-exported by petStats.ts). A module of its own: animalCompanion.ts, used by the class modals and by the
 * feat checks, needs it without the rest of petStats, whose imports of the sheet math would close a cycle.
 */
import type { Character } from '../types/character';
import {
    computeAnimalCompanionCombat,
    getAnimalCompanionAbilities,
    getAnimalCompanionAttributes,
    getAnimalCompanionById,
} from '../data/pets';
import { IMMORTAL_RUIN_TRAITS, getApocalypseMountPerks,getCompanionSpecializationSlots, getCompanionStepFromFeats, hasFerociousCharge, hasSoulVesselMount, isGiganticMegafauna, resolveCompanionSpecializations, resolveCompanionStage } from './companionStage';
import { FEROCIOUS_CHARGE_ABILITY, FEROCIOUS_CHARGE_STRIKE } from './ferociousCharge';
import { mythicProficiencyBonus } from './mythic';
import { followCompanionMaxHp } from './companionHp';
import type { AnimalCompanionPet, PetCombatStats } from './petStats';

// Auspicious Mount: the servitor trait, plus holy for a celestial and unholy for a fiend
const AUSPICE_TRAITS = { celestial: ['celestial', 'holy'], fiend: ['fiend', 'unholy'], monitor: ['monitor'] };
// Auspicious Mount: a celestial mount is weak to unholy, a fiend one to holy (a monitor one to neither)
const AUSPICE_WEAKNESSES: Partial<Record<keyof typeof AUSPICE_TRAITS, { type: string; value: number }[]>> = {
    celestial: [{ type: 'unholy', value: 5 }],
    fiend: [{ type: 'holy', value: 5 }],
};

/**
 * Calculate animal companion statistics from its template, stage and the master's level
 */
export function calculateCompanionStats(
    companion: AnimalCompanionPet,
    master: Character
): PetCombatStats | null {
    const companionData = companion.data;
    const template = getAnimalCompanionById(companionData.companionType);
    if (!template) return null;

    // The companion's level equals the master's (Player Core): derive it so level changes apply
    const companionLevel = master.level || companionData.level || 1;
    // Stage from the master's feats (mature / incredible companion, Mammoth Lord feats for a
    // megafauna companion); the incredible choice is stored
    // Custom "other companion": fixed ranks, never advanced by the companion feats
    const fixedRanks = !!template.fixedRanks;
    let stage = fixedRanks ? 'young' : resolveCompanionStage(master, companionData.stage, companionData);
    // Class card: without the nimble/savage pick it stays mature, and a specialized feat gives its general increases before the pick
    const classCard = !!companionData.classSource;
    if (classCard && stage !== companionData.stage && getCompanionStepFromFeats(master, companionData) === 'incredible') stage = 'mature';
    const specializations = fixedRanks ? [] : resolveCompanionSpecializations(master, companionData.specializations, companionData);
    const apocalypse = getApocalypseMountPerks(master, companionData);
    const proficiencyWithoutLevel = master.variantRules?.proficiencyWithoutLevel;
    const options = {
        proficiencyWithoutLevel,
        nightTerror: apocalypse.nightTerror,
        boostedAttack: apocalypse.apocalypseMount ? companionData.apocalypseAttack : undefined,
        specializations,
        specialized: classCard && getCompanionSpecializationSlots(master, companionData) > 0,
        racerSpeed: companionData.racerSpeed,
        auspiceTrait: companionData.auspiceTrait,
        megafauna: companionData.megafauna,
        trainedAnimal: companionData.trainedAnimal,
        performanceInsteadOfMature: companionData.performanceInsteadOfMature,
        performanceInsteadOfSpecialization: companionData.performanceInsteadOfSpecialization,
        gigantic: isGiganticMegafauna(master, companionData),
        // Soul Vessel Mount, the minute after the soul is consumed: +20 ft status Speed, unarmed Strikes at mythic proficiency
        ...(companionData.soulConsumed && hasSoulVesselMount(master, companionData)
            ? { statusSpeedBonus: 20, strikeProficiencyBonus: mythicProficiencyBonus(companionLevel, proficiencyWithoutLevel) } : {}),
        // Night Terror's two switches on the mount's card
        inDarkness: companionData.inDarkness,
        maneuveringInFlight: companionData.maneuveringInFlight,
    };
    const { maxHP, ...combat } = computeAnimalCompanionCombat(template, companionLevel, stage, companionData.baseSize, options);
    const auspiceTrait = specializations.includes('auspice') ? companionData.auspiceTrait : undefined;
    const traits = [...new Set([
        ...(template.cardTraits ?? []),
        ...(auspiceTrait ? AUSPICE_TRAITS[auspiceTrait] : []),
        // Peerless Mascot: «It gains the beast trait»
        ...(specializations.includes('peerless-mascot') ? ['beast'] : []),
        ...(apocalypse.immortalRuin ? IMMORTAL_RUIN_TRAITS : []),
    ])];
    const weaknesses = auspiceTrait ? AUSPICE_WEAKNESSES[auspiceTrait] : undefined;

    return {
        ...combat,
        ...(traits.length ? { addedTraits: traits } : {}),
        ...(weaknesses ? { weaknesses } : {}),
        attributes: getAnimalCompanionAttributes(template, stage, options),
        abilities: [
            ...getAnimalCompanionAbilities(template, stage, specializations, companionData.trainedAnimal, apocalypse),
            ...(hasFerociousCharge(master) && combat.attacks.some(attack => FEROCIOUS_CHARGE_STRIKE.test(attack.name)) ? [FEROCIOUS_CHARGE_ABILITY] : []),
        ],
        hitPoints: {
            current: followCompanionMaxHp(companionData.hitPoints, maxHP),
            max: maxHP,
        },
    };
}
