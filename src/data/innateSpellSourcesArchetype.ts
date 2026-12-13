import type { InnateSpellSource } from './innateSpellSources';

/**
 * Innate spells granted by archetype feats ("You can cast X as an innate spell"), keyed by the Foundry _id of the feat
 * (the comment gives the slug). Fixed spell, tradition and frequency only. Audit item 7.3 (archetype B9).
 * Not registered: Patron's Glamour / Patron's Whisper (tradition = the witch patron's), Cycle Spell and Wayfinder Resonance
 * Tinkerer (choice), Stonebound Magic (level-gated grants), Peer Past the Hedge (keepsake cantrip, not an innate spell).
 * Type-only import: no circular dependency; innateSpellSources.ts merges this record.
 */
export const ARCHETYPE_INNATE_SPELL_SOURCES: Record<string, InnateSpellSource> = {
    'LQ5YW01UD9hGKk0l': { // corpse-tenders-font
        id: 'LQ5YW01UD9hGKk0l',
        type: 'feat',
        name: 'Corpse Tender\'s Font',
        spells: [
            { spellId: 'wdA52JJnsuQWeyqz', frequency: 'once-per-day', tradition: 'divine' }, // Harm (heightened to half level; mindless undead only)
        ],
    },
    'L9aBLPG2veBkVow9': { // persistent-creation
        id: 'L9aBLPG2veBkVow9',
        type: 'feat',
        name: 'Persistent Creation',
        spells: [
            { spellId: 'TUj8eugNqAvB1vVR', frequency: 'at-will', tradition: 'arcane' }, // Creation (arcane or primal each time; registered as arcane)
        ],
    },
    'NzxKWwem1M4RmO7W': { // infernal-magic
        id: 'NzxKWwem1M4RmO7W',
        type: 'feat',
        name: 'Infernal Magic',
        spells: [
            { spellId: 'qwZBXN6zBoB9BHXE', frequency: 'at-will', tradition: 'divine' }, // Divine Lance (heightened to half level)
            { spellId: '4koZzrnMXhhosn0D', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 1 }, // Fear
            { spellId: 'WPu3UE3kTXSLqO40', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Spiritual Armament
        ],
    },
    'hh0e2aeFjQOwu51T': { // lions-magic
        id: 'hh0e2aeFjQOwu51T',
        type: 'feat',
        name: 'Lion\'s Magic',
        spells: [
            { spellId: 'qwlh6aDgi86U3Q7H', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 4 }, // Suggestion (the level-12 Subconscious Suggestion is not registered)
        ],
    },
    '0VsrXyQYdluGRfsY': { // pact-of-fey-glamour
        id: '0VsrXyQYdluGRfsY',
        type: 'feat',
        name: 'Pact of Fey Glamour',
        spells: [
            { spellId: 'i35dpZFI7jZcRoBo', frequency: 'once-per-hour', tradition: 'primal' }, // Illusory Disguise
        ],
    },
    'AuIE19F9rY3YvXf6': { // magical-scholastics (archaeologist, Player Core 2)
        id: 'AuIE19F9rY3YvXf6',
        type: 'feat',
        name: 'Magical Scholastics',
        spells: [
            { spellId: 'gpzpAAAJ1Lza2JVl', frequency: 'at-will', tradition: 'occult' }, // Detect Magic
            { spellId: 'izcxFQFwf3woCnFs', frequency: 'at-will', tradition: 'occult' }, // Guidance
            { spellId: 'OhD2Z6rIGGD5ocZA', frequency: 'at-will', tradition: 'occult' }, // Read Aura
        ],
    },
    'ErKwliHplziJY2BW': { // greater-magical-scholastics (Veil of Privacy: objects only, heightened to half level)
        id: 'ErKwliHplziJY2BW',
        type: 'feat',
        name: 'Greater Magical Scholastics',
        spells: [
            { spellId: '41TZEjhO6D1nWw2X', frequency: 'once-per-day', tradition: 'occult' }, // Augury
            { spellId: 'LQzlKbYjZSMFQawP', frequency: 'once-per-day', tradition: 'occult' }, // Locate
            // Veil of Privacy: half the character level rounded up (feat level 10 -> 5th; ceil(level / 2) afterwards)
            { spellId: 'EoKBlgf6Smt8opaU', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 5, heightenedRankByLevel: [
                { minLevel: 11, rank: 6 }, { minLevel: 13, rank: 7 }, { minLevel: 15, rank: 8 }, { minLevel: 17, rank: 9 }, { minLevel: 19, rank: 10 },
            ] },
        ],
    },
    'xANbzN9fbrrPSpZw': { // wall-of-roses
        id: 'xANbzN9fbrrPSpZw',
        type: 'feat',
        name: 'Wall of Roses',
        spells: [
            { spellId: 'KsWhliKfUs3IpW3c', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 4 }, // Wall of Thorns
        ],
    },
    'ByFircdZMLPOe58K': { // pact-of-huldras-renewal
        id: 'ByFircdZMLPOe58K',
        type: 'feat',
        name: 'Pact of Huldra\'s Renewal',
        spells: [
            { spellId: 'J6vNvrUT3b1hx2iA', frequency: 'once-per-day', tradition: 'primal' }, // Entangling Flora
        ],
    },
};
