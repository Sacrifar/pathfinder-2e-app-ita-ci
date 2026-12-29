/**
 * Thaumaturge Simple Feat Helper Functions
 * Detection and value calculation functions for all Thaumaturge class feats
 */

import { Character } from '@/types/character';
import { hasImplement } from './thaumaturgeImplement';
import { getCraftingEntryValue } from './craftingSlots';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { classFeatSlotOf } from './classFeatureOf';
import { getActiveFeats } from './featSlotUsage';

/**
 * The character has the feat (by slug) among its effective feats (active and at or below the character's level). A saved `featId` is the
 * slug or the Foundry `_id` (AGENTS.md "Feat / item identifiers"): `characterHasEffectiveFeatId` resolves both from the data, so no `_id`
 * is written here. Named `hasEffectiveFeat` so that the slug audits (featSlugUnknown) recognise the call sites.
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// FEAT DETECTION FUNCTIONS
// ============================================

// Level 1 Feats

/**
 * Ammunition Thaumaturgy - Your esoteric ammunition bypasses physical resistance
 */
export function hasAmmunitionThaumaturgy(character: Character): boolean {
    return hasEffectiveFeat(character, 'ammunition-thaumaturgy');
}

/**
 * Haunt Ingenuity - Recall Knowledge as a free action once per round when you damage a creature
 */
export function hasHauntIngenuity(character: Character): boolean {
    return hasEffectiveFeat(character, 'haunt-ingenuity');
}

/**
 * Root to Life - Cast Nature's Path, death ward bonuses, con recovery with Dawn's Flower
 */
export function hasRootToLife(character: Character): boolean {
    return hasEffectiveFeat(character, 'root-to-life');
}

/**
 * Scroll Thaumaturgy - Activate scrolls of any tradition using thaumaturge class DC
 */
export function hasScrollThaumaturgy(character: Character): boolean {
    return hasEffectiveFeat(character, 'scroll-thaumaturgy');
}

// Level 2 Feats

/**
 * Call Implement - Teleport held implement to your hand from within 1 mile
 */
export function hasCallImplement(character: Character): boolean {
    return hasEffectiveFeat(character, 'call-implement');
}

/**
 * Esoteric Warden - Gain AC and save bonus when exploiting vulnerability
 */
export function hasEsotericWarden(character: Character): boolean {
    return hasEffectiveFeat(character, 'esoteric-warden');
}

/**
 * Talisman Esoterica - Create 2 talismans daily during preparations
 */
export function hasTalismanEsoterica(character: Character): boolean {
    return hasEffectiveFeat(character, 'talisman-esoterica');
}

/**
 * Get daily talisman slots from Talisman Esoterica
 */
export function getDailyTalismanSlots(character: Character): number {
    if (!hasTalismanEsoterica(character)) {
        return 0;
    }
    return 2; // Base: 2 talismans
}

/**
 * Get max talisman level from Talisman Esoterica
 */
export function getMaxTalismanLevel(character: Character): number {
    if (!hasTalismanEsoterica(character)) {
        return 0;
    }
    return Math.floor((character.level || 1) / 2);
}

/**
 * Turn Away Misfortune - Reroll a failed save once per day
 */
export function hasTurnAwayMisfortune(character: Character): boolean {
    return hasEffectiveFeat(character, 'turn-away-misfortune');
}

// Level 4 Feats

/**
 * Breached Defenses - Learn about and bypass creature resistances
 */
export function hasBreachedDefenses(character: Character): boolean {
    return hasEffectiveFeat(character, 'breached-defenses');
}

/**
 * Instructive Strike - Strike + Recall Knowledge on hit, +2 on crit
 */
export function hasInstructiveStrike(character: Character): boolean {
    return hasEffectiveFeat(character, 'instructive-strike');
}

/**
 * Paired Link - Gain second implement at level 4
 */
export function hasPairedLink(character: Character): boolean {
    return hasEffectiveFeat(character, 'paired-link');
}

/**
 * Thaumaturgic Ritualist - Cast rituals using Esoteric Lore
 */
export function hasThaumaturgicRitualist(character: Character): boolean {
    return hasEffectiveFeat(character, 'thaumaturgic-ritualist');
}

// Level 6 Feats

/**
 * One More Activation - Activate an item one extra time per day
 */
export function hasOneMoreActivation(character: Character): boolean {
    return hasEffectiveFeat(character, 'one-more-activation');
}

/**
 * Scroll Esoterica - Create 1st-rank scroll daily (2nd-rank at level 8+)
 */
export function hasScrollEsoterica(character: Character): boolean {
    return hasEffectiveFeat(character, 'scroll-esoterica');
}

/**
 * Get daily scroll slots from Scroll Esoterica chain
 */
export function getDailyScrollSlots(character: Character): number {
    let slots = 0;

    // Base Scroll Esoterica: 1 scroll (1st rank)
    if (hasEffectiveFeat(character, 'scroll-esoterica')) {
        slots += 1;
    }

    // Elaborate Scroll Esoterica (level 12): +1 scroll (3rd-4th rank)
    if (hasEffectiveFeat(character, 'elaborate-scroll-esoterica')) {
        slots += 1;
    }

    // Grand Scroll Esoterica (level 18): +1 scroll (6th-7th rank)
    if (hasEffectiveFeat(character, 'grand-scroll-esoterica')) {
        slots += 1;
    }

    return slots;
}

/**
 * Sympathetic Vulnerabilities - Apply weakness to nearby creatures of same type
 */
export function hasSympatheticVulnerabilities(character: Character): boolean {
    return hasEffectiveFeat(character, 'sympathetic-vulnerabilities');
}

// Level 8 Feats

/**
 * Cursed Effigy - Target takes -2 penalty to saves against thaumaturge abilities
 */
export function hasCursedEffigy(character: Character): boolean {
    return hasEffectiveFeat(character, 'cursed-effigy');
}

/**
 * Elaborate Talisman Esoterica - Create 4 talismans daily (6 with the second take)
 */
export function hasElaborateTalismanEsoterica(character: Character): boolean {
    return hasEffectiveFeat(character, 'elaborate-talisman-esoterica');
}

/**
 * Get enhanced daily talisman slots from Elaborate Talisman Esoterica
 */
export function getEnhancedDailyTalismanSlots(character: Character): number {
    // Elaborate Talisman Esoterica: 4 talismans instead of 2 (6 with the second take) -- from its crafting-entry rule
    return getCraftingEntryValue(character, 'talismanEsoterica', 'maxSlots', getDailyTalismanSlots(character));
}

// Level 10 Feats

/**
 * Share Weakness - Share mortal weakness with one ally
 */
export function hasShareWeakness(character: Character): boolean {
    return hasEffectiveFeat(character, 'share-weakness');
}

/**
 * Thaumaturge's Investiture - Protective investiture benefits
 */
export function hasThaumaturgesInvestiture(character: Character): boolean {
    return hasEffectiveFeat(character, 'thaumaturge\'s-investiture');
}

/**
 * Twin Weakness - Exploit two weaknesses on the same creature
 */
export function hasTwinWeakness(character: Character): boolean {
    return hasEffectiveFeat(character, 'twin-weakness');
}

// Level 12 Feats

/**
 * Elaborate Scroll Esoterica - Additional daily scroll (3rd-4th rank)
 */
export function hasElaborateScrollEsoterica(character: Character): boolean {
    return hasEffectiveFeat(character, 'elaborate-scroll-esoterica');
}

/**
 * Intensify Investiture - Use class DC for item activation saving throws
 */
export function hasIntensifyInvestiture(character: Character): boolean {
    return hasEffectiveFeat(character, 'intensify-investiture');
}

/**
 * Shared Warding - Share defensive benefits with nearby allies
 */
export function hasSharedWarding(character: Character): boolean {
    return hasEffectiveFeat(character, 'shared-warding');
}

/**
 * Thaumaturge's Demesne - Create a sanctified area with protective effects
 */
export function hasThaumaturgesDemesne(character: Character): boolean {
    return hasEffectiveFeat(character, 'thaumaturge\'s-demesne');
}

// Level 14 Feats

/**
 * Esoteric Reflexes - Extra reaction at start of turn for implement reactions
 */
export function hasEsotericReflexes(character: Character): boolean {
    return hasEffectiveFeat(character, 'esoteric-reflexes');
}

/**
 * Grand Talisman Esoterica - Affix two talismans to same item
 */
export function hasGrandTalismanEsoterica(character: Character): boolean {
    return hasEffectiveFeat(character, 'grand-talisman-esoterica');
}

/**
 * Trespass Teleportation - Teleport to enemies who teleport near you
 */
export function hasTrespassTeleportation(character: Character): boolean {
    return hasEffectiveFeat(character, 'trespass-teleportation');
}

// Level 16 Feats

/**
 * Implement's Flight - Fly Speed equal to land Speed while holding implement
 */
export function hasImplementsFlight(character: Character): boolean {
    return hasEffectiveFeat(character, 'implement\'s-flight');
}

/**
 * Seven-Part Link - Use implements to extend reach of abilities to 60 feet
 */
export function hasSevenPartLink(character: Character): boolean {
    return hasEffectiveFeat(character, 'seven-part-link');
}

/**
 * Sever Magic - Counter spells with successful attack roll
 */
export function hasSeverMagic(character: Character): boolean {
    return hasEffectiveFeat(character, 'sever-magic');
}

// Level 18 Feats

/**
 * Grand Scroll Esoterica - Additional daily scroll (6th-7th rank)
 */
export function hasGrandScrollEsoterica(character: Character): boolean {
    return hasEffectiveFeat(character, 'grand-scroll-esoterica');
}

/**
 * Implement's Assault - Attack with implement using highest weapon proficiency
 */
export function hasImplementsAssault(character: Character): boolean {
    return hasEffectiveFeat(character, 'implement\'s-assault');
}

// Level 20 Feats

/**
 * Ubiquitous Weakness - Share mortal weakness with all nearby allies
 */
export function hasUbiquitousWeakness(character: Character): boolean {
    return hasEffectiveFeat(character, 'ubiquitous-weakness');
}

/**
 * Unlimited Demesne - Expand and enhance Thaumaturge's Demesne
 */
export function hasUnlimitedDemesne(character: Character): boolean {
    return hasEffectiveFeat(character, 'unlimited-demesne');
}

/**
 * Wonder Worker - Pull奇迹 items from esoterica once per day
 */
export function hasWonderWorker(character: Character): boolean {
    return hasEffectiveFeat(character, 'wonder-worker');
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get all Thaumaturge class feats for display
 */
export function getThaumaturgeFeats(character: Character): string[] {
    // Dual Class: the Thaumaturge may be the second class (its feats in the 'secondClass' slot)
    const slot = classFeatSlotOf(character, 'Thaumaturge') ?? 'class';
    return getActiveFeats(character)
        .filter(f => f.slotType === slot)
        .map(f => f.featId);
}

/**
 * Check if character has implement-specific feat
 */
export function hasImplementSpecificFeat(character: Character, implementId: string): boolean {
    // Check for feats that require specific implements
    const implementFeats: Record<string, string[]> = {
        'shield': ['shield-block'],
    };

    const slugs = implementFeats[implementId] || [];
    return hasEffectiveFeat(character, ...slugs);
}

/**
 * Get implement reaction grants for Esoteric Reflexes
 */
export function getImplementReactions(character: Character): string[] {
    const reactions: string[] = [];

    if (hasImplement(character, 'mirror')) {
        reactions.push("Mirror's Reflection");
    }
    if (hasImplement(character, 'lantern')) {
        reactions.push('Dazzling Flash');
    }
    if (hasImplement(character, 'shield')) {
        reactions.push('Shield Block');
    }

    return reactions;
}

/**
 * Check if character can use Esoteric Reflexes bonus reaction
 */
export function canUseEsotericReflexesReaction(character: Character): boolean {
    return hasEsotericReflexes(character) && getImplementReactions(character).length > 0;
}

/**
 * Get scroll rank from Scroll Esoterica chain based on character level
 */
export function getScrollEsotericaRank(character: Character): number {
    const level = character.level || 1;

    // Scroll Esoterica: 1st-rank scroll at level 6, 2nd-rank at level 8+
    if (level >= 6 && level < 8) {
        return 1;
    }
    if (level >= 8 && level < 12) {
        return 2;
    }
    // Elaborate Scroll Esoterica: 3rd-rank at level 12, 4th-rank at level 14+
    if (level >= 12 && level < 14) {
        return 3;
    }
    if (level >= 14 && level < 18) {
        return 4;
    }
    // Grand Scroll Esoterica: 6th-rank at level 18, 7th-rank at level 20+
    if (level >= 18 && level < 20) {
        return 6;
    }
    if (level >= 20) {
        return 7;
    }

    return 0;
}

/**
 * Get daily scroll crafting details
 */
export function getDailyScrollCrafting(character: Character): Array<{ rank: number; count: number }> {
    const crafting: Array<{ rank: number; count: number }> = [];
    const level = character.level || 1;

    // Scroll Esoterica
    if (level >= 6) {
        const rank = level >= 8 ? 2 : 1;
        crafting.push({ rank, count: 1 });
    }

    // Elaborate Scroll Esoterica (level 12)
    if (level >= 12) {
        const rank = level >= 14 ? 4 : 3;
        crafting.push({ rank, count: 1 });
    }

    // Grand Scroll Esoterica (level 18)
    if (level >= 18) {
        const rank = level >= 20 ? 7 : 6;
        crafting.push({ rank, count: 1 });
    }

    return crafting;
}

/**
 * Get daily talisman crafting details
 */
export function getDailyTalismanCrafting(character: Character): { maxLevel: number; count: number } {
    const level = character.level || 1;
    let count = 0;

    if (hasEffectiveFeat(character, 'talisman-esoterica')) {
        count = 2;
    }
    if (hasEffectiveFeat(character, 'elaborate-talisman-esoterica')) {
        count = 3;
    }

    return {
        maxLevel: Math.floor(level / 2),
        count,
    };
}

/**
 * Diverse Lore - Take -2 penalty to Recall Knowledge with Esoteric Lore for any topic
 */
export function hasDiverseLore(character: Character): boolean {
    return hasEffectiveFeat(character, 'diverse-lore');
}

/**
 * Divine Disharmony - Use Charisma instead of Wisdom for Religion checks to identify divine magic
 */
export function hasDivineDisharmony(character: Character): boolean {
    return hasEffectiveFeat(character, 'divine-disharmony');
}

/**
 * Intense Implement - Strengthen implement abilities
 */
export function hasIntenseImplement(character: Character): boolean {
    return hasEffectiveFeat(character, 'intense-implement');
}
