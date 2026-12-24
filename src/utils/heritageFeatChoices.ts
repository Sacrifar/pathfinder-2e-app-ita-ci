/**
 * Heritage Feat Choices System
 *
 * This module handles heritages that grant feats through ChoiceSet rules.
 * Unlike heritage innate spells (handled in innateSpellSources.ts), this system
 * manages heritages that grant feats (like Ancient Elf granting multiclass dedication).
 *
 * Example: Ancient Elf Heritage
 * - ChoiceSet: Select a multiclass dedication feat
 * - GrantItem: Grants the selected feat (ignoring level prerequisite)
 *
 * IMPORTANT: BUILDER MODE SUPPORT
 * ================================
 * The character builder allows changing heritage at any time.
 * When heritage changes:
 * - Old heritage feat is removed
 * - New heritage feat is added
 * - All effects are recalculated from scratch
 */

import type { Character, CharacterFeat } from '../types';
import { getFeats, getHeritageById, getClasses, type LoadedFeat, type LoadedHeritage, getFeatById } from '../data/pf2e-loader';
import { HERITAGE_GRANT_PREFIX } from './originGrants';
import { isInactiveSecondClassGrant } from './featSlotUsage';

/** Feat picked through a heritage ChoiceSet (Versatile Human, Ancient Elf): source 'heritage', grantedBy = heritage id. */
export function isHeritagePickFeat(f: CharacterFeat): boolean {
    return f.source === 'heritage' && !!f.grantedBy && !f.grantedBy.startsWith(HERITAGE_GRANT_PREFIX);
}

/** The heritage-picked feat of the character, if any. */
export function getHeritagePickFeat(character: Pick<Character, 'feats'>): CharacterFeat | undefined {
    return (character.feats || []).find(isHeritagePickFeat);
}

/**
 * Removes the heritage-picked feat and the bonus feats it granted (builder invariant: this is a replacement
 * of the pick, not a level-based deletion).
 */
export function removeHeritagePickFeats(character: Character): Character {
    const feats = character.feats || [];
    const picks = feats.filter(isHeritagePickFeat);
    if (picks.length === 0) return character;
    const aliases = new Set<string>();
    for (const p of picks) {
        aliases.add(p.featId);
        const feat = getFeatById(p.featId);
        if (feat) { aliases.add(feat.id); if (feat.rawId) aliases.add(feat.rawId); }
    }
    return {
        ...character,
        feats: feats.filter(f => !isHeritagePickFeat(f) && !(f.source === 'bonus' && !!f.grantedBy && aliases.has(f.grantedBy))),
    };
}

/**
 * Heritage feat choice configuration
 */
export interface HeritageFeatChoice {
    flag: string;           // Flag name from ChoiceSet (e.g., "ancientElf")
    prompt: string;         // Selection prompt
    filter: {
        category?: string;  // Feat category filter (e.g., "class")
        traits?: string[];  // Required traits (e.g., ["dedication", "multiclass"])
        level?: number;     // Feat level filter (e.g., 1 for level 1 feats)
    };
}

/**
 * Parse heritage feat choices from heritage rules
 * Looks for ChoiceSet rules in the heritage
 */
export function parseHeritageFeatChoices(heritage: LoadedHeritage): HeritageFeatChoice[] {
    const choices: HeritageFeatChoice[] = [];

    if (!heritage.rules || !Array.isArray(heritage.rules)) {
        return choices;
    }

    for (const rule of heritage.rules) {
        if (rule.key === 'ChoiceSet' && rule.choices?.itemType === 'feat') {
            const choice: HeritageFeatChoice = {
                flag: rule.flag || 'choice',
                prompt: rule.prompt || 'Choose',
                filter: {},
            };

            // Parse filter
            if (rule.choices.filter && Array.isArray(rule.choices.filter)) {
                for (const filterItem of rule.choices.filter) {
                    if (typeof filterItem === 'string') {
                        const parts = filterItem.split(':');
                        if (parts[0] === 'item' && parts[1] === 'category') {
                            choice.filter.category = parts[2];
                        }
                        if (parts[0] === 'item' && parts[1] === 'trait') {
                            choice.filter.traits = choice.filter.traits || [];
                            choice.filter.traits.push(parts[2]);
                        }
                        if (parts[0] === 'item' && parts[1] === 'level') {
                            choice.filter.level = parseInt(parts[2], 10);
                        }
                    }
                }
            }

            choices.push(choice);
        }
    }

    return choices;
}

/**
 * Get available feat options for a heritage choice
 */
export function getHeritageFeatOptions(
    choice: HeritageFeatChoice,
    character: Character
): LoadedFeat[] {
    const allFeats = getFeats();
    let filteredFeats = allFeats;

    // Filter by level
    if (choice.filter.level !== undefined) {
        filteredFeats = filteredFeats.filter(f => f.level === choice.filter.level);
    }

    // Filter by category
    if (choice.filter.category) {
        filteredFeats = filteredFeats.filter(f => f.category === choice.filter.category);
    }

    // Filter by traits (all must be present)
    if (choice.filter.traits && choice.filter.traits.length > 0) {
        filteredFeats = filteredFeats.filter(f =>
            choice.filter.traits!.every(trait =>
                f.traits.map(t => t.toLowerCase()).includes(trait.toLowerCase())
            )
        );
    }

    // Filter out character's own class dedication feats
    // (Ancient Elf says "Choose a class other than your own")
    if (character.classId) {
        const classes = getClasses();
        const characterClass = classes.find((c) => c.id === character.classId);

        if (characterClass) {
            const className = characterClass.name.toLowerCase();
            filteredFeats = filteredFeats.filter(f =>
                !f.name.toLowerCase().includes(className)
            );
        }
    }

    return filteredFeats;
}

/**
 * Apply heritage feat to character
 * Adds the granted feat as a heritage feat at level 1
 * This ensures it's always active regardless of character level
 */
export function applyHeritageFeat(
    character: Character,
    heritageId: string,
    featId: string,
    choices?: Record<string, string>
): Character {
    const feat = getFeatById(featId);

    if (!feat) {
        console.warn(`[applyHeritageFeat] Feat not found: ${featId}`);
        return character;
    }

    const updated = { ...character };

    // Remove any existing heritage feat from this heritage
    if (updated.feats) {
        updated.feats = updated.feats.filter(f =>
            !(f.source === 'heritage' && f.grantedBy === heritageId)
        );
    } else {
        updated.feats = [];
    }

    // Add the new feat as a heritage feat
    const heritageFeat: CharacterFeat = {
        featId: featId,
        level: 1,  // Heritage feats are effectively level 1
        source: 'heritage',
        slotType: 'ancestry',
        grantedBy: heritageId,  // Track which heritage granted this feat
        choices: choices ? Object.values(choices) : [],
        ...(choices ? { choiceMap: choices } : {}),
    };

    updated.feats.push(heritageFeat);

    // Store the choice in heritageChoice for persistence
    updated.heritageChoice = featId;

    console.log(`[applyHeritageFeat] Added heritage feat: ${feat.name} from ${heritageId}`);

    return updated;
}

/**
 * Remove heritage feat when heritage changes
 */
export function removeHeritageFeat(
    character: Character,
    heritageId: string
): Character {
    const updated = { ...character };

    if (!updated.feats) return updated;

    // Remove feats granted by this heritage
    updated.feats = updated.feats.filter(f =>
        !(f.source === 'heritage' && f.grantedBy === heritageId)
    );

    // Clear heritage choice if it was set
    if (updated.heritageChoice) {
        updated.heritageChoice = undefined;
    }

    console.log(`[removeHeritageFeat] Removed heritage feat from ${heritageId}`);

    return updated;
}

/**
 * Check if a heritage grants a feat choice
 */
export function heritageHasFeatChoice(heritageId: string): boolean {
    const heritage = getHeritageById(heritageId);

    if (!heritage || !heritage.rules) {
        return false;
    }

    return heritage.rules.some((rule) => {
        const choices = rule.choices as { itemType?: string } | undefined;
        return rule.key === 'ChoiceSet' && choices?.itemType === 'feat';
    });
}

/**
 * Get heritage feat choices for a heritage
 */
export function getHeritageFeatChoices(heritageId: string): HeritageFeatChoice[] {
    const heritage = getHeritageById(heritageId);

    if (!heritage) {
        return [];
    }

    return parseHeritageFeatChoices(heritage);
}

/**
 * Check if a heritage ID has feat choices
 * Convenience function for CharacterBuilder
 */
export function isInnateFeatSource(heritageId: string): boolean {
    return heritageHasFeatChoice(heritageId);
}

/**
 * Ids (stored featId and slug of Foundry-_id-stored feats) of the feats the character already owns, for the
 * "already selected" state of the feat browser. `replacingFeatId` is the entry being replaced by the current pick
 * (the heritage feat pick replaces itself), so it does not count as owned.
 */
export function getOwnedFeatIds(
    feats: ReadonlyArray<Pick<CharacterFeat, 'featId' | 'grantedBy'>> | undefined,
    replacingFeatId?: string,
    variantRules?: Character['variantRules'],
): Set<string> {
    const stored = new Set((feats || []).filter(f => (!replacingFeatId || f.featId !== replacingFeatId)
        && !isInactiveSecondClassGrant({ variantRules }, f)).map(f => f.featId));
    const owned = new Set(stored);
    for (const f of getFeats()) {
        if (f.rawId && stored.has(f.rawId)) owned.add(f.id);
    }
    return owned;
}
