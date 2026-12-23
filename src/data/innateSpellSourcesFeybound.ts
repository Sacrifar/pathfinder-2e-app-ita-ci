import type { InnateSpellGrant, InnateSpellSource, InnateTradition } from './innateSpellSources';

/**
 * Innate spells of the Pathfinder Feybound / Vaultlines content (pf2e 8.7.0): Faun, Gremlin, Nymph and Fadrim
 * ancestry feats, the Fadrim heritage, the Stellar Dancer / Unicorn Rider archetype feats and the Star-Browed background.
 * Keyed by the Foundry _id of the feat / heritage / background (the slug is resolved by resolveInnateSourceKey; the slug
 * is in the comment); `spellId` is the spell's Foundry _id. Type-only import: innateSpellSources.ts merges this record.
 *
 * "You choose which spell you cast each time" = every spell has its row and they share one use (`sharedUse`).
 * Cantrips are heightened to half the level by the sheet itself; only spells with a fixed or level-gated rank carry `heightenedRank(ByLevel)`.
 */

/** The spells of a «X or Y once per day» feat */
const oncePerDay = (spellIds: string[], tradition: InnateTradition, extra: Pick<InnateSpellGrant, 'heightenedRank' | 'heightenedRankByLevel'> = {}): InnateSpellGrant[] =>
    spellIds.map(spellId => ({ spellId, frequency: 'once-per-day', tradition, ...extra }));

// Rank = half the character level rounded up (Entrancing Magic), from level 5 (3rd) to 19 (10th)
const HALF_LEVEL_RANK = [5, 7, 9, 11, 13, 15, 17, 19].map(minLevel => ({ minLevel, rank: Math.ceil(minLevel / 2) }));

// Fadrim lineage feats (slug and _id) that replace the Light cantrip of the heritage
const FADRIM_LINEAGE_FEATS = [
    'IfBhcpCX8WZSP1qP', 'auf-fadrim',
    'b3IZNsY9nQR8u3Y5', 'trickster-fadrim',
    'KbLe6M7FuHk5te6P', 'warrior-fadrim',
];

export const FEYBOUND_INNATE_SPELL_SOURCES: Record<string, InnateSpellSource> = {
    // ================================
    // FADRIM
    // ================================
    'pst4AuNz54K9f6mJ': { // fadrim (versatile heritage): Light, unless a lineage feat stands in for it
        id: 'pst4AuNz54K9f6mJ', type: 'heritage', name: 'Fadrim',
        spells: [{ spellId: 'WBmvzNDfpwka3qT4', frequency: 'at-will', tradition: 'primal' }], // Light
        suppressedByFeats: FADRIM_LINEAGE_FEATS,
    },
    'IfBhcpCX8WZSP1qP': { // auf-fadrim: Telekinetic Hand instead of Light
        id: 'IfBhcpCX8WZSP1qP', type: 'feat', name: 'Auf Fadrim',
        spells: [{ spellId: 'pwzdSlJgYqN7bs2w', frequency: 'at-will', tradition: 'primal' }], // Telekinetic Hand
    },
    'b3IZNsY9nQR8u3Y5': { // trickster-fadrim: Figment instead of Light
        id: 'b3IZNsY9nQR8u3Y5', type: 'feat', name: 'Trickster Fadrim',
        spells: [{ spellId: '0zU8CPejjQFnhZFI', frequency: 'at-will', tradition: 'primal' }], // Figment
    },
    'KbLe6M7FuHk5te6P': { // warrior-fadrim: Shield instead of Light
        id: 'KbLe6M7FuHk5te6P', type: 'feat', name: 'Warrior Fadrim',
        spells: [{ spellId: 'TVKNbcgTee19PXZR', frequency: 'at-will', tradition: 'primal' }], // Shield
    },
    '8SfjlmLJZzPy5JyB': { // answer-the-first-worlds-call (Fadrim 17): twice per week, only between the First World and the Universe
        id: '8SfjlmLJZzPy5JyB', type: 'feat', name: "Answer the First World's Call",
        spells: [{ spellId: '5bTt2CvYHPvaR7QQ', frequency: 'twice-per-week', tradition: 'primal' }], // Interplanar Teleport
    },

    // ================================
    // FAUN
    // ================================
    'PjC2GPVLbtwypo39': { // dramatic-magic: one common occult cantrip, at will
        id: 'PjC2GPVLbtwypo39', type: 'feat', name: 'Dramatic Magic', spells: [],
        spellSelection: { frequency: 'at-will', tradition: 'occult', filter: { traditions: ['occult'], rank: 0, rarity: 'common' } },
    },
    'Ps0iehj8rZnbJxOt': { // entrancing-magic (5): Charm / Command / Sanctuary once per day, rank half the level rounded up
        id: 'Ps0iehj8rZnbJxOt', type: 'feat', name: 'Entrancing Magic', sharedUse: true,
        spells: oncePerDay(['vLA0q0WOK2YPuJs6', 'aIHY2DArKFweIrpf', '8xRzLhwGL7Dgy3EZ'], 'occult', { heightenedRankByLevel: HALF_LEVEL_RANK }), // Charm, Command, Sanctuary
    },
    'kmNpkIHjL1gmRzmd': { // overwhelming-magic (9): Calm / Laughing Fit / Stupefy once per day
        id: 'kmNpkIHjL1gmRzmd', type: 'feat', name: 'Overwhelming Magic', sharedUse: true,
        spells: oncePerDay(['b515AZlB0sridKSq', 'tlSE7Ly8vi1Dgddv', 'CQb8HtQ1BPeZmu9h'], 'occult'), // Calm, Laughing Fit, Stupefy
    },
    'wo3fLHvOcjimeWXm': { // playful-magic (13): Enthrall / Hypnotize / Levitate once per day
        id: 'wo3fLHvOcjimeWXm', type: 'feat', name: 'Playful Magic', sharedUse: true,
        spells: oncePerDay(['IihxWhRfpsBgQ5jS', 'K2WpC3FFoHrqX9Q5', 'fI20AVwOzJMHXRdo'], 'occult'), // Enthrall, Hypnotize, Levitate
    },
    '0UhGmal2reVQVhpQ': { // neighborly-graces (17): Speak with Animals at will + Speak with Plants / Stones / Water once per day
        id: '0UhGmal2reVQVhpQ', type: 'feat', name: 'Neighborly Graces', sharedUse: true,
        fixedSpells: [{ spellId: 'BBvV7qoXGdw09q1C', frequency: 'at-will', tradition: 'occult' }], // Speak with Animals
        spells: oncePerDay(['qvwIwJ9QBihy8R0t', 'YIMampGpij4Y30yE', '9F4qWQ1ITWFSNDiz'], 'occult'), // Speak with Plants, Speak with Stones, Speak with Water
    },

    // ================================
    // GREMLIN
    // ================================
    'tY9OothqtV3vMQUe': { // gremlin-cantrips: one common primal cantrip that deals damage, at will
        id: 'tY9OothqtV3vMQUe', type: 'feat', name: 'Gremlin Cantrips', spells: [],
        spellSelection: {
            frequency: 'at-will', tradition: 'primal',
            filter: {
                spellIds: [
                    'gISYsBFby1TiXfBt', // Acid Splash
                    'thAHF1zxNplLCJPO', // Caustic Blast
                    'kBhaPuzLUSwS6vVf', // Electric Arc
                    'IxhGEKl63R4QBvkj', // Frostbite
                    'dDiOnjcsBFbAvP6t', // Gale Blast
                    'MPxbKoR54gkYkqLO', // Gouging Claw
                    '6DfLZBl8wKIV03Iq', // Ignition
                    'Vbj8bTQ1nwrOBbYF', // Live Wire
                    'iYRDFxeVpJ5KIjmr', // Needle Darts
                    'D7ZEhTNIDWDLC2J4', // Puff of Poison
                    'gYjPm7YwGtEa1oxh', // Ray of Frost
                    'zA0jNIBRgLsyTpbm', // Scatter Scree
                    '1Yoipc5jNcMehtEW', // Slashing Gust
                    'eSL5hVT9gXrnRLtd', // Spout
                    '9I8mp7RkjeXbkYfx', // Timber
                    'kcelf6IHl3L9VXXg', // Vitality Lash
                ],
            },
        },
    },
    '8ipQ6NbRvL2Edle7': { // fey-illusions (5): Illusory Disguise / Illusory Object once per day; 2nd rank at 7th level, +1 every 2 levels
        id: '8ipQ6NbRvL2Edle7', type: 'feat', name: 'Fey Illusions', sharedUse: true,
        spells: oncePerDay(['i35dpZFI7jZcRoBo', '2oH5IufzdESuYxat'], 'primal', // Illusory Disguise, Illusory Object
            { heightenedRank: 1, heightenedRankByLevel: [7, 9, 11, 13, 15, 17, 19].map((minLevel, i) => ({ minLevel, rank: i + 2 })) }),
    },
    'abHpI2VizkrmUJwG': { // call-the-mob (9): Mad Monkeys once per day
        id: 'abHpI2VizkrmUJwG', type: 'feat', name: 'Call the Mob!',
        spells: [{ spellId: 'tFKJCPvOQZxKq6ON', frequency: 'once-per-day', tradition: 'primal' }], // Mad Monkeys
    },
    '9YyVanrpH0yqAti8': { // tricky-gremlin (13): Invisibility twice per day, 4th rank, occult (self only)
        id: '9YyVanrpH0yqAti8', type: 'feat', name: 'Tricky Gremlin',
        spells: [{ spellId: 'XXqE1eY3w3z6xJCB', frequency: 'twice-per-day', tradition: 'occult', heightenedRank: 4 }], // Invisibility
    },
    'LG8ylR9FDWKtDfvV': { // walk-the-gremlin-road (17): twice per week, only between the First World and the Universe
        id: 'LG8ylR9FDWKtDfvV', type: 'feat', name: 'Walk the Gremlin Road',
        spells: [{ spellId: '5bTt2CvYHPvaR7QQ', frequency: 'twice-per-week', tradition: 'primal' }], // Interplanar Teleport
    },

    // ================================
    // NYMPH
    // ================================
    'd3RZo7V2lQNZ4bRv': { // primal-guidance: Guidance at will
        id: 'd3RZo7V2lQNZ4bRv', type: 'feat', name: 'Primal Guidance',
        spells: [{ spellId: 'izcxFQFwf3woCnFs', frequency: 'at-will', tradition: 'primal' }], // Guidance
    },
    'n1mkGakx8syc81kq': { // nymph-magic (5): one common 1st-rank primal spell, once per day
        id: 'n1mkGakx8syc81kq', type: 'feat', name: 'Nymph Magic', spells: [],
        spellSelection: { frequency: 'once-per-day', tradition: 'primal', filter: { traditions: ['primal'], rank: 1, rarity: 'common' } },
    },
    '6fzu6RGxBfrLfFfh': { // one-with-the-earth (9): dryad -> One with Plants (2nd rank, twice per day); lampad -> One with Stone (3rd rank, once per day)
        id: '6fzu6RGxBfrLfFfh', type: 'feat', name: 'One With the Earth',
        spells: [
            { spellId: 'dileJ0Yxqg76LMvu', frequency: 'twice-per-day', tradition: 'primal', heightenedRank: 2, heritageIds: ['Z4CePgqCp9iQTlL9', 'dryad-nymph', 'dryad'] }, // One with Plants
            { spellId: 'vh1RpbWfqdNC4L3P', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 3, heritageIds: ['lG8KfmsRFrJgdzRp', 'lampad-nymph', 'lampad'] }, // One with Stone
        ],
    },
    '2pEwNbDPgX2MZTU0': { // queens-command (13): Summon Fey, 5th rank, once per day
        id: '2pEwNbDPgX2MZTU0', type: 'feat', name: "Queen's Command",
        spells: [{ spellId: 'hs7h8f4Z1ZNdUt3s', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }], // Summon Fey
    },
    'LgPi9WuhnEScqBMb': { // devastating-beauty (17): Mask of Terror, 7th rank, once per day
        id: 'LgPi9WuhnEScqBMb', type: 'feat', name: 'Devastating Beauty',
        spells: [{ spellId: 'O6VQC1Bs4aSYDa6R', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 7 }], // Mask of Terror
    },

    // ================================
    // ARCHETYPES AND BACKGROUND
    // ================================
    'gtJNO66wsTD2KOjN': { // figure-of-the-north-star (Stellar Dancer 8): Guidance at will, only while in Stellar Dance Stance (table reminder)
        id: 'gtJNO66wsTD2KOjN', type: 'feat', name: 'Figure of the North Star',
        spells: [{ spellId: 'izcxFQFwf3woCnFs', frequency: 'at-will', tradition: 'primal' }], // Guidance
    },
    'E3WF6K7a2P02CWi0': { // words-of-the-worthy (Unicorn Rider 6): Summon Animal once per day, rank = half the level rounded up (3rd at level 6)
        id: 'E3WF6K7a2P02CWi0', type: 'feat', name: 'Words of the Worthy',
        spells: [{
            spellId: '4YnON9JHYqtLzccu', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 3, // Summon Animal
            heightenedRankByLevel: [7, 9, 11, 13, 15, 17, 19].map(minLevel => ({ minLevel, rank: Math.ceil(minLevel / 2) })),
        }],
    },
    'sgOAcJqsJNIwSKdb': { // unicorn-magic (Unicorn Rider 10): Nature's Pathway and Heal, once per day each, 5th rank
        id: 'sgOAcJqsJNIwSKdb', type: 'feat', name: 'Unicorn Magic',
        spells: [
            { spellId: 'F1qxaqsEItmBura2', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Nature's Pathway
            { spellId: 'rfZpqmj0AIIdkVIs', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Heal
        ],
    },
    'ooMIa738pv6wY6Kb': { // star-browed (background): Revealing Light once per day
        id: 'ooMIa738pv6wY6Kb', type: 'background', name: 'Star-Browed',
        spells: [{ spellId: '0qaqksrGGDj74HXE', frequency: 'once-per-day', tradition: 'occult' }], // Revealing Light
    },
};
