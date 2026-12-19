/**
 * Sorcerer Feat Detection Functions
 * Helper functions to detect Sorcerer class feats.
 *
 * Remaster: the sorcerer feats of the data are listed in src/data/pf2e/feats/class/sorcerer. Detectors for feats that do not exist in
 * the data (invented or pre-Remaster slugs) were removed in 2026-11 (audit featSlugUnknown): they never matched anything and nobody called
 * them. Signature Spell Expansion, Crossblooded Evolution, the evolutions and Blood Magic live in their own modules
 * (spellHeightening, sorcererCrossblood, sorcererEvolutions, sorcererBloodMagic).
 */

import { Character } from '@/types/character';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';
import { getEffectiveFeats } from './featSlotUsage';

// Badge of SorcererModal: Arcane School Spell is the Wizard Dedication feat (level 4). The Familiar Spell and Wild Magic badges were
// removed (2026-11-19): they are not feats of the Remaster data.
export function hasArcaneSchoolSpell(character: Character): boolean {
    return characterHasEffectiveFeatId(character, 'arcane-school-spell');
}

/** Reach Spell (shared class feat, level 1). */
export function hasReachSpell(character: Character): boolean {
    return characterHasEffectiveFeatId(character, 'reach-spell');
}

/** Arcane Evolution (level 4). */
export function hasArcaneEvolution(character: Character): boolean {
    return characterHasEffectiveFeatId(character, 'arcane-evolution');
}

/** Cantrip Expansion (shared class feat, level 2). */
export function hasCantripExpansion(character: Character): boolean {
    return characterHasEffectiveFeatId(character, 'cantrip-expansion');
}

/** Bloodline Focus (liv 12): il Refocus riempie tutta la riserva di focus. */
export function hasBloodlineFocus(character: Character): boolean {
    // an entry saved without `level` counts from level 12, the level of the feat itself (as before)
    return getEffectiveFeats(character).some(feat => featIdMatches(feat.featId, 'bloodline-focus') && (feat.level ?? 12) <= (character.level || 1));
}
