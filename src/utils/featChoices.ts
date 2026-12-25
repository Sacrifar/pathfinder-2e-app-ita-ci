/**
 * Feat Choices and Dedication Benefits System
 *
 * This module handles:
 * - Parsing feat choices from FoundryVTT JSON structure
 * - Applying skill/weapon/armor proficiencies from archetype dedication feats
 * - Managing conditional skill choices (e.g., "if already trained, gain additional skill")
 * - Processing deity/bloodline/patron choices with associated skills
 *
 * BUILDER MODE CRITICAL REQUIREMENT:
 * ===================================
 * The sidebar functions as BOTH a builder AND character sheet:
 *
 * When user changes level DOWN (e.g., 10 -> 5):
 * - ALL feat choices remain in character.feats[]
 * - ALL selections (deity, bloodline, skill choices) remain in character.feat[x].choices[]
 * - recalculateCharacter() simply doesn't apply effects above current level
 * - User can go back UP to level 10 and all choices are preserved
 *
 * When user changes a choice (e.g., Stealth -> Thievery in Rogue Dedication):
 * - The feat is REPLACED with updated choices in handleSelectFeat()
 * - recalculateCharacter() is called, which:
 *   1. RecalculateSkills() rebuilds ALL skills from scratch (untrained base)
 *   2. Then applies ONLY effects from CURRENT feats in character.feats[]
 *   3. Old choice effects are automatically gone (feat was replaced)
 * - This works because recalculation is FROM SCRATCH, not incremental
 *
 * When user REMOVES a feat (e.g., Rogue Dedication -> Fighter Dedication):
 * - handleRemoveFeat() removes the feat from character.feats[]
 * - recalculateCharacter() is called
 * - Rogue Dedication effects are NOT applied (feat is gone)
 * - All effects from that feat disappear automatically
 *
 * KEY: All recalculation is FROM SCRATCH, not incremental updates!
 * - recalculateSkills() starts with all untrained
 * - Then applies class/background skills
 * - Then applies CURRENT feat effects only
 * - Old feat effects are gone because old feats are gone
 *
 * NEVER remove choices/feats based on level - only recalculate effects!
 * The recalculate functions handle this by only applying active feats.
 */

export * from './featChoiceParsing';
export * from './featChoiceOptions';
export * from './featSkillEffects';
export * from './featProficiencies';
export * from './featPredicates';
