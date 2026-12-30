/**
 * Dual Class (Gamemastery Guide p. 192): «add everything from each class except Hit Points and starting skills: initial
 * proficiencies, class features [...]. As always, use the highest proficiency granted for a given statistic». And: «Use only the
 * higher Hit Points per level from the two classes».
 *
 * ONE mechanism for every class-driven rank: the single-class step of the recalculation runs again on the second class's view
 * (`secondaryClassModalView`: the character with the second class as its class and its specialization) and the two results are
 * merged keeping the higher rank of each statistic. The view is a projection: on it the wrapper returns the single-class result
 * (in the view `secondaryClassId` is the FIRST class, so without the guard the step would run on the projection of the projection).
 */
import type { Character, Proficiency } from '../types';
import { isProjection } from './projectionMark';
import { secondaryClassModalView } from './secondaryClassView';
import { getClassNameById } from '../data/classMetadata';

const ORDER: readonly Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

/** The higher of two ranks (a missing one counts as untrained). */
export function higherRank(a: Proficiency | undefined, b: Proficiency | undefined): Proficiency {
    const ia = ORDER.indexOf(a ?? 'untrained');
    const ib = ORDER.indexOf(b ?? 'untrained');
    return ib > ia ? (b ?? 'untrained') : (a ?? 'untrained');
}

/**
 * Runs `step` on the character and, with an active second class, also on the second class's view; `merge` keeps the higher rank of
 * each statistic. Without Dual Class (or on a projection) it is exactly `step(character)`.
 */
export function withSecondClass(
    character: Character,
    step: (c: Character) => Character,
    merge: (first: Character, second: Character) => Character,
): Character {
    const first = step(character);
    if (isProjection(character)) return first;
    const view = secondaryClassModalView(character);
    return view ? merge(first, step(view)) : first;
}

/** Category lists (armor, weapons): the first class's entries in their order, each at the higher rank, then the second class's extra ones. */
export function mergeProficiencyLists<T extends { category: string; proficiency: Proficiency }>(first: readonly T[] = [], second: readonly T[] = []): T[] {
    const merged = first.map(entry => {
        const other = second.find(e => e.category === entry.category);
        return other ? { ...entry, proficiency: higherRank(entry.proficiency, other.proficiency) } : { ...entry };
    });
    for (const entry of second) {
        if (!first.some(e => e.category === entry.category)) merged.push({ ...entry });
    }
    return merged;
}

/** Saving throws and Perception: the higher rank of each. */
export function mergeSavesAndPerception(first: Character, second: Character): Character {
    return {
        ...first,
        saves: {
            fortitude: higherRank(first.saves?.fortitude, second.saves?.fortitude),
            reflex: higherRank(first.saves?.reflex, second.saves?.reflex),
            will: higherRank(first.saves?.will, second.saves?.will),
        },
        perception: higherRank(first.perception, second.perception),
    };
}

/** Armor categories and the rank the AC uses (the worn armor's category or unarmored): the higher of each. */
export function mergeArmorProficiencies(first: Character, second: Character): Character {
    return {
        ...first,
        armorProficiencies: mergeProficiencyLists(first.armorProficiencies, second.armorProficiencies),
        armorClass: { ...first.armorClass, proficiency: higherRank(first.armorClass?.proficiency, second.armorClass?.proficiency) },
    };
}

/**
 * The second class's own class DC (its rank and key attribute, from the single-class step on its view): a separate entry of
 * `classDCs` (`dedicated`, as a class's own DC), shown and printed with the class's name next to the first class's DC.
 * None without an active second class or when the second class gives no class DC rank.
 */
export function secondClassDCEntries(character: Character, classDCStep: (c: Character) => Character): NonNullable<Character['classDCs']> {
    if (isProjection(character)) return [];
    const view = secondaryClassModalView(character);
    if (!view) return [];
    const own = classDCStep(view);
    const name = getClassNameById(view.classId);
    if (!name || !own.classKeyAbility || higherRank(own.classDCProficiency, 'untrained') === 'untrained') return [];
    return [{ classType: name, proficiency: own.classDCProficiency!, ability: own.classKeyAbility, dedicated: true }];
}

/**
 * The key attribute of the second class's DC again, once its spellcasting block exists. A class with no key attribute options in the
 * data (the Psychic) takes it from its spellcasting block; on the first recalculation the second class's block is built after the
 * class DC step, and the entry fell back to the first class's key boost (Fighter + Psychic: Strength, Intelligence one recalculation
 * later). Only the attribute is refreshed: the rank may have been raised by feats in between.
 */
export function refreshSecondClassDCAbility(character: Character, classDCStep: (c: Character) => Character): Character {
    const [entry] = secondClassDCEntries(character, classDCStep);
    const index = entry ? (character.classDCs ?? []).findIndex(d => d.dedicated && d.classType === entry.classType) : -1;
    if (index < 0 || character.classDCs![index].ability === entry.ability) return character;
    return { ...character, classDCs: character.classDCs!.map((d, i) => i === index ? { ...d, ability: entry.ability } : d) };
}

/** Weapon categories and groups: the higher rank of each. */
export function mergeWeaponProficiencies(first: Character, second: Character): Character {
    return { ...first, weaponProficiencies: mergeProficiencyLists(first.weaponProficiencies, second.weaponProficiencies) };
}
