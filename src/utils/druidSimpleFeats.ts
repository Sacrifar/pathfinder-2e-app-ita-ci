/**
 * Druid Simple Feats Detection Functions
 *
 * This file contains detection functions for all 81+ Druid class feats.
 * Each function checks if a character has a specific feat.
 *
 * Feat ID pattern: feat-name-with-hyphens (from JSON file name)
 */

import type { Character } from '../types/character';
// getActiveFeats (senza filtro di livello) resta per gli elenchi/contatori d'ordine e di classe: devono vedere anche le voci pianificate
import { getActiveFeats, getEffectiveFeats } from './featSlotUsage';
import { featIdMatches } from './featIdMatch';

// ============================================
// HELPER FUNCTION
// ============================================

/**
 * Check if character has a specific feat by featId (slug o Foundry `_id`: la voce salvata puo' avere l'una o l'altra forma)
 */
function hasFeat(character: Character, featId: string): boolean {
    return getEffectiveFeats(character).some(f => featIdMatches(f.featId, featId));
}

/** Voci attive il cui featId e' uno dei talenti dell'elenco (slug o `_id`); restituisce l'id salvato, com'e'. */
function activeFeatIdsIn(character: Character, slugs: readonly string[]): string[] {
    return getActiveFeats(character)
        .filter(f => slugs.some(slug => featIdMatches(f.featId, slug)))
        .map(f => f.featId);
}

// ============================================
// LEVEL 1 FEATS (10 feats)
// ============================================

// Animal Companion (Animal Order feat)
export function hasAnimalCompanion(character: Character): boolean {
    return hasFeat(character, 'animal-companion');
}

// Animal Empathy - bonus to Nature for animals
export function hasAnimalEmpathy(character: Character): boolean {
    return hasFeat(character, 'animal-empathy');
}

// Fire Lung - hold breath longer in smoke
export function hasFireLung(character: Character): boolean {
    return hasFeat(character, 'fire-lung');
}

// Plant Empathy - communicate with plants
export function hasPlantEmpathy(character: Character): boolean {
    return hasFeat(character, 'plant-empathy');
}

// Shore Step - walk on water
export function hasShoreStep(character: Character): boolean {
    return hasFeat(character, 'shore-step');
}

// Steadying Stone - earth elemental resistance
export function hasSteadyingStone(character: Character): boolean {
    return hasFeat(character, 'steadying-stone');
}

// Storm Born - weather bonuses (Storm Order feat)
export function hasStormBorn(character: Character): boolean {
    return hasFeat(character, 'storm-born');
}

// Untamed Form - wild shape (Untamed Order feat)
export function hasUntamedForm(character: Character): boolean {
    return hasFeat(character, 'untamed-form');
}

// Verdant Weapon - seed weapon creation
export function hasVerdantWeapon(character: Character): boolean {
    return hasFeat(character, 'verdant-weapon');
}

// ============================================
// LEVEL 2 FEATS (2 feats)
// ============================================

// Call of the Wild -临时技能提升
export function hasCallOfTheWild(character: Character): boolean {
    return hasFeat(character, 'call-of-the-wild');
}

// ============================================
// LEVEL 4 FEATS (11 feats)
// ============================================

// Anthropomorphic Shape - humanoid animal forms
export function hasAnthropomorphicShape(character: Character): boolean {
    return hasFeat(character, 'anthropomorphic-shape');
}

// Cryptic Spell - cast with concealment
export function hasCrypticSpell(character: Character): boolean {
    return hasFeat(character, 'cryptic-spell');
}

// Elemental Summons - summon elementals
export function hasElementalSummons(character: Character): boolean {
    return hasFeat(character, 'elemental-summons');
}

// Forest Passage - ignore difficult terrain in forests
export function hasForestPassage(character: Character): boolean {
    return hasFeat(character, 'forest-passage');
}

// Form Control - faster wild shape
export function hasFormControl(character: Character): boolean {
    return hasFeat(character, 'form-control');
}

// Leshy Familiar Secrets - familiar gains abilities
export function hasLeshyFamiliarSecrets(character: Character): boolean {
    return hasFeat(character, 'leshy-familiar-secrets');
}

// Mature Animal Companion (Druid) - companion advances
export function hasMatureAnimalCompanionDruid(character: Character): boolean {
    return hasFeat(character, 'mature-animal-companion-druid');
}

// Order Magic - cast order spells
export function hasOrderMagic(character: Character): boolean {
    return hasFeat(character, 'order-magic');
}

// Sheltering Cave - create earthen shelter
export function hasShelteringCave(character: Character): boolean {
    return hasFeat(character, 'sheltering-cave');
}

// Snowdrift Spell - cold spell bonus
export function hasSnowdriftSpell(character: Character): boolean {
    return hasFeat(character, 'snowdrift-spell');
}

// ============================================
// LEVEL 6 FEATS (12 feats)
// ============================================

// Advanced Elemental Spell - heightened elemental spells
export function hasAdvancedElementalSpell(character: Character): boolean {
    return hasFeat(character, 'advanced-elemental-spell');
}

// Current Spell - water spell bonuses
export function hasCurrentSpell(character: Character): boolean {
    return hasFeat(character, 'current-spell');
}

// Fungal Exhalation - spore cloud
export function hasFungalExhalation(character: Character): boolean {
    return hasFeat(character, 'fungal-exhalation');
}

// Grown of Oak - tree form
export function hasGrownOfOak(character: Character): boolean {
    return hasFeat(character, 'grown-of-oak');
}

// Hedge Prison - plant imprisonment
export function hasHedgePrison(character: Character): boolean {
    return hasFeat(character, 'hedge-prison');
}

// Insect Shape - insect forms (Untamed Order)
export function hasInsectShape(character: Character): boolean {
    return hasFeat(character, 'insect-shape');
}

// Instinctive Support - aid allies
export function hasInstinctiveSupport(character: Character): boolean {
    return hasFeat(character, 'instinctive-support');
}

// Misty Transformation - mist form
export function hasMistyTransformation(character: Character): boolean {
    return hasFeat(character, 'misty-transformation');
}

// Storm Retribution - lightning damage (Storm Order)
export function hasStormRetribution(character: Character): boolean {
    return hasFeat(character, 'storm-retribution');
}

// Toppling Transformation - knock down enemies
export function hasTopplingTransformation(character: Character): boolean {
    return hasFeat(character, 'toppling-transformation');
}

// Wild Empathy - animal communication bonus
export function hasWildEmpathy(character: Character): boolean {
    return hasFeat(character, 'wild-empathy');
}

// ============================================
// LEVEL 8 FEATS (10 feats)
// ============================================

// Deimatic Display - fear display
export function hasDeimaticDisplay(character: Character): boolean {
    return hasFeat(character, 'deimatic-display');
}

// Ferocious Shape - devastating form
export function hasFerociousShape(character: Character): boolean {
    return hasFeat(character, 'ferocious-shape');
}

// Fey Caller - summon fey
export function hasFeyCaller(character: Character): boolean {
    return hasFeat(character, 'fey-caller');
}

// Fiery Retort - fire damage when hit (Storm Order)
export function hasFieryRetort(character: Character): boolean {
    return hasFeat(character, 'fiery-retort');
}

// Floral Restoration - healing plants
export function hasFloralRestoration(character: Character): boolean {
    return hasFeat(character, 'floral-restoration');
}

// Forgotten Presence - mental protection
export function hasForgottenPresence(character: Character): boolean {
    return hasFeat(character, 'forgotten-presence');
}

// Incredible Companion (Druid) - companion becomes nimble/savage
export function hasIncredibleCompanionDruid(character: Character): boolean {
    return hasFeat(character, 'incredible-companion-druid');
}

// Raise Menhir - stone monument
export function hasRaiseMenhir(character: Character): boolean {
    return hasFeat(character, 'raise-menhir');
}

// Soaring Shape - flying form duration
export function hasSoaringShape(character: Character): boolean {
    return hasFeat(character, 'soaring-shape');
}

// Thunderclap Spell - thunder damage (Storm Order)
export function hasThunderclapSpell(character: Character): boolean {
    return hasFeat(character, 'thunderclap-spell');
}

// Wind Caller - air spell bonuses
export function hasWindCaller(character: Character): boolean {
    return hasFeat(character, 'wind-caller');
}

// ============================================
// LEVEL 10 FEATS (7 feats)
// ============================================

// Elemental Shape - elemental forms (Untamed Order)
export function hasElementalShape(character: Character): boolean {
    return hasFeat(character, 'elemental-shape');
}

// Harden Flesh - physical toughness
export function hasHardenFlesh(character: Character): boolean {
    return hasFeat(character, 'harden-flesh');
}

// Healing Transformation - heal when wild shaped
export function hasHealingTransformation(character: Character): boolean {
    return hasFeat(character, 'healing-transformation');
}

// Plant Shape - plant forms (Untamed Order)
export function hasPlantShape(character: Character): boolean {
    return hasFeat(character, 'plant-shape');
}

// Primal Howl - fear howl
export function hasPrimalHowl(character: Character): boolean {
    return hasFeat(character, 'primal-howl');
}

// Pristine Weapon - verdant weapon enhancement
export function hasPristineWeapon(character: Character): boolean {
    return hasFeat(character, 'pristine-weapon');
}

// ============================================
// LEVEL 12 FEATS (10 feats)
// ============================================

// Defensive Dismissal - dismiss wild shape to avoid damage
export function hasDefensiveDismissal(character: Character): boolean {
    return hasFeat(character, 'defensive-dismissal');
}

// Dragon Shape - dragon forms (Untamed Order)
export function hasDragonShape(character: Character): boolean {
    return hasFeat(character, 'dragon-shape');
}

// Explosive Metamorphosis - damaging wild shape end
export function hasExplosiveMetamorphosis(character: Character): boolean {
    return hasFeat(character, 'explosive-metamorphosis');
}

// Garland Spell - plant spell enhancement
export function hasGarlandSpell(character: Character): boolean {
    return hasFeat(character, 'garland-spell');
}

// Green Tongue - speak with plants
export function hasGreenTongue(character: Character): boolean {
    return hasFeat(character, 'green-tongue');
}

// Pesh Skin - drug resistance
export function hasPeshSkin(character: Character): boolean {
    return hasFeat(character, 'pesh-skin');
}

// Primal Focus - focus spell enhancement
export function hasPrimalFocus(character: Character): boolean {
    return hasFeat(character, 'primal-focus');
}

// Primal Summons - primal summoning enhancement
export function hasPrimalSummons(character: Character): boolean {
    return hasFeat(character, 'primal-summons');
}

// Purifying Spell - remove conditions
export function hasPurifyingSpell(character: Character): boolean {
    return hasFeat(character, 'purifying-spell');
}

// Uplifting Winds - flight spell bonus
export function hasUpliftingWinds(character: Character): boolean {
    return hasFeat(character, 'uplifting-winds');
}

// Wandering Oasis - create oasis
export function hasWanderingOasis(character: Character): boolean {
    return hasFeat(character, 'wandering-oasis');
}

// ============================================
// LEVEL 14 FEATS (7 feats)
// ============================================

// Bizarre Transformation - confusing wild shape
export function hasBizarreTransformation(character: Character): boolean {
    return hasFeat(character, 'bizarre-transformation');
}

// Cleansing Transformation - purify when wild shaped
export function hasCleansingTransformation(character: Character): boolean {
    return hasFeat(character, 'cleansing-transformation');
}

// Reactive Transformation - reactive wild shape
export function hasReactiveTransformation(character: Character): boolean {
    return hasFeat(character, 'reactive-transformation');
}

// Sow Spell - plant lingering effect
export function hasSowSpell(character: Character): boolean {
    return hasFeat(character, 'sow-spell');
}

// Specialized Companion (Druid) - companion specialization
export function hasSpecializedCompanionDruid(character: Character): boolean {
    return hasFeat(character, 'specialized-companion-druid');
}

// Verdant Metamorphosis - plant wild shape
export function hasVerdantMetamorphosis(character: Character): boolean {
    return hasFeat(character, 'verdant-metamorphosis');
}

// ============================================
// LEVEL 16 FEATS (3 feats)
// ============================================

// Impaling Briars - thorn barrier
export function hasImpalingBriars(character: Character): boolean {
    return hasFeat(character, 'impaling-briars');
}

// Monstrosity Shape - monstrosity forms (Untamed Order)
export function hasMonstrosityShape(character: Character): boolean {
    return hasFeat(character, 'monstrosity-shape');
}

// Too Much to Swallow - swallow enemies
export function hasTooMuchToSwallow(character: Character): boolean {
    return hasFeat(character, 'too-much-to-swallow');
}

// ============================================
// LEVEL 18 FEATS (3 feats)
// ============================================

// Invoke Disaster - natural disaster
export function hasInvokeDisaster(character: Character): boolean {
    return hasFeat(character, 'invoke-disaster');
}

// Perfect Form Control - extended wild shape duration
export function hasPerfectFormControl(character: Character): boolean {
    return hasFeat(character, 'perfect-form-control');
}

// Primal Aegis - primal protection
export function hasPrimalAegis(character: Character): boolean {
    return hasFeat(character, 'primal-aegis');
}

// ============================================
// LEVEL 20 FEATS (6 feats)
// ============================================

// Apex Companion - companion reaches peak power
export function hasApexCompanion(character: Character): boolean {
    return hasFeat(character, 'apex-companion');
}

// Heart of the Kaiju - massive wild shape
export function hasHeartOfTheKaiju(character: Character): boolean {
    return hasFeat(character, 'heart-of-the-kaiju');
}

// Hierophant's Power - primal mastery
export function hasHierophantsPower(character: Character): boolean {
    // Il loader tiene l'apostrofo nello slug («hierophant's-power», e a questo risolve anche il Foundry _id): si accetta anche la forma senza apostrofo
    return hasFeat(character, 'hierophants-power') || hasFeat(character, 'hierophant\'s-power');
}

// Ley Line Conduit - channel ley lines
export function hasLeyLineConduit(character: Character): boolean {
    return hasFeat(character, 'ley-line-conduit');
}

// Verdant Presence - plant aura
export function hasVerdantPresence(character: Character): boolean {
    return hasFeat(character, 'verdant-presence');
}

// ============================================
// ORDER-SPECIFIC FEAT GROUPS
// ============================================

/**
 * Get all Animal Order feats
 */
export function getAnimalOrderFeats(character: Character): string[] {
    const animalFeats = [
        'animal-companion',
        'animal-empathy',
        'mature-animal-companion-druid',
        'incredible-companion-druid',
        'specialized-companion-druid',
        'side-by-side-druid',
        'apex-companion',
    ];
    return activeFeatIdsIn(character, animalFeats);
}

/**
 * Get all Leaf Order feats
 */
export function getLeafOrderFeats(character: Character): string[] {
    const leafFeats = [
        'verdant-weapon',
        'plant-empathy',
        'green-empathy',
        'floral-restoration',
        'pristine-weapon',
        'garland-spell',
        'sow-spell',
        'verdant-metamorphosis',
        'impaling-briars',
        'verdant-presence',
    ];
    return activeFeatIdsIn(character, leafFeats);
}

/**
 * Get all Storm Order feats
 */
export function getStormOrderFeats(character: Character): string[] {
    const stormFeats = [
        'storm-born',
        'fire-resistance',
        'snowdrift-spell',
        'current-spell',
        'storm-retribution',
        'fiery-retort',
        'thunderclap-spell',
        'wind-caller',
        'uplifting-winds',
        'invoke-disaster',
    ];
    return activeFeatIdsIn(character, stormFeats);
}

/**
 * Get all Untamed Order feats
 */
export function getUntamedOrderFeats(character: Character): string[] {
    const untamedFeats = [
        'untamed-form',
        'form-control',
        'insect-shape',
        'ferocious-shape',
        'soaring-shape',
        'elemental-shape',
        'plant-shape',
        'dragon-shape',
        'monstrosity-shape',
        'healing-transformation',
        'defensive-dismissal',
        'explosive-metamorphosis',
        'bizarre-transformation',
        'cleansing-transformation',
        'reactive-transformation',
        'verdant-metamorphosis',
        'too-much-to-swallow',
        'perfect-form-control',
        'true-shapeshifter',
        'heart-of-the-kaiju',
    ];
    return activeFeatIdsIn(character, untamedFeats);
}

/**
 * Get all Wild Shape feats
 */
export function getWildShapeFeats(character: Character): string[] {
    return getUntamedOrderFeats(character);
}

/**
 * Count total Druid feats
 */
export function getDruidFeatCount(character: Character): number {
    // Count feats that are from class source and level 2+ (Druid class feats)
    return getActiveFeats(character).filter(f => {
        // Count feats that are from class source
        return f.source === 'class';
    }).length;
}
