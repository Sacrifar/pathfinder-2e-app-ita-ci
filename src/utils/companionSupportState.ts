/**
 * Which companions are using the Support action (Player Core p. 206): saved on the character, one entry per companion card, shared by all the
 * character's Strikes. The benefit lasts «until the start of your next turn», so the turn start and the end of the encounter switch it off
 * (turnEffects.ts). A leaf module: the turn effects import it without the companion statistics.
 */
import type { Character } from '../types/character';

export function isCompanionSupporting(character: Character, petId: string): boolean {
    return !!character.companionSupport?.includes(petId);
}

export function setCompanionSupport(character: Character, petId: string, on: boolean): Character {
    const current = character.companionSupport ?? [];
    if (on === current.includes(petId)) return character;
    return { ...character, companionSupport: on ? [...current, petId] : current.filter(id => id !== petId) };
}

/** Every Support ends; the same object when none was on */
export function endCompanionSupport(character: Character): Character {
    return character.companionSupport?.length ? { ...character, companionSupport: [] } : character;
}
