/**
 * Rogue Racket System
 *
 * This module handles Rogue rackets, including:
 * - Racket data and abilities
 * - Racket-specific mechanics
 * - Skill bonuses from rackets
 * - Special abilities (e.g., Thief's Dex to damage)
 */

import type { Character } from '../types';
import { getEffectiveFeats } from './featSlotUsage';
import { classViewOf, hasClassFeatureOf, viewForClass } from './classFeatureOf';
import { getProgressionValue } from '../data/classAbilityProgressions';

export interface RogueRacket {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    source: string;

    // Skills granted by racket
    grantedSkills: string[];
    additionalSkills?: string[]; // Choose from these options

    // Armor proficiencies (for Ruffian)
    armorProficiencies?: {
        light?: boolean;        // Trained in light armor
        medium?: boolean;       // Medium armor progression
    };

    // Key ability option (can be different from default Dex)
    keyAbilityOption?: string; // e.g., 'str' for Ruffian, 'int' for Mastermind

    // Special abilities
    abilities: {
        // Scoundrel: Feint creates off-guard condition
        feintOffGuard?: boolean;

        // Ruffian: Can sneak attack with any weapon
        anyWeaponSneakAttack?: boolean;
        anyWeaponSneakAttackRestriction?: string; // Weapon die restriction

        // Thief: Add Dex to damage instead of Str with finesse weapons
        dexToDamage?: boolean;

        // Mastermind: Recall Knowledge creates off-guard
        recallKnowledgeOffGuard?: boolean;

        // Avenger: deity's favored weapon (trained, sneak attack, critical specialization); no Surprise Attack
        avenger?: boolean;

        // Eldritch Trickster: Multiclass archetype dedication
        eldritchDedication?: boolean;
        eldritchTraditions?: string[]; // Allowed traditions
    };
}

/**
 * All Rogue Rackets
 * Based on Player Core and Advanced Player's Guide
 */
export const ROGUE_RACKETS: Record<string, RogueRacket> = {
    avenger: {
        id: 'racket_avenger',
        name: 'Avenger',
        nameIt: 'Vendicatore',
        description: "You follow a deity and are trained in Intimidation, Religion, your deity's divine skill (another skill of your choice if you already have it) and medium armor. You are trained in your deity's favored weapon, and whenever you gain expert or greater proficiency with simple or martial weapons, you gain it with that weapon too. You can deal sneak attack damage to your prey with your deity's favored weapon, and when you critically succeed with it against an off-guard target, you apply its critical specialization effect. You don't gain Surprise Attack; you gain the Hunt Prey action. Avenger Dedication is your 2nd-level class feat. You can choose Strength as your key attribute. When you gain light armor expertise or mastery, you gain the same proficiency in medium armor.",
        descriptionIt: "Segui una divinità e sei addestrato in Intimidire, Religione, nell'abilità divina della tua divinità (un'altra abilità a scelta se l'hai già) e in armatura media. Sei addestrato nell'arma preferita della tua divinità e, ogni volta che ottieni competenza esperta o superiore con le armi semplici o marziali, la ottieni anche con quell'arma. Puoi infliggere danno da Attacco Furtivo alla tua preda con l'arma preferita della divinità e, quando ottieni un successo critico con essa contro un bersaglio Impreparato, applichi il suo effetto di specializzazione critica. Non ottieni Attacco a sorpresa; ottieni l'azione Preda. Dedizione del Vendicatore è il tuo talento di classe di 2 livello. Puoi scegliere Forza come attributo chiave. Quando ottieni Maestria con armature leggere (esperta o maestra), ottieni la stessa competenza con l'armatura media.",
        source: 'War of Immortals',
        grantedSkills: ['intimidation', 'religion'],
        armorProficiencies: { light: true, medium: true },
        keyAbilityOption: 'str',
        abilities: {
            avenger: true,
        },
    },

    eldritch_trickster: {
        id: 'racket_eldritch_trickster',
        name: 'Eldritch Trickster',
        nameIt: 'Truffatore Mistico',
        description: 'You gain the dedication feat of a multiclass archetype with spellcasting (even without meeting the level prerequisite), allowing you to cast spells and use magical tricks. Choose a multiclass archetype that has basic, expert, and master spellcasting feats. You gain that archetype\'s dedication feat as a bonus feat, even if you don\'t meet its level prerequisite. The Magical Trickster feat has its level prerequisite reduced to 2nd level for you.',
        descriptionIt: 'Ottieni il talento di dedizione di una classe multiclasse con incantesimi (anche senza soddisfare il prerequisito di livello), permettendoti di lanciare incantesimi e usare trucchi magici. Scegli una classe multiclasse che abbia i talenti di incantesimi base, esperto e maestro. Ottieni il talento di dedizione di quella classe come talento bonus, anche se non soddisfi il suo prerequisito di livello. Imbroglione Magico ha il suo prerequisito di livello ridotto a 2 per te.',
        source: 'Advanced Player\'s Guide',
        grantedSkills: [], // Skills depend on chosen archetype
        keyAbilityOption: 'int', // Can choose Int, Wis, or Cha
        abilities: {
            eldritchDedication: true,
            eldritchTraditions: ['arcane', 'divine', 'occult', 'primal'],
        },
    },

    mastermind: {
        id: 'racket_mastermind',
        name: 'Mastermind',
        nameIt: 'Mente Criminale',
        description: 'You are trained in Society and one additional skill chosen from Arcana, Nature, Occultism, or Religion. When you successfully Recall Knowledge about a creature, that creature is off-guard against your attacks until the start of your next turn. If you critically succeed, it\'s off-guard against your melee attacks for 1 minute.',
        descriptionIt: 'Sei addestrato in Società e in un\'abilità aggiuntiva scelta tra Arcana, Natura, Occultismo o Religione. Quando riesci a Ricordare Conoscenza su una creatura, quella creatura è Impreparata contro i tuoi attacchi fino all\'inizio del tuo prossimo turno. Se ottieni un successo critico, è Impreparata contro i tuoi attacchi in mischia per 1 minuto.',
        source: 'Player Core',
        grantedSkills: ['society'],
        additionalSkills: ['arcana', 'nature', 'occultism', 'religion'],
        keyAbilityOption: 'int',
        abilities: {
            recallKnowledgeOffGuard: true,
        },
    },

    ruffian: {
        id: 'racket_ruffian',
        name: 'Ruffian',
        nameIt: 'Rissoso',
        description: 'You can deal sneak attack damage with any weapon, not just agile or finesse weapons. However, you can\'t use a simple weapon with a weapon damage die larger than d8 or a martial or advanced weapon with a damage die larger than d6 for this purpose. You are trained in Intimidation and medium armor. When you become a master in light armor, you also become trained in medium armor. When you become a master in light armor, you also become an expert in medium armor.',
        descriptionIt: 'Puoi infliggere danno da Attacco Furtivo con qualsiasi arma, non solo armi agili o accurate. Tuttavia, non puoi usare un\'arma semplice con un dado di danno maggiore di d8 o un\'arma marziale/avanzata con un dado di danno maggiore di d6 per questo scopo. Sei addestrato in Intimidire e armatura media. Quando diventi maestro in armatura leggera, diventi anche addestrato in armatura media. Quando diventi maestro in armatura leggera, diventi anche esperto in armatura media.',
        source: 'Player Core',
        grantedSkills: ['intimidation'],
        armorProficiencies: {
            light: true,
            medium: true,
        },
        keyAbilityOption: 'str',
        abilities: {
            anyWeaponSneakAttack: true,
            anyWeaponSneakAttackRestriction: 'Simple weapons d8+, martial/advanced d6+',
        },
    },

    scoundrel: {
        id: 'racket_scoundrel',
        name: 'Scoundrel',
        nameIt: 'Canaglia',
        description: 'You are trained in Deception and Diplomacy. When you successfully Feint, the target is off-guard against your melee attacks until the start of your next turn. If you critically succeed, it\'s off-guard against ALL your melee attacks until the start of your next turn. If you\'re wielding an agile or finesse melee weapon and you Feint, you can Step as a free action after the Feint.',
        descriptionIt: 'Sei addestrato in Inganno e Diplomazia. Quando riesci in un Inganno, il bersaglio è Impreparato contro i tuoi attacchi in mischia fino all\'inizio del tuo prossimo turno. Se ottieni un successo critico, è Impreparato contro TUTTI i tuoi attacchi in mischia fino all\'inizio del tuo prossimo turno. Se impugni un\'arma agile o accurata in mischia e usi Inganno, puoi fare un Passo come azione gratuita dopo l\'Inganno.',
        source: 'Player Core',
        grantedSkills: ['deception', 'diplomacy'],
        keyAbilityOption: 'cha',
        abilities: {
            feintOffGuard: true,
        },
    },

    thief: {
        id: 'racket_thief',
        name: 'Thief',
        nameIt: 'Ladro',
        description: 'You are trained in Thievery. When you attack with a finesse melee weapon or a finesse unarmed attack, you add your Dexterity modifier to damage rolls instead of your Strength modifier.',
        descriptionIt: 'Sei addestrato in Furto. Quando attacchi con un\'arma in mischia accurata o un attacco disarmato accurato, aggiungi il tuo modificatore di Destrezza ai tiri di danno invece del tuo modificatore di Forza.',
        source: 'Player Core',
        grantedSkills: ['thievery'],
        keyAbilityOption: 'dex',
        abilities: {
            dexToDamage: true,
        },
    },
};

/**
 * Get racket by ID
 */
export function getRacketById(racketId: string): RogueRacket | null {
    return ROGUE_RACKETS[racketId] || Object.values(ROGUE_RACKETS).find(r => r.id === racketId) || null;
}

/**
 * Get racket by name (case-insensitive)
 */
export function getRacketByName(racketName: string): RogueRacket | null {
    const normalizedName = racketName.toLowerCase().replace(/\s+/g, '');
    for (const racket of Object.values(ROGUE_RACKETS)) {
        const normalizedRacketName = racket.name.toLowerCase().replace(/\s+/g, '');
        if (normalizedRacketName === normalizedName) {
            return racket;
        }
    }
    return null;
}

/**
 * Get all racket IDs
 */
export function getAllRacketIds(): string[] {
    return Object.keys(ROGUE_RACKETS);
}

/**
 * Get all rackets
 */
export function getAllRackets(): RogueRacket[] {
    return Object.values(ROGUE_RACKETS);
}

/**
 * Check if a character is a Rogue (has the Rogue class, as first class or as the active Dual Class second class).
 * The racket is NOT required: Sneak Attack, Debilitating Strike, Master Strike and Weapon Tricks are Rogue class features that do
 * not depend on it (QA N-4). What does depend on the racket reads `getCharacterRacket` (null until one is chosen, no default).
 */
export function isRogue(character: Character): boolean {
    // Dual Class: the Rogue may be the second class (its view carries its racket as classSpecializationId)
    return !!classViewOf(character, 'Rogue');
}

const SNEAK_ATTACKER_FEAT_IDS = ['sneak-attacker', 'bCAvo59b5RyW12iI'];

/**
 * Rogue archetype "Sneak Attacker" (level 4): sneak attack for non-Rogues, 1d4 (1d6 from level 6), dice never increase.
 */
export function hasArchetypeSneakAttack(character: Character): boolean {
    if (hasClassFeatureOf(character, 'Rogue')) return false;
    if (character.level < 4) return false;
    return getEffectiveFeats(character).some(f => SNEAK_ATTACKER_FEAT_IDS.includes(f.featId));
}

/**
 * True for a Rogue with a racket or a character with the archetype Sneak Attacker feat
 */
export function hasSneakAttack(character: Character): boolean {
    return isRogue(character) || hasArchetypeSneakAttack(character);
}

/**
 * Die faces of the sneak attack damage (d6 for Rogues; d4 then d6 at level 6 for the archetype)
 */
export function getSneakAttackFaces(character: Character): number {
    if (isRogue(character)) return 6;
    return character.level < 6 ? 4 : 6;
}

/**
 * Get the character's racket
 */
export function getCharacterRacket(character: Character): RogueRacket | null {
    if (!isRogue(character)) {
        return null;
    }

    const raw = viewForClass(character, 'Rogue').classSpecializationId as string | string[];
    const racketId = Array.isArray(raw) ? raw[0] : raw;
    // No racket chosen yet: no default racket
    if (!racketId) return null;
    // The builder stores `racket_thief`; ROGUE_RACKETS is keyed `thief` but each racket carries the builder id
    return getRacketById(racketId) || Object.values(ROGUE_RACKETS).find(r => r.id === racketId) || null;
}

/**
 * Get sneak attack damage dice count based on character level
 * Level 1: 1d6, Level 5: 2d6, Level 11: 3d6, Level 17: 4d6
 */
export function getSneakAttackDice(character: Character): number {
    const level = character.level;

    if (!isRogue(character) && hasArchetypeSneakAttack(character)) return 1;

    return getProgressionValue<{ dice: number }>('sneak-attack', level)?.dice ?? 1;
}

/**
 * Get sneak attack damage as string (e.g., "2d6")
 */
export function getSneakAttackDamageString(character: Character): string {
    const dice = getSneakAttackDice(character);
    return `${dice}d${getSneakAttackFaces(character)}`;
}

/**
 * Check if a character can sneak attack with a specific weapon
 */
export function canSneakAttackWithWeapon(
    character: Character,
    weaponTraits: string[],
    weaponDamageDie: string,
    isMelee: boolean,
    isRanged: boolean,
    /** simple / martial / advanced / unarmed; se assente il limite dado del Rissoso non viene verificato */
    weaponCategory?: string,
    /** Avenger: the weapon is the deity's favored weapon (computed by the caller, which knows the weapon name) */
    avengerFavored?: boolean
): boolean {
    if (!hasSneakAttack(character)) {
        return false;
    }

    const hasAgile = weaponTraits.includes('agile');
    const hasFinesse = weaponTraits.includes('finesse');
    // Un'arma da mischia lanciata (thrown-N) conta come attacco a distanza solo se agile o finesse
    const thrownMelee = weaponTraits.some(t => /^thrown-\d+/.test(t));
    const standard = isRanged
        ? !thrownMelee || hasAgile || hasFinesse
        : isMelee && (hasAgile || hasFinesse);

    const racket = getCharacterRacket(character);
    if (!racket) {
        // Archetype Sneak Attacker: standard conditions only
        return standard;
    }

    // Vendicatore: arma preferita della divinita' (oltre alle armi agili/finesse)
    if (racket.abilities.avenger) return standard || avengerFavored === true;

    // Rissoso: qualunque arma, ma non semplici con dado > d8 ne' marziali/avanzate con dado > d6
    if (racket.abilities.anyWeaponSneakAttack) {
        if (standard) return true;
        const cat = (weaponCategory || '').toLowerCase();
        if (cat === 'unarmed') return false;
        if (!cat) return true;
        const faces = parseInt((weaponDamageDie.match(/d(\d+)/) || [])[1] || '0', 10);
        if (!faces) return true;
        return cat === 'simple' ? faces <= 8 : faces <= 6;
    }

    return standard;
}

/**
 * Check if target is off-guard (for rack-specific abilities)
 */
export function isTargetOffGuard(_character: Character): boolean {
    // This would need to be integrated with the condition tracking system
    // For now, return false as placeholder
    return false;
}

/**
 * Get Dex to damage bonus (for Thief racket)
 * Returns true if character can add Dex to damage instead of Str
 */
export function canUseDexToDamage(character: Character): boolean {
    if (!isRogue(character)) {
        return false;
    }

    const racket = getCharacterRacket(character);
    if (!racket) return false;

    return racket.abilities.dexToDamage || false;
}

/**
 * Get racket skills (as array)
 */
export function getRacketSkills(racketId: string): string[] {
    const racket = getRacketById(racketId);
    if (!racket) return [];

    return racket.grantedSkills;
}

/**
 * Check if a racket ID is valid
 */
export function isValidRacket(racketId: string): boolean {
    return racketId in ROGUE_RACKETS;
}

/**
 * Get off-guard duration for Mastermind Recall Knowledge
 */
export function getMastermindOffGuardDuration(character: Character, isCriticalSuccess: boolean): string {
    if (isCriticalSuccess) {
        return '1 minute';
    }
    return 'next turn';
}

/**
 * Get off-guard duration for Scoundrel Feint
 */
export function getScoundrelOffGuardDuration(isCriticalSuccess: boolean): string {
    if (isCriticalSuccess) {
        return 'all melee attacks until next turn';
    }
    return 'your melee attacks until next turn';
}
