import { Character } from '../types';
import { getClasses } from '../data/pf2e-loader';
import { backgrounds, skills as skillsData } from '../data';
import { recalculateCharacter } from './characterRecalculator';
import { getKeptIntBonusSlots, recalculateSkills } from './recalcAbilitiesSkills';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { applyCustomProficiencies } from './customEffects';
import { hasFixedRankLore } from './fixedRankLores';
import { withValidFeats } from './ignoredFeats';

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
    const probe = applyCustomProficiencies(recalculateSkills(withValidFeats({ ...character, level: Math.max(character.level, level), intBonusSkills: others })));
    const unavailable = new Set<string>(NON_PICKABLE);
    for (const s of probe.skills) if (s.proficiency !== 'untrained') unavailable.add(s.name.toLowerCase());
    for (const name of keptPicksOfOtherLevels(character, level)) unavailable.add(name);
    return unavailable;
}

/**
 * The picks (lowercase) the other levels keep: also the dormant ones (Gradual Ability Boosts switched), which come back with
 * the variant and train their skill once, so a second level cannot take the same skill. Without `level`, the picks of every level
 * (the 1st-level training does not take them either)
 */
export function keptPicksOfOtherLevels(character: Character, level?: number): Set<string> {
    const kept = new Set<string>();
    for (const [lvl, picks] of Object.entries(character.intBonusSkills || {})) {
        if (Number(lvl) === level) continue;
        for (const p of picks.slice(0, getKeptIntBonusSlots(character, Number(lvl)))) {
            const name = normalizeIntBonusPick(p).toLowerCase();
            if (name) kept.add(name);
        }
    }
    return kept;
}

/**
 * The picks of `level` (lowercase) that train nothing: initial training or another level keeps them too, or they are a Lore
 * whose rank a feat of the character fixes (Gossip Lore, fixedRankLores). They stay saved but the slot waits for another skill (the
 * plan shows it to complete, the window does not confirm it)
 */
export function getIntBonusPickCollisions(character: Character, level: number, picks = character.intBonusSkills?.[level] ?? []): string[] {
    if (!picks.length) return [];
    const others = keptPicksOfOtherLevels(character, level);
    // Let every initial choice stand, even a typed Lore or the last mandatory option.
    // Flag the later INT slot instead. A later increase to Expert must not invalidate it.
    const first = withValidFeats({ ...character, level: 1, intBonusSkills: {} });
    const initial = applyCustomProficiencies(recalculateSkills(first, { beforeIncreasesOf: 1 }));
    for (const skill of initial.skills) {
        if (skill.proficiency !== 'untrained') others.add(skill.name.toLowerCase());
    }
    // A slot above the character's level is judged on the build that reaches it
    const atLevel = Math.max(character.level, level);
    return picks.map(p => normalizeIntBonusPick(p).toLowerCase()).filter(p => p && (others.has(p) || hasFixedRankLore(character, p, atLevel)));
}

/** A pending edit may carry the newer sheet checked by the modal, before the page receives its storage event. */
export interface IntBonusSkillEdit {
    [level: number]: string[];
    latestSheet?: Character;
}

/**
 * Applies the skills trained by Intelligence boosts at level-up: keeps the levels that have INT boosts with either rule for
 * Gradual Ability Boosts (the dormant ones stay saved, getKeptIntBonusSlots), trains the chosen skills and untrains the ones
 * no longer chosen (unless class or background trains them).
 */
export function applyIntBonusSkills(current: Character, edit: IntBonusSkillEdit): Character {
    // Keep the snapshot out of the level map and the saved character.
    const { latestSheet: character = current, ...intBonusSkills } = edit;
    // Validate: remove skills for levels that don't have INT boosts anymore
    const validatedIntBonusSkills: { [level: number]: string[] } = {};
    for (const [lvl, rawSkills] of Object.entries(intBonusSkills)) {
        const level = parseInt(lvl);
        // Canonical names, no generic "Lore", no duplicates
        const skills = [...new Set(rawSkills.map(normalizeIntBonusPick).filter(Boolean))];
        // Skills paid by the INT modifier gain at that level (a half boost at 18+ gives none), now or with the variant switched
        const intBoostsAtLevel = getKeptIntBonusSlots(character, level);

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

    // Update skills: add new ones, downgrade removed ones to untrained. Copies of the rows: the sheet passed in never changes
    const updatedSkills = character.skills.map(s => ({ ...s }));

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
