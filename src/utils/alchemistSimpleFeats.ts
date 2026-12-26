/**
 * Alchemist Simple Feats Utility Functions
 * Consolidated utility functions for Alchemist feats that are primarily
 * handled by JSON rules but need helper functions for validation/queries
 */

import { Character } from '@/types/character';
import { getEffectiveFeats } from './featSlotUsage';

// ============================================
// LEVEL 1 FEATS
// ============================================

export function hasAlchemicalAssessment(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'alchemical-assessment' || feat.featId === 'ypir96PNY6LBSIWT'
    ) || false;
}

export function hasAlchemicalFamiliar(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'alchemical-familiar' || feat.featId === 'loC0wIyIrsG43Zrd'
    ) || false;
}

export function hasFarLobber(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'far-lobber' || feat.featId === 'BJHsCiBLdjgJo6zM'
    ) || false;
}

export function hasQuickBomber(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'quick-bomber' || feat.featId === 'xbg1scOIT7RI9Fij'
    ) || false;
}

export function hasSoothingVials(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'soothing-vials' || feat.featId === 'BAsKBwlbJAQ6sLhN'
    ) || false;
}

export function hasBlowgunPoisoner(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'blowgun-poisoner' || feat.featId === 'QZ00D2xdJnbWFzml'
    ) || false;
}

// ============================================
// LEVEL 2 FEATS
// ============================================

export function hasClottingElixirs(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'clotting-elixirs' || feat.featId === 'vqxKsnFhzWv7AykV'
    ) || false;
}

export function hasDemolitionCharge(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'demolition-charge' || feat.featId === 'KCwXj3y7Nm4e3NbI'
    ) || false;
}

export function hasImproviseAdmixture(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'improvise-admixture' || feat.featId === 'H6SL2F11nlMfqCQC'
    ) || false;
}

export function hasPerniciousPoison(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'pernicious-poison' || feat.featId === 'cZED3aBrjCgO0dPC'
    ) || false;
}

export function hasRevivifyingMutagen(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'revivifying-mutagen' || feat.featId === '2rJP5TqvfazNeNmY'
    ) || false;
}

export function hasSmokeBomb(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'smoke-bomb' || feat.featId === 'ODnXQHvFoK7tIVpu'
    ) || false;
}

// ============================================
// LEVEL 4 FEATS
// ============================================

export function hasCalculatedSplash(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'calculated-splash' || feat.featId === 'UjWLK86BgHxz3Itd'
    ) || false;
}

export function hasChemicalPurification(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'chemical-purification' || feat.featId === 'qFR5OddDBmhZe6nl'
    ) || false;
}

export function hasEnduringAlchemy(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'enduring-alchemy' || feat.featId === 'jBeuyq0Aged45YAc'
    ) || false;
}

export function hasFermentingLiquors(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'fermenting-liquors' || feat.featId === 'vEpM7qYZmBiwBiNT'
    ) || false;
}

export function hasHealingBomb(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'healing-bomb' || feat.featId === 'xXHwktc9SymSY8d6'
    ) || false;
}

export function hasInvigoratingElixir(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'invigorating-elixir' || feat.featId === 'AhrF360kZt0QJIub'
    ) || false;
}

export function hasNumbingSpiceExhalation(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'numbing-spice-exhalation' || feat.featId === 'vsibRIwbWoG37tuC'
    ) || false;
}

export function hasRegurgitateMutagen(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'regurgitate-mutagen' || feat.featId === '0M7kfn0ifdwWioOQ'
    ) || false;
}

export function hasTenaciousToxins(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'tenacious-toxins' || feat.featId === 'FdP21jbjHHGpHut1'
    ) || false;
}

// ============================================
// LEVEL 6 FEATS
// ============================================

export function hasArtokussFire(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'artokus\'s-fire' || feat.featId === 'iJrHJKNGxV4z4Qi7'
    ) || false;
}

// (Artokus's Fire: the persistent roll of the alchemist's fire with the additive is `getBombOwnModifiers`, bombOwnDamage.ts)

export function hasCombineElixirs(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'combine-elixirs' || feat.featId === 'jSkJIWPfSZZzvYzq'
    ) || false;
}

export function hasDebilitatingBomb(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'debilitating-bomb' || feat.featId === 'sv4LeEbkOJyLen10'
    ) || false;
}

export function hasDirectionalBombs(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'directional-bombs' || feat.featId === 'ozvYhY4hG1deXly8'
    ) || false;
}

export function hasFortifiedElixirs(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'fortified-elixirs' || feat.featId === 'Uwq0mhaVCWsSxlju'
    ) || false;
}

export function hasStickyPoison(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'sticky-poison' || feat.featId === 'b7isszc8C75V3okn'
    ) || false;
}

// ============================================
// LEVEL 8 FEATS
// ============================================

export function hasAlterAdmixture(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'alter-admixture' || feat.featId === '1cjjQL0z4ZVrrSAV'
    ) || false;
}

export function hasGlitterCrystals(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'glitter-crystals' || feat.featId === 'sYOaZoPqNBnppY51'
    ) || false;
}

export function hasMutantPhysique(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'mutant-physique' || feat.featId === 'gQ2EvesPqLbISLQV'
    ) || false;
}

export function hasPerpetualBreadth(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'perpetual-breadth' || feat.featId === 'Mvay7CiSN8snJ7DK'
    ) || false;
}

export function hasPinpointPoisoner(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'pinpoint-poisoner' || feat.featId === 'XtIPmZ3Ihq5NJHP2'
    ) || false;
}

export function hasRetaliatoryCleansing(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'retaliatory-cleansing' || feat.featId === 'y7SYHv0DWkkwjT95'
    ) || false;
}

export function hasStickyBomb(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'sticky-bomb' || feat.featId === 'zXKfKKOxht0b0XNL'
    ) || false;
}

// ============================================
// LEVEL 10 FEATS
// ============================================

export function hasAdvancedEfficientAlchemy(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'advanced-efficient-alchemy' || feat.featId === 'bGCQg3XAF0twCU9w'
    ) || false;
}

export function hasExpandedSplash(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'expanded-splash' || feat.featId === 'gyVcJfZTmBytLsXq'
    ) || false;
}

export function hasGreaterDebilitatingBomb(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'greater-debilitating-bomb' || feat.featId === 'Cn4w9U7uk5m1bb2S'
    ) || false;
}

export function hasMercifulElixir(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'merciful-elixir' || feat.featId === 'Mvw3ZFrdwMHedAxY'
    ) || false;
}

export function hasPotentPoisoner(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'potent-poisoner' || feat.featId === 'zKL1lRcIbFblp2M2'
    ) || false;
}

export function hasSourBomb(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'sour-bomb' || feat.featId === 'Q9PR9achVS7aUDDt'
    ) || false;
}

export function hasUnstableConcoction(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'unstable-concoction' || feat.featId === 'tY3Zg0l14CdoKPpt'
    ) || false;
}

// ============================================
// LEVEL 12 FEATS
// ============================================

/** Level 8 */
export function hasBlazingMutagen(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'blazing-mutagen' || feat.featId === 'pp04AVdROQXSeaA8'
    );
}

export function hasExtendElixir(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'extend-elixir' || feat.featId === 'asRbkgW59DZUpvAq'
    ) || false;
}

export function hasSupremeInvigoratingElixir(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'supreme-invigorating-elixir' || feat.featId === '6quBFw5r7iWzln2b'
    ) || false;
}

export function hasUncannyBombs(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'uncanny-bombs' || feat.featId === '9Ht1eyBHsB1swpeE'
    ) || false;
}

// ============================================
// LEVEL 14 FEATS
// ============================================

export function hasDoublePoison(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'double-poison' || feat.featId === 'FlZ5knPmyq4CEhl7'
    ) || false;
}

export function hasGreaterMercifulElixir(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'greater-merciful-elixir' || feat.featId === 'QpnZwabXOVICJL5i'
    ) || false;
}

export function hasMutantInnervation(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'mutant-innervation' || feat.featId === 'mj1pVVFtqGLKgCQM'
    ) || false;
}

export function hasTrueDebilitatingBomb(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'true-debilitating-bomb' || feat.featId === '2HMvAB6mIVwvwtjT'
    ) || false;
}

// ============================================
// LEVEL 16 FEATS
// ============================================

export function hasEternalElixir(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'eternal-elixir' || feat.featId === 'giOEclnMp8txkRSU'
    ) || false;
}

export function hasExploitiveBomb(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'exploitive-bomb' || feat.featId === 'hr9maYUbtrNxpBPw'
    ) || false;
}

export function hasPersistentMutagen(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'persistent-mutagen' || feat.featId === 'GKP2dHkgQw1o0k8g'
    ) || false;
}

// ============================================
// LEVEL 18 FEATS
// ============================================

export function hasImprobableElixirs(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'improbable-elixirs' || feat.featId === 'nnsoFOtuHnpz2QHc'
    ) || false;
}

export function hasMiracleWorker(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'miracle-worker' || feat.featId === 'm2pHkmyGvkwqfSSN'
    ) || false;
}

export function hasPerfectDebilitation(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'perfect-debilitation' || feat.featId === 'HBhLR980Q0cb2rxp'
    ) || false;
}

// ============================================
// LEVEL 20 FEATS
// ============================================

export function hasAlchemicalRevivification(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'alchemical-revivification' || feat.featId === 'SzpurHq4k4dS5BEv'
    ) || false;
}

export function hasAstonishingExplosion(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'astonishing-explosion' || feat.featId === 'HEZeZcBWQR1QeWDo'
    ) || false;
}

export function hasCraftPhilosophersStone(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'craft-philosopher\'s-stone' || feat.featId === 'zOK6IFSz3DIBRjEw'
    ) || false;
}

export function hasEfficientAlchemyParagon(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'efficient-alchemy-paragon' || feat.featId === '2FBZ0apnmZ7b61ct'
    ) || false;
}

export function hasMegaBomb(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'mega-bomb' || feat.featId === 'mMMIHLVSr8fyvVQL'
    ) || false;
}

export function hasPerfectMutagen(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'perfect-mutagen' || feat.featId === '0208T5UrkTY2ombM'
    ) || false;
}

export function hasPlumDeluge(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'plum-deluge' || feat.featId === 'D8XoWk1brpyW6oO2'
    ) || false;
}

export function hasWishAlchemy(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'wish-alchemy' || feat.featId === 'TsgW87kYudNr6Bfp'
    ) || false;
}

// ============================================
// GENERAL HELPER FUNCTIONS
// ============================================

/**
 * Get all Alchemist feats a character has that need special tracking
 * (for UI purposes, daily tracking, etc.)
 *
 * @param character - The character to check
 * @returns Object with feat names as keys and presence as values
 */
export function getAlchemistFeatTrackingInfo(character: Character): Record<string, boolean> {
    return {
        // Feats with daily usage tracking (to be implemented)

        // Feats with special mechanics
        efficientAlchemy: hasEfficientAlchemy(character),
        advancedEfficientAlchemy: hasAdvancedEfficientAlchemy(character),
        perpetualBreadth: hasPerpetualBreadth(character),
    };
}

// Efficient Alchemy helper - will be imported from efficientAlchemy.ts
export function hasEfficientAlchemy(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'efficient-alchemy-alchemist' || feat.featId === 'c7jNms3ZQ8eaMUqv'
    ) || false;
}

export function hasImprovedInvigoratingElixir(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'improved-invigorating-elixir' || feat.featId === 'J9LjIYPyUmOim5r7'
    ) || false;
}

export function hasShapedContaminant(character: Character): boolean {
    return getEffectiveFeats(character).some(feat =>
        feat.featId === 'shaped-contaminant' || feat.featId === '9u0uW1vZThRayXk2'
    ) || false;
}
