/**
 * Aristocratic Arms (Chelaxian Scion archetype, 4th level): «You have familiarity with either one martial weapon of your choice; two simple or martial weapons of
 * your choice from your house's preferred weapons list; or one advanced weapon of your choice from your house's preferred weapons list... If you're at least an
 * expert in one of the selected weapons, you get the critical specialization effect of that weapon when you get a critical hit with it.»
 *
 * The Foundry rules (one `CriticalSpecialization` per house) cover the whole list of the house; the feat only gives the effect to the weapons the player SELECTED.
 * The picks and their validity (aristocraticArmsPicks.ts, without the sheet's rule engine) are two designated inventory objects (`arms1`, `arms2`, by instanceId,
 * designatedItems.ts); what the feat gives belongs to their weapon TYPE. The effect needs the expert rank (`rank >= 2`) in that weapon. The familiarity (the weapon counts as simple / martial for proficiency) is not
 * modelled here: weaponFamiliarity.ts does it and the proficiency rank the sheet computes decides.
 *
 * This module is the layer that reads the sheet: the house comes from the sheet's roll option `chelaxian-noble-house:<house>` (the Chelaxian Scion heritage /
 * dedication choice); the list of the house is the `definition` of the feat's own `MartialProficiency` rule for it. Without a house only the first kind of pick exists.
 */
import type { Character, CharacterFeat } from '../types/character';
import { getFeatById } from '../data/pf2e-loader';
import { buildSheetFacts, evaluateSheetPredicate, type SheetFacts } from './activeRules';
import type { PredicateWeapon } from './weaponPredicateFilter';
import { getEffectiveFeats } from './featSlotUsage';
import { ARISTOCRATIC_ARMS_SLUG, aristocraticArmsOptionsFor, designatedAristocraticArmsFor, designatedAristocraticTypesFor, houseListFromRules, weaponTypeOf } from './aristocraticArmsPicks';

export { ARISTOCRATIC_ARMS_SLUG, ARMS_FLAGS } from './aristocraticArmsPicks';

const houseList = (facts: SheetFacts): unknown[] | undefined => houseListFromRules(atom => evaluateSheetPredicate(atom, facts) === 'pass');

/** The list of the character's house as a predicate on the weapon (`item:trait:disarm`, `item:group:sword`...), or undefined without a house */
export function houseListPredicate(character: Character): unknown[] | undefined {
    return houseList(buildSheetFacts(character));
}

/** The instanceIds the pick `slot` (0 = first, 1 = second) can take, given the first pick already made */
export function aristocraticArmsOptions(character: Character, slot: 0 | 1, firstPick?: string): string[] {
    return aristocraticArmsOptionsFor(character, houseListPredicate(character), slot, firstPick);
}

/**
 * The inventory objects the feat entry designates, as the rules allow them: the first pick (when the object exists and is a valid first pick), and the second only
 * when it pairs with the first. A pick whose object is gone gives nothing (and stays saved).
 */
export function designatedAristocraticArms(character: Character, entry: Pick<CharacterFeat, 'choiceMap' | 'choices' | 'designatedWeapons'>): string[] {
    return designatedAristocraticArmsFor(character, houseListPredicate(character), entry);
}

/** Does Aristocratic Arms give the critical specialization effect to this Strike? A weapon of a selected type and at least an expert in it */
export function aristocraticArmsGrants(character: Character, weapon: PredicateWeapon): boolean {
    const feat = getFeatById(ARISTOCRATIC_ARMS_SLUG);
    if (!feat) return false;
    const level = character.level || 1;
    for (const entry of getEffectiveFeats(character)) {
        if (entry.level > level || getFeatById(entry.featId)?.id !== ARISTOCRATIC_ARMS_SLUG) continue;
        if ((weapon.proficiencyRank ?? 0) >= 2 && designatedAristocraticTypesFor(character, houseListPredicate(character), entry).includes(weaponTypeOf(weapon))) return true;
    }
    return false;
}
