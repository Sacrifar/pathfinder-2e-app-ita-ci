import { isCustomId } from './customPack';
import type { AbilityName, Character } from '../types';
import { ancestries, classes } from '../data';
import { getAncestryFreePicks, getEffectiveAncestryBoosts, getForcedBackgroundBoost, sanitizeVoluntaryFlaws } from './ancestryBoosts';
import { getAppliedLevelUpBoosts } from './levelUpBoosts';
import { withPsychicMindBoost } from './psychicKeyBoost';
import { getBoostBackground, specialBackgroundBoosts } from './backgroundBoosts';

/** Starting picks and level boosts only. The caller supplies the Rogue key in the appropriate class view. */
export function abilityScoresBeforeGear(character: Character, rogueKey?: AbilityName) {
    // Start with base 10 in all abilities, unless a manual starting score (rolled stats) is set
    const manual = character.abilityBaseScores ?? {};
    const baseOf = (a: AbilityName) => (typeof manual[a] === 'number' && Number.isFinite(manual[a]) ? manual[a]! : 10);
    const baseScores: Record<AbilityName, number> = {
        str: baseOf('str'),
        dex: baseOf('dex'),
        con: baseOf('con'),
        int: baseOf('int'),
        wis: baseOf('wis'),
        cha: baseOf('cha'),
    };

    // Apply ancestry boosts and flaws (Alternate Ancestry Boosts replaces them with two free boosts)
    const ancestry = ancestries.find(a => a.id === character.ancestryId);
    const effectiveAncestry = getEffectiveAncestryBoosts(ancestry, character.alternateAncestryBoosts);
    if (ancestry) {
        // Apply flaws
        for (const flaw of effectiveAncestry.flaws) {
            baseScores[flaw] -= 2;
        }

        // Apply fixed boosts (non-free)
        for (const boost of effectiveAncestry.boosts) {
            if (boost !== 'free') {
                baseScores[boost as AbilityName] = applyAbilityBoost(baseScores[boost as AbilityName]);
            }
        }
    }

    // Voluntary flaws (optional rule): -2 on attributes that do not already have an ancestry flaw
    for (const flaw of sanitizeVoluntaryFlaws(character.voluntaryFlaws, effectiveAncestry.flaws)) {
        baseScores[flaw] -= 2;
    }

    // The saved list may also hold the fixed boosts (already applied above from the ancestry data): count free picks only
    if (character.abilityBoosts?.ancestry && (ancestry || !isCustomId(character.ancestryId))) {
        const freePicks = ancestry
            ? getAncestryFreePicks(character.abilityBoosts.ancestry, effectiveAncestry.boosts)
            : character.abilityBoosts.ancestry;
        for (const boost of freePicks) {
            if (boost) {
                baseScores[boost as AbilityName] = applyAbilityBoost(baseScores[boost as AbilityName]);
            }
        }
    }

    // Apply background boosts
    const background = getBoostBackground(character.backgroundId);
    if (background && character.abilityBoosts?.background) {
        const bgBoosts = specialBackgroundBoosts(background, character)?.selected ?? [...character.abilityBoosts.background];
        // A single fixed option is not a choice: it applies even if the slot was never saved
        const forcedBg = getForcedBackgroundBoost(background);
        if (forcedBg && !bgBoosts[0]) bgBoosts[0] = forcedBg;
        for (const boost of bgBoosts) {
            if (boost) {
                baseScores[boost] = applyAbilityBoost(baseScores[boost]);
            }
        }
    }

    // Apply class boost (key ability)
    const classData = classes.find((c) => c.id === character.classId);
    const selected = withPsychicMindBoost(character, character.psychicSubconsciousMind)?.class;
    if (classData && selected) {
        const classBoost = rogueKey ?? selected;
        baseScores[classBoost] = applyAbilityBoost(baseScores[classBoost]);
    }

    // Apply free boosts (level 1)
    if (character.abilityBoosts?.free) {
        for (const boost of character.abilityBoosts.free) {
            if (boost) {
                baseScores[boost] = applyAbilityBoost(baseScores[boost]);
            }
        }
    }

    // Apply level-up boosts (levels reached and valid for the active variant, see getAppliedLevelUpBoosts)
    for (const [, levelBoosts] of getAppliedLevelUpBoosts(character)) {
        for (const boost of levelBoosts) {
            if (boost) {
                baseScores[boost] = applyAbilityBoost(baseScores[boost]);
            }
        }
    }

    return baseScores;
}

/**
 * Apply a single ability boost following PF2e rules
 */
function applyAbilityBoost(currentScore: number): number {
    if (currentScore >= 18) {
        return currentScore + 1;
    } else {
        return currentScore + 2;
    }
}
