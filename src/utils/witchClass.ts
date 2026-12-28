import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';

/** True for a Witch. `classId` holds the Foundry id, never the slug 'witch'. */
export function isWitchClass(character: Pick<Character, 'classId'>): boolean {
    return !!character.classId && character.classId === getClassIdByName('Witch');
}
