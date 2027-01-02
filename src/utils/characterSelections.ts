import type { Character } from '../types';
import { isBackgroundOwnEntry } from './backgroundItemFeats';
import { backgroundDataId, ZODIAC_BOUND_ID } from './backgroundBoostRule';
import { getClasses } from '../data/pf2e-loader';
import { ancestries, backgrounds } from '../data';
import { getEffectiveAncestryBoosts, getForcedBackgroundBoost, sanitizeVoluntaryFlaws } from './ancestryBoosts';
import { getClassNameById, getBaseJunctionForElement, getKineticistElementFromGateId } from '../data/classSpecializations';
import { getGrantedFeatsForSpecialization } from '../data/classGrantedFeats';
import { hasCoveringGrantedFeat, specializationGrantTag } from './specializationGrantedFeats';
import { getOwnedFeatEntries } from './featSlotUsage';
import { planGrantedFeatRemoval } from './grantOwnership';
import { grantClanDagger } from './grantedItems';
import { recalculateCharacter } from './characterRecalculator';
import { clearPreviousClassState, dropClassOwnedFields } from './classChange';
import { getClassKeyAbilityOptions } from './classKeyAbility';
import { mergeNecromancerSelection } from './necromancerThralls';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { findBackgroundClassSkillOverlap, getClassTrainedSkills } from './classTrainedSkills';

// Lives in classTrainedSkills (pure, no import cycle with the recalculator); re-exported for existing callers
export { findBackgroundClassSkillOverlap };

/**
 * Changing ancestry resets the heritage and the saved ancestry boosts
 * (fixed/free slots differ per ancestry, a stale pick would keep boosting the old ancestry's abilities), then recalculates.
 */
export function applyAncestrySelection(character: Character, ancestryId: string): Character {
    if (character.ancestryId === ancestryId) return recalculateCharacter(character);
    return recalculateCharacter({
        ...grantClanDagger(character, ancestryId),
        ancestryId,
        abilityBoosts: { ...character.abilityBoosts, ancestry: [] },
        // A voluntary flaw can't sit on an attribute where the new ancestry already has a flaw
        ...(character.voluntaryFlaws?.length
            ? (() => {
                const kept = sanitizeVoluntaryFlaws(
                    character.voluntaryFlaws,
                    getEffectiveAncestryBoosts(ancestries.find(a => a.id === ancestryId), character.alternateAncestryBoosts).flaws,
                );
                return { voluntaryFlaws: kept.length > 0 ? kept : undefined };
            })()
            : {}),
        heritageId: '', // Reset heritage when ancestry changes
        heritageSkillChoice: undefined,
        heritageGrantPicks: undefined,
        heritageChoices: undefined,
    });
}

/**
 * Sets the background: swaps the background's free feats, clears background boosts, stores the lore/skill
 * choices and the overlap bonus skill (or drops a stale one), then recalculates.
 * Returns null for an unknown background.
 */
export function applyBackgroundSelection(
    character: Character,
    backgroundId: string,
    loreChoice: string | undefined,
    skillChoice: string | undefined,
    bonusSkill?: string
): Character | null {
    const dataId = backgroundDataId(backgroundId);
    // Reconfirming the catalog entry for an old slug is not a change of background.
    if (dataId === ZODIAC_BOUND_ID && backgroundDataId(character.backgroundId) === dataId) return character;
    const newBackground = backgrounds.find(b => b.id === dataId);
    if (!newBackground) return null;

    // Remove the old background's own copies (a copy of the same feat from another source stays); the recalculation adds the
    // new background's ones (ensureBackgroundItemFeats)
    const leaving = (character.feats || []).filter(f => isBackgroundOwnEntry(character.backgroundId, f));
    const currentFeats = leaving.length ? planGrantedFeatRemoval(character, leaving).feats : character.feats;

    // Build updated character with all changes - recalculation will handle skills
    const updatedCharacter: Character = {
        ...character,
        backgroundId,
        // ChoiceSet picks belong to the background (granted feats are rebuilt by the recalculation)
        backgroundChoice: backgroundId === character.backgroundId ? character.backgroundChoice : undefined,
        backgroundChoices: backgroundId === character.backgroundId ? character.backgroundChoices : undefined,
        backgroundLoreChoice: loreChoice,
        backgroundSkillChoice: skillChoice,
        // Clear existing background boosts when changing background
        // (a background with a single possible attribute applies it at once: nothing to choose in the modal)
        abilityBoosts: {
            ...character.abilityBoosts,
            background: getForcedBackgroundBoost(newBackground) ? [getForcedBackgroundBoost(newBackground)!] : [],
        },
        // Update feats
        feats: currentFeats,
        // Update skillIncreases if bonus was selected
        skillIncreases: bonusSkill ? { ...character.skillIncreases, 0: bonusSkill } : character.skillIncreases,
    };

    // Clean up stale bonus skill if no longer valid
    const currentBonusSkill = character.skillIncreases?.[0];
    const classesList = getClasses();
    const classData = character.classId ? classesList.find((c) => c.id === character.classId) : null;

    // Check if there's currently an overlap
    // (class skills of THIS character: the Vindicator does not train Nature, see getClassTrainedSkills)
    const effectiveClassSkills = getClassTrainedSkills(classData, character);
    const hasOverlap = findBackgroundClassSkillOverlap(newBackground.trainedSkills, effectiveClassSkills, undefined) !== null;

    // If no bonus skill provided and there's no overlap, clean up stale bonus
    if (!bonusSkill && currentBonusSkill && !hasOverlap) {
        // Check if the bonus skill is still valid
        const isStillValid = effectiveClassSkills.some(
            (classSkill: string) => classSkill.toLowerCase() === currentBonusSkill.toLowerCase()
        ) && newBackground.trainedSkills?.some(
            (bgSkill: string) => bgSkill.toLowerCase() === currentBonusSkill.toLowerCase()
        );

        if (!isStillValid) {
            // Remove the bonus skill registration - recalculation will handle skill proficiency
            const { 0: _removed, ...remainingSkillIncreases } = character.skillIncreases || {};
            updatedCharacter.skillIncreases = remainingSkillIncreases;
        }
    }


    return recalculateCharacter(updatedCharacter);
}

/** A lower class maximum is not a level to return to. A full, drained
 * character follows the new maximum without banking the old class's HP.
 * Leave wounds and any real higher-level reserve to the normal settlement. */
function finishClassSelection(before: Character, selected: Character): Character {
    const next = recalculateCharacter(initializeSpellcastingForClass(selected));
    const hp = before.hitPoints;
    if (before.classId !== selected.classId && hp?.current === hp?.max && hp?.dormantCurrent === undefined
        && next.hitPoints.dormantFull) {
        return { ...next, hitPoints: { ...next.hitPoints, dormantCurrent: undefined, dormantDrained: undefined, dormantFull: undefined } };
    }
    return next;
}

/**
 * Sets the class when no background skill overlap needs a choice: clears the previous class state, drops a
 * bonus skill the new class no longer justifies, sets the class boost when there is a single key attribute,
 * initializes spellcasting and recalculates.
 */
export function applyClassSelection(character: Character, classId: string): Character {
    const classData = getClasses().find(c => c.id === classId);

    // No overlap - check if we have a stale bonus skill to remove
    // Remove bonus skill registration if no longer valid
    const currentBonusSkill = character.skillIncreases?.[0];
    const updatedCharacter = { ...clearPreviousClassState(character, classId), classId };

    if (currentBonusSkill) {
        const isStillValid = getClassTrainedSkills(classData, updatedCharacter).some(
            (classSkill: string) => classSkill.toLowerCase() === currentBonusSkill.toLowerCase()
        );

        if (!isStillValid) {
            // Remove the bonus skill registration - recalculation will handle skill proficiency
            const { 0: _removed, ...remainingSkillIncreases } = character.skillIncreases || {};
            updatedCharacter.skillIncreases = remainingSkillIncreases;
        }
    }

    // Automatically set class boost if class has only one key ability option
    if (classData?.keyAbility) {
        const keyAbility = getClassKeyAbilityOptions(classId, classData.keyAbility, updatedCharacter);
        if (keyAbility.length === 1) {
            updatedCharacter.abilityBoosts = {
                ...updatedCharacter.abilityBoosts,
                class: keyAbility[0],
            };
        }
    }

    return finishClassSelection(character, updatedCharacter);
}

/** Sets the class keeping (or setting) the overlap bonus skill. */
export function applyClassSelectionWithBonusSkill(character: Character, classId: string, bonusSkill?: string): Character {
    return finishClassSelection(character, {
        ...clearPreviousClassState(character, classId),
        classId,
        ...(bonusSkill !== undefined ? { skillIncreases: { ...character.skillIncreases, 0: bonusSkill } } : {}),
    });
}

/**
 * Dual Class: sets the second class. A different class drops the old second class's specialization (the new class has
 * other options: a Sorcerer bloodline must not reach Cleric code through the projection) and, as for the first class,
 * the Wizard / Sorcerer top-level state the old second class wrote. Its spellcasting block is replaced by the recalculation.
 */
export function applySecondaryClassSelection(character: Character, classId: string): Character {
    if (character.secondaryClassId === classId) return recalculateCharacter(character);
    // ...and its level-1 skill choice (Fighter: Acrobatics or Athletics), an option of the old class only
    const c: Character = { ...character, secondaryClassId: classId, secondaryClassSpecializationId: undefined, secondaryClassSkillChoice: undefined };
    const oldName = character.secondaryClassId ? getClassNameById(character.secondaryClassId) : undefined;
    // The first class's own state stays (the browser keeps the second class different from the first)
    if (oldName !== getClassNameById(character.classId)) dropClassOwnedFields(c, oldName);
    return recalculateCharacter(c);
}

/**
 * Dual Class: sets the second class's specialization (bloodline, doctrine, muse…). Only the field: the specialization's
 * granted feats are not written here (they would outlive the variant; PR 4 derives them from the stored id). Not
 * `applyClassSpecializationSelection`, which keys everything on the first class.
 */
export function applySecondaryClassSpecializationSelection(character: Character, specializationId: string): Character {
    const c: Character = { ...character, secondaryClassSpecializationId: specializationId };
    const secondName = getClassNameById(character.secondaryClassId ?? '');
    if (secondName === getClassNameById(character.classId) || character.secondaryClassSpecializationId === specializationId) return c;
    // As for the first class: the Draconic exemplar / Genie type belongs to the old bloodline, the Wizard's old school
    // field and element to the old school
    if (secondName === 'Sorcerer') c.sorcererExemplar = undefined;
    if (secondName === 'Wizard') { c.wizardArcaneSchool = undefined; c.wizardElement = undefined; }
    return c;
}

/**
 * Sets the class specialization (merging Necromancer's two choices), resets data tied to the old one,
 * adds the Kineticist base junction and swaps the feats granted by the specialization.
 */
export function applyClassSpecializationSelection(character: Character, specializationId: string | string[]): Character {
    const className = getClassNameById(character.classId);
    // Necromancer has two independent choices (fatal method + grim fascination): merge, keep one of each
    const mergedSpecId = (className === 'Necromancer' && typeof specializationId === 'string')
        ? mergeNecromancerSelection(character.classSpecializationId, specializationId)
        : specializationId;
    const updateData: Character = {
        ...character,
        classSpecializationId: mergedSpecId,
    };
    if (className === 'Wizard') updateData.wizardArcaneSchool = undefined;
    if (className === 'Witch' && mergedSpecId === 'seneschal' && typeof character.classSpecializationId === 'string'
        && character.classSpecializationId && character.classSpecializationId !== 'seneschal') {
        updateData.witchPatron = character.classSpecializationId;
    }
    // The Draconic exemplar / Genie type only applies to those bloodlines: drop it when the bloodline changes
    if (className === 'Sorcerer' && character.sorcererExemplar
        && character.classSpecializationId !== mergedSpecId) {
        updateData.sorcererExemplar = undefined;
    }

    // For Kineticist Single Gate ONLY, add automatic base junction
    // Dual Gate does NOT get automatic base junctions
    if (className === 'Kineticist' && !Array.isArray(specializationId)) {
        const element = getKineticistElementFromGateId(specializationId);
        if (element) {
            const baseJunction = getBaseJunctionForElement(element);
            if (baseJunction) {
                updateData.kineticistJunctions = {
                    ...character.kineticistJunctions,
                    baseJunctions: [baseJunction],
                };
            }
        }
    }

    // Handle granted feats from class specializations (e.g., Bard Muse feats)
    // First, remove the entries the previous specialization granted (tagged with its source tag). A copy the player took
    // by hand (no tag, e.g. Battle Medicine from a skill slot) is not the grant: it stays (builder-mode).
    let updatedFeats = [...character.feats];
    if (character.classSpecializationId && typeof character.classSpecializationId === 'string') {
        const oldTag = specializationGrantTag(character.classSpecializationId);
        const leaving = updatedFeats.filter(feat => feat.grantedBy === oldTag);
        if (leaving.length) updatedFeats = planGrantedFeatRemoval(character, leaving).feats;
    }

    // Then, add feats granted by the new specialization
    if (typeof specializationId === 'string') {
        const newGrantedFeats = getGrantedFeatsForSpecialization(
            character.classId,
            specializationId
        );
        for (const grantedFeat of newGrantedFeats) {
            // Already there: the grant itself, or a copy active at the grant's level (slug or Foundry id). A copy taken
            // higher does not cover the grant (it stays listed: builder-mode)
            const tag = specializationGrantTag(specializationId);
            if (!hasCoveringGrantedFeat(getOwnedFeatEntries(character, updatedFeats), grantedFeat.featId, Math.max(1, grantedFeat.grantedAtLevel), tag)) {
                updatedFeats.push({
                    featId: grantedFeat.featId,
                    level: grantedFeat.grantedAtLevel,
                    source: grantedFeat.source,
                    slotType: grantedFeat.slotType,
                    grantedBy: tag, // Mark as granted by specialization
                });
            }
        }
    }

    updateData.feats = updatedFeats;

    return recalculateCharacter(updateData);
}
