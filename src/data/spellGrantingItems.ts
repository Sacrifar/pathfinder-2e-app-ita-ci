/**
 * Spell-Granting Items Database
 *
 * This file defines items that grant spells to characters, along with their
 * configurable options (like element selection for Gate Attenuator).
 *
 * Each entry defines:
 * - The item ID
 * - Available choices (e.g., elements for Gate Attenuator)
 * - Spells granted for each choice
 * - Usage frequency (daily, etc.)
 */

import { FIXED_SPELL_GRANTING_ITEMS } from './spellGrantingItemsFixed';
import { FORM_SPELL_GRANTING_ITEMS } from './spellGrantingItemsForms';
import { CATEGORY_SPELL_ITEMS } from './itemSpells';
import { getSpellheartItem, getSpellheartItems } from './spellhearts';

/** EN -> english; IT -> italian with fallback to english. */
export function pickLocalized(language: string, en: string | undefined, it: string | undefined): string | undefined {
    return language === 'it' ? (it || en) : en;
}

export interface ItemSpellChoice {
    value: string;           // Choice value (e.g., "air", "earth", "fire")
    label: string;           // Display label (e.g., "Air", "Earth", "Fire")
    labelIt?: string;        // Italian label
    spellId?: string;        // The spell granted for this choice
    extraSpellIds?: string[]; // More spells granted together with spellId (Ring of Minor Arcana: 3 cantrips)
    spellRank?: number;      // The rank of the spell
    spellRanks?: Record<string, number>; // Spells granted at another rank than spellRank (by spell _id)
    /** No old save ever got this spell from the item (added to the table later): a copy found in the known spells was learned by hand, never cleaned up */
    noLegacyCleanup?: boolean;
    description?: string;   // Optional description of the effect
    descriptionIt?: string;  // Italian description
    /** The item narrows the battle form its spell gives (utils/itemBattleForms.ts) */
    form?: ItemFormLimit;
    /** The rank is half the character level rounded down, at least `spellRank` (The Tyrant) */
    rankFromHalfLevel?: boolean;
    /** The same, for these spells only (by _id), at least their own rank: Razmiri Mask's Cleanse Affliction beside its fixed-rank Sunburst */
    halfLevelSpellIds?: string[];
    /** Spells (by _id) whose uses differ from the item's `frequency`: a spellheart's at-will cantrip, one activation shared by two spells */
    spellUses?: Record<string, ItemSpellUse>;
    /** Spells the item casts itself on an item that otherwise lends spells (Messenger's Ring: the animal messenger): rows only, never known spells */
    listOnlySpells?: string[];
    /** Beastmaster's Sigil: the creature the summon calls depends on what the spellheart is affixed to */
    summonByHost?: { spellId: string; creatures: Partial<Record<AffixHostKind, string>> };
    /** Spells (by _id) cast at half the level rounded up, at least their own rank (the rank of the champion's focus spells) */
    focusRankSpellIds?: string[];
    /** The same, but only for a character with spell slots above the spell's rank (Primordial Flame) */
    casterHeightenSpellIds?: string[];
    /** Spells (by _id) the item gives only from this character level */
    spellMinLevels?: Record<string, number>;
    /** Spells (by _id) only a champion with this cause can activate */
    spellCauses?: Record<string, 'redemption'>;
    /** Spells (by _id) the item borrows without anything to roll: the row has no damage and Cast opens no dice window */
    noRollSpellIds?: string[];
    /** The same spell again at another rank, each row with its own uses (Fan of Soothing Winds: Heal at three ranks) */
    moreRows?: Array<ItemSpellUse & { spellId: string; rank: number; useKey: string }>;
    /** The item fixes the element of a summon (Artifex Telluria: earth elementals only), by spell _id */
    summonElements?: Record<string, ItemSummonElement>;
}

export type ItemSummonElement = 'air' | 'earth' | 'fire' | 'metal' | 'water' | 'wood';

/** A property rune that casts (utils/itemGrantedSpellList.ts): `id` of PROPERTY_RUNES / ARMOR_PROPERTY_RUNES */
export interface ItemRune { host: 'weapon' | 'armor'; id: string }

/**
 * 'hour', '30min', '10min', 'minute', 'round' and 'recharge' (a rolled time, Rod of Negation: 2d6 hours): the sheet marks the use spent and the
 * player makes it available again (the rest does too).
 * 'once': one use ever («once only», the vial «can never be activated again»): the rest never gives it back, only the player by hand.
 * 'constant': an effect always on while the item is invested (Third Eye: Detect Magic): a row with nothing to cast or spend.
 */
export type ItemFrequency = 'daily' | 'week' | 'unlimited' | 'hour' | '30min' | '10min' | 'minute' | 'round' | 'recharge' | 'once' | 'constant';

/** No count of uses: at will, or a constant effect */
export const isUncountedFrequency = (frequency: ItemFrequency | undefined): boolean => frequency === 'unlimited' || frequency === 'constant';

/** Not tied to the day or the week: the sheet does not follow the clock */
export const isShortFrequency = (frequency: ItemFrequency | undefined): boolean =>
    frequency === 'hour' || frequency === '30min' || frequency === '10min' || frequency === 'minute' || frequency === 'round' || frequency === 'recharge';

/** The row offers «Available again» once spent: the short periods, and a one-time use (a wrong click must not burn a Wish) */
export const isRestoredByHand = (frequency: ItemFrequency | undefined): boolean => isShortFrequency(frequency) || frequency === 'once';

/** The i18n key of an item spell's period (InnateSpellsTab); daily and weekly uses also depend on how many casts there are */
export function itemFrequencyLabelKey(frequency: ItemFrequency | undefined, maxCasts?: number): string | undefined {
    switch (frequency) {
        case 'daily': return `customItem.spellFrequency.${maxCasts === 2 ? 'twice-per-day' : maxCasts === 3 ? 'three-per-day' : maxCasts === 5 ? 'five-per-day' : 'once-per-day'}`;
        case 'week': return 'customItem.spellFrequency.once-per-week';
        case 'hour': return 'customItem.spellFrequency.once-per-hour';
        case '10min': return 'spells.shape.frequency.10min';
        case '30min': return 'itemSpell.frequency.30min';
        case 'minute': return 'customItem.spellFrequency.once-per-minute';
        case 'round': return 'itemSpell.frequency.round';
        case 'recharge': return 'customItem.spellFrequency.recharge';
        case 'once': return 'itemSpell.frequency.once';
        case 'constant': return 'customItem.spellFrequency.constant';
        default: return undefined;
    }
}

export interface ItemSpellUse {
    frequency?: ItemFrequency;
    /** Casts per period, when not one (Passage Charm: Darkness twice per day) */
    uses?: number;
    /** More casts while one of these items is also invested (Cloak of Elvenkind with the Boots of Elvenkind) */
    usesWith?: { itemIds: readonly string[]; uses: number };
    /** The row exists only while one of these items is also invested (Boots of Elvenkind (Greater): Vanishing Tracks only with a cloak of elvenkind) */
    onlyWith?: readonly string[];
    /** An aeon stone's resonant power: the row exists only with the stone slotted in a wayfinder, both invested, without interference (utils/wayfinderSlots.ts) */
    resonant?: boolean;
    /** The spells with the same key share one use («casts X or Y»): where the spent cast is saved (`grantedSpellCasts`) */
    useKey?: string;
    /**
     * A pool of spell ranks per period instead of a number of casts (Ring of Spell Turning: «no more than 9 total ranks of spells per day»):
     * each activation spends the rank of the spell it is used against; an attempt over what is left fails and spends nothing
     */
    rankPool?: number;
}

/** Spellhearts: «affixed to armor or a weapon» (utils/spellheartAffix.ts) */
export type AffixRule = 'armorOrWeapon' | 'metalArmorOrWeapon' | 'nonMetalArmorOrWeapon';
export type AffixHostKind = 'armor' | 'melee' | 'ranged' | 'shield' | 'gear';

export interface ItemFormLimit {
    /** Only these catalog variants of the family (Bag of Cats: Cat) */
    variants?: string[];
    /** Only these options of the form's own picks, by flag (Elemental Form: spellEffectElementalForm) */
    choices?: Record<string, string[]>;
    /** Temporary HP the item gives instead of the form's (Bloodhammer Reserve) */
    tempHp?: number;
    /** The die the item makes you roll to know the form (Bloodhammer Reserve) */
    roll?: string;
}

export interface SpellGrantingItem {
    id: string;              // Item ID from equipment JSON
    name: string;            // Item name
    nameIt?: string;         // Italian name
    choiceLabel: string;     // Label for the choice (e.g., "Element", "Option")
    choiceLabelIt?: string;  // Italian choice label
    choices: ItemSpellChoice[]; // Available choices
    frequency: ItemFrequency; // How often it can be used
    requiresInvestment: boolean; // Whether the item must be invested
    /** The item casts the spell itself: it is a row of the item, never one of the character's known spells */
    listOnly?: boolean;
    /** A consumable: using it takes one off the stack */
    consumed?: boolean;
    /** «Cast a Spell» activation: a spellcasting class feature is needed (or Trick Magic Item) */
    needsSpellcasting?: boolean;
    /** Numbers the item's description prints for its own casting: they replace the caster's spell attack / DC */
    printedStats?: PrintedItemSpellStats;
    /** Works only while affixed to armor or a weapon that is worn or wielded */
    affix?: AffixRule;
    /** The rows need these items affixed too (_id): the Dragonclaw Scutcheon's breath with the cameo and the trophy */
    needsAffixed?: string[];
    /** A weapon, shield or armor: works only while wielded, held as the shield or worn */
    inUse?: boolean;
    /** Works only with two copies in use; one row for the pair */
    pair?: boolean;
    /** The item is a property rune: it casts only once etched on a wielded weapon or on the worn armor, never from the loose runestone */
    rune?: ItemRune;
}

export interface PrintedItemSpellStats {
    /** Spell attack modifier, when the description gives one */
    attack?: number;
    /** One DC for every spell of the item, or one per spell (Foundry _id of the spell); absent: only the attack is printed */
    dc?: number | Record<string, number>;
    /** Gate Attenuator: a kineticist with the spell's element can use the impulse attack modifier or the impulse DC instead */
    impulseForMatchingElement?: boolean;
    /** Spellhearts: «When casting a cantrip from a spellheart, you can use your own spell attack modifier or spell DC if it's higher» */
    ownIfHigherForCantrips?: boolean;
    /** The numbers come from the Strike with the weapon: 'attack' = its attack modifier is the spell attack (Searing Blade); 'dc' = DC 10 + that modifier (Blade of the Black Sovereign) */
    fromStrike?: 'attack' | 'dc';
    /** «the save DC is your class DC» / «your class DC or spell DC» (the higher one): the harrow court cards */
    ownDc?: 'class' | 'classOrSpell';
}

/**
 * Database of spell-granting items
 *
 * Maps item IDs to their spell-granting configuration
 */
export const SPELL_GRANTING_ITEMS: Record<string, SpellGrantingItem> = {
    // Items with one fixed spell (Ring of Minor Arcana, Hunter's Brooch, Cloak of Elvenkind, ...): spellGrantingItemsFixed.ts
    ...FIXED_SPELL_GRANTING_ITEMS,
    // Items that cast a battle form (Bag of Cats, Cloak of the Bat, Elemental Fragment, ...): spellGrantingItemsForms.ts
    ...FORM_SPELL_GRANTING_ITEMS,
    // Items registered by category (investiture, weapons, artifacts, ...): itemSpells/
    ...CATEGORY_SPELL_ITEMS,

    // Gate Attenuator (Level 3)
    'ioiMUDqv85BI4shY': {
        id: 'ioiMUDqv85BI4shY',
        name: 'Gate Attenuator',
        nameIt: 'Attenuatore del Portale',
        choiceLabel: 'Element',
        choiceLabelIt: 'Elemento',
        frequency: 'daily',
        requiresInvestment: true,
        // «with a spell attack modifier of +7 and spell DC of 17»
        printedStats: { attack: 7, dc: 17, impulseForMatchingElement: true },
        choices: [
            {
                value: 'air',
                label: 'Air',
                labelIt: 'Aria',
                spellId: 'g8QqHpv2CWDwmIm1',  // gust-of-wind
                spellRank: 1,
                description: 'Casts Gust of Wind (1st rank)',
                descriptionIt: 'Lancia Raffica di Vento (rango 1)',
            },
            {
                value: 'earth',
                label: 'Earth',
                labelIt: 'Terra',
                spellId: 'Rn2LkoSq1XhLsODV',  // pummeling-rubble
                spellRank: 1,
                description: 'Casts Pummeling Rubble (1st rank)',
                descriptionIt: 'Lancia Macerie Martellanti (rango 1)',
            },
            {
                value: 'fire',
                label: 'Fire',
                labelIt: 'Fuoco',
                spellId: 'f9m9DayyGy3meqUX',  // dehydrate
                spellRank: 1,
                description: 'Casts Dehydrate (1st rank)',
                descriptionIt: 'Lancia Disidratare (rango 1)',
            },
            {
                value: 'metal',
                label: 'Metal',
                labelIt: 'Metallo',
                spellId: 'zDJS8E66UI0himqV',  // thunderstrike
                spellRank: 1,
                description: 'Casts Thunderstrike (1st rank)',
                descriptionIt: 'Lancia Colpo di Tuono (rango 1)',
            },
            {
                value: 'water',
                label: 'Water',
                labelIt: 'Acqua',
                spellId: 'W6QlRwQLPoBSw6PZ',  // snowball
                spellRank: 1,
                description: 'Casts Snowball (1st rank)',
                descriptionIt: 'Lancia Palla di Neve (rango 1)',
            },
            {
                value: 'wood',
                label: 'Wood',
                labelIt: 'Legno',
                spellId: 'b6AQvzs8EotmlK56',  // flourishing-flora
                spellRank: 1,
                description: 'Casts Flourishing Flora (1st rank)',
                descriptionIt: 'Lancia Flora Rigogliosa (rango 1)',
            },
        ],
    },

    // Gate Attenuator (Greater) - Level 11
    'RC3axCXEWwiSEEUl': {
        id: 'RC3axCXEWwiSEEUl',
        name: 'Gate Attenuator (Greater)',
        nameIt: 'Attenuatore del Portale (Superiore)',
        choiceLabel: 'Element',
        choiceLabelIt: 'Elemento',
        frequency: 'daily',
        requiresInvestment: true,
        // «with a spell attack modifier of +18 and spell DC of 28»
        printedStats: { attack: 18, dc: 28, impulseForMatchingElement: true },
        choices: [
            {
                value: 'air',
                label: 'Air',
                labelIt: 'Aria',
                spellId: 'e4c73RBCQAZdYxau',  // pressure-zone
                spellRank: 5,
                description: 'Casts Pressure Zone (5th rank)',
                descriptionIt: 'Lancia Zona di Pressione (rango 5)',
            },
            {
                value: 'earth',
                label: 'Earth',
                labelIt: 'Terra',
                spellId: 'KjC2ya8HD5AENeHI',  // sand-form
                noLegacyCleanup: true,
                spellRank: 5,
                description: 'Casts Sand Form (5th rank)',
                descriptionIt: 'Lancia Forma di Sabbia (rango 5)',
            },
            {
                value: 'fire',
                label: 'Fire',
                labelIt: 'Fuoco',
                spellId: 'ZClfmMoKG3E926Uq',  // flames-of-ego
                spellRank: 5,
                description: 'Casts Flames of Ego (5th rank)',
                descriptionIt: 'Lancia Fiamme dell\'Ego (rango 5)',
            },
            {
                value: 'metal',
                label: 'Metal',
                labelIt: 'Metallo',
                spellId: 'oXeEbcUdgJGWHGEJ',  // impaling-spike
                spellRank: 5,
                description: 'Casts Impaling Spike (5th rank)',
                descriptionIt: 'Lancia Punta Trafiggente (rango 5)',
            },
            {
                value: 'water',
                label: 'Water',
                labelIt: 'Acqua',
                spellId: '9AZEObUdLI2fwmPl',  // freezing-rain
                spellRank: 5,
                description: 'Casts Freezing Rain (5th rank)',
                descriptionIt: 'Lancia Pioggia Gelida (rango 5)',
            },
            {
                value: 'wood',
                label: 'Wood',
                labelIt: 'Legno',
                spellId: 'VDK5cQ94BszDrMiJ',  // entwined-roots
                spellRank: 5,
                description: 'Casts Entwined Roots (5th rank)',
                descriptionIt: 'Lancia Radici Intrecciate (rango 5)',
            },
        ],
    },

    // Gate Attenuator (Major) - Level 17
    'Nd6h6E5HfsIXu0Rn': {
        id: 'Nd6h6E5HfsIXu0Rn',
        name: 'Gate Attenuator (Major)',
        nameIt: 'Attenuatore del Portale (Maggiore)',
        choiceLabel: 'Element',
        choiceLabelIt: 'Elemento',
        frequency: 'daily',
        requiresInvestment: true,
        // «with a spell attack modifier of +27 and a spell DC of 37»
        printedStats: { attack: 27, dc: 37, impulseForMatchingElement: true },
        // none of these was ever granted by this item in an old save
        choices: ([
            {
                value: 'air',
                label: 'Air',
                labelIt: 'Aria',
                spellId: '8hKW4mWQyLnkHVta',  // whirlwind
                spellRank: 8,
                description: 'Casts Whirlwind (8th rank)',
                descriptionIt: 'Lancia Turbine (rango 8)',
            },
            {
                value: 'earth',
                label: 'Earth',
                labelIt: 'Terra',
                spellId: 'x7SPrsRxGb2Vy2nu',  // earthquake
                spellRank: 8,
                description: 'Casts Earthquake (8th rank)',
                descriptionIt: 'Lancia Terremoto (rango 8)',
            },
            {
                value: 'fire',
                label: 'Fire',
                labelIt: 'Fuoco',
                spellId: 'fBoiPXmcIO50OFFR',  // boil-blood
                spellRank: 8,
                description: 'Casts Boil Blood (8th rank)',
                descriptionIt: 'Lancia Far Bollire il Sangue (rango 8)',
            },
            {
                value: 'metal',
                label: 'Metal',
                labelIt: 'Metallo',
                spellId: 'yy2K51kK3a60rRIe',  // rust-cloud
                spellRank: 8,
                description: 'Casts Rust Cloud (8th rank)',
                descriptionIt: 'Lancia Nube di Ruggine (rango 8)',
            },
            {
                value: 'water',
                label: 'Water',
                labelIt: 'Acqua',
                spellId: '0fjz8qc9NfkmWmJZ',  // whirlpool
                spellRank: 8,
                description: 'Casts Whirlpool (8th rank)',
                descriptionIt: 'Lancia Vortice (rango 8)',
            },
            {
                value: 'wood',
                label: 'Wood',
                labelIt: 'Legno',
                spellId: '2uEuYmlyx1R7zQeH',  // pollen-pods
                spellRank: 8,
                description: 'Casts Pollen Pods (8th rank)',
                descriptionIt: 'Lancia Baccelli di Polline (rango 8)',
            },
        ] as ItemSpellChoice[]).map(c => ({ ...c, noLegacyCleanup: true })),
    },
};

/**
 * Get spell-granting item configuration by item ID
 */
export function getSpellGrantingItem(itemId: string): SpellGrantingItem | undefined {
    // Spellhearts are read from their own descriptions (spellhearts.ts), never written in the table
    return SPELL_GRANTING_ITEMS[itemId] ?? getSpellheartItem(itemId);
}

/** The property runes that cast (items whose `rune` says what they are etched on) */
export function getRuneSpellItems(): SpellGrantingItem[] {
    return Object.values(SPELL_GRANTING_ITEMS).filter(item => item.rune);
}

/**
 * Check if an item grants spells
 */
export function isSpellGrantingItem(itemId: string): boolean {
    return !!getSpellGrantingItem(itemId);
}

/**
 * Get all spell-granting items
 */
export function getAllSpellGrantingItems(): SpellGrantingItem[] {
    return [...Object.values(SPELL_GRANTING_ITEMS), ...getSpellheartItems()];
}

/**
 * Get the spell granted by an item for a specific choice
 */
export function getSpellForItemChoice(
    itemId: string,
    choice: string
): ItemSpellChoice | undefined {
    const item = getSpellGrantingItem(itemId);
    if (!item) return undefined;

    return item.choices.find(c => c.value === choice);
}

/**
 * Get a map of all spell IDs to their granting item IDs
 * This is used to identify which spells come from spell-granting items
 * so they can be removed when items are uninvested or removed
 */
export function getAllSpellGrantingItemIds(): Record<string, string> {
    const result: Record<string, string> = {};

    for (const [itemId, item] of Object.entries(SPELL_GRANTING_ITEMS)) {
        // Fixed-spell items never existed in legacy saves, and their spells (Prestidigitation, Guidance, ...) are common:
        // a spell learned by hand must not be dropped just because such an item sits in the inventory.
        if (itemId in FIXED_SPELL_GRANTING_ITEMS || item.listOnly) continue;
        for (const choice of item.choices) {
            if (choice.spellId && !choice.noLegacyCleanup) {
                result[choice.spellId] = itemId;
            }
        }
    }

    return result;
}

/**
 * Check if daily uses should be reset (new day since last reset)
 */
export function shouldResetDailyUses(lastReset?: string): boolean {
    if (!lastReset) return true;

    const lastResetDate = new Date(lastReset);
    const today = new Date();

    // Reset if the date has changed (midnight)
    return (
        lastResetDate.getDate() !== today.getDate() ||
        lastResetDate.getMonth() !== today.getMonth() ||
        lastResetDate.getFullYear() !== today.getFullYear()
    );
}

/**
 * Reset daily uses for an item
 */
export function resetDailyUses(current?: number, max?: number, _lastReset?: string): {
    current: number;
    max: number;
    lastReset: string;
} {
    const now = new Date().toISOString();
    return {
        current: max || 1,
        max: max || 1,
        lastReset: now,
    };
}
