/**
 * Wizard Simple Feats Utility Functions
 * Helper functions for detecting Wizard feats and calculating their effects
 *
 * Detectors of the Wizard class feats of the data (Remaster) plus Arcane Breadth (Wizard archetype), all through `hasEffectiveFeat`: the saved
 * feat is recognised by slug AND by Foundry `_id` (AGENTS.md "Feat / item identifiers"); slugs are the loader's (`archwizard's-might`).
 * Most Wizard feats work through the existing feat processing system, but some require special handling for spellbook mechanics, school
 * spells and thesis abilities. Removed (sf2-slug-wizard-witch): «Fae Familiar» (no such feat in the data) and the duplicates, without callers,
 * of detectors that live in the module the app uses: `hasSpellMastery` / `hasReclaimSpell` (wizardSpellbook.ts), `hasBondConservation`
 * (wizardBond.ts), `hasIrresistibleMagic` (wizardSpellshape.ts). The one-line descriptions that used to sit above each detector were generic summaries that do not match
 * the Remaster text, so only the feat name and level are kept.
 */

import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { classFeatSlotOf } from './classFeatureOf';
import { getActiveFeats, getEffectiveFeats } from './featSlotUsage';
import { characterHasEffectiveFeatId, featIdMatches } from './featIdMatch';

/**
 * The character has the feat (by slug) among its EFFECTIVE feats (active, at or below the character's level). A saved `featId` is the slug or
 * the Foundry `_id`: `characterHasEffectiveFeatId` resolves both from the data, so no `_id` is written here.
 * (Named `hasEffectiveFeat` on purpose: the audit scanners recognise this helper name.)
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// LEVEL 1 FEATS
// ============================================

/** Spellbook Prodigy (Level 1) */
export function hasSpellbookProdigy(character: Character): boolean {
    return hasEffectiveFeat(character, 'spellbook-prodigy');
}

/** Arcane Breadth (Wizard archetype, Level 8) */
export function hasArcaneBreadth(character: Character): boolean {
    return hasEffectiveFeat(character, 'arcane-breadth');
}

/** Number of Arcane Breadth selections (the feat can be taken more than once) */
export function getArcaneBreadthCount(character: Character): number {
    return getEffectiveFeats(character).filter(f => featIdMatches(f.featId, 'arcane-breadth')).length;
}

// ============================================
// LEVEL 2 FEATS
// ============================================

/** Energy Ablation (Level 2) */
export function hasEnergyAblation(character: Character): boolean {
    return hasEffectiveFeat(character, 'energy-ablation');
}

/** Nonlethal Spell (Level 2) */
export function hasNonlethalSpell(character: Character): boolean {
    return hasEffectiveFeat(character, 'nonlethal-spell');
}

// ============================================
// LEVEL 4 FEATS
// ============================================

/** Call Wizardly Tools (Level 4) */
export function hasCallWizardlyTools(character: Character): boolean {
    return hasEffectiveFeat(character, 'call-wizardly-tools');
}

/** Linked Focus (Level 4) */
export function hasLinkedFocus(character: Character): boolean {
    return hasEffectiveFeat(character, 'linked-focus');
}

/** Spell Protection Array (Level 4) */
export function hasSpellProtectionArray(character: Character): boolean {
    return hasEffectiveFeat(character, 'spell-protection-array');
}

// ============================================
// LEVEL 6 FEATS
// ============================================

/** Convincing Illusion (Level 6) */
export function hasConvincingIllusion(character: Character): boolean {
    return hasEffectiveFeat(character, 'convincing-illusion');
}

/** Explosive Arrival (Level 6) */
export function hasExplosiveArrival(character: Character): boolean {
    return hasEffectiveFeat(character, 'explosive-arrival');
}

/** Split Slot (Level 6) */
export function hasSplitSlot(character: Character): boolean {
    return hasEffectiveFeat(character, 'split-slot');
}

// ============================================
// LEVEL 8 FEATS
// ============================================

/** Advanced School Spell (Level 8) */
export function hasAdvancedSchoolSpell(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-school-spell');
}

/** Form Retention (Level 8) */
export function hasFormRetention(character: Character): boolean {
    return hasEffectiveFeat(character, 'form-retention');
}

/** Knowledge Is Power (Wizard, Level 8) */
export function hasKnowledgeIsPower(character: Character): boolean {
    return hasEffectiveFeat(character, 'knowledge-is-power-wizard');
}

// ============================================
// LEVEL 10 FEATS
// ============================================

/** Scroll Adept (Level 10) */
export function hasScrollAdept(character: Character): boolean {
    return hasEffectiveFeat(character, 'scroll-adept');
}

// ============================================
// LEVEL 12 FEATS
// ============================================

/** Clever Counterspell (Level 12) */
export function hasCleverCounterspell(character: Character): boolean {
    return hasEffectiveFeat(character, 'clever-counterspell');
}

/** Forcible Energy (Level 12) */
export function hasForcibleEnergy(character: Character): boolean {
    return hasEffectiveFeat(character, 'forcible-energy');
}

/** Keen Magical Detection (Level 12) */
export function hasKeenMagicalDetection(character: Character): boolean {
    return hasEffectiveFeat(character, 'keen-magical-detection');
}

// ============================================
// LEVEL 14 FEATS
// ============================================

/** Bonded Focus (Level 14) */
export function hasBondedFocus(character: Character): boolean {
    return hasEffectiveFeat(character, 'bonded-focus');
}

/** Secondary Detonation Array (Level 14) */
export function hasSecondaryDetonationArray(character: Character): boolean {
    return hasEffectiveFeat(character, 'secondary-detonation-array');
}

/** Shift Spell (Level 14) */
export function hasShiftSpell(character: Character): boolean {
    return hasEffectiveFeat(character, 'shift-spell');
}

/** Superior Bond (Level 14) */
export function hasSuperiorBond(character: Character): boolean {
    return hasEffectiveFeat(character, 'superior-bond');
}

// ============================================
// LEVEL 16 FEATS
// ============================================

/** Spell Tinker (Level 16) */
export function hasSpellTinker(character: Character): boolean {
    return hasEffectiveFeat(character, 'spell-tinker');
}

// ============================================
// LEVEL 18 FEATS
// ============================================

/** Infinite Possibilities (Level 18) */
export function hasInfinitePossibilities(character: Character): boolean {
    return hasEffectiveFeat(character, 'infinite-possibilities');
}

/** Reprepare Spell (Level 18) */
export function hasReprepareSpell(character: Character): boolean {
    return hasEffectiveFeat(character, 'reprepare-spell');
}

/** Second Thoughts (Level 18) */
export function hasSecondThoughts(character: Character): boolean {
    return hasEffectiveFeat(character, 'second-thoughts');
}

// ============================================
// LEVEL 20 FEATS
// ============================================

/** Archwizard's Might (Level 20) */
export function hasArchwizardsMight(character: Character): boolean {
    return hasEffectiveFeat(character, 'archwizard\'s-might');
}

/** Spell Combination (Level 20) */
export function hasSpellCombination(character: Character): boolean {
    return hasEffectiveFeat(character, 'spell-combination');
}

/** Worldsphere Gravity (Level 20) */
export function hasWorldsphereGravity(character: Character): boolean {
    return hasEffectiveFeat(character, 'worldsphere-gravity');
}

// ============================================
// HELPER FUNCTIONS
// ============================================

/**
 * Get all wizard feats for a character
 */
export function getWizardFeats(character: Character): string[] {
    // Dual Class: the Wizard may be the second class (its feats in the 'secondClass' slot, also seen from its modal's view)
    const slot = classFeatSlotOf(character, 'Wizard');
    if (!slot) return [];
    // getActiveFeats (no level filter): the list of the class feats, planned entries included
    return getActiveFeats(character).filter(feat => feat.slotType === slot).map(feat => feat.featId);
}

/**
 * Get wizard feats by level
 */
export function getWizardFeatsByLevel(character: Character, level: number): string[] {
    const slot = classFeatSlotOf(character, 'Wizard');
    if (!slot) return [];
    return getActiveFeats(character).filter(feat => feat.slotType === slot && feat.level === level).map(feat => feat.featId);
}

/**
 * Count wizard feats
 */
export function getWizardFeatCount(character: Character): number {
    return getWizardFeats(character).length;
}

/**
 * Check if character has a specific wizard feat
 */
export function hasWizardFeat(character: Character, featId: string): boolean {
    const wizardClassId = getClassIdByName('Wizard');
    return getEffectiveFeats(character).some(f =>
        featIdMatches(f.featId, featId) &&
        !!character.classId && character.classId === wizardClassId
    );
}
