import type { Character } from '../types';
import { applySubfeaturesProficiencies } from './featProficiencies';
import { mergeArmorProficiencies, mergeSavesAndPerception, mergeWeaponProficiencies, secondClassDCEntries, withSecondClass } from './secondClassStats';
import { recalculateAbilityScores, recalculateSkills, type SkillBaselines } from './recalcAbilitiesSkills';
import { recalculateClassDC, recalculateSpellcastingProficiency, recalculateSavesAndPerception, initializeArmorProficiency, initializeWeaponProficiency } from './recalcDefenses';
import { applyCustomAbilityModifiers, applyCustomProficiencies } from './customEffects';
import { applyExtraAbilityIncreases } from './customSlots';

/** Shared by the sheet and the prerequisite view. Never rebuild grants or enter the full recalculation here. */
export function recalculateProficiencies(character: Character, skillBaselines?: SkillBaselines): Character {
    let updated = applyCustomAbilityModifiers(applyExtraAbilityIncreases(recalculateAbilityScores(character))); // Custom slots: manual modifier increases; Custom Pack: Ability Modifier effects
    updated = recalculateSkills(updated, { baselines: skillBaselines });
    // Dual Class (GMG p. 192): saves, Perception, armor and weapons also from the second class, the higher rank of each (secondClassStats)
    updated = withSecondClass(updated, recalculateSavesAndPerception, mergeSavesAndPerception); // Recalculate saves and perception from feats and class
    updated = withSecondClass(updated, initializeArmorProficiency, mergeArmorProficiencies); // Initialize base class armor proficiencies
    updated = withSecondClass(updated, initializeWeaponProficiency, mergeWeaponProficiencies); // Initialize base class weapon proficiencies
    updated = recalculateClassDC(updated); // Class DC rank + key attribute from the class progression
    updated = recalculateSpellcastingProficiency(updated, true); // Spell attack/DC rank from the class progression (B417: a Monk without qi spells starts from the neutral base)
    // Archetype class DCs are rebuilt from the feats below (never accumulate stale ranks); the second class's own class DC (Dual Class)
    // is a class DC of its own, with its key attribute, not a higher rank of the first class's
    updated.classDCs = secondClassDCEntries(updated, recalculateClassDC);
    updated = applySubfeaturesProficiencies(updated); // Apply feat proficiencies (armor, weapons, class DC)
    updated = applyCustomProficiencies(updated); // Custom Pack: Set Proficiency / trained skill effects
    return updated;
}
