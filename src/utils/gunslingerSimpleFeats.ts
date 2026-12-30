/**
 * Gunslinger Simple Feats Utility Functions
 * Helper functions for detecting Gunslinger feats and calculating their effects
 *
 * Detectors of the Gunslinger class feats of the data (Remaster) that gunslingerWay.ts does NOT have: single source of truth for the
 * rest of the detectors (Sword and Pistol, Blast Lock, Deadeye…), the class features (`hasAdvancedDeed`…) and `isGunslinger` is
 * gunslingerWay.ts (the one the app uses): import them from there. Each detector here recognises the saved feat by slug AND by Foundry `_id`
 * (AGENTS.md "Feat / item identifiers"); the slugs are the loader's (apostrophes and `!` included, e.g. `come-at-me!`).
 * Gunslinger class feats with no detector in either file (Bullet and a Broadside, Seize an Advantage, Bullet Split, Grit and Tenacity,
 * Stab and Blast, Blast Tackle, Unerring Shot) have no caller either.
 */

import type { Character } from '../types/character';
import { getClassFeatIds } from './classFeatEntries';
import { characterHasEffectiveFeatId } from './featIdMatch';
import { isGunslinger } from './gunslingerWay';

/**
 * The character has the feat (by slug) among its EFFECTIVE feats (active, at or below the character's level). A saved `featId` is the slug or
 * the Foundry `_id`: `characterHasEffectiveFeatId` resolves both from the data, so no `_id` is written here.
 * (Named `hasEffectiveFeat` on purpose: the audit scanners recognise this helper name.)
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// LEVEL 1 FEATS
// ============================================

/** Cover Fire (Level 1) */
export function hasCoverFire(character: Character): boolean {
    return hasEffectiveFeat(character, 'cover-fire');
}

/** Hit the Dirt! (Level 1) */
export function hasHitTheDirt(character: Character): boolean {
    return hasEffectiveFeat(character, 'hit-the-dirt!');
}

// ============================================
// LEVEL 6 FEATS
// ============================================

/** Cauterize (Level 6) */
export function hasCauterize(character: Character): boolean {
    return hasEffectiveFeat(character, 'cauterize');
}

/** Drifter's Juke (Level 6) */
export function hasDriftersJuke(character: Character): boolean {
    return hasEffectiveFeat(character, 'drifter\'s-juke');
}

/** Munitions Machinist (Level 6) */
export function hasMunitionsMachinist(character: Character): boolean {
    return hasEffectiveFeat(character, 'munitions-machinist');
}

/** Nightwave Springing Reload (Level 6) */
export function hasNightwaveSpringReload(character: Character): boolean {
    return hasEffectiveFeat(character, 'nightwave-springing-reload');
}

/** Phalanx Breaker (Level 6) */
export function hasPhalanxBreaker(character: Character): boolean {
    return hasEffectiveFeat(character, 'phalanx-breaker');
}

/** Pistolero's Challenge (Level 6) */
export function hasPistolerosChallenge(character: Character): boolean {
    return hasEffectiveFeat(character, 'pistolero\'s-challenge');
}

/** Scatter Blast (Level 6) */
export function hasScatterBlast(character: Character): boolean {
    return hasEffectiveFeat(character, 'scatter-blast');
}

/** Sniper's Aim (Level 6) */
export function hasSnipersAim(character: Character): boolean {
    return hasEffectiveFeat(character, 'sniper\'s-aim');
}

// ============================================
// LEVEL 8 FEATS
// ============================================

/** Leap and Fire (Level 8) */
export function hasLeapAndFire(character: Character): boolean {
    return hasEffectiveFeat(character, 'leap-and-fire');
}

/** Smoke Curtain (Level 8) */
export function hasSmokeCurtain(character: Character): boolean {
    return hasEffectiveFeat(character, 'smoke-curtain');
}

// ============================================
// LEVEL 10 FEATS
// ============================================

/** Deflecting Shot (Level 10) */
export function hasDeflectingShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'deflecting-shot');
}

/** Penetrating Fire (Level 10) */
export function hasPenetratingFire(character: Character): boolean {
    return hasEffectiveFeat(character, 'penetrating-fire');
}

/** Precious Munitions (Level 10) */
export function hasPreciousMunitions(character: Character): boolean {
    return hasEffectiveFeat(character, 'precious-munitions');
}

/** Rebounding Assault (Level 10) */
export function hasReboundingAssault(character: Character): boolean {
    return hasEffectiveFeat(character, 'rebounding-assault');
}

/** Redirecting Shot (Level 10) */
export function hasRedirectingShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'redirecting-shot');
}

/** Twin Shot Knockdown (Level 10) */
export function hasTwinShotKnockdown(character: Character): boolean {
    return hasEffectiveFeat(character, 'twin-shot-knockdown');
}

// ============================================
// LEVEL 12 FEATS
// ============================================

/** Blood in the Air (Level 12) */
export function hasBloodInTheAir(character: Character): boolean {
    return hasEffectiveFeat(character, 'blood-in-the-air');
}

/** Flesh Wound (Level 12) */
export function hasFleshWound(character: Character): boolean {
    return hasEffectiveFeat(character, 'flesh-wound');
}

/** Shattering Shot (Level 12) */
export function hasShatteringShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'shattering-shot');
}

/** Shooter's Camouflage (Level 12) */
export function hasShootersCamouflage(character: Character): boolean {
    return hasEffectiveFeat(character, 'shooter\'s-camouflage');
}

/** Unshakable Grit (Level 12) */
export function hasUnshakableGrit(character: Character): boolean {
    return hasEffectiveFeat(character, 'unshakable-grit');
}

// ============================================
// LEVEL 14 FEATS
// ============================================

/** Come at Me! (Level 14) */
export function hasComeAtMe(character: Character): boolean {
    return hasEffectiveFeat(character, 'come-at-me!');
}

/** Dance of Thunder (Level 14) */
export function hasDanceOfThunder(character: Character): boolean {
    return hasEffectiveFeat(character, 'dance-of-thunder');
}

/** Disruptive Blur (Level 14) */
export function hasDisruptiveBlur(character: Character): boolean {
    return hasEffectiveFeat(character, 'disruptive-blur');
}

/** Showstopper (Level 14) */
export function hasShowstopper(character: Character): boolean {
    return hasEffectiveFeat(character, 'showstopper');
}

/** Triggerbrand Blitz (Level 14) */
export function hasTriggerbrandBlitz(character: Character): boolean {
    return hasEffectiveFeat(character, 'triggerbrand-blitz');
}

/** Two-Weapon Fusillade (Level 14) */
export function hasTwoWeaponFusillade(character: Character): boolean {
    return hasEffectiveFeat(character, 'two-weapon-fusillade');
}

// ============================================
// LEVEL 16 FEATS
// ============================================

/** Instant Return (Level 16) */
export function hasInstantReturn(character: Character): boolean {
    return hasEffectiveFeat(character, 'instant-return');
}

/** Ricochet Master (Level 16) */
export function hasRicochetMaster(character: Character): boolean {
    return hasEffectiveFeat(character, 'ricochet-master');
}

// ============================================
// LEVEL 18 FEATS
// ============================================

/** Piercing Critical (Level 18) */
export function hasPiercingCritical(character: Character): boolean {
    return hasEffectiveFeat(character, 'piercing-critical');
}

/** Reach for the Stars (Level 18) */
export function hasReachForTheStars(character: Character): boolean {
    return hasEffectiveFeat(character, 'reach-for-the-stars');
}

// ============================================
// LEVEL 20 FEATS
// ============================================

/** Slinger's Reflexes (Level 20) */
export function hasSlingersReflexes(character: Character): boolean {
    return hasEffectiveFeat(character, 'slinger\'s-reflexes');
}

// ============================================
// CLASS FEATURES (only the one gunslingerWay.ts does not have)
// ============================================

/**
 * Shootist's Edge (Level 17)
 * Extra precision damage with all attacks.
 */
export function hasShootistsEdge(character: Character): boolean {
    return character.level >= 17 && isGunslinger(character);
}

// ============================================
// UTILITY FUNCTIONS
// ============================================

/**
 * Get the number of Gunslinger feats the character has
 */
export function getGunslingerFeatCount(character: Character): number {
    return getGunslingerFeats(character).length;
}

/**
 * Get all Gunslinger feats for display (talenti di classe presi al livello attuale o prima: vedi getClassFeatEntries)
 */
export function getGunslingerFeats(character: Character): string[] {
    return getClassFeatIds(character, { trait: 'gunslinger' });
}
