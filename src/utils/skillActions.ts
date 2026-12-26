/**
 * Skill training and skill increases as pure functions: what the windows offer and what the sheet stores when they are
 * applied. The windows and the sheet call these; the certification bench does too.
 */
import { backgrounds, classes, skills as allSkills } from '../data';
import { getLoreNameIt } from '../data/translations';
import { getBloodlineTrainedSkills } from './bloodlineSkills';
import { recalculateCharacter } from './characterRecalculator';
import { getClassSkillChoice, getClassTrainedSkills, hasBackgroundClassOverlap } from './classTrainedSkills';
import { savedSkillName } from './ancestryBackgroundEffects';
import { getSkillProficienciesBeforeIncrease, recalculateSkills, withoutTemporaryPreparations } from './recalcAbilitiesSkills';
import { increaseCounts, type SkillBeforeIncrease } from './fixedRankLores';
import { applyCustomProficiencies } from './customEffects';
import { withValidFeats } from './ignoredFeats';
import { keptPicksOfOtherLevels } from './intBonusSkills';
import { getSecondClassTrainedSkills } from './secondClassSkills';
import { getSkillTrainingSlotPicks, getSkillTrainingSlots, saveSkillTrainingPicks, storedSkillTrainingSlots } from './skillTrainingSlots';
import { getSpecializationTrainedSkills } from './specializationSkills';
import type { Character, Proficiency, SkillProficiency } from '../types';

// ---------- Trained skills (level 1) ----------

export interface SkillTrainingOffer {
    classSkillSlots: number;
    intMod: number;
    overlapSlots: number;
    totalSlots: number;
    /** Skills already trained by class (automatic) */
    autoTrainedSkills: string[];
    /** Class skill choice (Fighter: Acrobatics or Athletics; Thaumaturge: one of four) */
    classChoiceOptions: string[];
    classSkillChoice: string;
    /** Lowercase */
    backgroundSkills: string[];
    /** Trained for free by the specialization, the sorcerer bloodline and the second class. Lowercase */
    specializationSkills: string[];
    /** Trained by any other route (heritage, feats, Lore grants, INT picks...). Lowercase */
    otherTrainedSkills: Set<string>;
    /** Lowercase, '' when none */
    bonusSkill: string;
    /** Manual picks in plan order. An empty string holds a vacant position before another pick. */
    initialPicks: string[];
}

export function getInitialSkillTrainingPicks(character: Character): string[] {
    return storedSkillTrainingSlots(getSkillTrainingSlotPicks(character));
}

export function getSkillTrainingOffer(character: Character, currentPicks?: string[]): SkillTrainingOffer {
    return skillTrainingOffers(character)(currentPicks);
}

/** The offers of one character with different picks: what does not depend on the picks is computed once */
function skillTrainingOffers(character: Character): (currentPicks?: string[]) => SkillTrainingOffer {
    const selectedClass = classes.find(c => c.id === character.classId);
    const { classSkillSlots, intMod, overlapSlots, totalSlots } = getSkillTrainingSlots(character);
    const autoTrainedSkills = getClassTrainedSkills(selectedClass, character);

    // Get background trained skills to exclude
    let backgroundSkills: string[] = [];
    if (character.backgroundId) {
        const bgData = backgrounds.find(b => b.id === character.backgroundId);
        if (bgData?.trainedSkills) {
            backgroundSkills = bgData.trainedSkills.map((s: string) => s.toLowerCase());
        }
    }

    // Keep independent grants reserved even if the player clears a manual pick.
    // A replacement (conditionalSkill or grantPick) follows the open window's picks.
    const initialPicks = getInitialSkillTrainingPicks(character);
    const bonusIncrease = character.skillIncreases?.[0];
    // Trained by another route: whatever the recalculation trains, except by a skill increase. Increases come after the 1st level,
    // so a skill only they train stays free (or a pick raised later could not be taken back). The recalculation itself tells which
    // ones: dormant or above-level increases and the order between increases and feat grants follow its rules, not a copy of them.
    // Without the daily preparations' temporary ranks (Flexible Studies, the Tome): no prerequisite for a permanent training
    const trainedOtherwise = (manualSkillTraining: string[]) => {
        const trainedByIncrease = new Set<string>();
        const sheet = withoutTemporaryPreparations(withValidFeats({ ...character, manualSkillTraining }));
        return applyCustomProficiencies(recalculateSkills(sheet, { trainedByIncrease })).skills
            .filter(s => s.proficiency !== 'untrained').map(s => s.name.toLowerCase()).filter(name => !trainedByIncrease.has(name));
    };
    // The saved Intelligence picks of later levels too, also where an earlier increase trains the skill: the same skill picked twice
    // would waste one of the two as soon as that increase moves
    const trainedWithoutPicks = [...trainedOtherwise([]), ...keptPicksOfOtherLevels(character)];
    // A replacement granted because of the window's picks (Fighter Dedication's free skill with Acrobatics picked and Athletics
    // increased) is reserved too; the picks themselves can always be taken back
    const trainedWith = (picks: string[]) => {
        const otherTrainedSkills = new Set(trainedWithoutPicks);
        const manual = new Set(picks.filter(Boolean).map(s => s.toLowerCase()));
        if (manual.size) {
            for (const name of trainedOtherwise(picks)) if (!manual.has(name)) otherTrainedSkills.add(name);
        }
        return otherTrainedSkills;
    };
    // The overlap bonus (skillIncreases[0]) trains only while the background still overlaps the class skills (the recalculation
    // reads it the same way): a dormant one (Vindicator) reserves nothing
    const backgroundData = character.backgroundId ? backgrounds.find(b => b.id === character.backgroundId) : undefined;
    const bonusSkill = bonusIncrease && hasBackgroundClassOverlap(selectedClass, character, backgroundData?.trainedSkills)
        ? bonusIncrease.toLowerCase() : '';
    const specializationSkills = getSpecializationTrainedSkills(character)
        .concat(getBloodlineTrainedSkills(character, { classOnly: true }), getSecondClassTrainedSkills(character))
        .map(s => s.toLowerCase());
    // Every list is a copy: whoever changes the offer does not change the game data or the next offer
    return currentPicks => ({
        classSkillSlots, intMod, overlapSlots, totalSlots,
        autoTrainedSkills: [...autoTrainedSkills],
        classChoiceOptions: [...getClassSkillChoice(selectedClass, character).options],
        classSkillChoice: character.classSkillChoice || '',
        backgroundSkills: [...backgroundSkills],
        specializationSkills: [...specializationSkills],
        otherTrainedSkills: trainedWith(currentPicks ?? initialPicks),
        bonusSkill,
        initialPicks: [...initialPicks],
    });
}

/**
 * The level plan's «Choice N» boxes with the skills each can take: the ones the window offers once that box is emptied, and the
 * one already in it, also when nothing would offer it any more.
 */
export function getSkillTrainingBoxes(character: Character): { value: string; options: typeof allSkills }[] {
    const picks = getSkillTrainingSlotPicks(character);
    const offerFor = skillTrainingOffers(character);
    const allPicks = offerFor(picks);
    // Emptying a box changes the offer only when the picks themselves reserve something (a replacement granted because of one of
    // them): otherwise one recalculation answers for every box
    const picksReserve = picks.some(Boolean) && allPicks.otherTrainedSkills.size > offerFor([]).otherTrainedSkills.size;
    return picks.slice(0, allPicks.totalSlots).map((value, index) => {
        const others = picks.map((name, i) => (i === index ? '' : name));
        const taken = new Set(others.map(name => name.toLowerCase()));
        const offer = value && picksReserve ? offerFor(others) : allPicks;
        return {
            value,
            options: allSkills.filter(s => s.id !== 'lore' && (s.name.toLowerCase() === value.toLowerCase()
                || !taken.has(s.name.toLowerCase()) && !isSkillAlreadyTrained(offer, s.name, false))),
        };
    });
}

/**
 * The class skill choice that trains: the saved one while it is among the options of the current class (the recalculation
 * ignores the pick of a class left behind, kept saved for switching back). Lowercase, '' when none.
 */
function activeClassSkillChoice(offer: SkillTrainingOffer): string {
    const lower = offer.classSkillChoice.toLowerCase();
    return lower && offer.classChoiceOptions.some(o => o.toLowerCase() === lower) ? lower : '';
}

/** True when the window shows the skill as fixed: trained already, so it cannot be picked */
export function isSkillAlreadyTrained(offer: SkillTrainingOffer, skillName: string, isSelected: boolean): boolean {
    const lower = skillName.toLowerCase();
    return offer.autoTrainedSkills.some(classSkill => classSkill.toLowerCase() === lower)
        || activeClassSkillChoice(offer) === lower
        || offer.backgroundSkills.includes(lower)
        || lower === offer.bonusSkill
        || offer.specializationSkills.includes(lower)
        || (!isSelected && offer.otherTrainedSkills.has(lower));
}

export function toggleSkillPick(offer: SkillTrainingOffer, boxes: string[], skillName: string): string[] {
    if (offer.autoTrainedSkills.includes(skillName)) return boxes; // Can't toggle auto-trained
    const index = boxes.indexOf(skillName);
    if (index < 0) {
        const empty = boxes.indexOf('');
        const target = empty < 0 ? boxes.length : empty;
        if (target >= offer.totalSlots) return boxes;
        const next = [...boxes];
        next[target] = skillName;
        return next;
    }

    const next = [...boxes];
    // Only the overflow can shift: its first pick takes a newly vacant plan slot.
    if (index >= offer.totalSlots) next.splice(index, 1);
    else next[index] = next.splice(offer.totalSlots, 1)[0] ?? '';
    return storedSkillTrainingSlots(next);
}

/** What «Apply» hands to the sheet: the whole skill list, the picks and the class skill choice */
export function buildSkillTraining(offer: SkillTrainingOffer, boxes: string[]): {
    skills: SkillProficiency[];
    manualSkillTraining: string[];
    classSkillChoice: string | undefined;
} {
    // Combine all trained skill names (case-insensitive comparison)
    const trained = [
        ...offer.autoTrainedSkills.map(s => s.toLowerCase()),
        ...offer.backgroundSkills,
        ...boxes.filter(Boolean).map(s => s.toLowerCase()),
    ];
    if (activeClassSkillChoice(offer)) trained.push(activeClassSkillChoice(offer));
    trained.push(...offer.specializationSkills);
    // Include bonus skill if exists
    if (offer.bonusSkill) trained.push(offer.bonusSkill);

    return {
        skills: allSkills.filter(skill => skill.id !== 'lore').map(skill => ({
            name: skill.name,
            ability: skill.ability,
            proficiency: trained.includes(skill.name.toLowerCase()) ? 'trained' : 'untrained',
        })),
        manualSkillTraining: storedSkillTrainingSlots(boxes),
        // The window does not change the class skill choice (the plan does): the saved one goes back as it was, also when the
        // current class has no such choice (it counts again switching back to the class it was made for)
        classSkillChoice: offer.classSkillChoice || undefined,
    };
}

/**
 * The character with the «Skill Training» window applied, recalculated. `draft` is the window's own list, hidden picks included:
 * without it the hidden ones are those of the saved list.
 */
export function applySkillTraining(
    character: Character,
    trainedSkills: SkillProficiency[],
    manualSkillTraining: string[],
    classSkillChoice?: string,
    draft?: string[],
): Character {
    return recalculateCharacter({
        ...character,
        skills: trainedSkills,
        manualSkillTraining: saveSkillTrainingPicks(draft ? { ...character, manualSkillTraining: draft } : character, manualSkillTraining),
        classSkillChoice,
    });
}

// ---------- Skill increases ----------

const PROFICIENCY_ORDER: Proficiency[] = ['untrained', 'trained', 'expert', 'master', 'legendary'];

/** Max proficiency based on level */
export function getMaxProficiency(level: number): Proficiency {
    if (level >= 15) return 'legendary';
    if (level >= 7) return 'master';
    return 'expert';
}

export function getNextProficiency(current: Proficiency): Proficiency | null {
    const idx = PROFICIENCY_ORDER.indexOf(current);
    return idx < PROFICIENCY_ORDER.length - 1 ? PROFICIENCY_ORDER[idx + 1] : null;
}

/** The skill already picked for this slot (`extraIndex`: custom extra slot of the level), by its English name */
export function getSavedSkillIncrease(character: Character, level: number, extraIndex?: number): string | null {
    const saved = (extraIndex !== undefined ? character.extraSkillIncreaseChoices?.[level]?.[extraIndex] : character.skillIncreases?.[level]) || null;
    // A Lore saved with its Italian name («Spionaggio Lore») is the row of its English name; a name saved in another case
    // («athletics», imported sheets: the recalculation compares without case) is the row of the skill as the data write it
    const name = saved && savedSkillName(saved);
    return name && (allSkills.find(s => s.id !== 'lore' && s.name.toLowerCase() === name.toLowerCase())?.name ?? name);
}

/**
 * The name saved for this slot, '' while the slot is to be filled: nothing picked, or a pick the recalculation leaves out (a Lore
 * whose rank only its feat sets). That pick stays saved: it counts again if the build that allowed it comes back.
 */
export function getCountedSkillIncrease(character: Character, level: number, extraIndex?: number): string {
    const saved = extraIndex !== undefined ? character.extraSkillIncreaseChoices?.[level]?.[extraIndex] : character.skillIncreases?.[level];
    if (!saved) return '';
    // A slot above the character's level is judged on the build that reaches it
    const counts = increaseCounts(character, saved, () => getSkillProficienciesBeforeIncrease(character, level, extraIndex), Math.max(character.level, level));
    return counts ? saved : '';
}

/**
 * The row of the window the pick names, compared without case (a Lore saved in lower case by an imported sheet is its row);
 * undefined when the slot does not offer it
 */
export function offeredSkillIncrease<T extends { name: string }>(offered: T[], selected: string | null): T | undefined {
    return selected ? offered.find(s => s.name.toLowerCase() === selected.toLowerCase()) : undefined;
}

/** «Apply» of the skill increase window: only a skill the slot really offers (a saved pick the level can no longer give is not) */
export function canApplySkillIncrease(offered: { name: string }[], selected: string | null): boolean {
    return !!offeredSkillIncrease(offered, selected);
}

export function getSkillRank(ranksBefore: SkillProficiency[], skillName: string): Proficiency {
    return ranksBefore.find(s => s.name.toLowerCase() === skillName.toLowerCase())?.proficiency || 'untrained';
}

/** The row of a named Lore, as the ones of the game data's skills */
export function loreSkill(name: string, ability: SkillProficiency['ability']): (typeof allSkills)[number] {
    return { id: name.toLowerCase(), name, nameIt: getLoreNameIt(name) ?? name, ability } as (typeof allSkills)[number];
}

/**
 * Skills the increase of `level` can raise, from the ranks just before it: the standard ones (without the generic Lore)
 * plus the character's specific Lore skills, without the ones only their feat raises (`fixedRank`).
 */
export function getIncreasableSkills(ranksBefore: SkillBeforeIncrease[], level: number): typeof allSkills {
    const base = allSkills.filter(s => s.id !== 'lore');
    const lores = ranksBefore
        .filter(s => !s.fixedRank && /\blore$/i.test(s.name) && !base.some(b => b.name.toLowerCase() === s.name.toLowerCase()))
        .map(s => loreSkill(s.name, s.ability));
    const max = PROFICIENCY_ORDER.indexOf(getMaxProficiency(level));
    return ([...base, ...lores] as typeof allSkills).filter(skill => {
        const next = getNextProficiency(getSkillRank(ranksBefore, skill.name));
        return !!next && PROFICIENCY_ORDER.indexOf(next) <= max;
    }).map(skill => ({ ...skill })); // copies: the entries of the game data are not handed out
}

/** The character with the standard skill increase of `level` set to `skillName`, recalculated */
export function applySkillIncrease(character: Character, level: number, skillName: string): Character {
    return recalculateCharacter({
        ...character,
        skillIncreases: { ...character.skillIncreases, [level]: skillName },
    });
}

/** The character with a custom extra skill increase of `level` set to `skillName`, recalculated */
export function applyExtraSkillIncrease(character: Character, level: number, slotIndex: number, skillName: string): Character {
    const names = [...(character.extraSkillIncreaseChoices?.[level] ?? [])];
    while (names.length <= slotIndex) names.push('');
    names[slotIndex] = skillName;
    return recalculateCharacter({
        ...character,
        extraSkillIncreaseChoices: { ...character.extraSkillIncreaseChoices, [level]: names },
    });
}
