/**
 * Oracle Mystery System
 *
 * This module handles Oracle mysteries, including:
 * - Mystery data and abilities
 * - Granted spells by level
 * - Revelation spells
 * - Curse effects
 * - Related domains
 */

import { getSpellById, getSpells } from '../data/pf2e-loader';
import type { LoadedSpell } from '../data/pf2e-loader';

/** A normalized Lore name that has a subject: nothing typed gives no skill, and «Lore» alone would be a skill of its own */
export const loreWithSubject = (name: string): string | undefined => name && name.toLowerCase() !== 'lore' ? name : undefined;

const spellSlug = (name: string) => name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
let spellsBySlug: Map<string, LoadedSpell> | undefined;
let spellsBySlugSource: LoadedSpell[] | undefined;

/** Mystery spells are listed by name slug, while loaded spells are keyed by Foundry id. */
export function findMysterySpell(slug: string | undefined): LoadedSpell | undefined {
    if (!slug) return undefined;
    const all = getSpells();
    if (!spellsBySlug || spellsBySlugSource !== all) {
        spellsBySlug = new Map();
        for (const spell of all) if (!spellsBySlug.has(spellSlug(spell.name))) spellsBySlug.set(spellSlug(spell.name), spell);
        spellsBySlugSource = all;
    }
    return getSpellById(slug) ?? spellsBySlug.get(slug);
}

export interface OracleMystery {
    id: string;
    name: string;
    nameIt: string;
    description: string;
    descriptionIt: string;
    source: string;

    // Mystery skill (trained at level 1)
    mysterySkill: string | string[]; // Skill name(s) granted by mystery
    /** The mystery also trains a Lore the player names («Occultism and one Lore skill of your choice») */
    loreOfChoice?: boolean;

    // Granted spells (automatically added to repertoire at specific levels)
    grantedSpells: {
        cantrip?: string;      // Level 0 cantrip
        rank1?: string;        // Level 1 spell
        rank2?: string;        // Level 2 spell
        rank3?: string;        // Level 3 spell
        rank4?: string;        // Level 4 spell
        rank5?: string;        // Level 5 spell
        rank6?: string;        // Level 6 spell
        rank7?: string;        // Level 7 spell
        rank8?: string;        // Level 8 spell
        rank9?: string;        // Level 9 spell
    };

    // Revelation spells (focus spells)
    revelationSpells: {
        initial?: string;      // Level 1 initial revelation spell
        advanced?: string;     // Level 6 advanced revelation spell
        greater?: string;      // Level 12 greater revelation spell
    };

    // Related domains (for Domain Acumen feat and Divine Access)
    relatedDomains: string[]; // Domain names

    // Name of the mystery's curse (class feature "Curse of ..."; its effects live in oracleCurseEffects.ts)
    curse: string;

    // Oracle feat granted at level 1 (cursebound feat)
    oracleFeat: string; // Feat ID
}

/**
 * All Oracle Mysteries
 * Based on Player Core 2 and additional sources
 */
export const ORACLE_MYSTERIES: Record<string, OracleMystery> = {
    ancestors: {
        id: 'mystery_ancestors',
        name: 'Ancestors',
        nameIt: 'Antenati',
        description: 'Voices of past generations teach and haunt you. You gain connection to the spirits of your ancestors.',
        descriptionIt: 'Le voci delle generazioni passate ti inseguono e ti perseguitano. Ottieni una connessione con gli spiriti dei tuoi antenati.',
        source: 'Player Core 2',
        mysterySkill: 'society',
        grantedSpells: {
            cantrip: 'guidance',
            rank1: 'ill-omen',
            rank2: 'ghostly-carrier',
            rank5: 'dreaming-potential',
        },
        revelationSpells: {
            initial: 'ancestral-touch', // Initial revelation
            advanced: 'ancestral-defense', // Advanced revelation
            greater: 'ancestral-form', // Greater revelation
        },
        relatedDomains: ['Death', 'Duty', 'Family', 'Soul'],
        curse: 'Curse of Ancestral Meddling',
        oracleFeat: 'whispers-of-weakness',
    },

    ashes: {
        id: 'mystery_ashes',
        name: 'Ashes',
        nameIt: 'Ceneri',
        description: 'You see all things in the world as fleeting and temporary, waiting to be purified into their base essence: the ash left behind after a burning fire.',
        descriptionIt: 'Vedi tutte le cose nel mondo come effimere e temporanee, in attesa di essere purificate nella loro essenza base: la cenere rimasta dopo un incendio.',
        source: 'Lost Omens Divine Mysteries',
        mysterySkill: 'occultism',
        grantedSpells: { cantrip: 'ignition', rank1: 'breathe-fire', rank2: 'mist', rank6: 'disintegrate' }, // Divine Mysteries
        revelationSpells: {
            initial: 'ashen-wind', // Initial revelation
            advanced: 'incendiary-ashes', // Advanced revelation
            greater: 'ash-form', // Greater revelation
        },
        relatedDomains: ['Destruction', 'Dust', 'Fire', 'Nothingness'],
        curse: 'Curse of Creeping Ashes',
        oracleFeat: 'whispers-of-weakness',
    },

    battle: {
        id: 'mystery_battle',
        name: 'Battle',
        nameIt: 'Battaglia',
        description: 'You embody the virtues upheld by heroes of legend. You gain martial prowess and battlefield insight.',
        descriptionIt: 'La guerra è la tua compagna costante. Il campo di battaglia è il tuo dominio, dove guidi i tuoi alleati alla vittoria.',
        source: 'Player Core 2',
        mysterySkill: 'athletics',
        grantedSpells: {
            cantrip: 'shield',
            rank1: 'sure-strike',
            rank2: 'telekinetic-maneuver',
            rank4: 'weapon-storm',
        },
        revelationSpells: {
            initial: 'weapon-trance', // Initial revelation
            advanced: 'battlefield-persistence', // Advanced revelation
            greater: 'revel-in-retribution', // Greater revelation
        },
        relatedDomains: ['Destruction', 'Might', 'Protection', 'Zeal'],
        curse: 'Curse of the Mortal Warrior',
        oracleFeat: 'oracular-warning',
    },

    blight: {
        id: 'mystery_blight',
        name: 'Blight',
        nameIt: 'Morbo',
        description: 'A spring bud will wither, a mighty oak will crash to the forest floor, and a callow youth will grow into maturity, then decline into old age.',
        descriptionIt: 'La putrefazione è la tua alleata. Vedi la bellezza nella decomposizione e nella morte delle cose.',
        source: 'Lost Omens Divine Mysteries',
        mysterySkill: 'nature',
        grantedSpells: { cantrip: 'caustic-blast', rank1: 'noxious-vapors', rank2: 'fungal-infestation', rank5: 'toxic-cloud' }, // Divine Mysteries
        revelationSpells: {
            initial: 'ulcerous-canker', // Initial revelation
            advanced: 'purging-toxins', // Advanced revelation
            greater: 'accelerated-decomposition', // Greater revelation
        },
        relatedDomains: ['Death', 'Decay', 'Disorientation', 'Plague'],
        curse: 'Curse of Inevitable Rot',
        oracleFeat: 'whispers-of-weakness',
    },

    bones: {
        id: 'mystery_bones',
        name: 'Bones',
        nameIt: 'Ossa',
        description: 'Death always seems near, and the dead speak to you.',
        descriptionIt: 'La morte è solo l\'inizio. Le ossa dei defunti ti raccontano storie e ti concedono potere.',
        source: 'Player Core 2',
        mysterySkill: 'medicine',
        grantedSpells: {
            cantrip: 'void-warp',
            rank1: 'grim-tendrils',
            rank2: 'false-vitality',
            rank3: 'ghostly-weapon',
        },
        revelationSpells: {
            initial: 'soul-siphon', // Initial revelation
            advanced: 'armor-of-bones', // Advanced revelation
            greater: 'claim-undead', // Greater revelation
        },
        relatedDomains: ['Death', 'Decay', 'Undeath', 'Vigil'],
        curse: 'Curse of the Living Death',
        oracleFeat: 'nudge-the-scales',
    },

    cosmos: {
        id: 'mystery_cosmos',
        name: 'Cosmos',
        nameIt: 'Cosmo',
        description: 'You draw power from the stars and the spaces between.',
        descriptionIt: 'Le stelle e i pianeti ti parlano. Il cosmo è il tuo maestro e ti concede la conoscenza universale.',
        source: 'Player Core 2',
        mysterySkill: 'nature',
        grantedSpells: {
            cantrip: 'light',
            rank1: 'dizzying-colors',
            rank2: 'darkness',
            rank5: 'moon-frenzy',
        },
        revelationSpells: {
            initial: 'spray-of-stars', // Initial revelation
            advanced: 'interstellar-void', // Advanced revelation
            greater: 'moonlight-bridge', // Greater revelation
        },
        relatedDomains: ['Darkness', 'Moon', 'Nothingness', 'Star'],
        curse: "Curse of the Sky's Call",
        oracleFeat: 'oracular-warning',
    },

    flames: {
        id: 'mystery_flames',
        name: 'Flames',
        nameIt: 'Fiamme',
        description: 'You dance with fire and do your best to remain unscorched by it.',
        descriptionIt: 'Il fuoco è la tua passione. Le fiamme danzano al tuo comando e bruciano i tuoi nemici.',
        source: 'Player Core 2',
        mysterySkill: 'acrobatics',
        grantedSpells: {
            cantrip: 'ignition',
            rank1: 'breathe-fire',
            rank2: 'blazing-bolt',
            rank3: 'fireball',
        },
        revelationSpells: {
            initial: 'incendiary-aura', // Initial revelation
            advanced: 'whirling-flames', // Advanced revelation
            greater: 'flaming-fusillade', // Greater revelation
        },
        relatedDomains: ['Dust', 'Fire', 'Star', 'Sun'],
        curse: 'Curse of Engulfing Flames',
        oracleFeat: 'foretell-harm',
    },

    life: {
        id: 'mystery_life',
        name: 'Life',
        nameIt: 'Vita',
        description: 'The teeming energies of life flow through you out into the world.',
        descriptionIt: 'La vita è sacra. Tu la proteggi, la curi e la diffondi come un balsamo.',
        source: 'Player Core 2',
        mysterySkill: 'medicine',
        grantedSpells: {
            cantrip: 'vitality-lash',
            rank1: 'soothe',
            rank2: 'false-vitality',
            rank5: 'grisly-growths',
        },
        revelationSpells: {
            initial: 'life-link', // Initial revelation
            advanced: 'delay-affliction', // Advanced revelation
            greater: 'life-giving-form', // Greater revelation
        },
        relatedDomains: ['Death', 'Healing', 'Pain', 'Soul'],
        curse: 'Curse of Outpouring Life',
        oracleFeat: 'nudge-the-scales',
    },

    lore: {
        id: 'mystery_lore',
        name: 'Lore',
        nameIt: 'Sapienza',
        description: 'You gain access to unparalleled, overwhelming knowledge.',
        descriptionIt: 'La conoscenza è potere. Tu conosci i segreti del mondo e li usi per tuo vantaggio.',
        source: 'Player Core 2',
        mysterySkill: 'occultism',
        loreOfChoice: true,
        grantedSpells: {
            cantrip: 'read-aura',
            rank1: 'mindlink',
            rank3: 'hypercognition',
            rank6: 'never-mind',
        },
        revelationSpells: {
            initial: 'brain-drain', // Initial revelation
            advanced: 'access-lore', // Advanced revelation
            greater: 'dread-secret', // Greater revelation
        },
        relatedDomains: ['Knowledge', 'Magic', 'Secrecy', 'Truth'],
        curse: 'Curse of Torrential Knowledge',
        oracleFeat: 'whispers-of-weakness',
    },

    tempest: {
        id: 'mystery_tempest',
        name: 'Tempest',
        nameIt: 'Tempesta',
        description: 'Wind, waves, and storms rage at your beck and call.',
        descriptionIt: 'Le tempeste sono il tuo regno. Tu controlli i venti, i fulmini e i tuoni.',
        source: 'Player Core 2',
        mysterySkill: 'nature',
        grantedSpells: {
            cantrip: 'electric-arc',
            rank1: 'thunderstrike',
            rank4: 'hydraulic-torrent',
            rank6: 'chain-lightning',
        },
        revelationSpells: {
            initial: 'tempest-touch', // Initial revelation
            advanced: 'thunderburst', // Advanced revelation
            greater: 'tempest-form', // Greater revelation
        },
        relatedDomains: ['Air', 'Cold', 'Lightning', 'Water'],
        curse: 'Curse of Inclement Headwinds',
        oracleFeat: 'foretell-harm',
    },

    time: {
        id: 'mystery_time',
        name: 'Time',
        nameIt: 'Tempo',
        description: 'Whether by accident, fate, or purposeful meddling, you exist slightly outside of time.',
        descriptionIt: 'Il tempo scorre, ma tu puoi controllarlo. Vedi il passato, il presente e il futuro come un unico istante.',
        source: 'Player Core 2',
        mysterySkill: 'occultism',
        grantedSpells: { cantrip: 'time-sense', rank1: 'deja-vu', rank3: 'time-pocket', rank7: 'time-beacon' }, // Dark Archive
        revelationSpells: {
            initial: 'temporal-distortion', // Initial revelation
            advanced: 'time-skip', // Advanced revelation
            greater: 'manifold-lives', // Greater revelation
        },
        relatedDomains: ['Change', 'Fate', 'Nothingness', 'Time'],
        curse: 'Curse of Turbulent Moments',
        oracleFeat: 'trance-of-celerity',
    },
};

/**
 * Get mystery by ID
 */
export function getMysteryById(mysteryId: string | null | undefined): OracleMystery | null {
    if (!mysteryId || typeof mysteryId !== 'string') return null;
    // Accetta sia la chiave ('flames') sia l'id del mistero ('mystery_flames')
    return ORACLE_MYSTERIES[mysteryId] || ORACLE_MYSTERIES[mysteryId.replace(/^mystery_/, '')] || null;
}

/**
 * Get mystery by name (case-insensitive)
 */
export function getMysteryByName(mysteryName: string): OracleMystery | null {
    const normalizedName = mysteryName.toLowerCase().replace(/\s+/g, '');
    for (const mystery of Object.values(ORACLE_MYSTERIES)) {
        const normalizedMysteryName = mystery.name.toLowerCase().replace(/\s+/g, '');
        if (normalizedMysteryName === normalizedName) {
            return mystery;
        }
    }
    return null;
}

/**
 * Get all mystery IDs
 */
export function getAllMysteryIds(): string[] {
    return Object.keys(ORACLE_MYSTERIES);
}

/**
 * Get all mysteries
 */
export function getAllMysteries(): OracleMystery[] {
    return Object.values(ORACLE_MYSTERIES);
}

/**
 * Get granted spells for a mystery at a specific level
 */
export function getMysterySpellsForLevel(mysteryId: string | null | undefined, level: number): string[] {
    const mystery = getMysteryById(mysteryId);
    if (!mystery) return [];

    const spells: string[] = [];

    // Add cantrip if available
    if (mystery.grantedSpells.cantrip) {
        spells.push(mystery.grantedSpells.cantrip);
    }

    // Rank N spells unlock at level 2N-1 (highest spell rank a prepared/spontaneous caster has)
    if (level >= 1 && mystery.grantedSpells.rank1) spells.push(mystery.grantedSpells.rank1);
    if (level >= 3 && mystery.grantedSpells.rank2) spells.push(mystery.grantedSpells.rank2);
    if (level >= 5 && mystery.grantedSpells.rank3) spells.push(mystery.grantedSpells.rank3);
    if (level >= 7 && mystery.grantedSpells.rank4) spells.push(mystery.grantedSpells.rank4);
    if (level >= 9 && mystery.grantedSpells.rank5) spells.push(mystery.grantedSpells.rank5);
    if (level >= 11 && mystery.grantedSpells.rank6) spells.push(mystery.grantedSpells.rank6);
    if (level >= 13 && mystery.grantedSpells.rank7) spells.push(mystery.grantedSpells.rank7);
    if (level >= 15 && mystery.grantedSpells.rank8) spells.push(mystery.grantedSpells.rank8);
    if (level >= 17 && mystery.grantedSpells.rank9) spells.push(mystery.grantedSpells.rank9);

    return spells;
}

/**
 * Get revelation spells for a mystery
 */
export function getMysteryRevelationSpells(mysteryId: string | null | undefined): string[] {
    const mystery = getMysteryById(mysteryId);
    if (!mystery) return [];

    const spells: string[] = [];
    if (mystery.revelationSpells.initial) spells.push(mystery.revelationSpells.initial);
    if (mystery.revelationSpells.advanced) spells.push(mystery.revelationSpells.advanced);
    if (mystery.revelationSpells.greater) spells.push(mystery.revelationSpells.greater);

    return spells;
}

/**
 * Get mystery skills (as array)
 */
export function getMysterySkills(mysteryId: string | null | undefined): string[] {
    const mystery = getMysteryById(mysteryId);
    if (!mystery) return [];

    if (Array.isArray(mystery.mysterySkill)) {
        return mystery.mysterySkill;
    }
    return [mystery.mysterySkill];
}

/**
 * Check if a mystery ID is valid
 */
export function isValidMystery(mysteryId: string | null | undefined): boolean {
    if (!mysteryId) return false;
    return mysteryId in ORACLE_MYSTERIES;
}
