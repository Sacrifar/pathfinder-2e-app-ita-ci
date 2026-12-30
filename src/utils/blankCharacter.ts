import type { Character } from '../types/character';

/** A new character is blank until an ancestry, class or background has been chosen (the name is irrelevant). */
export function isBlankCharacter(c: Pick<Character, 'ancestryId' | 'classId' | 'backgroundId'>): boolean {
    return !c.ancestryId && !c.classId && !c.backgroundId;
}
