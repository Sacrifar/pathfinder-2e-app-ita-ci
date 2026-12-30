/**
 * Dual Class (Gamemastery Guide p. 192): «add everything from each class except Hit Points and starting skills: initial
 * proficiencies, class features [...]».
 *
 * ONE way to read a class feature for either class: the class's own system runs unchanged on the character as that class sees it.
 * For the first class that is the character; for the active second class it is its view (`secondaryClassModalView`: the second class
 * as the class, with its specialization, its skill choice and its own class DC). Never the view of a view: in a projection the
 * "second" class is the first one, so a projection only answers for its own class.
 */
import type { Character } from '../types/character';
import { getClassNameById } from '../data/classMetadata';
import { isProjection } from './projectionMark';
import { secondaryClassModalView } from './secondaryClassView';

/** The view of the active second class (Dual Class on, a second class different from the first), never of a projection. */
export function activeSecondClassView(character: Partial<Character>): Character | undefined {
    if (isProjection(character)) return undefined;
    return secondaryClassModalView(character as Character);
}

/** The character as each of its classes sees it: the character itself, then the active second class's view. */
export function classViews(character: Character): Character[] {
    const second = activeSecondClassView(character);
    return second ? [character, second] : [character];
}

/**
 * The character as the named class (English name, as `getClassNameById` gives it) sees it: the character when it is its class, the
 * second class's view when it is the active second class, `undefined` otherwise. Pass the result to the class's own functions.
 */
export function classViewOf(character: Character, className: string): Character | undefined {
    return classViews(character).find(view => !!view.classId && getClassNameById(view.classId) === className);
}

/**
 * The character a class's own reader must run on: the named class's view (classViewOf), or the character itself when it has not that
 * class (a class feat taken through an archetype keeps reading the character, as before). For readers of a class's numbers, such as
 * its class DC: in the second class's view `classKeyAbility` and `classDCProficiency` are the second class's own.
 * Inside the projection of another class (the second class's modal view, never viewed again) it falls back to that projection.
 */
export function viewForClass(character: Character, className: string): Character {
    return classViewOf(character, className) ?? character;
}

/**
 * The feat slot of the named class's own class feats: 'class' for the first class, 'secondClass' for the active Dual Class second
 * class, also on the second class's modal view (a projection swaps the classes, not the feats' slots); `undefined` without that class.
 */
export function classFeatSlotOf(character: Character, className: string): 'class' | 'secondClass' | undefined {
    const nameOf = (id?: string) => id ? getClassNameById(id) : undefined;
    if (isProjection(character)) {
        // secondaryClassModalView: classId is the second class, secondaryClassId the first
        if (nameOf(character.classId) === className) return 'secondClass';
        return nameOf(character.secondaryClassId) === className ? 'class' : undefined;
    }
    if (nameOf(character.classId) === className) return 'class';
    return activeSecondClassView(character) && nameOf(character.secondaryClassId) === className ? 'secondClass' : undefined;
}

/** Whether the character has the named class's features: its class or its active second class. */
export function hasClassFeatureOf(character: Character, className: string): boolean {
    return !!classViewOf(character, className);
}
