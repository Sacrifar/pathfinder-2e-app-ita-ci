/**
 * Gunslinger Way System
 *
 * The Gunslinger's Way determines the combat style, reload actions,
 * and granted abilities. Similar to Swashbuckler styles or Rogue rackets.
 *
 * Key Features:
 * - 6 Ways: Drifter, Pistolero, Sniper, Vanguard, Triggerbrand, Spellshot (class archetype: Int class DC) (data from the Foundry class features)
 */

import { hasClassFeatureOf, viewForClass } from './classFeatureOf';
import { lookupBySpecialization } from './specializationKeys';
import { characterHasEffectiveFeatId } from './featIdMatch';
import type { Character } from '../types/character';

/**
 * The character has the feat (by slug) among its EFFECTIVE feats (active, at or below the character's level). A saved `featId` is the slug or
 * the Foundry `_id`: `characterHasEffectiveFeatId` resolves both from the data, so no `_id` is written here.
 * (Named `hasEffectiveFeat` on purpose: the audit scanners recognise this helper name.)
 */
const hasEffectiveFeat = characterHasEffectiveFeatId;

// ============================================
// GUNSLINGER WAY TYPES
// ============================================

export type GunslingerWay = 'drifter' | 'pistolero' | 'sniper' | 'vanguard' | 'triggerbrand' | 'spellshot';

export interface GunslingerWayInfo {
    id: GunslingerWay;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    skill: string;          // Way skill (Pistolero: Deception or Intimidation; Intimidation is the default here)
    skillIt: string;        // Italian skill name
    slingersReload: string; // Slinger's reload action granted by the way
    initialDeed: string;    // Level 1 deed
    advancedDeed: string;   // Level 9 deed
    greaterDeed: string;    // Level 15 deed
}

// ============================================
// WAY DEFINITIONS (from the Foundry class features way-of-the-*)
// ============================================

export const GUNSLINGER_WAYS: Record<GunslingerWay, GunslingerWayInfo> = {
    'drifter': {
        id: 'drifter',
        name: 'Way of the Drifter',
        nameIt: "Via del Vagabondo",
        description: 'You are a wanderer with your gun and a melee weapon as company. You win battles through mobility and flexible use of your weapons.',
        descriptionIt: "Sei un viandante con la tua arma da fuoco e un'arma da mischia per compagnia. Vinci le battaglie grazie alla mobilità e all'uso flessibile delle tue armi.",
        skill: 'acrobatics',
        skillIt: 'Acrobazia',
        slingersReload: 'Reloading Strike',
        initialDeed: 'Into the Fray',
        advancedDeed: 'Finish The Job',
        greaterDeed: "Drifter's Wake",
    },
    'pistolero': {
        id: 'pistolero',
        name: 'Way of the Pistolero',
        nameIt: "Via del Pistolero",
        description: 'A professional duelist or pistol-twirling entertainer with quick feet, quicker hands and a sharp wit that jabs your foes.',
        descriptionIt: "Un duellante professionista o un intrattenitore che fa roteare la pistola: piedi svelti, mani ancora più rapide e una lingua tagliente che punge i nemici.",
        skill: 'intimidation',
        skillIt: 'Intimidazione',
        slingersReload: "Raconteur's Reload",
        initialDeed: 'Ten Paces',
        advancedDeed: "Pistolero's Retort",
        greaterDeed: 'Grim Swagger',
    },
    'sniper': {
        id: 'sniper',
        name: 'Way of the Sniper',
        nameIt: "Via del Cecchino",
        description: 'Your style relies on unerring accuracy and perfect placement of your first shot, keeping hidden or at a distance.',
        descriptionIt: "Il tuo stile si basa su una precisione infallibile e sul posizionamento perfetto del primo colpo, restando nascosto o a distanza.",
        skill: 'stealth',
        skillIt: 'Furtività',
        slingersReload: 'Covered Reload',
        initialDeed: 'One Shot, One Kill',
        advancedDeed: 'Vital Shot',
        greaterDeed: 'Ghost Shot',
    },
    'vanguard': {
        id: 'vanguard',
        name: 'Way of the Vanguard',
        nameIt: "Via dell'Avanguardia",
        description: 'A combat style born with dwarven siege engineers: heavy weapons with wide attack areas to blast holes in enemy lines, clear a path for allies and defend the conquered ground.',
        descriptionIt: "Uno stile di combattimento nato dagli ingegneri d'assedio nanici: armi pesanti ad ampia area per aprire brecce nelle linee nemiche, fare strada agli alleati e difendere il terreno conquistato.",
        skill: 'athletics',
        skillIt: 'Atletica',
        slingersReload: 'Clear a Path',
        initialDeed: 'Living Fortification',
        advancedDeed: 'Spinning Crush',
        greaterDeed: 'Siegebreaker',
    },
    'triggerbrand': {
        id: 'triggerbrand',
        name: 'Way of the Triggerbrand',
        nameIt: "Via del Triggerbrand",
        description: 'You prefer firearms that work well as weapons in both melee and ranged combat, with style and flair. You gain access to combination weapons.',
        descriptionIt: "Preferisci armi da fuoco efficaci sia in mischia sia a distanza, con stile e un tocco di classe. Ottieni accesso alle armi combinate.",
        skill: 'thievery',
        skillIt: 'Furto',
        slingersReload: 'Touch and Go',
        initialDeed: 'Spring the Trap',
        advancedDeed: 'Wind Them Up',
        greaterDeed: 'Break Them Down',
    },
    'spellshot': {
        id: 'spellshot',
        name: 'Way of the Spellshot',
        nameIt: "Via dello Spellshot",
        description: 'You combine magic and technology, imbuing energy into your weapon and conjuring bullets from thin air. Uses Intelligence for your class DC; Spellshot Dedication is your 2nd-level class feat.',
        descriptionIt: "Unisci magia e tecnologia, infondendo energia nella tua arma ed evocando proiettili dal nulla. Usi Intelligenza per la tua CD di classe; Dedizione Spellshot è il tuo talento di classe di 2º livello.",
        skill: 'arcana',
        skillIt: 'Arcano',
        slingersReload: 'Thoughtful Reload',
        initialDeed: 'Energy Shot',
        advancedDeed: 'Recall Ammunition',
        greaterDeed: 'Dispelling Bullet',
    },
};

// ============================================
// GUNSLINGER WAY STATE MANAGEMENT
// ============================================

/**
 * Get the Gunslinger way for a character
 */
export function getGunslingerWay(character: Character): GunslingerWayInfo | undefined {
    // Builder ids (`way_drifter`) and slugs both resolve to the way key
    // Dual Class: the Gunslinger may be the second class (its view carries the way as classSpecializationId)
    return lookupBySpecialization(viewForClass(character, 'Gunslinger'), GUNSLINGER_WAYS);
}

/**
 * Check if character is a Gunslinger
 */
export function isGunslinger(character: Character): boolean {
    // Dual Class: the Gunslinger may be the second class
    return hasClassFeatureOf(character, 'Gunslinger');
}

// ============================================
// DEED DETECTION FUNCTIONS
// ============================================

/**
 * Check if character has initial deed (granted by way at level 1)
 */
export function hasInitialDeed(character: Character): boolean {
    return character.level >= 1 && isGunslinger(character);
}

/**
 * Check if character has Advanced Deed (level 9 class feature)
 */
export function hasAdvancedDeed(character: Character): boolean {
    return character.level >= 9 && isGunslinger(character);
}

/**
 * Check if character has Greater Deed (level 15 class feature)
 */
export function hasGreaterDeed(character: Character): boolean {
    return character.level >= 15 && isGunslinger(character);
}

/**
 * Check if character has Slinger's Precision (level 1 class feature)
 */
export function hasSlingersPrecision(character: Character): boolean {
    return character.level >= 1 && isGunslinger(character);
}

/**
 * Check if character has Gunslinger Expertise (level 9)
 * Class DC increases to expert
 */
export function hasGunslingerExpertise(character: Character): boolean {
    return character.level >= 9 && isGunslinger(character);
}

/**
 * Check if character has Gunslinging Legend (level 13)
 * Class DC increases to master
 */
export function hasGunslingingLegend(character: Character): boolean {
    return character.level >= 13 && isGunslinger(character);
}

// ============================================
// WAY-SPECIFIC DEED DETECTION
// ============================================

/**
 * Check if character has Sword and Pistol feat (Level 1)
 * Enables melee/ranged combo attacks
 */
export function hasSwordAndPistol(character: Character): boolean {
    return hasEffectiveFeat(character, 'sword-and-pistol');
}

/**
 * Check if character has Blast Lock feat (Level 1)
 * Reload without triggering reactions from targeted creature
 */
export function hasBlastLock(character: Character): boolean {
    return hasEffectiveFeat(character, 'blast-lock');
}

/**
 * Check if character has Crossbow Crack Shot feat (Level 1)
 */
export function hasCrossbowCrackShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'crossbow-crack-shot');
}

/**
 * Check if character has Dual Weapon Reload feat (Level 1)
 */
export function hasDualWeaponReload(character: Character): boolean {
    return hasEffectiveFeat(character, 'dual-weapon-reload');
}

/**
 * Check if character has Munitions Crafter feat (Level 1)
 */
export function hasMunitionsCrafter(character: Character): boolean {
    return hasEffectiveFeat(character, 'munitions-crafter');
}

/**
 * Check if character has Warning Shot feat (Level 2)
 */
export function hasWarningShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'warning-shot');
}

/**
 * Check if character has Pistol Twirl feat (Level 2)
 */
export function hasPistolTwirl(character: Character): boolean {
    return hasEffectiveFeat(character, 'pistol-twirl');
}

/**
 * Check if character has Risky Reload feat (Level 2)
 */
export function hasRiskyReload(character: Character): boolean {
    return hasEffectiveFeat(character, 'risky-reload');
}

/**
 * Check if character has Fake Out feat (Level 2)
 */
export function hasFakeOut(character: Character): boolean {
    return hasEffectiveFeat(character, 'fake-out');
}

/**
 * Check if character has Defensive Armaments feat (Level 2)
 */
export function hasDefensiveArmaments(character: Character): boolean {
    return hasEffectiveFeat(character, 'defensive-armaments');
}

/**
 * Check if character has Alchemical Shot feat (Level 4)
 */
export function hasAlchemicalShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'alchemical-shot');
}

/**
 * Check if character has Black Powder Boost feat (Level 4)
 */
export function hasBlackPowderBoost(character: Character): boolean {
    return hasEffectiveFeat(character, 'black-powder-boost');
}

/**
 * Check if character has Instant Backup feat (Level 4)
 */
export function hasInstantBackup(character: Character): boolean {
    return hasEffectiveFeat(character, 'instant-backup');
}

/**
 * Check if character has Ostentatious Reload feat (Level 4)
 */
export function hasOstentatiousReload(character: Character): boolean {
    return hasEffectiveFeat(character, 'ostentatious-reload');
}

/**
 * Check if character has Paired Shots feat (Level 4)
 */
export function hasPairedShots(character: Character): boolean {
    return hasEffectiveFeat(character, 'paired-shots');
}

/**
 * Check if character has Advanced Shooter feat (Level 6)
 */
export function hasAdvancedShooter(character: Character): boolean {
    return hasEffectiveFeat(character, 'advanced-shooter');
}

/**
 * Check if character has Triggerbrand Salvo feat (Level 6)
 */
export function hasTriggerbrandSalvo(character: Character): boolean {
    return hasEffectiveFeat(character, 'triggerbrand-salvo');
}

/**
 * Check if character has Called Shot feat (Level 10)
 */
export function hasCalledShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'called-shot');
}

/**
 * Check if character has Trick Shot feat (Level 10)
 */
export function hasTrickShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'trick-shot');
}

/**
 * Check if character has Deadeye feat (Level 12)
 */
export function hasDeadeye(character: Character): boolean {
    return hasEffectiveFeat(character, 'deadeye');
}

/**
 * Check if character has Ricochet Shot feat (Level 12)
 */
export function hasRicochetShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'ricochet-shot');
}

/**
 * Check if character has Headshot feat (Level 14)
 */
export function hasHeadshot(character: Character): boolean {
    return hasEffectiveFeat(character, 'headshot');
}

/**
 * Check if character has Hair Trigger feat (Level 16)
 */
export function hasHairTrigger(character: Character): boolean {
    return hasEffectiveFeat(character, 'hair-trigger');
}

/**
 * Check if character has Fatal Bullet feat (Level 16)
 */
export function hasFatalBullet(character: Character): boolean {
    return hasEffectiveFeat(character, 'fatal-bullet');
}

/**
 * Check if character has Final Shot feat (Level 18)
 */
export function hasFinalShot(character: Character): boolean {
    return hasEffectiveFeat(character, 'final-shot');
}

/**
 * Check if character has Perfect Readiness feat (Level 20)
 */
export function hasPerfectReadiness(character: Character): boolean {
    return hasEffectiveFeat(character, 'perfect-readiness');
}

/**
 * Check if character has Ricochet Legend feat (Level 20)
 */
export function hasRicochetLegend(character: Character): boolean {
    return hasEffectiveFeat(character, 'ricochet-legend');
}

// getGunslingerFeats / getGunslingerFeatCount: unica implementazione in gunslingerSimpleFeats.ts
