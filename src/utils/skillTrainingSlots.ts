import type { Character } from '../types/character';
import { classes, backgrounds } from '../data';
import { recalculateAbilityScores } from './recalcAbilitiesSkills';
import { getSpecializationTrainedSkills } from './specializationSkills';
import { getClassTrainedSkills } from './classTrainedSkills';
import { getAdditionalStartingSkills, getSecondClassTrainedSkills } from './secondClassSkills';
import { getBloodlineTrainedSkills } from './bloodlineSkills';
import { getEpithetTrainedSkills } from './exemplarEpithets';
import { resolveBackgroundSkillChoice } from './characterChoices';
import { getBackgroundPickedSkills, getHeritageSkillPick } from './backgroundPickedSkills';
import { findBackgroundClassSkillOverlap } from './characterSelections';

export interface SkillTrainingSources {
    /** Skills the class always trains (do not use a slot) */
    classSkills?: string[];
    /** Skills the background trains (do not use a slot) */
    backgroundSkills?: string[];
}

type SkillSourceCharacter = Pick<Character, 'classId' | 'backgroundId' | 'classSkillChoice' | 'backgroundSkillChoice' | 'heritageSkillChoice'> & Partial<Pick<Character, 'skillIncreases' | 'backgroundChoices' | 'heritageId' | 'heritageChoices'>>;

/**
 * Specialization (Swashbuckler style, Rogue racket...) and bloodline skills: trained for free by the class. With Dual Class also
 * every skill the second class trains for free (secondClassSkills). Not the Sorcerer Dedication's: it replaces its own
 * already-trained skills under the feat, so it neither frees a level-1 pick nor makes one redundant.
 */
function getSpecializationGrants(character: SkillSourceCharacter): string[] {
    const c = character as Character;
    return [...getSpecializationTrainedSkills(c), ...getBloodlineTrainedSkills(c, { classOnly: true }), ...getEpithetTrainedSkills(c), ...getSecondClassTrainedSkills(c)];
}

/**
 * The stored class skill choice, only when it is one of the class's offered options (same rule as
 * `recalculateSkills`). A stale value (e.g. saved before the options changed) is ignored here without
 * being deleted from the character, so it stays restorable.
 */
function getValidClassSkillChoice(classData: { skillChoices?: { options: string[] } } | undefined, choice: string | undefined): string | undefined {
    if (!choice || !classData?.skillChoices) return undefined;
    const lower = choice.toLowerCase();
    return classData.skillChoices.options.some(o => o.toLowerCase() === lower) ? choice : undefined;
}

/**
 * Skills granted by each level-1 training source (class, class choice, specialization/bloodline,
 * background, background choice, heritage choice). A skill granted by N sources appears N times.
 */
function getTrainingGrants(character: SkillSourceCharacter, sources: SkillTrainingSources = {}): string[] {
    const classData = classes.find(c => c.id === character.classId);
    const bgData = backgrounds.find(b => b.id === character.backgroundId) as ({ skillChoices?: string[] } & Record<string, unknown>) | undefined;
    return [
        ...(sources.classSkills ?? getClassTrainedSkills(classData, character)),
        getValidClassSkillChoice(classData, character.classSkillChoice),
        ...getSpecializationGrants(character),
        ...(sources.backgroundSkills ?? bgData?.trainedSkills as string[] | undefined ?? []),
        resolveBackgroundSkillChoice(bgData?.skillChoices, character.backgroundSkillChoice) ?? character.backgroundSkillChoice,
        ...getBackgroundPickedSkills(character).map(s => s.skill),
        getHeritageSkillPick(character),
    ].filter((s): s is string => !!s).map(s => s.toLowerCase());
}

/**
 * Number of free training slots earned by overlapping sources (PF2e: when a source would train a skill
 * you are already trained in, you pick another skill instead). Each source beyond the first that grants
 * an already-granted skill gives one extra slot, so a skill granted by three sources gives two.
 * The class/background overlap replacement is chosen in the build plan (`skillIncreases[0]`): when that
 * pick is set and valid (not already trained by a source) it already covers one overlap, so it is not
 * counted again as a slot to spend in the Skill Training modal.
 */
export function getSkillOverlapSlots(character: SkillSourceCharacter, sources: SkillTrainingSources = {}): number {
    const grants = getTrainingGrants(character, sources);
    const overlap = grants.length - new Set(grants).size;
    const bonus = character.skillIncreases?.[0]?.toLowerCase();
    if (overlap === 0 || !bonus || grants.includes(bonus)) return overlap;
    const classData = classes.find(c => c.id === character.classId);
    const bgData = backgrounds.find(b => b.id === character.backgroundId);
    const planCovers = findBackgroundClassSkillOverlap(
        sources.backgroundSkills ?? bgData?.trainedSkills, sources.classSkills ?? getClassTrainedSkills(classData, character), undefined);
    return planCovers ? overlap - 1 : overlap;
}

/** Level-1 training only; later Intelligence boosts have their own picks. */
export function getSkillTrainingSlots(character: Character) {
    // Rogue Avenger: 3 + Int skills instead of the Rogue's 7 + Int; Dual Class: the larger number of the two classes (GMG p. 192)
    const classSkillSlots = getAdditionalStartingSkills(character);
    const initialInt = recalculateAbilityScores({ ...character, level: 1 }).abilityScores.int;
    const intMod = Math.floor((initialInt - 10) / 2);
    const overlapSlots = getSkillOverlapSlots(character);
    return { classSkillSlots, intMod, overlapSlots, totalSlots: Math.max(0, classSkillSlots + intMod + overlapSlots) };
}

/** «One slot over the limit» in the player's language, for the plan row and the training window */
export function skillSlotsOverText(excess: number, t: (key: string) => string): string {
    return excess === 1 ? t('builder.skillSlotsOverOne') : t('builder.skillSlotsOverMany').replace(/\{count\}/g, String(excess));
}

/**
 * Stored picks beyond the slots the character has now (a lost overlap slot, a lower Intelligence, another class). Nothing is deleted
 * and the recalculation still trains them: the plan and the training window say it, and the player removes the extra ones.
 */
export function getSkillPicksOverLimit(character: Character): string[] {
    const picks = getSkillTrainingPicks({ ...character, manualSkillTraining: character.manualSkillTraining ?? [] });
    return picks.slice(getSkillTrainingSlots(character).totalSlots);
}

/**
 * Names of the skills the player picked with the class's free skill slots at level 1.
 * Skills granted for free (class, class choice, background, background choice, heritage,
 * overlap bonus) never consume a slot.
 */
export function getSkillTrainingPicks(character: PickingCharacter, sources: SkillTrainingSources = {}): string[] {
    if (character.manualSkillTraining !== undefined) return getStoredPicks(character, sources).filter(Boolean);
    // Legacy characters without a stored pick list: derive from the calculated skills
    const free = getFreeSkills(character, sources);
    return (character.skills || [])
        .filter(s => s.proficiency !== 'untrained' && !free.has(s.name.toLowerCase()))
        .map(s => s.name);
}

type PickingCharacter = Pick<Character, 'classId' | 'backgroundId' | 'manualSkillTraining' | 'skills' | 'classSkillChoice' | 'backgroundSkillChoice' | 'heritageSkillChoice' | 'skillIncreases'> & Partial<Pick<Character, 'classSpecializationId' | 'investigatorMethodology' | 'feats' | 'level' | 'sorcererExemplar' | 'backgroundChoices' | 'heritageId' | 'heritageChoices'>>;

/** Skills trained for free, which never consume a slot (lower case) */
function getFreeSkills(character: PickingCharacter, sources: SkillTrainingSources): Set<string> {
    const classData = classes.find(c => c.id === character.classId);
    const free = new Set<string>(
        [
            ...(sources.classSkills ?? getClassTrainedSkills(classData, character)),
            ...(sources.backgroundSkills ?? backgrounds.find(b => b.id === character.backgroundId)?.trainedSkills ?? []),
            getValidClassSkillChoice(classData, character.classSkillChoice),
            character.backgroundSkillChoice,
            ...getBackgroundPickedSkills(character).map(s => s.skill),
            getHeritageSkillPick(character),
            ...getSpecializationGrants(character),
            character.skillIncreases?.[0],
        ]
            .filter((s): s is string => !!s)
            .map(s => s.toLowerCase())
    );
    return free;
}

/** The stored picks, each at its position: '' where the entry is empty, free or a repeat */
function getStoredPicks(character: PickingCharacter, sources: SkillTrainingSources = {}): string[] {
    const free = getFreeSkills(character, sources);
    const seen = new Set<string>();
    return (character.manualSkillTraining ?? []).map(name => {
        const key = name?.toLowerCase();
        if (!key || free.has(key) || seen.has(key)) return '';
        seen.add(key);
        return character.skills?.find(s => s.name.toLowerCase() === key)?.name || name;
    });
}

/**
 * The level plan's «Choice N» boxes: each pick stays where the player put it. One stored beyond the last box moves into the
 * first empty one; the ones with no box left follow (over the limit, see getSkillPicksOverLimit).
 */
export function getSkillTrainingSlotPicks(character: Character): string[] {
    const picks = getStoredPicks(character);
    const total = getSkillTrainingSlots(character).totalSlots;
    const beyond = picks.slice(total).filter(Boolean);
    const boxes = Array.from({ length: total }, (_, i) => picks[i] || beyond.shift() || '');
    return [...boxes, ...beyond];
}

/** `manualSkillTraining` after putting `skill` in box `index`: nothing after the last pick, never a sparse array (JSON, Firestore) */
export function setSkillTrainingSlotPick(character: Character, index: number, skill: string): string[] {
    const boxes = getSkillTrainingSlotPicks(character);
    boxes[index] = skill;
    return storedSkillTrainingSlots(boxes);
}

/** Both the plan and the training window drop only empty boxes at the end. */
export function storedSkillTrainingSlots(boxes: string[]): string[] {
    let end = boxes.length;
    while (end > 0 && !boxes[end - 1]) end--;
    return Array.from(boxes.slice(0, end), name => name ?? '');
}
