import { Character } from '../types';
import { getClasses } from '../data/pf2e-loader';
import { backgrounds, skills as skillsData } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getIntBonusSkillSlots, recalculateSkills } from './recalcAbilitiesSkills';
import { normalizeLoreName } from './ancestryBackgroundEffects';

/** Skill names (lowercase) that are never a valid INT pick: the generic "Lore" label and Perception. */
const NON_PICKABLE = new Set(['lore', 'perception']);

/**
 * Canonical name of an INT pick: a base skill keeps its data name, anything else is a named Lore ("X Lore").
 * Empty string when the pick is not valid (generic "Lore", blank, Perception).
 */
export function normalizeIntBonusPick(name: string): string {
    const key = name.trim().toLowerCase();
    if (!key || NON_PICKABLE.has(key)) return '';
    const base = skillsData.find(s => s.name.toLowerCase() === key);
    if (base) return base.name;
    const lore = normalizeLoreName(name);
    return !lore || lore.toLowerCase() === 'lore' ? '' : lore;
}

/** Picks made at levels below `level` (the object is keyed by level, not indexed by it). */
export function countPreviousIntBonusPicks(intBonusSkills: { [level: number]: string[] } | undefined, level: number): number {
    return Object.entries(intBonusSkills || {})
        .reduce((sum, [lvl, picks]) => sum + (Number(lvl) < level ? picks.length : 0), 0);
}

/**
 * Skills (lowercase names) that cannot be picked at `level`: anything the character is already trained in by any
 * other route (class, background, ancestry/heritage/feats, skill increases, manual training, Lore skills) plus the
 * picks made at other levels. This level's own picks are ignored so they stay selectable.
 */
export function getIntBonusUnavailableSkills(character: Character, level: number): Set<string> {
    const others: { [level: number]: string[] } = {};
    for (const [lvl, picks] of Object.entries(character.intBonusSkills || {})) {
        if (Number(lvl) !== level) others[Number(lvl)] = picks;
    }
    const probe = recalculateSkills({ ...character, level: Math.max(character.level, level), intBonusSkills: others });
    const unavailable = new Set<string>(NON_PICKABLE);
    for (const s of probe.skills) if (s.proficiency !== 'untrained') unavailable.add(s.name.toLowerCase());
    for (const picks of Object.values(others)) for (const p of picks) unavailable.add(normalizeIntBonusPick(p).toLowerCase());
    return unavailable;
}

/**
 * Applies the skills trained by Intelligence boosts at level-up: keeps only levels that still have INT boosts,
 * trains the chosen skills and untrains the ones no longer chosen (unless class or background trains them).
 */
export function applyIntBonusSkills(character: Character, intBonusSkills: { [level: number]: string[] }): Character {
    console.log('[IntBonusSkills] Applying INT bonus skills:', intBonusSkills);

    // Validate: remove skills for levels that don't have INT boosts anymore
    const validatedIntBonusSkills: { [level: number]: string[] } = {};
    for (const [lvl, rawSkills] of Object.entries(intBonusSkills)) {
        const level = parseInt(lvl);
        // Canonical names, no generic "Lore", no duplicates
        const skills = [...new Set(rawSkills.map(normalizeIntBonusPick).filter(Boolean))];
        // Skills paid by the INT modifier gain at that level (a half boost at 18+ gives none)
        const intBoostsAtLevel = getIntBonusSkillSlots(character, level);

        // Only keep skills if there are still INT boosts at this level
        if (intBoostsAtLevel > 0 && skills.length > 0) {
            validatedIntBonusSkills[level] = skills.slice(0, intBoostsAtLevel);
        }
    }

    // Get all valid skill names from validated intBonusSkills
    const allValidSkillNames = new Set<string>();
    Object.values(validatedIntBonusSkills).forEach(skills => {
        skills.forEach(skill => allValidSkillNames.add(skill));
    });

    // Get old skill names to find which ones were removed
    const oldSkillNames = new Set<string>();
    Object.values(character.intBonusSkills || {}).forEach(skills => {
        skills.forEach(skill => oldSkillNames.add(skill));
    });

    // Find removed skills (were in old but not in new)
    const removedSkills = [...oldSkillNames].filter(skill => !allValidSkillNames.has(skill));

    // Update skills: add new ones, downgrade removed ones to untrained
    const updatedSkills = [...character.skills];

    // Add or keep valid skills as trained
    for (const skillName of allValidSkillNames) {
        const existingSkill = updatedSkills.find(s => s.name.toLowerCase() === skillName.toLowerCase());

        if (!existingSkill) {
            // Find skill data to get ability score
            const skillData = skillsData.find(s => s.name.toLowerCase() === skillName.toLowerCase());
            if (skillData) {
                updatedSkills.push({
                    name: skillName,
                    ability: skillData.ability,
                    proficiency: 'trained',
                });
            }
        } else if (existingSkill.proficiency === 'untrained') {
            // Upgrade from untrained to trained
            existingSkill.proficiency = 'trained';
        }
    }

    // Downgrade removed skills to untrained (only if they were trained via INT bonus)
    for (const skillName of removedSkills) {
        const existingSkill = updatedSkills.find(s => s.name.toLowerCase() === skillName.toLowerCase());
        if (existingSkill && existingSkill.proficiency === 'trained') {
            // Check if this skill is NOT trained by other means (class, background, etc.)
            const classesList = getClasses();
            const classData = classesList.find((c) => c.id === character.classId);
            const autoTrainedSkills = classData?.trainedSkills || [];

            let backgroundSkills: string[] = [];
            if (character.backgroundId) {
                const bgData = backgrounds.find((b) => b.id === character.backgroundId);
                if (bgData?.trainedSkills) {
                    backgroundSkills = bgData.trainedSkills;
                }
            }

            const isAutoTrained = autoTrainedSkills.some((s: string) => s.toLowerCase() === skillName.toLowerCase()) ||
                backgroundSkills.some((s: string) => s.toLowerCase() === skillName.toLowerCase()) ||
                skillName.toLowerCase() === 'perception';

            // Only downgrade to untrained if not auto-trained by class/background
            if (!isAutoTrained) {
                existingSkill.proficiency = 'untrained';
            }
        }
    }

    return recalculateCharacter({
        ...character,
        skills: updatedSkills,
        intBonusSkills: validatedIntBonusSkills,
    });
}
