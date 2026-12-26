/**
 * Alchemist Bomb System Utility Functions
 * Handles bomb damage, splash effects, and bomb-specific mechanics
 */

import { Character } from '@/types/character';
import { getEffectiveFeats } from './featSlotUsage';
import {
    getAlchemistResearchField,
    AlchemistResearchField,
} from './alchemistResearchField';
import {
    hasDebilitatingBomb,
    hasGreaterDebilitatingBomb,
    hasTrueDebilitatingBomb,
    hasCalculatedSplash,
    hasExpandedSplash,
    hasStickyBomb,
    hasDirectionalBombs,
    hasAstonishingExplosion,
    hasMegaBomb,
    hasPlumDeluge,
} from './alchemistSimpleFeats';
import { getAbilityModifier } from './abilityModifier';

// ============================================
// BOMB DAMAGE CALCULATION
// ============================================

/**
 * Versatile vial used as a bomb (Player Core 2, Alchemist): the vial type is picked by level and sets
 * both the damage dice and the splash damage.
 * lesser (level 1): 1d6, splash 1; moderate (level 4): 2d6, splash 2;
 * greater (level 12): 3d6, splash 3; major (level 18): 4d6, splash 4.
 */
function getVialTierValue(bombLevel: number): number {
    if (bombLevel >= 18) return 4;
    if (bombLevel >= 12) return 3;
    if (bombLevel >= 4) return 2;
    return 1;
}

/**
 * Calculate the base damage dice for a bomb (versatile vial type for the level: 1d6 / 2d6 / 3d6 / 4d6).
 *
 * @param character - The alchemist character
 * @param bombLevel - The level of the bomb (usually equals character level)
 * @returns Damage dice string (e.g., "3d6")
 */
export function getBombDamageDice(character: Character, bombLevel: number = character.level): string {
    return `${getVialTierValue(bombLevel)}d6`;
}

/**
 * Calculate the intelligence modifier bonus to bomb damage
 * Alchemists add their Intelligence modifier to bomb damage
 *
 * @param character - The alchemist character
 * @returns Intelligence modifier
 */
export function getBombIntelligenceBonus(character: Character): number {
    return getAbilityModifier(character.abilityScores.int);
}

/**
 * Get the total bomb damage shown on the sheet. The bomb's direct damage is only the vial's dice:
 * the Intelligence modifier is not added (it only applies to splash via Bomber / Calculated Splash / Expanded Splash).
 *
 * @param character - The alchemist character
 * @param bombLevel - The level of the bomb
 * @returns Damage string (e.g., "3d6")
 */
export function getBombDamageTotal(character: Character, bombLevel: number = character.level): string {
    return getBombDamageDice(character, bombLevel);
}

// ============================================
// SPLASH DAMAGE
// ============================================

/**
 * Calculate splash damage for bombs
 * Normal splash is the vial type's value (1/2/3/4). Bomber Field Discovery / Calculated Splash let the player
 * deal splash equal to the Int modifier *instead* ("you can… instead of the normal amount"): it is a choice, so the
 * sheet shows the better of the two.
 * Expanded Splash (10-foot radius, toggled on) adds a status bonus equal to the Int modifier to the splash damage;
 * it also applies on top of an Int-equal splash only for the Bomber field discovery (feat text), not for Calculated Splash alone.
 *
 * @param character - The alchemist character
 * @returns Splash damage value
 */
export function getBombSplashDamage(character: Character, itemSplash?: number): number {
    const intMod = getBombIntelligenceBonus(character);
    // Splash damage of the versatile vial type for the level; for ONE bomb (its Strike card) the splash the item itself lists (alchemist's fire lesser 1, moderate 2…)
    const tier = itemSplash ?? getVialTierValue(character.level);
    const expandedBonus = isExpandedSplashActive(character) ? Math.max(0, intMod) : 0;

    // Bomber Field Discovery (level 5): splash equal to Int modifier (minimum 1) instead of the normal amount; Expanded Splash stacks on either
    if (getAlchemistResearchField(character) === 'bomber' && character.level >= 5) {
        return Math.max(tier, Math.max(1, intMod)) + expandedBonus;
    }

    const normal = tier + expandedBonus;
    // Calculated Splash: splash equal to Int modifier (minimum 0) instead of the normal amount, but then no Expanded Splash bonus
    if (hasCalculatedSplash(character)) {
        return Math.max(normal, Math.max(0, intMod));
    }
    return normal;
}

/**
 * Check if splash damage should be dealt in a larger area
 * Expanded Splash (Level 10) increases splash radius to 10 feet
 *
 * @param character - The alchemist character
 * @returns Splash radius in feet (5 or 10)
 */
export const EXPANDED_SPLASH_TOGGLE = 'alchemist:expanded-splash';

/** Expanded Splash is a choice made per throw: the player switches it on when using the 10-foot radius. */
export function isExpandedSplashActive(character: Character): boolean {
    return hasExpandedSplash(character) && character.level >= 10 && !!character.activeToggles?.includes(EXPANDED_SPLASH_TOGGLE);
}

export function getBombSplashRadius(character: Character): number {
    if (isExpandedSplashActive(character)) {
        return 10; // Expanded Splash
    }
    return 5; // Default splash radius
}

// ============================================
// BOMB TYPES BY RESEARCH FIELD
// ============================================

export interface BombType {
    id: string;
    name: string;
    nameIt: string;
    researchField: AlchemistResearchField;
    description: string;
    descriptionIt: string;
    additionalEffects?: string; // Extra effects beyond damage
}

/**
 * Get available bomb types based on research field
 */
export function getAvailableBombTypes(character: Character): BombType[] {
    const field = getAlchemistResearchField(character);

    if (!field) {
        return [getGenericBomb()];
    }

    switch (field) {
        case 'bomber':
            return [getGenericBomb(), getInfernoBomb(), getFrostBomb(), getShockBomb()];
        case 'chirurgeon':
            return [getGenericBomb(), getHealingBomb()];
        case 'mutagenist':
            return [getGenericBomb(), getBottledOoze()];
        case 'toxicologist':
            return [getGenericBomb(), getPoisonBomb(), getAcidBomb()];
        default:
            return [getGenericBomb()];
    }
}

function getGenericBomb(): BombType {
    return {
        id: 'generic-bomb',
        name: 'Alchemical Bomb',
        nameIt: 'Bomba Alchemica',
        researchField: 'bomber',
        description: 'A standard alchemical bomb that deals acid damage to the primary target and acid splash damage to nearby creatures (a Bomber can choose cold, electricity or fire instead).',
        descriptionIt: 'Una bomba alchemica standard che infligge danni da acido al bersaglio principale e danni da acido anche da spargimento alle creature vicine (un Lanciabombe può scegliere freddo, elettricità o fuoco).',
    };
}

function getInfernoBomb(): BombType {
    return {
        id: 'inferno-bomb',
        name: 'Inferno Bomb',
        nameIt: 'Bomba Infernale',
        researchField: 'bomber',
        description: 'A fire bomb that deals persistent fire damage on a critical hit.',
        descriptionIt: 'Una bomba di fuoco che infligge danni persistenti da fuoco su un colpo critico.',
        additionalEffects: 'On critical hit: 1d4 persistent fire damage',
    };
}

function getFrostBomb(): BombType {
    return {
        id: 'frost-bomb',
        name: 'Frost Bomb',
        nameIt: 'Bomba di Gelo',
        researchField: 'bomber',
        description: 'A cold bomb that can reduce the target\'s speed.',
        descriptionIt: 'Una bomba di freddo che può ridurre la Velocità del bersaglio.',
        additionalEffects: 'On critical hit: -10 foot speed penalty for 1 round',
    };
}

function getShockBomb(): BombType {
    return {
        id: 'shock-bomb',
        name: 'Shock Bomb',
        nameIt: 'Bomba Elettrica',
        researchField: 'bomber',
        description: 'An electric bomb that can make targets flat-footed.',
        descriptionIt: 'Una bomba elettrica che può rendere i bersagli vulnerabili.',
        additionalEffects: 'On critical hit: Target is flat-footed until the start of your next turn',
    };
}

function getHealingBomb(): BombType {
    return {
        id: 'healing-bomb',
        name: 'Healing Bomb',
        nameIt: 'Bomba Curativa',
        researchField: 'chirurgeon',
        description: 'A bomb that heals living creatures instead of dealing damage.',
        descriptionIt: 'Una bomba che guarisce le creature viventi invece di infliggere danni.',
        additionalEffects: 'Heals living creatures, harms undead',
    };
}

function getBottledOoze(): BombType {
    return {
        id: 'bottled-ooze',
        name: 'Bottled Ooze',
        nameIt: 'Melma in Bottiglia',
        researchField: 'mutagenist',
        description: 'A bomb containing a mutagenic ooze that can impose penalties.',
        descriptionIt: 'Una bomba contenente una melma mutagenica che può imporre penalità.',
        additionalEffects: 'On critical hit: -1 penalty to attacks for 1 round',
    };
}

function getPoisonBomb(): BombType {
    return {
        id: 'poison-bomb',
        name: 'Poison Bomb',
        nameIt: 'Bomba Velenosa',
        researchField: 'toxicologist',
        description: 'A bomb coated with poison that applies poison on hit.',
        descriptionIt: 'Una bomba ricoperta di veleno che applica il veleno colpendo.',
        additionalEffects: 'Applies basic poison on hit',
    };
}

function getAcidBomb(): BombType {
    return {
        id: 'acid-bomb',
        name: 'Acid Bomb',
        nameIt: 'Bomba Acida',
        researchField: 'toxicologist',
        description: 'An acid bomb that can damage equipment.',
        descriptionIt: 'Una bomba acida che può danneggiare le attrezzature.',
        additionalEffects: 'On critical hit: -1 damage to target\'s weapon for 1 round',
    };
}

// ============================================
// DEBILITATING BOMB
// ============================================

export type DebilitatingCondition =
    | 'dazzled'
    | 'deafened'
    | 'off-guard'
    | 'speed-5'
    | 'clumsy-1'
    | 'enfeebled-1'
    | 'stupefied-1'
    | 'speed-10'
    | 'enfeebled-2'
    | 'stupefied-2'
    | 'speed-15';

/**
 * Check if character has Debilitating Bomb feat
 */
export function hasDebilitatingBombAvailable(character: Character): boolean {
    return hasDebilitatingBomb(character) && character.level >= 6;
}

/**
 * Effects selectable with Debilitating Bomb (Player Core):
 * Level 6: dazzled, deafened, off-guard, -5 ft status penalty to Speeds
 * Greater (10): clumsy 1, enfeebled 1, stupefied 1, -10 ft status penalty
 * True (14): enfeebled 2, stupefied 2, -15 ft status penalty
 */
export function getDebilitatingBombConditions(character: Character): DebilitatingCondition[] {
    const list: DebilitatingCondition[] = ['dazzled', 'deafened', 'off-guard', 'speed-5'];
    if (hasGreaterDebilitatingBomb(character) && character.level >= 10) {
        list.push('clumsy-1', 'enfeebled-1', 'stupefied-1', 'speed-10');
    }
    if (hasTrueDebilitatingBomb(character) && character.level >= 14) {
        list.push('enfeebled-2', 'stupefied-2', 'speed-15');
    }
    return list;
}

// ============================================
// STICKY BOMB
// ============================================

/**
 * Check if bomb can become sticky (Sticky Bomb feat, Level 8)
 * Sticky bombs remain attached and can be detonated later
 */
export function hasStickyBombAvailable(character: Character): boolean {
    return hasStickyBomb(character) && character.level >= 8;
}

/**
 * Get sticky bomb duration
 * Sticky bombs last for 1 round or until detonated
 */
export function getStickyBombDuration(_character: Character): number {
    return 1; // Lasts for 1 round by default
}

// ============================================
// DIRECTIONAL BOMBS
// ============================================

/**
 * Check if character can use Directional Bombs feat
 * Directional bombs deal splash damage in a cone instead of burst
 */
export function hasDirectionalBombsAvailable(character: Character): boolean {
    return hasDirectionalBombs(character) && character.level >= 6;
}

// ============================================
// MASSIVE BOMBS (HIGH LEVEL)
// ============================================

/**
 * Check if character can use Mega Bomb feat (Level 20)
 * Mega Bomb is a two-action activity that throws two bombs
 */
export function hasMegaBombAvailable(character: Character): boolean {
    return hasMegaBomb(character) && character.level >= 20;
}

/**
 * Check if character can use Astonishing Explosion feat (Level 20)
 * Astonishing Explosion maximizes bomb damage
 */
export function hasAstonishingExplosionAvailable(character: Character): boolean {
    return hasAstonishingExplosion(character) && character.level >= 20;
}

/**
 * Check if character can use Plum Deluge feat (Level 20)
 * Plum Deluge increases bomb damage dice
 */
export function hasPlumDelugeAvailable(character: Character): boolean {
    return hasPlumDeluge(character) && character.level >= 20;
}

// ============================================
// BOMB USAGE TRACKING
// ============================================

/**
 * Check if a character can create a specific bomb type
 * Takes into account research field restrictions and level requirements
 */
export function canCreateBomb(character: Character, bombId: string): boolean {
    const field = getAlchemistResearchField(character);
    if (!field) {
        return false;
    }

    const availableBombs = getAvailableBombTypes(character);
    return availableBombs.some(bomb => bomb.id === bombId);
}

// ============================================
// BOMB THROW RANGE
// ============================================

/**
 * Get the range increment for thrown bombs
 * Default: 20 feet
 * Far Lobber feat (Level 1): 30 feet
 */
export function getBombRangeIncrement(character: Character): number {
    // Talenti attivi (Archetipo Gratuito) presi a un livello gia' raggiunto: sopra il livello corrente non danno effetto
    const level = character.level || 1;
    const activeFeats = getEffectiveFeats(character).filter(feat => (feat.level ?? 1) <= level);

    // Far Lobber feat check
    const hasFarLobber = activeFeats.some(feat =>
        feat.featId === 'far-lobber' || feat.featId === 'BJHsCiBLdjgJo6zM'
    );

    // Uncanny Bombs (level 12): 60 feet
    const hasUncanny = character.level >= 12 && activeFeats.some(feat =>
        feat.featId === 'uncanny-bombs' || feat.featId === '9Ht1eyBHsB1swpeE'
    );
    if (hasUncanny) {
        return 60;
    }

    if (hasFarLobber) {
        return 30;
    }

    return 20; // Default range increment for thrown weapons
}

// ============================================
// UI HELPER FUNCTIONS
// ============================================

/**
 * Get bomb information for UI display
 */
export function getBombInfo(character: Character) {
    return {
        damageDice: getBombDamageDice(character),
        intBonus: getBombIntelligenceBonus(character),
        totalDamage: getBombDamageTotal(character),
        splashDamage: getBombSplashDamage(character),
        splashRadius: getBombSplashRadius(character),
        hasExpandedSplashFeat: hasExpandedSplash(character) && character.level >= 10,
        rangeIncrement: getBombRangeIncrement(character),
        availableBombs: getAvailableBombTypes(character),
        hasDebilitatingBomb: hasDebilitatingBombAvailable(character),
        debilitatingConditions: getDebilitatingBombConditions(character),
        hasStickyBomb: hasStickyBombAvailable(character),
        hasDirectionalBombs: hasDirectionalBombsAvailable(character),
        hasMegaBomb: hasMegaBombAvailable(character),
        hasAstonishingExplosion: hasAstonishingExplosionAvailable(character),
        hasPlumDeluge: hasPlumDelugeAvailable(character),
    };
}
