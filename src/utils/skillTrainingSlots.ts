import type { Character } from '../types/character';
import { classes, backgrounds } from '../data';
import { getHeritageById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { getHeritageSkillGrantByName } from '../data/featSkillGrants';
import { resolveHeritageSkillRanks } from './ancestryBackgroundEffects';
import { classViews } from './classFeatureOf';
import { getClassDeitySkill } from './classDeitySkill';
import { getAvengerDivineSkills } from './rogueAvenger';
import { recalculateAbilityScores } from './recalcAbilitiesSkills';
import { getSpecializationTrainedSkills } from './specializationSkills';
import { findBackgroundClassSkillOverlap, getClassSkillChoice, getClassTrainedSkills } from './classTrainedSkills';
import { getAdditionalStartingSkills, getSecondClassTrainedSkills } from './secondClassSkills';
import { getBloodlineTrainedSkills } from './bloodlineSkills';
import { getEpithetTrainedSkills } from './exemplarEpithets';
import { resolveBackgroundSkillChoice } from './characterChoices';
import { getBackgroundPickedSkills, getHeritageSkillPick } from './backgroundPickedSkills';
import { getAbilityModifier } from './abilityModifier';
export { getValidClassSkillChoice } from './classTrainedSkills';

export interface SkillTrainingSources {
    /** Skills the class always trains (do not use a slot) */
    classSkills?: string[];
    /** Skills the background trains (do not use a slot) */
    backgroundSkills?: string[];
}

/**
 * Specialization (Swashbuckler style, Rogue racket...), divine and bloodline skills: trained for free by the class. With Dual Class also
 * every skill the second class trains for free (secondClassSkills). Not the Sorcerer Dedication's: it replaces its own
 * already-trained skills under the feat, so it neither frees a level-1 pick nor makes one redundant.
 */
function getSpecializationGrants(c: Character): string[] {
    const grants = [...getSpecializationTrainedSkills(c), ...getBloodlineTrainedSkills(c, { classOnly: true }), ...getEpithetTrainedSkills(c), ...getSecondClassTrainedSkills(c)];
    // Dual Class limitation (B828, R1): matching divine skills from different classes still count only once.
    if (c.deityId && classViews(c).some(view => view.classId === getClassIdByName('Cleric') || view.classId === getClassIdByName('Champion'))) {
        const divine = getClassDeitySkill(c);
        if (divine && divine.id !== getAvengerDivineSkills(c)[0]) grants.push(divine.name);
    }
    return grants;
}

/** Count each skill once within the heritage. Dedicated grants have their own replacement in the plan. */
function getHeritageTrainingGrants(character: Character): string[] {
    const heritage = character.heritageId ? getHeritageById(character.heritageId) : undefined;
    if (getHeritageSkillGrantByName(heritage?.name)) return [];
    const pick = getHeritageSkillPick(character);
    if (!heritage) return pick ? [pick] : []; // Preserve standalone picks on sheets without heritage data.
    const ranks = resolveHeritageSkillRanks(heritage.rules, 1, pick);
    return [...new Set(ranks.filter(r => r.rank >= 1).map(r => r.skill))];
}

/** Level-1 training sources. A skill granted by N independent sources appears N times. */
function getTrainingGrants(character: Character, sources: SkillTrainingSources = {}): string[] {
    const classData = classes.find(c => c.id === character.classId);
    const bgData = backgrounds.find(b => b.id === character.backgroundId);
    return [
        ...(sources.classSkills ?? getClassTrainedSkills(classData, character)),
        getClassSkillChoice(classData, character).selected,
        ...getSpecializationGrants(character),
        ...(sources.backgroundSkills ?? bgData?.trainedSkills ?? []),
        resolveBackgroundSkillChoice(bgData?.skillChoices, character.backgroundSkillChoice),
        ...getBackgroundPickedSkills(character).map(s => s.skill),
        ...getHeritageTrainingGrants(character),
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
export function getSkillOverlapSlots(character: Character, sources: SkillTrainingSources = {}): number {
    const grants = getTrainingGrants(character, sources);
    const overlap = grants.length - new Set(grants).size;
    const bonus = character.skillIncreases?.[0]?.toLowerCase();
    if (overlap === 0 || !bonus || grants.includes(bonus)) return overlap;
    return planOverlapCovers(character, sources) ? overlap - 1 : overlap;
}

/**
 * The class/background overlap the plan's bonus (`skillIncreases[0]`) replaces is there now: without it the bonus stays saved
 * but dormant (same rule as the recalculation: a Vindicator does not train Nature)
 */
function planOverlapCovers(character: Character, sources: SkillTrainingSources): boolean {
    const classData = classes.find(c => c.id === character.classId);
    const bgData = backgrounds.find(b => b.id === character.backgroundId);
    return findBackgroundClassSkillOverlap(
        sources.backgroundSkills ?? bgData?.trainedSkills, sources.classSkills ?? getClassTrainedSkills(classData, character), undefined) !== null;
}

/** Level-1 training only; later Intelligence boosts have their own picks. */
export function getSkillTrainingSlots(character: Character) {
    // Rogue Avenger: 3 + Int skills instead of the Rogue's 7 + Int; Dual Class: the larger number of the two classes (GMG p. 192)
    const classSkillSlots = getAdditionalStartingSkills(character);
    const initialInt = recalculateAbilityScores({ ...character, level: 1 }).abilityScores.int;
    const intMod = getAbilityModifier(initialInt);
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
export function getSkillTrainingPicks(character: Character, sources: SkillTrainingSources = {}): string[] {
    if (character.manualSkillTraining !== undefined) return getStoredPicks(character, sources).filter(Boolean);
    // Legacy characters without a stored pick list: derive from the calculated skills
    const free = getFreeSkills(character, sources);
    return (character.skills || [])
        .filter(s => s.proficiency !== 'untrained' && !free.has(s.name.toLowerCase()))
        .map(s => s.name);
}

/** Skills trained for free, which never consume a slot (lower case) */
function getFreeSkills(character: Character, sources: SkillTrainingSources): Set<string> {
    const free = new Set(getTrainingGrants(character, sources));
    // A dormant overlap bonus trains nothing: the same skill picked by hand is a real pick, not a free one
    const bonus = character.skillIncreases?.[0];
    if (bonus && planOverlapCovers(character, sources)) free.add(bonus.toLowerCase());
    return free;
}

/** The stored picks, each at its position: '' where the entry is empty, free or a repeat */
function getStoredPicks(character: Character, sources: SkillTrainingSources = {}): string[] {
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
    return saveSkillTrainingPicks(character, storedSkillTrainingSlots(boxes));
}

/**
 * `manualSkillTraining` after a confirmation of `boxes`, what the plan or the training window shows. A pick another source trains
 * for free (background, class choice, heritage, deity, second class...) is in neither of them: it stays saved, so that it comes
 * back when that source goes. A confirmation that changes nothing saves the same list.
 */
export function saveSkillTrainingPicks(character: Character, boxes: string[]): string[] {
    const free = getFreeSkills(character, {});
    const total = getSkillTrainingSlots(character).totalSlots;
    // Beyond the last box only the order counts: an empty entry kept there would pile up at every confirmation
    const compact = (picks: string[]) => storedSkillTrainingSlots([...picks.slice(0, total), ...picks.slice(total).filter(Boolean)]);

    const seen = new Set<string>();
    const previous = (character.manualSkillTraining ?? []).map(name => {
        const key = name?.toLowerCase();
        if (!key || seen.has(key)) return '';
        seen.add(key);
        return name;
    });
    const hidden = new Set([...seen].filter(key => free.has(key)));
    // A box can still name a pick that became free after it was shown: it goes back to its place with the hidden ones
    const shown = boxes.map(name => (name && !hidden.has(name.toLowerCase()) ? name : ''));
    const sameBoxes = (a: string[], b: string[]) => a.length === b.length && a.every((name, i) => name.toLowerCase() === b[i].toLowerCase());
    if (sameBoxes(storedSkillTrainingSlots(shown), storedSkillTrainingSlots(getSkillTrainingSlotPicks(character)))) return compact(previous);

    const overflow = new Set(previous.slice(total).filter(Boolean).map(s => s.toLowerCase()));
    const saved = Array.from({ length: Math.max(total, shown.length) }, (_, i) => shown[i] || '');
    const displaced: string[] = [];
    previous.forEach((name, index) => {
        if (!hidden.has(name.toLowerCase())) return;
        // A pick already shown here from overflow can stay there if it will fill the same gap on read.
        // A new pick keeps its box instead: move the hidden one out of the way.
        if (index < total && !saved[index]) saved[index] = name;
        else if (index < total && overflow.has(saved[index].toLowerCase()) && shown.slice(0, index).every(Boolean)) {
            displaced.push(saved[index]);
            saved[index] = name;
        } else saved.push(name);
    });
    return compact([...saved.slice(0, total), ...displaced, ...saved.slice(total)]);
}

/** Both the plan and the training window drop only empty boxes at the end. */
export function storedSkillTrainingSlots(boxes: string[]): string[] {
    let end = boxes.length;
    while (end > 0 && !boxes[end - 1]) end--;
    return Array.from(boxes.slice(0, end), name => name ?? '');
}
