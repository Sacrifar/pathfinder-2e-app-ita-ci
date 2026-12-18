/**
 * Skill training and skill increases as pure functions: what the windows offer and what the sheet stores when they are
 * applied. The windows and the sheet call these; the certification bench does too.
 */
import { backgrounds, classes, skills as allSkills } from '../data';
import { getLoreNameIt } from '../data/translations';
import { getBloodlineTrainedSkills } from './bloodlineSkills';
import { recalculateCharacter } from './characterRecalculator';
import { getClassTrainedSkills } from './classTrainedSkills';
import { savedSkillName } from './ancestryBackgroundEffects';
import { recalculateSkills } from './recalcAbilitiesSkills';
import { getEffectiveFeats } from './featSlotUsage';
import { getSecondClassTrainedSkills } from './secondClassSkills';
import { getSkillTrainingSlotPicks, getSkillTrainingSlots, storedSkillTrainingSlots } from './skillTrainingSlots';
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
    const picks = currentPicks ?? initialPicks;
    const active = { ...character, feats: getEffectiveFeats(character), manualSkillTraining: picks };
    const manual = new Set(picks.filter(Boolean).map(s => s.toLowerCase()));
    const trained = (pg: Character) => recalculateSkills(pg).skills
        .filter(s => s.proficiency !== 'untrained').map(s => s.name.toLowerCase());
    const otherTrainedSkills = new Set(trained({ ...active, manualSkillTraining: [] }));
    if (manual.size) {
        for (const name of trained(active)) if (!manual.has(name)) otherTrainedSkills.add(name);
    }
    // Every list is a copy: whoever changes the offer does not change the game data or the next offer
    return {
        classSkillSlots, intMod, overlapSlots, totalSlots,
        autoTrainedSkills: [...autoTrainedSkills],
        classChoiceOptions: [...(selectedClass?.skillChoices?.options || [])],
        classSkillChoice: character.classSkillChoice || '',
        backgroundSkills,
        specializationSkills: getSpecializationTrainedSkills(character)
            .concat(getBloodlineTrainedSkills(character, { classOnly: true }), getSecondClassTrainedSkills(character))
            .map(s => s.toLowerCase()),
        otherTrainedSkills,
        bonusSkill: character.skillIncreases?.[0]?.toLowerCase() || '',
        initialPicks,
    };
}

/** True when the window shows the skill as fixed: trained already, so it cannot be picked */
export function isSkillAlreadyTrained(offer: SkillTrainingOffer, skillName: string, isSelected: boolean): boolean {
    const lower = skillName.toLowerCase();
    return offer.autoTrainedSkills.some(classSkill => classSkill.toLowerCase() === lower)
        || offer.classSkillChoice.toLowerCase() === lower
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
    if (offer.classSkillChoice) trained.push(offer.classSkillChoice.toLowerCase());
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
        classSkillChoice: offer.classChoiceOptions.length > 0 ? offer.classSkillChoice || undefined : undefined,
    };
}

/** The character with the «Skill Training» window applied, recalculated */
export function applySkillTraining(
    character: Character,
    trainedSkills: SkillProficiency[],
    manualSkillTraining: string[],
    classSkillChoice?: string,
): Character {
    return recalculateCharacter({
        ...character,
        skills: trainedSkills,
        manualSkillTraining, // Save the original skill names for later recalculation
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
    // A Lore saved with its Italian name («Spionaggio Lore») is the row of its English name
    return saved && savedSkillName(saved);
}

export function getSkillRank(ranksBefore: SkillProficiency[], skillName: string): Proficiency {
    return ranksBefore.find(s => s.name.toLowerCase() === skillName.toLowerCase())?.proficiency || 'untrained';
}

/**
 * Skills the increase of `level` can raise, from the ranks just before it: the standard ones (without the generic Lore)
 * plus the character's specific Lore skills.
 */
export function getIncreasableSkills(ranksBefore: SkillProficiency[], level: number): typeof allSkills {
    const base = allSkills.filter(s => s.id !== 'lore');
    const lores = ranksBefore
        .filter(s => /\blore$/i.test(s.name) && !base.some(b => b.name.toLowerCase() === s.name.toLowerCase()))
        .map(s => ({
            id: s.name.toLowerCase(),
            name: s.name,
            nameIt: getLoreNameIt(s.name) ?? s.name,
            ability: s.ability,
        }));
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
