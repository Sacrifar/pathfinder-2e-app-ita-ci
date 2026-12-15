/**
 * Ability boosts as pure functions: what the «Ability Boosts» and «Level-Up Boosts» windows offer, and what the sheet
 * stores when they are applied. The windows and the sheet call these; the certification bench does too.
 */
import { ancestries, backgrounds, classes } from '../data';
import { getClasses } from '../data/pf2e-loader';
import { getEffectiveAncestryBoosts, sanitizeVoluntaryFlaws } from './ancestryBoosts';
import { recalculateCharacter } from './characterRecalculator';
import { getClassKeyAbilityOptions } from './classKeyAbility';
import { getClassTrainedSkills } from './classTrainedSkills';
import { getPsychicSuggestedClassBoost } from './psychicKeyBoost';
import { getIntBonusSkillSlots, recalculateAbilityScores } from './recalcAbilitiesSkills';
import type { AbilityName, Character, SkillProficiency } from '../types';

// ---------- Level 1 boosts ----------

export interface BoostSource {
    id: 'ancestry' | 'background' | 'class' | 'free';
    boosts: (AbilityName | 'free')[];
    flaws?: AbilityName[];
    selected: AbilityName[];
    required: number;
    /** When set, only these attributes can be picked (class key attribute with several options) */
    choices?: AbilityName[];
    /** Boosts the source always gives (ancestry fixed boosts): part of `selected`, never replaced by a pick */
    locked?: AbilityName[];
    /** Background with a boost to choose between these options (and a free one when `hasFreeBoost`) */
    backgroundOptions?: AbilityName[];
    hasFreeBoost?: boolean;
}

type BoostSourceInput = Pick<Character, 'ancestryId' | 'backgroundId' | 'classId' | 'abilityBoosts' | 'alternateAncestryBoosts'
    | 'psychicSubconsciousMind' | 'classSpecializationId' | 'eldritchTricksterArchetype'>;

/** Ancestry source: fixed boosts + the saved free picks (Alternate Ancestry Boosts: two free boosts) */
export function buildAncestryBoostSource(
    ancestry: { abilityBoosts: string[]; abilityFlaws: string[] },
    alternate: boolean,
    savedPicks: AbilityName[],
): BoostSource {
    const effective = getEffectiveAncestryBoosts(ancestry, alternate);
    const boosts = [...effective.boosts] as (AbilityName | 'free')[];
    const fixed = boosts.filter(b => b !== 'free') as AbilityName[];
    return {
        id: 'ancestry',
        boosts,
        flaws: [...effective.flaws],
        selected: [...fixed, ...savedPicks.filter(b => !!b && !fixed.includes(b))].slice(0, boosts.length),
        required: boosts.length,
        locked: fixed,
    };
}

/** The level 1 boost sources of the character, with what is already picked in each */
export function getBoostSources(character: BoostSourceInput): BoostSource[] {
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    const background = backgrounds.find(b => b.id === character.backgroundId);
    const classData = classes.find(c => c.id === character.classId);
    const sources: BoostSource[] = [];

    // Ancestry boosts
    if (ancestry) {
        sources.push(buildAncestryBoostSource(ancestry, !!character.alternateAncestryBoosts, character.abilityBoosts.ancestry));
    }

    // Background boosts - special handling
    // Background gives: 1 boost from 2 options, 1 free boost (it can be any attribute but the one picked from the options)
    if (background) {
        const backgroundBoosts = background.abilityBoosts as (AbilityName | 'free')[];
        const backgroundOptions = backgroundBoosts.filter(b => b !== 'free') as AbilityName[];
        const hasFree = backgroundBoosts.includes('free');
        let bgBoosts = [...character.abilityBoosts.background];
        // A single fixed option (e.g. Con only) is not a choice: propose it
        if (backgroundOptions.length === 1 && !bgBoosts[0]) bgBoosts = [backgroundOptions[0], bgBoosts[1] ?? ('' as AbilityName)];

        // bgBoosts[0] is chosen from the options (toggleBoostSource enforces it)
        // bgBoosts[1] is free: any attribute except bgBoosts[0]; it may be one of the other options

        // Rare backgrounds (Amnesiac, Discarded Duplicate) give three completely free boosts
        const freeCount = backgroundBoosts.filter(b => b === 'free').length;
        if (backgroundOptions.length === 0 && freeCount >= 2) {
            sources.push({ id: 'background', boosts: ['free'], selected: bgBoosts, required: freeCount });
        } else {
            sources.push({
                id: 'background',
                boosts: [...backgroundOptions, ...(hasFree ? ['free' as const] : [])],
                selected: bgBoosts,
                required: hasFree ? 2 : 1, // A background without a free boost gives a single boost
                backgroundOptions,
                hasFreeBoost: hasFree,
            });
        }
    }

    // Class boost
    if (classData) {
        // Psychic has no key attribute in the data: Intelligence or Charisma
        // getClassKeyAbilityOptions builds a new list on every call: the source below takes it as is (the only copy that matters)
        const keyAbility = getClassKeyAbilityOptions(classData.id, classData.keyAbility, character) as (AbilityName | 'free')[];

        // Validate saved class boost against current class options
        const savedClassBoost = character.abilityBoosts.class;
        // Psychic: key attribute of the chosen subconscious mind, proposed for the class boost
        const suggestedBoost = getPsychicSuggestedClassBoost({ classId: character.classId, psychicSubconsciousMind: character.psychicSubconsciousMind });
        let validSelected: AbilityName[];

        if (savedClassBoost && keyAbility.includes(savedClassBoost as AbilityName)) {
            // Saved boost is valid for this class
            validSelected = [savedClassBoost];
        } else if (keyAbility.length === 1 && keyAbility[0] !== 'free') {
            // Class has only one key ability option - auto-select it
            validSelected = [keyAbility[0] as AbilityName];
        } else if (suggestedBoost && keyAbility.includes(suggestedBoost)) {
            // Psychic: propose the key attribute of the chosen subconscious mind (still editable)
            validSelected = [suggestedBoost];
        } else {
            // Class has multiple options (free choice) - no auto-selection
            validSelected = [];
        }

        sources.push({
            id: 'class',
            boosts: keyAbility.length > 1 ? ['free' as const] : keyAbility,
            // Several options (Fighter, Psychic): only those can be picked, not any attribute
            choices: keyAbility.length > 1 ? (keyAbility as AbilityName[]) : undefined,
            selected: validSelected,
            required: 1,
        });
    }

    // 4 Free boosts at level 1
    sources.push({
        id: 'free',
        boosts: ['free', 'free', 'free', 'free'],
        selected: [...character.abilityBoosts.free],
        required: 4,
    });

    return sources;
}

/**
 * The source after clicking `ability`. `slotIndex` is used by a background with options (0: the option, 1: the free boost).
 * A click the window disables (an ability the source does not offer, or one it always gives) changes nothing.
 */
export function toggleBoostSource<T extends BoostSource>(source: T, ability: AbilityName, slotIndex?: number): T {
    // Special handling for background
    if (source.id === 'background' && source.backgroundOptions) {
        const backgroundOptions = source.backgroundOptions;
        const hasFree = source.hasFreeBoost || false;

        // Determine which slot is being modified
        if (slotIndex === 0) {
            // First slot: choose from the 2 background options
            if (!backgroundOptions.includes(ability)) return source; // Not a valid option
            return { ...source, selected: [ability, source.selected[1] || ('' as AbilityName)] };
        } else if (slotIndex === 1 && hasFree) {
            // Second slot: free boost (can't be the one selected in first slot)
            if (ability === source.selected[0]) return source; // Not allowed: same as first slot selection
            return { ...source, selected: [source.selected[0] || ('' as AbilityName), ability] };
        }
        return source;
    }

    // Only the abilities the source offers: its key abilities when it lists them (class), any when it has a free boost.
    // The ones it names itself (class with a single key attribute, fixed ancestry boosts) are always given: not a pick
    const offered = source.choices ? source.choices.includes(ability) : source.boosts.includes('free') || source.boosts.includes(ability);
    const given = !source.choices && source.boosts.includes(ability);
    if (!offered || given) return source;

    // Locked boosts (ancestry fixed ones) always stay: only the picks beside them change
    const locked = source.locked ?? [];
    if (locked.includes(ability)) return source;
    const picks = source.selected.filter(a => !locked.includes(a));
    const limit = source.required - locked.length;
    if (limit <= 0) return source;
    let newPicks: AbilityName[];

    if (picks.includes(ability)) {
        // Remove boost
        newPicks = picks.filter(a => a !== ability);
    } else if (picks.length >= limit) {
        // At the limit: the oldest pick is replaced
        newPicks = [...picks.slice(1), ability];
    } else {
        newPicks = [...picks, ability];
    }

    return { ...source, selected: [...locked, ...newPicks] };
}

/** `abilityBoosts` as picked in the sources; the level-up ones are kept */
export function boostsFromSources(sources: BoostSource[], levelUp: Character['abilityBoosts']['levelUp']): Character['abilityBoosts'] {
    const picked = (id: BoostSource['id']) => sources.find(src => src.id === id)?.selected ?? [];
    return {
        ancestry: picked('ancestry'),
        background: picked('background'),
        // No choice yet (several key attributes, none picked): leave it unset rather than inventing 'str'
        class: (picked('class')[0] ?? '') as AbilityName,
        free: picked('free'),
        levelUp,
    };
}

export function toggleVoluntaryFlaw(flaws: AbilityName[], ability: AbilityName, ancestryFlaws: AbilityName[]): AbilityName[] {
    return flaws.includes(ability)
        ? flaws.filter(a => a !== ability)
        : sanitizeVoluntaryFlaws([...flaws, ability], ancestryFlaws);
}

export interface BoostRuleOptions {
    alternateAncestryBoosts: boolean;
    voluntaryFlaws: AbilityName[];
}

/** Final scores with those picks: the same calculation the sheet runs (rules options, caps, level-up boosts included) */
export function previewBoostScores(character: Character, boosts: Character['abilityBoosts'], options: BoostRuleOptions): Character['abilityScores'] {
    return recalculateAbilityScores({
        ...character,
        abilityBoosts: boosts,
        alternateAncestryBoosts: options.alternateAncestryBoosts,
        voluntaryFlaws: options.voluntaryFlaws,
    }).abilityScores;
}

/**
 * Skills that stay trained whatever the Intelligence boosts do: class, background and Perception. The downgrades that use it
 * do not change the result today (recalculateCharacter rebuilds the skills): kept as the sheet did them.
 */
function freelyTrainedSkills(character: Character): Set<string> {
    const classData = getClasses().find(c => c.id === character.classId);
    const background = character.backgroundId ? backgrounds.find(b => b.id === character.backgroundId) : undefined;
    const names: string[] = [...getClassTrainedSkills(classData, character), ...(background?.trainedSkills ?? []), 'perception'];
    return new Set(names.map(s => s.toLowerCase()));
}

/** The character with the «Ability Boosts» window applied, recalculated */
export function applyAbilityBoosts(
    character: Character,
    scores: Character['abilityScores'],
    boosts: Character['abilityBoosts'],
    options?: BoostRuleOptions,
): Character {
    // The modal previews the same calculation recalculateCharacter runs, and the optional rules
    // (alternate ancestry boosts, voluntary flaws) are stored with the boosts
    const updated: Character = {
        ...character,
        abilityScores: scores,
        abilityBoosts: boosts,
        ...(options ? {
            alternateAncestryBoosts: options.alternateAncestryBoosts || undefined,
            voluntaryFlaws: options.voluntaryFlaws.length > 0 ? options.voluntaryFlaws : undefined,
        } : {}),
    };

    // Validate INT bonus skills: remove skills for levels that no longer have INT boosts
    if (character.intBonusSkills && Object.keys(character.intBonusSkills).length > 0) {
        const validatedIntBonusSkills: { [level: number]: string[] } = {};
        const removedSkillNames = new Set<string>();

        for (const [lvl, skills] of Object.entries(character.intBonusSkills)) {
            const level = parseInt(lvl);
            // Skills paid by the INT modifier gain at that level (a half boost at 18+ gives none)
            const intBoostsAtLevel = getIntBonusSkillSlots({ ...character, abilityBoosts: boosts }, level);

            if (intBoostsAtLevel > 0 && skills.length > 0) {
                // Keep skills for this level (truncate if needed)
                validatedIntBonusSkills[level] = skills.slice(0, intBoostsAtLevel);
            } else {
                // Mark these skills for removal
                skills.forEach(skill => removedSkillNames.add(skill));
            }
        }

        // Update skills array: downgrade removed skills to untrained
        if (removedSkillNames.size > 0) {
            const updatedSkills: SkillProficiency[] = [...character.skills];
            const kept = freelyTrainedSkills(character);

            for (const skillName of removedSkillNames) {
                const index = updatedSkills.findIndex(s => s.name.toLowerCase() === skillName.toLowerCase());
                const skill = updatedSkills[index];
                if (skill && skill.proficiency === 'trained' && !kept.has(skillName.toLowerCase())) {
                    updatedSkills[index] = { ...skill, proficiency: 'untrained' };
                }
            }

            updated.skills = updatedSkills;
        }

        updated.intBonusSkills = validatedIntBonusSkills;
    }

    // Always recalculate: HP, skills, saves and spell DCs all depend on the ability scores
    return recalculateCharacter(updated);
}

// ---------- Level-up boosts ----------

/** Gradual boosts: levels 2-5, 7-10, 12-15, 17-20 are the four blocks */
function blockStartLevel(level: number): number {
    if (level <= 5) return 2;
    if (level <= 10) return 7;
    if (level <= 15) return 12;
    return 17;
}

export interface LevelUpBoostRules {
    gradual: boolean;
    required: number;
    /** Gradual boosts: attributes already boosted in this block (the same one cannot be boosted twice) */
    usedInBlock: AbilityName[];
}

export function getLevelUpBoostRules(
    variantRules: Character['variantRules'] | undefined,
    levelUp: Character['abilityBoosts']['levelUp'] | undefined,
    level: number,
): LevelUpBoostRules {
    // Standard: 4 boosts at levels 5, 10, 15, 20
    // Gradual: 1 boost at levels 2,3,4,5, 7,8,9,10, 12,13,14,15, 17,18,19,20 (pause at 6,11,16)
    const gradual = variantRules?.gradualAbilityBoosts || false;
    const usedInBlock: AbilityName[] = [];
    if (gradual) {
        for (let l = blockStartLevel(level); l < level; l++) {
            // Skip pause levels (6, 11, 16) - levels where l % 5 == 1
            if (l % 5 === 1) continue;
            usedInBlock.push(...(levelUp?.[l as keyof typeof levelUp] ?? []));
        }
    }
    return { gradual, required: gradual ? 1 : 4, usedInBlock };
}

/** The picks after clicking `ability`: gradual boosts cannot add an ability already boosted in the block (`usedInBlock`) */
export function toggleLevelUpBoost(selected: AbilityName[], ability: AbilityName, required: number, usedInBlock: AbilityName[] = []): AbilityName[] {
    if (selected.includes(ability)) return selected.filter(a => a !== ability);
    if (usedInBlock.includes(ability)) return selected;
    return selected.length < required ? [...selected, ability] : selected;
}

/** The character with the boosts of `level` applied, recalculated */
export function applyLevelUpBoosts(character: Character, level: number, boosts: AbilityName[]): Character {
    // Build updated abilityBoosts
    const updatedAbilityBoosts = {
        ...character.abilityBoosts,
        levelUp: {
            ...character.abilityBoosts.levelUp,
            [level]: boosts,
        },
    };

    // Check if INT boosts were removed at this level
    // (counted as skill slots: a half boost at 18+ does not raise the INT modifier)
    const oldIntBoosts = getIntBonusSkillSlots(character, level);
    const newIntBoosts = getIntBonusSkillSlots({ ...character, abilityBoosts: updatedAbilityBoosts }, level);

    let updatedSkills = character.skills;
    let updatedIntBonusSkills = character.intBonusSkills || {};

    // If INT boosts were reduced, remove excess skills
    if (newIntBoosts < oldIntBoosts && character.intBonusSkills?.[level]) {
        const skillsAtLevel = character.intBonusSkills[level];
        const skillsToRemove = skillsAtLevel.slice(newIntBoosts); // Remove excess skills

        // Update intBonusSkills
        updatedIntBonusSkills = { ...updatedIntBonusSkills };
        if (newIntBoosts === 0) {
            // No INT boosts at this level anymore, remove all skills for this level
            delete updatedIntBonusSkills[level];
        } else {
            // Keep only the first newIntBoosts skills
            updatedIntBonusSkills[level] = skillsAtLevel.slice(0, newIntBoosts);
        }

        // Downgrade removed skills to untrained
        const kept = freelyTrainedSkills(character);
        updatedSkills = character.skills.map(skill => {
            if (skillsToRemove.some(s => s.toLowerCase() === skill.name.toLowerCase()) && skill.proficiency === 'trained'
                && !kept.has(skill.name.toLowerCase())) {
                return { ...skill, proficiency: 'untrained' as const };
            }
            return skill;
        });
    }

    return recalculateCharacter({
        ...character,
        abilityBoosts: updatedAbilityBoosts,
        skills: updatedSkills,
        intBonusSkills: updatedIntBonusSkills,
    });
}
