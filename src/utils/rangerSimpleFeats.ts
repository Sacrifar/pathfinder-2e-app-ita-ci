/**
 * Ranger Simple Feats
 *
 * Helper functions for detecting Ranger feats (78+ total)
 * Organized by level and category
 */

import { featIdMatches } from './featIdMatch';
import { getActiveFeats, getEffectiveFeats } from './featSlotUsage';
import type { Character } from '../types/character';

// ============================================
// HELPER FUNCTION
// ============================================

/**
 * Check if character has a feat by ID
 */
function hasFeat(character: Character, featId: string): boolean {
    return getEffectiveFeats(character).some(f => featIdMatches(f.featId, featId));
}

// ============================================
// LEVEL 1 FEATS
// ============================================

export function hasAnimalCompanionRanger(character: Character): boolean {
    return hasFeat(character, '1JnERVwnPtX620f2');
}

export function hasHuntedShot(character: Character): boolean {
    return hasFeat(character, 'c3b7DhnDBC7YEgRG');
}

export function hasInitiateWarden(character: Character): boolean {
    return hasFeat(character, 'iT39wlCEC1aWaSx7');
}

export function hasMonsterHunter(character: Character): boolean {
    return hasFeat(character, 'YTTJqRKH8QZl6al2'); // monster-hunter
}

export function hasTwinTakedown(character: Character): boolean {
    return hasFeat(character, 'Gw0wGXikhAhiGoud'); // twin-takedown
}

export function hasCrossbowAce(character: Character): boolean {
    return hasFeat(character, 'crossbow-ace');
}

export function hasHealCompanion(character: Character): boolean {
    return hasFeat(character, 'heal-companion');
}

export function hasWolfInSheepsClothing(character: Character): boolean {
    return hasFeat(character, 'wolf-in-sheep\'s-clothing');
}

// ============================================
// LEVEL 2 FEATS
// ============================================

export function hasAnimalEmpathyRanger(character: Character): boolean {
    return hasFeat(character, 'animal-empathy-ranger');
}

export function hasFavoredTerrain(character: Character): boolean {
    return hasFeat(character, 'favored-terrain');
}

/** Terreno scelto con Favored Terrain (slug inglese), se presente. */
export function getFavoredTerrain(character: Character): string | undefined {
    const f = getEffectiveFeats(character).find(x => featIdMatches(x.featId, 'favored-terrain'));
    if (!f) return undefined;
    return f.choiceMap?.terrain ?? Object.entries(f.choiceMap ?? {}).find(([k]) => k.endsWith('_terrain') || /_terrain_\d+$/.test(k))?.[1] ?? f.choices?.[0];
}

export function hasHuntersAim(character: Character): boolean {
    return hasFeat(character, 'hunter\'s-aim');
}

export function hasMagicHide(character: Character): boolean {
    return hasFeat(character, 'magic-hide');
}

export function hasMonsterWarden(character: Character): boolean {
    return hasFeat(character, 'monster-warden');
}

export function hasRelentlessStalker(character: Character): boolean {
    return hasFeat(character, 'relentless-stalker');
}

export function hasSnareHopping(character: Character): boolean {
    return hasFeat(character, 'snare-hopping');
}

// ============================================
// LEVEL 4 FEATS
// ============================================

export function hasAdvancedWarden(character: Character): boolean {
    return hasFeat(character, 'advanced-warden');
}

export function hasCompanionsCry(character: Character): boolean {
    return hasFeat(character, 'companion\'s-cry');
}

export function hasDisruptPrey(character: Character): boolean {
    return hasFeat(character, 'disrupt-prey');
}

export function hasFarShot(character: Character): boolean {
    return hasFeat(character, 'far-shot');
}

export function hasFavoredPrey(character: Character): boolean {
    return hasFeat(character, 'favored-prey');
}

export function hasGiantHunter(character: Character): boolean {
    return hasFeat(character, 'giant-hunter');
}

export function hasNaturalConduit(character: Character): boolean {
    return hasFeat(character, 'natural-conduit');
}

export function hasSnareSpecialist(character: Character): boolean {
    return hasFeat(character, 'snare-specialist');
}

// ============================================
// LEVEL 6 FEATS
// ============================================

export function hasAdditionalRecollection(character: Character): boolean {
    return hasFeat(character, 'additional-recollection');
}

export function hasAnimalStrength(character: Character): boolean {
    return hasFeat(character, 'animal-strength');
}

export function hasMasterfulWarden(character: Character): boolean {
    return hasFeat(character, 'masterful-warden');
}

export function hasMatureAnimalCompanionRanger(character: Character): boolean {
    return hasFeat(character, 'mature-animal-companion-ranger');
}

export function hasNatureProwler(character: Character): boolean {
    return hasFeat(character, 'nature-prowler');
}

export function hasQuickSnares(character: Character): boolean {
    return hasFeat(character, 'quick-snares');
}

export function hasRangersBramble(character: Character): boolean {
    return hasFeat(character, 'ranger\'s-bramble');
}

export function hasSnapShot(character: Character): boolean {
    return hasFeat(character, 'snap-shot');
}

export function hasSwiftTracker(character: Character): boolean {
    return hasFeat(character, 'swift-tracker');
}

// ============================================
// LEVEL 8 FEATS
// ============================================

export function hasEnlargeCompanion(character: Character): boolean {
    return hasFeat(character, 'enlarge-companion');
}

export function hasHamstringingStrike(character: Character): boolean {
    return hasFeat(character, 'hamstringing-strike');
}

export function hasPowerfulSnares(character: Character): boolean {
    return hasFeat(character, 'powerful-snares');
}

export function hasTerrainMaster(character: Character): boolean {
    return hasFeat(character, 'terrain-master');
}

export function hasTheHarderTheyFall(character: Character): boolean {
    return hasFeat(character, 'the-harder-they-fall-kingmaker');
}

export function hasWardensBoon(character: Character): boolean {
    return hasFeat(character, 'warden\'s-boon');
}

// ============================================
// LEVEL 10 FEATS
// ============================================

export function hasCamouflage(character: Character): boolean {
    return hasFeat(character, 'camouflage');
}

export function hasIncredibleCompanionRanger(character: Character): boolean {
    return hasFeat(character, 'incredible-companion-ranger');
}

export function hasMasterMonsterHunter(character: Character): boolean {
    return hasFeat(character, 'master-monster-hunter');
}

export function hasPeerlessWarden(character: Character): boolean {
    return hasFeat(character, 'peerless-warden');
}

export function hasPenetratingShot(character: Character): boolean {
    return hasFeat(character, 'penetrating-shot');
}

export function hasWardensStep(character: Character): boolean {
    return hasFeat(character, 'warden\'s-step');
}

// ============================================
// LEVEL 12 FEATS
// ============================================

export function hasDistractingShot(character: Character): boolean {
    return hasFeat(character, 'distracting-shot');
}

export function hasDoublePrey(character: Character): boolean {
    return hasFeat(character, 'double-prey');
}

export function hasObscuredEmergence(character: Character): boolean {
    return hasFeat(character, 'obscured-emergence');
}

export function hasRollWithIt(character: Character): boolean {
    return hasFeat(character, 'roll-with-it-kingmaker');
}

export function hasSecondSting(character: Character): boolean {
    return hasFeat(character, 'second-sting');
}

export function hasWardensFocus(character: Character): boolean {
    return hasFeat(character, 'warden\'s-focus');
}

// ============================================
// LEVEL 14 FEATS
// ============================================

export function hasSharedPrey(character: Character): boolean {
    return hasFeat(character, 'shared-prey');
}

export function hasStealthyCompanion(character: Character): boolean {
    return hasFeat(character, 'stealthy-companion');
}

export function hasTargetingShot(character: Character): boolean {
    return hasFeat(character, 'targeting-shot');
}

export function hasWardensGuidance(character: Character): boolean {
    return hasFeat(character, 'warden\'s-guidance');
}

// ============================================
// LEVEL 16 FEATS
// ============================================

export function hasGiantSlayer(character: Character): boolean {
    return hasFeat(character, 'giant-slayer');
}

export function hasGreaterDistractingShot(character: Character): boolean {
    return hasFeat(character, 'greater-distracting-shot');
}

export function hasImprovedTwinRiposteRanger(character: Character): boolean {
    return hasFeat(character, 'improved-twin-riposte-ranger');
}

export function hasLegendaryMonsterHunter(character: Character): boolean {
    return hasFeat(character, 'legendary-monster-hunter');
}

export function hasSpecializedCompanionRanger(character: Character): boolean {
    return hasFeat(character, 'specialized-companion-ranger');
}

export function hasUbiquitousSnares(character: Character): boolean {
    return hasFeat(character, 'ubiquitous-snares');
}

export function hasWardensReload(character: Character): boolean {
    return hasFeat(character, 'warden\'s-reload');
}

// ============================================
// LEVEL 18 FEATS
// ============================================

export function hasImpossibleFlurry(character: Character): boolean {
    return hasFeat(character, 'impossible-flurry');
}

export function hasManifoldEdge(character: Character): boolean {
    return hasFeat(character, 'manifold-edge');
}

export function hasMasterfulCompanion(character: Character): boolean {
    return hasFeat(character, 'masterful-companion');
}

export function hasPerfectShot(character: Character): boolean {
    return hasFeat(character, 'perfect-shot');
}

export function hasShadowHunter(character: Character): boolean {
    return hasFeat(character, 'shadow-hunter');
}

// ============================================
// LEVEL 20 FEATS
// ============================================

export function hasAccurateFlurry(character: Character): boolean {
    return hasFeat(character, 'accurate-flurry');
}

export function hasImpossibleSnares(character: Character): boolean {
    return hasFeat(character, 'impossible-snares');
}

export function hasMimicProtections(character: Character): boolean {
    return hasFeat(character, 'mimic-protections');
}

export function hasTimeDilationCascade(character: Character): boolean {
    return hasFeat(character, 'time-dilation-cascade');
}

export function hasToTheEndsOfTheEarth(character: Character): boolean {
    return hasFeat(character, 'to-the-ends-of-the-earth');
}

export function hasTripleThreat(character: Character): boolean {
    return hasFeat(character, 'triple-threat');
}

export function hasUltimateSkirmisher(character: Character): boolean {
    return hasFeat(character, 'ultimate-skirmisher');
}

// ============================================
// CATEGORY-BASED FUNCTIONS
// ============================================

/**
 * Get all Animal Companion related feats
 */
export function getCompanionFeats(character: Character): string[] {
    const feats: string[] = [];

    if (hasAnimalCompanionRanger(character)) feats.push('Animal Companion');
    if (hasHealCompanion(character)) feats.push('Heal Companion');
    if (hasMatureAnimalCompanionRanger(character)) feats.push('Mature Animal Companion');
    if (hasIncredibleCompanionRanger(character)) feats.push('Incredible Companion');
    if (hasEnlargeCompanion(character)) feats.push('Enlarge Companion');
    if (hasSpecializedCompanionRanger(character)) feats.push('Specialized Companion');
    if (hasMasterfulCompanion(character)) feats.push('Masterful Companion');
    if (hasStealthyCompanion(character)) feats.push('Stealthy Companion');
    if (hasAnimalStrength(character)) feats.push('Animal Strength');

    return feats;
}

/**
 * Get all Hunt Prey related feats
 */
export function getHuntPreyFeats(character: Character): string[] {
    const feats: string[] = [];

    if (hasHuntedShot(character)) feats.push('Hunted Shot');
    if (hasTwinTakedown(character)) feats.push('Twin Takedown');
    if (hasDisruptPrey(character)) feats.push('Disrupt Prey');
    if (hasDoublePrey(character)) feats.push('Double Prey');
    if (hasImpossibleFlurry(character)) feats.push('Impossible Flurry');
    if (hasAccurateFlurry(character)) feats.push('Accurate Flurry');

    return feats;
}

/**
 * Get all Warden spell-related feats
 */
export function getWardenFeats(character: Character): string[] {
    const feats: string[] = [];

    if (hasInitiateWarden(character)) feats.push('Initiate Warden');
    if (hasMonsterWarden(character)) feats.push('Monster Warden');
    if (hasAdvancedWarden(character)) feats.push('Advanced Warden');
    if (hasMasterfulWarden(character)) feats.push('Masterful Warden');
    if (hasPeerlessWarden(character)) feats.push('Peerless Warden');
    if (hasWardensBoon(character)) feats.push('Warden\'s Boon');
    if (hasWardensStep(character)) feats.push('Warden\'s Step');
    if (hasWardensFocus(character)) feats.push('Warden\'s Focus');
    if (hasWardensGuidance(character)) feats.push('Warden\'s Guidance');
    if (hasWardensReload(character)) feats.push('Warden\'s Reload');

    return feats;
}

/**
 * Get all Snare-related feats
 */
export function getSnareFeats(character: Character): string[] {
    const feats: string[] = [];

    if (hasSnareHopping(character)) feats.push('Snare Hopping');
    if (hasSnareSpecialist(character)) feats.push('Snare Specialist');
    if (hasQuickSnares(character)) feats.push('Quick Snares');
    if (hasPowerfulSnares(character)) feats.push('Powerful Snares');
    if (hasUbiquitousSnares(character)) feats.push('Ubiquitous Snares');
    if (hasImpossibleSnares(character)) feats.push('Impossible Snares');

    return feats;
}

/**
 * Get all Monster Hunter related feats
 */
export function getMonsterHunterFeats(character: Character): string[] {
    const feats: string[] = [];

    if (hasMonsterHunter(character)) feats.push('Monster Hunter');
    if (hasFavoredPrey(character)) feats.push('Favored Prey');
    if (hasMasterMonsterHunter(character)) feats.push('Master Monster Hunter');
    if (hasLegendaryMonsterHunter(character)) feats.push('Legendary Monster Hunter');

    return feats;
}

/**
 * Get total Ranger feat count
 */
export function getRangerFeatCount(character: Character): number {
    // getActiveFeats (senza filtro di livello): contatore dei talenti di classe, vede anche le voci pianificate
    return getActiveFeats(character).filter(feat => feat.source === 'class').length;
}

/**
 * Get all Ranger feat IDs for a specific category
 */
export function getRangerFeatsByLevel(character: Character, level: number): string[] {
    return getActiveFeats(character) // elenco per livello: vede anche le voci pianificate
        .filter(feat => feat.level === level && feat.source === 'class')
        .map(feat => feat.featId);
}

export function hasSuperiorSight(character: Character): boolean {
    return hasFeat(character, 'superior-sight');
}
