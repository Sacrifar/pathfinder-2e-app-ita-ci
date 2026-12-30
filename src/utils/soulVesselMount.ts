/**
 * Soul Vessel Mount (War of Immortals): the apocalypse mount consumes the soul it holds. It regains Hit Points equal to twice the rider's level,
 * once; for the next minute it is faster and its unarmed Strikes use mythic proficiency (companionStats.ts reads `soulConsumed`).
 * Only the apocalypse mount has the button: a companion with the mount special ability (hasSoulVesselMount, companionStage.ts).
 */
import type { AnimalCompanionData, Character, Pet } from '../types/character';
import { companionHealingConditions, healCompanion, updateClassCompanion } from './animalCompanion';
import { COMPANION_FIELDS, COMPANION_SOURCES } from './companionIds';
import { calculateCompanionStats } from './companionStats';
import { isAnimalCompanionPet } from './petStats';

/** Hit Points the mount regains when it consumes the soul */
export const soulHealing = (character: Character): number => 2 * (character.level || 1);

const classSourceOf = (pet: Pet) => (pet.data as AnimalCompanionData).classSource;

/** Change a state of the mount (the card of a class companion is saved in the class field, never in `pets[]`) */
function patchMount(character: Character, pet: Pet, patch: Partial<Pick<AnimalCompanionData, 'soulConsumed'>>): Character {
    const source = classSourceOf(pet);
    if (source) return { ...character, ...updateClassCompanion(character, source, patch) };
    return { ...character, pets: (character.pets ?? []).map(p => (p.id === pet.id && isAnimalCompanionPet(p) ? ({ ...p, data: { ...p.data, ...patch } } as Pet) : p)) };
}

/** The mount regains Hit Points, up to its maximum */
export function healMount(character: Character, pet: Pet, amount: number): Character {
    const source = classSourceOf(pet);
    if (source) return { ...character, ...healCompanion(character, source, amount) };
    const saved = character.pets?.find(p => p.id === pet.id);
    if (!saved || !isAnimalCompanionPet(saved)) return character;
    const hitPoints = calculateCompanionStats(saved, character)?.hitPoints ?? saved.data.hitPoints;
    const current = Math.max(0, Math.min(hitPoints.max, hitPoints.current + amount));
    const healed = { ...saved, data: { ...saved.data, hitPoints: { ...saved.data.hitPoints, current, max: hitPoints.max } } };
    return {
        ...character,
        pets: character.pets?.map(p => p === saved ? healed : p),
        ...(amount > 0 && companionHealingConditions(character, saved.id, hitPoints.current, current)),
    };
}

export function consumeSoul(character: Character, pet: Pet): Character {
    return healMount(patchMount(character, pet, { soulConsumed: true }), pet, soulHealing(character));
}

/** The daily preparations take far more than the minute: every saved soul surge ends, hidden companions included, and so does Steal Death */
export function endSoulSurgesOnRest(character: Character): Character {
    const rested: Character = {
        ...character,
        stealDeathUses: undefined,
        pets: character.pets?.map(p => (isAnimalCompanionPet(p) && p.data.soulConsumed ? ({ ...p, data: { ...p.data, soulConsumed: false } } as Pet) : p)),
    };
    for (const source of COMPANION_SOURCES) {
        const field = COMPANION_FIELDS[source];
        const state = character[field];
        if (state?.soulConsumed) rested[field] = { ...state, soulConsumed: false };
    }
    return rested;
}

/** The minute is over: Speed and Strikes go back; the Hit Points stay */
export function endSoulSurge(character: Character, pet: Pet): Character {
    return patchMount(character, pet, { soulConsumed: false });
}
