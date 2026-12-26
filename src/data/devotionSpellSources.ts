/**
 * Devotion Spell Sources Database
 *
 * This file defines feats that grant devotion spells (focus spells).
 * Devotion spells are focus spells granted by:
 * - Archetype dedication feats like:
 *   - Blessed One Dedication (grants Lay on Hands)
 * - Class feats that grant focus spells like:
 *   - Bard: Hymn of Healing, Inspire Heroics, etc.
 *   - Other classes with focus spell-granting feats
 *
 * Unlike class-granted focus spells, devotion spells from feats:
 * - Use the character's Focus Pool (same as other focus spells)
 * - May require spellcasting initialization (if the character isn't already a spellcaster)
 * - Have specific traditions (divine, primal, occult, arcane, etc.)
 * - May require specific key abilities (Charisma for Blessed One/Bard)
 */

import type { Character } from '../types';
import { getFeatById } from './pf2e-loader';
import { compareFeatSlots, getEffectiveFeats } from '../utils/featSlotUsage';

/**
 * Definition of a devotion spell granted by an archetype dedication feat
 */
export interface DevotionSpellGrant {
    spellId: string;           // The spell ID from pf2e data
    tradition: 'arcane' | 'divine' | 'occult' | 'primal'; // Spell tradition
    keyAbility: 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'; // Key ability for spell DC/attack
}

/**
 * Definition of a feat that grants devotion spells
 * IMPORTANT: featId must use the slug-based ID (e.g., 'hymn-of-healing')
 * NOT the Foundry _id (e.g., 'jGTRRCqxn1FIBxE2')
 */
export interface DevotionSpellSource {
    featId: string;            // The feat ID using slug format (e.g., 'hymn-of-healing', 'blessed-one-dedication')
    featName: string;          // Feat name for display (English)
    featNameIt?: string;       // Feat name (Italian)
    grantsFocusPoint: boolean; // Whether this feat grants a Focus Point
    devotionSpell?: DevotionSpellGrant; // The devotion spell granted (if any)
    /**
     * SR8b: the feat has no tradition / attribute / rank of its own, it uses those of the character's class (or casting dedication)
     * block (Bard compositions; "same tradition as your spell slots / as the prerequisite spells" dedications). The `devotionSpell`
     * tradition / keyAbility are then only the fallback when the character has no such block. Left unset, the feat is its own source
     * (Blessed One, Divine Healing: trained, own attribute).
     */
    followsClassCasting?: boolean;
}

/**
 * Database of all feats that grant devotion spells (focus spells)
 * Includes both archetype dedications and class feats
 */
export const DEVOTION_SPELL_SOURCES: Record<string, DevotionSpellSource> = {
    // ============ ARCHETYPE DEDICATIONS ============

    // BLESSED ONE ARCHETYPE
    'blessed-one-dedication': {
        featId: 'blessed-one-dedication',
        featName: 'Blessed One Dedication',
        featNameIt: 'Dedizione del Benedetto',
        grantsFocusPoint: true,
        devotionSpell: {
            spellId: 'zNN9212H2FGfM7VS', // Lay on Hands (devotion spell)
            tradition: 'divine',
            keyAbility: 'cha',
        },
    },

    // CHAMPION ARCHETYPE
    // Champion Dedication does not grant a devotion spell, and neither do Basic/Advanced Devotion (they grant a champion feat: description
    // in feats/archetype/champion/). The old entry 'champion-advanced-devotion' (not a real slug, the feat is 'advanced-devotion') never
    // matched anything and would have switched on Lay on Hands without a rule behind it: removed (audit featSlugUnknown).

    // ============ CLASS FEATS ============

    // BARD - Composition Spells that are Focus Spells
    // These are optional feats that grant additional focus spells beyond the default ones
    // IMPORTANT: featId uses slug format (name.toLowerCase().replace(/\s+/g, '-'))
    'hymn-of-healing': {
        followsClassCasting: true, // composition: Bard tradition / attribute / rank
        featId: 'hymn-of-healing', // Hymn of Healing (feat)
        featName: 'Hymn of Healing',
        featNameIt: 'Inno di Guarigione',
        grantsFocusPoint: true, // Grants 1 Focus Point
        devotionSpell: {
            spellId: 'gSUQlTDYoLDGAsCP', // Hymn of Healing (focus spell)
            tradition: 'occult',
            keyAbility: 'cha',
        },
    },
    'lingering-composition': {
        followsClassCasting: true,
        featId: 'lingering-composition', // Lingering Composition (feat)
        featName: 'Lingering Composition',
        featNameIt: 'Composizione Prolungata',
        grantsFocusPoint: true, // Grants 1 Focus Point
        devotionSpell: {
            spellId: 'irTdhxTixU9u9YUm', // Lingering Composition (focus spell)
            tradition: 'occult',
            keyAbility: 'cha',
        },
    },
    'soothing-ballad': {
        followsClassCasting: true,
        featId: 'soothing-ballad', // Soothing Ballad (feat)
        featName: 'Soothing Ballad',
        featNameIt: 'Ballata Lenitiva',
        grantsFocusPoint: true, // Grants 1 Focus Point
        devotionSpell: {
            spellId: '0JigNJDRwevZOyjI', // Soothing Ballad (focus spell)
            tradition: 'occult',
            keyAbility: 'cha',
        },
    },
    'fortissimo-composition': {
        followsClassCasting: true,
        featId: 'fortissimo-composition', // Fortissimo Composition (feat)
        featName: 'Fortissimo Composition',
        featNameIt: 'Composizione Fortissima',
        grantsFocusPoint: true, // Grants 1 Focus Point
        devotionSpell: {
            spellId: 'kF0rs9mCPvJGfAZE', // Fortissimo Composition (focus spell)
            tradition: 'occult',
            keyAbility: 'cha',
        },
    },
    'house-of-imaginary-walls': {
        followsClassCasting: true,
        featId: 'house-of-imaginary-walls', // House of Imaginary Walls (feat)
        featName: 'House of Imaginary Walls',
        featNameIt: 'Casa dalle Pareti Immaginarie',
        grantsFocusPoint: false, // cantrip di composizione: nessun punto focus
        devotionSpell: {
            spellId: 'PEfSofHm73IT3Khc', // House of Imaginary Walls (focus spell)
            tradition: 'occult',
            keyAbility: 'cha',
        },
    },

    // ============ ADDITIONAL ARCHETYPE DEDICATIONS ============

    // SHADOWCASTER ARCHETYPE
    'shadowcaster-dedication': {
        followsClassCasting: true, // "same tradition as the spells you used to meet the prerequisites"
        featId: 'shadowcaster-dedication',
        featName: 'Shadowcaster Dedication',
        featNameIt: 'Dedizione del Lanciatore d\'Ombre',
        grantsFocusPoint: true,
        devotionSpell: {
            spellId: 'SE0fbgBj7atuukdv', // Cloak of Shadow
            tradition: 'divine', // Same as prerequisite spells, using divine as default
            keyAbility: 'cha', // Same as prerequisite, using cha as default
        },
    },

    // CULTIVATOR ARCHETYPE
    'cultivator-dedication': {
        featId: 'cultivator-dedication',
        featName: 'Cultivator Dedication',
        featNameIt: 'Dedizione del Coltivatore',
        grantsFocusPoint: true,
        devotionSpell: {
            spellId: 'GUnw9YXaW3YyaCAU', // Adapt Self
            tradition: 'occult',
            keyAbility: 'wis',
        },
    },

    // RIVETHUN EMISSARY ARCHETYPE
    'rivethun-emissary-dedication': {
        featId: 'rivethun-emissary-dedication',
        featName: 'Rivethun Emissary Dedication',
        featNameIt: 'Dedizione dell\'Emissario di Rivethun',
        grantsFocusPoint: true,
        devotionSpell: {
            spellId: 'Yph1UqZU8vMc9bJG', // Entreat Spirit
            tradition: 'divine',
            keyAbility: 'wis',
        },
    },

    // HALLOWED NECROMANCER ARCHETYPE
    'hallowed-necromancer-dedication': {
        followsClassCasting: true, // "same tradition as your spell slots"
        featId: 'hallowed-necromancer-dedication',
        featName: 'Hallowed Necromancer Dedication',
        featNameIt: 'Dedizione del Necromante Consacrato',
        grantsFocusPoint: true,
        devotionSpell: {
            spellId: '4bFxUA59xeq6Snhw', // Hallowed Ground
            tradition: 'divine', // Same as spell slots, using divine as default
            keyAbility: 'cha', // Same as spellcasting attribute, using cha as default
        },
    },

    // TIME MAGE ARCHETYPE
    'time-mage-dedication': {
        followsClassCasting: true, // "same tradition as the spells you used to meet the prerequisites"
        featId: 'time-mage-dedication',
        featName: 'Time Mage Dedication',
        featNameIt: 'Dedizione del Mago del Tempo',
        grantsFocusPoint: true,
        devotionSpell: {
            spellId: '3wmX7htzOXiHLdAn', // Delay Consequence
            tradition: 'arcane', // Same as prerequisite spells, using arcane as default
            keyAbility: 'int', // Same as prerequisite, using int as default
        },
    },

    // WILDSPELL ARCHETYPE (Mythic, Level 12)
    'wildspell-dedication': {
        followsClassCasting: true, // "of your main casting tradition"
        featId: 'wildspell-dedication',
        featName: 'Wildspell Dedication',
        featNameIt: 'Dedizione dell\'Incantesimo Selvaggio',
        grantsFocusPoint: true, // Spellsurge is a focus spell: one Focus Point per focus spell (Player Core p. 298), max 3
        devotionSpell: {
            spellId: 'XIgvCPaSy5WXStVD', // Spellsurge
            tradition: 'arcane', // Main casting tradition, using arcane as default
            keyAbility: 'int', // Main casting attribute, using int as default
        },
    },

    // BEASTMASTER ARCHETYPE - Focus spells gained through other feats
    'beastmaster\'s-trance': {
        featId: 'beastmaster\'s-trance',
        featName: 'Beastmaster\'s Trance',
        featNameIt: 'Trance del Signore delle Bestie', // feats.it.json
        // The Focus Point (+1) is counted ONCE, by archetypeSpellFeats.ts ({ feat: "Beastmaster's Trance", pool: 'add' }); this entry only gives
        // the source (primal, Charisma) and the spell: a second point here would count it twice (focusCalculator).
        grantsFocusPoint: false,
        devotionSpell: {
            spellId: '5WM3WjshXgrkVCg6', // Beastmaster Trance
            tradition: 'primal',
            keyAbility: 'cha',
        },
    },

    // WYLDERHEART ARCHETYPE - Primal focus spells
    // Wylderheart dedication doesn't grant a spell directly, but enables focus spells from other feats
    // Examples: Wildsinger, Wild Dance, etc. - would need specific feat entries

    // ============ ADDITIONAL CLASS FEATS WITH FOCUS SPELLS ============

    // CHAMPION - Divine Font Feats (grants additional focus spells)
    'divine-healing': {
        featId: 'divine-healing',
        featName: 'Divine Healing',
        featNameIt: 'Guarigione Divina',
        grantsFocusPoint: true,
        devotionSpell: {
            spellId: 'zNN9212H2FGfM7VS', // Lay on Hands
            tradition: 'divine',
            keyAbility: 'cha',
        },
    },

    // DRAGON DISCIPLE - Dragon Breath focus spell
    'breath-of-the-dragon-dragon-disciple': {
        featId: 'breath-of-the-dragon-dragon-disciple',
        featName: 'Breath of the Dragon (Dragon Disciple)',
        featNameIt: 'Alito del Drago (Discepolo Drago)',
        grantsFocusPoint: true,
        devotionSpell: {
            spellId: 'JcobNl4iE9HmMYtE', // Dragon Breath
            tradition: 'arcane', // Dragon Disciple uses arcane tradition
            keyAbility: 'cha', // Or str/con based on character build
        },
    },

    // NOTE: Many class feats grant focus spells that vary by subclass/bloodline/order/mystery/etc.
    // These would need specific entries for each variant:
    // - Druid Order Spell (varies by order: Wild, Animal, Leaf, Storm, etc.)
    // - Sorcerer Basic Bloodline Spell (varies by bloodline: Draconic, Fey, Angelic, etc.)
    // - Oracle First Revelation (varies by mystery: Flames, Bones, Battle, etc.)
    // - Wizard Arcane School Spell (varies by school: Evocation, Illusion, etc.)
    // - Psychic Psi Development (varies by consciousness)
    // - Magus Hybrid Study Spell (varies by study)
    //
    // These are handled by the existing class progression systems and don't need
    // individual entries here unless they grant FOCUS POINTS in addition to spells.
};

/**
 * Check if a feat grants a devotion spell
 */
export function isDevotionSpellSource(featId: string): boolean {
    return featId in DEVOTION_SPELL_SOURCES;
}

/**
 * Get devotion spell source by feat ID
 */
export function getDevotionSpellSource(featId: string): DevotionSpellSource | undefined {
    return DEVOTION_SPELL_SOURCES[featId];
}

/**
 * Get all devotion spells for a character from their archetype dedication feats
 * Returns an array of spell IDs that should be added to focusSpells
 */
export function getDevotionSpellsForCharacter(character: Character): string[] {
    const devotionSpellIds: string[] = [];

    // Active feats only: a Dedication hand-picked in an archetype slot with Free Archetype off gives no devotion spell
    for (const feat of getEffectiveFeats(character).sort(compareFeatSlots)) {
        // Only process feats at or below current level
        if (feat.level > character.level) {
            continue;
        }

        // First try direct lookup by featId (for slug-based keys)
        let source = DEVOTION_SPELL_SOURCES[feat.featId];

        // If not found, try looking up by UUID (featId might be a Foundry _id)
        if (!source) {
            const featData = getFeatById(feat.featId);
            if (featData) {
                // Look up by the feat's slug (id)
                source = DEVOTION_SPELL_SOURCES[featData.id];
            }
        }

        if (source?.devotionSpell) {
            devotionSpellIds.push(source.devotionSpell.spellId);
        }
    }

    return devotionSpellIds;
}

/**
 * Check if a character has any archetype dedication that grants spellcasting
 * (for initializing spellcasting data if needed)
 */
export function hasArchetypeSpellcasting(character: Character): boolean {
    for (const feat of getEffectiveFeats(character)) {
        if (feat.level <= character.level) {
            // Check by UUID or slug
            const featData = isDevotionSpellSource(feat.featId) ? undefined : getFeatById(feat.featId);
            const isSource = isDevotionSpellSource(feat.featId) ||
                (featData !== undefined && isDevotionSpellSource(featData.id));
            if (isSource) {
                return true;
            }
        }
    }

    return false;
}

/**
 * Get the spellcasting tradition for archetype devotion spells
 * Returns the tradition of the first devotion spell source found
 */
export function getArchetypeSpellTradition(character: Character): 'arcane' | 'divine' | 'occult' | 'primal' | null {
    for (const feat of getEffectiveFeats(character)) {
        if (feat.level <= character.level) {
            let source = DEVOTION_SPELL_SOURCES[feat.featId];
            if (!source) {
                const featData = getFeatById(feat.featId);
                if (featData) {
                    source = DEVOTION_SPELL_SOURCES[featData.id];
                }
            }
            if (source?.devotionSpell) {
                return source.devotionSpell.tradition;
            }
        }
    }

    return null;
}

/**
 * Get the key ability for archetype devotion spells
 * Returns the ability of the first devotion spell source found
 */
export function getArchetypeSpellKeyAbility(character: Character): 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha' | null {
    for (const feat of getEffectiveFeats(character)) {
        if (feat.level <= character.level) {
            let source = DEVOTION_SPELL_SOURCES[feat.featId];
            if (!source) {
                const featData = getFeatById(feat.featId);
                if (featData) {
                    source = DEVOTION_SPELL_SOURCES[featData.id];
                }
            }
            if (source?.devotionSpell) {
                return source.devotionSpell.keyAbility;
            }
        }
    }

    return null;
}
