import type { InnateSpellSelection, InnateSpellSource } from './innateSpellSources';
import { EXEMPLAR_DRAGON_FORM } from '../utils/innateRows';

const BONE_MAGIC: InnateSpellSource['traditionFromFeat'] = {
    featId: 'fLDhS0e6fBDjiCUA', flag: 'tradition', traditions: { primal: 'primal', occult: 'occult' },
};

const CORE_ENHANCEMENT = {
    featIds: ['5FHLom2tpC0X3nbf', 'greater-augmentation'], firstFlag: 'greaterAugmentation', value: 'core-attunement',
};

// Keep Foundry's flags and order for existing answers. Only the two third-rank feats heighten a lower pick.
const arcaneUpTo = (key: string, maxRank: number, ordinal: string): InnateSpellSelection => ({
    key, tradition: 'arcane', frequency: 'once-per-day', filter: { traditions: ['arcane'], maxRank },
    label: `Choose ${ordinal}-rank${maxRank > 1 ? ' or lower' : ''} arcane innate spell${key.startsWith('enhance') ? ' (enhancement)' : ''}`,
    labelIt: `Scegli un incantesimo arcano innato di ${maxRank}° grado${maxRank > 1 ? ' o inferiore' : ''}${key.startsWith('enhance') ? ' (potenziamento)' : ''}`,
});

const heightenedThird = (tradition: 'arcane' | 'occult'): InnateSpellSelection => ({
    key: 'spell', tradition, frequency: 'once-per-day', filter: { traditions: [tradition], maxRank: 3 }, heightenedRank: 3,
    label: `Choose a 3rd-rank ${tradition} spell or a lower-rank spell heightened to 3rd`,
    labelIt: `Scegli un incantesimo ${tradition === 'arcane' ? 'arcano' : 'occulto'} di 3° grado o intensificato al 3°`,
});

/**
 * Innate spells granted by ancestry feats and heritages whose text reads "you can cast X as an innate spell".
 * Generated from the pf2e feat/heritage descriptions (parse reviewed by hand) and keyed by the Foundry _id
 * of the feat/heritage; `spellId` is the spell's Foundry _id. Fixed grants first, then (end of the record)
 * the choice-based feats whose spell and/or tradition the player picks in the Plan slots (getFeatPlanChoices) / HeritageSpellModal. Audit items 7.1 / 7.2.
 * Type-only import: no circular dependency; innateSpellSources.ts merges this record.
 */
export const ANCESTRY_INNATE_SPELL_SOURCES: Record<string, InnateSpellSource> = {
    'AYXqqeLSqCYhgUY7': { // core-attunement
        id: 'AYXqqeLSqCYhgUY7', type: 'feat', name: 'Core Attunement', spells: [],
        spellSelections: [
            arcaneUpTo('base1', 1, '1st'), arcaneUpTo('base2', 2, '2nd'),
            { ...arcaneUpTo('enhance1', 5, '5th'), requiresFeatChoice: CORE_ENHANCEMENT },
            { ...arcaneUpTo('enhance2', 6, '6th'), requiresFeatChoice: CORE_ENHANCEMENT },
        ],
    },
    'kIIcgcc5SWFkyiBj': { // transcendent-realization
        id: 'kIIcgcc5SWFkyiBj', type: 'feat', name: 'Transcendent Realization', spells: [],
        spellSelections: [heightenedThird('occult')],
    },
    'Ezk3OgfPaRlEEyAD': { // virtue-forged-tattoos
        id: 'Ezk3OgfPaRlEEyAD', type: 'feat', name: 'Virtue-Forged Tattoos', spells: [],
        spellSelections: [heightenedThird('arcane')],
    },
    'IJa7dQvH3HLCBUhC': { // methodical-magic: the description grants TWO spells; Foundry has only one ChoiceSet.
        id: 'IJa7dQvH3HLCBUhC', type: 'feat', name: 'Methodical Magic', spells: [],
        spellSelections: ['spell1', 'spell2'].map((key, i) => ({
            key, label: `Methodical spell ${i + 1}`, labelIt: `Incantesimo metodico ${i + 1}`,
            frequency: 'once-per-day' as const, tradition: 'divine' as const, heightenedRank: 2,
            filter: { spellIds: ['b515AZlB0sridKSq', '9HpwDN4MYQJnW0LG', 'Azoh0BSoCASrA1lr', 'dINQzhqGmIsqGMUY', 'CXICME10TkEJxz0P', 'vTQvfYu2llKQedmY'] },
        })),
    },
    '569SxRBvTCDiHlbW': { // summon-air-elemental
        id: '569SxRBvTCDiHlbW',
        type: 'feat',
        name: 'Summon Air Elemental',
        nameIt: 'Evocare Elementale dell\'Aria',
        // Ancestry Guide: once per day at fixed rank 5; only an air elemental can be summoned.
        spells: [
            { spellId: 'lpT6LotUaQPfinjj', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Summon Elemental
        ],
    },
    'C2PmqTxQgWGTHluf': { // studious-adept
        id: 'C2PmqTxQgWGTHluf',
        type: 'feat',
        name: 'Studious Adept',
        spells: [
            { spellId: '2qGqa33E4GPUCbMV', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Humanoid Form
            { spellId: 'j8vIoIEWElvpwkcI', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Mirror Image
        ],
    },
    'ThqMksZRxNB18ivs': { // advanced-targeting-system
        id: 'ThqMksZRxNB18ivs',
        type: 'feat',
        name: 'Advanced Targeting System',
        spells: [
            { spellId: 'Gb7SeieEvd0pL2Eh', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 1 }, // Sure Strike
        ],
    },
    '4Pttzj49WiROm3ua': { // emissary-assistance
        id: '4Pttzj49WiROm3ua',
        type: 'feat',
        name: 'Emissary Assistance',
        spells: [
            { spellId: 'RvBlSIJmxiqfCpR9', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 3 }, // Feet to Fins
            { spellId: 'MZGkMsPBztFN0pUO', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 3 }, // Water Breathing
        ],
    },
    'gYfUa0h1Xp9r1GmT': { // undead-hunter
        id: 'gYfUa0h1Xp9r1GmT',
        type: 'feat',
        name: 'Undead Hunter',
        spells: [
            { spellId: 'kcelf6IHl3L9VXXg', frequency: 'at-will', tradition: 'divine' }, // Vitality Lash
            { spellId: '2iQKhCQBijhj5Rf3', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 3 }, // Infuse Vitality
        ],
    },
    'jVrTWydQgDxiGGGF': { // infiltration-automaton
        id: 'jVrTWydQgDxiGGGF',
        type: 'feat',
        name: 'Infiltration Automaton',
        spells: [
            { spellId: 'gIdDLrbswTV3OBJy', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Silence
        ],
    },
    'WlVPcOUu1GfbRSZy': { // fearsome-form
        id: 'WlVPcOUu1GfbRSZy',
        type: 'feat',
        name: 'Fearsome Form',
        spells: [
            { spellId: 'O6VQC1Bs4aSYDa6R', frequency: 'once-per-day', tradition: 'primal' }, // Mask of Terror
        ],
    },
    '0hmGJt1GiGYYxFFA': { // animal-summoner
        id: '0hmGJt1GiGYYxFFA',
        type: 'feat',
        name: 'Animal Summoner',
        spells: [
            // Heightened to half your level rounded up (level 9 feat)
            { spellId: '4YnON9JHYqtLzccu', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5, heightenedRankByLevel: [
                { minLevel: 11, rank: 6 }, { minLevel: 13, rank: 7 }, { minLevel: 15, rank: 8 }, { minLevel: 17, rank: 9 }, { minLevel: 19, rank: 10 },
            ] }, // Summon Animal
        ],
    },
    'UOL44Qm1rOVD5TFg': { // underwater-volcano
        id: 'UOL44Qm1rOVD5TFg',
        type: 'feat',
        name: 'Underwater Volcano',
        spells: [
            { spellId: 'O7ZEqWjwdKyo2CUv', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 7 }, // Volcanic Eruption
        ],
    },
    'ab7xlmUzPUOFnAl2': { // water-conjuration
        id: 'ab7xlmUzPUOFnAl2',
        type: 'feat',
        name: 'Water Conjuration',
        spells: [
            { spellId: 'WzLKjSw6hsBhuklC', frequency: 'once-per-day', tradition: 'primal' }, // Create Water
        ],
    },
    'Thhcli0PR7HBBcPX': { // aboleth-transmutation
        id: 'Thhcli0PR7HBBcPX',
        type: 'feat',
        name: 'Aboleth Transmutation',
        spells: [
            { spellId: 'RvBlSIJmxiqfCpR9', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 3 }, // Feet to Fins
            { spellId: 'MZGkMsPBztFN0pUO', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Water Breathing
        ],
    },
    'atuNGSfRofnqVZGy': { // frightful-figment
        id: 'atuNGSfRofnqVZGy',
        type: 'feat',
        name: 'Frightful Figment',
        spells: [
            { spellId: '0zU8CPejjQFnhZFI', frequency: 'at-will', tradition: 'occult' }, // Figment
        ],
    },
    'CNljtxbhWMEGrHVr': { // icy-influence
        id: 'CNljtxbhWMEGrHVr',
        type: 'feat',
        name: 'Icy Influence',
        spells: [
            { spellId: 'IxhGEKl63R4QBvkj', frequency: 'at-will', tradition: 'primal' }, // Frostbite
        ],
    },
    'rjPSDCxSbWuQ6LaR': { // swamp-gas-form
        id: 'rjPSDCxSbWuQ6LaR',
        type: 'feat',
        name: 'Swamp Gas Form',
        spells: [
            { spellId: 'V8wXOsoejQhe6CyG', frequency: 'once-per-day', tradition: 'occult' }, // Vapor Form
        ],
    },
    'gEDi6gYNIozldcUe': { // leave-no-trace
        id: 'gEDi6gYNIozldcUe',
        type: 'feat',
        name: 'Leave no Trace',
        spells: [
            { spellId: 'zlnXpME1T2uvn8Lr', frequency: 'once-per-day', tradition: 'primal' }, // Vanishing Tracks
        ],
    },
    'JQ5djMcP4YoNDbmY': { // prey-disguise
        id: 'JQ5djMcP4YoNDbmY',
        type: 'feat',
        name: 'Prey Disguise',
        spells: [
            { spellId: 'i35dpZFI7jZcRoBo', frequency: 'once-per-day', tradition: 'occult' }, // Illusory Disguise
        ],
    },
    '8NUxUMgPVLlTRgRE': { // mocking-invisibility
        id: '8NUxUMgPVLlTRgRE',
        type: 'feat',
        name: 'Mocking Invisibility',
        spells: [
            { spellId: 'XXqE1eY3w3z6xJCB', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 4 }, // Invisibility
        ],
    },
    '8mNBlmgpVcdTvvGN': { // terrorize
        id: '8mNBlmgpVcdTvvGN',
        type: 'feat',
        name: 'Terrorize',
        spells: [
            { spellId: '4koZzrnMXhhosn0D', frequency: 'once-per-hour', tradition: 'primal', heightenedRank: 3 }, // Fear
        ],
    },
    'Q7eH9GK8HL21DKMa': { // miraculous-medic
        id: 'Q7eH9GK8HL21DKMa',
        type: 'feat',
        name: 'Miraculous Medic',
        spells: [
            { spellId: 'Hnc7eGi7vyZenAIm', frequency: 'once-per-day', tradition: 'primal' }, // Breath of Life
        ],
    },
    'JBjRGWVtVaxLckfH': { // mentor-of-legends
        id: 'JBjRGWVtVaxLckfH',
        type: 'feat',
        name: 'Mentor of Legends',
        spells: [
            { spellId: 'KqvqNAfGIE5a9wSv', frequency: 'once-per-day', tradition: 'divine' }, // Heroism
        ],
    },
    'nYSSdczKdRj7pdW6': { // ceremony-of-aeons-guidance
        id: 'nYSSdczKdRj7pdW6',
        type: 'feat',
        name: 'Ceremony of Aeon\'s Guidance',
        spells: [
            { spellId: '41TZEjhO6D1nWw2X', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Augury
            { spellId: 'b515AZlB0sridKSq', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Calm
        ],
    },
    'qAdlJvAHkWBisDJ0': { // ceremony-of-aeons-shield
        id: 'qAdlJvAHkWBisDJ0',
        type: 'feat',
        name: 'Ceremony of Aeon\'s Shield',
        spells: [
            { spellId: 'Fr58LDSrbndgld9n', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Resist Energy
            { spellId: 'd7Lwx6KAs47MtF0q', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Share Life
        ],
    },
    'UquGIEFKhutgJsEz': { // stonegate
        id: 'UquGIEFKhutgJsEz',
        type: 'feat',
        name: 'Stonegate',
        spells: [
            { spellId: '115Xp9E38CJENhNS', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 7 }, // Magic Passage
        ],
    },
    '7cM7uKRKQDWz5eeu': { // heroes-call
        id: '7cM7uKRKQDWz5eeu',
        type: 'feat',
        name: 'Heroes\' Call',
        spells: [
            { spellId: 'KqvqNAfGIE5a9wSv', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 3 }, // Heroism
        ],
    },
    'KTLdk65OOAVixqtY': { // stonewalker
        id: 'KTLdk65OOAVixqtY',
        type: 'feat',
        name: 'Stonewalker',
        spells: [
            { spellId: 'vh1RpbWfqdNC4L3P', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 3 }, // One with Stone
        ],
    },
    'G8WgbujrrnMQUQ8E': { // share-thoughts
        id: 'G8WgbujrrnMQUQ8E',
        type: 'feat',
        name: 'Share Thoughts',
        spells: [
            { spellId: 'D442XMADp01qJ7Cs', frequency: 'once-per-day', tradition: 'occult' }, // Mindlink
        ],
    },
    'c3FOqUTK6VJyuCzR': { // eyes-of-the-sea
        id: 'c3FOqUTK6VJyuCzR',
        type: 'feat',
        name: 'Eyes of the Sea',
        spells: [
            { spellId: 'uqlxMQQeSGWEVjki', frequency: 'once-per-day', tradition: 'primal' }, // Truesight
        ],
    },
    '3NZSRyoulnzsi3sn': { // wildborn-adept
        id: '3NZSRyoulnzsi3sn',
        type: 'feat',
        name: 'Wildborn Adept',
        spells: [
            { spellId: 'WBmvzNDfpwka3qT4', frequency: 'at-will', tradition: 'primal' }, // Light
            { spellId: 'kcelf6IHl3L9VXXg', frequency: 'at-will', tradition: 'primal' }, // Vitality Lash
            { spellId: 'uZK2BYzPnxUBnDjr', frequency: 'at-will', tradition: 'primal' }, // Tangle Vine
        ],
    },
    '8aRa9VHoDKl9B1Z1': { // brightness-seeker
        id: '8aRa9VHoDKl9B1Z1',
        type: 'feat',
        name: 'Brightness Seeker',
        spells: [
            { spellId: '41TZEjhO6D1nWw2X', frequency: 'once-per-day', tradition: 'divine' }, // Augury
        ],
    },
    'LRBzEzpS19z3Eghd': { // sense-thoughts
        id: 'LRBzEzpS19z3Eghd',
        type: 'feat',
        name: 'Sense Thoughts',
        spells: [
            { spellId: 'KHnhPHL4x1AQHfbC', frequency: 'once-per-day', tradition: 'occult' }, // Mind Reading
        ],
    },
    '8Qn80RunXaChOM5p': { // shadows-assault
        id: '8Qn80RunXaChOM5p',
        type: 'feat',
        name: 'Shadow\'s Assault',
        spells: [
            { spellId: 'IqJ9URobmJ9L9UBG', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 5 }, // Shadow Blast
        ],
    },
    'dor2F3g8gL2KVwX6': { // skirt-the-light
        id: 'dor2F3g8gL2KVwX6',
        type: 'feat',
        name: 'Skirt the Light',
        spells: [
            { spellId: 'rxvS7EMJ7qmexAyA', frequency: 'once-per-day', tradition: 'occult' }, // Umbral Journey
        ],
    },
    'oSA1Ii6gTRGobeSO': { // shadowy-disguise
        id: 'oSA1Ii6gTRGobeSO',
        type: 'feat',
        name: 'Shadowy Disguise',
        spells: [
            { spellId: 'i35dpZFI7jZcRoBo', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 1 }, // Illusory Disguise
        ],
    },
    'ClVSyZxWk5L5KVLd': { // aberration-kinship
        id: 'ClVSyZxWk5L5KVLd',
        type: 'feat',
        name: 'Aberration Kinship',
        spells: [
            { spellId: 'D442XMADp01qJ7Cs', frequency: 'once-per-day', tradition: 'occult' }, // Mindlink
        ],
    },
    'GfpHBiOX02PQz0Pm': { // spew-tentacles
        id: 'GfpHBiOX02PQz0Pm',
        type: 'feat',
        name: 'Spew Tentacles',
        spells: [
            { spellId: '2w4OpAGihn1JSHFD', frequency: 'once-per-day', tradition: 'occult' }, // Black Tentacles
        ],
    },
    'uOFzs058hy144rzm': { // captivating-curiosity
        id: 'uOFzs058hy144rzm',
        type: 'feat',
        name: 'Captivating Curiosity',
        spells: [
            { spellId: 'IihxWhRfpsBgQ5jS', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 3 }, // Enthrall
        ],
    },
    'vWUPSvEBHr5AAPUU': { // violent-vines
        id: 'vWUPSvEBHr5AAPUU',
        type: 'feat',
        name: 'Violent Vines',
        spells: [
            { spellId: 'kCgkreCT6g0dipMd', frequency: 'once-per-hour', tradition: 'primal' }, // Murderous Vine
        ],
    },
    '4TndDyCjnF7pc1GC': { // ghorans-wrath
        id: '4TndDyCjnF7pc1GC',
        type: 'feat',
        name: 'Ghoran\'s Wrath',
        spells: [
            { spellId: 'YtBZq49N4Um1cwm7', frequency: 'once-per-hour', tradition: 'primal' }, // Nature's Reprisal
        ],
    },
    'KeE8Ky38dCX8XaTg': { // trees-ward
        id: 'KeE8Ky38dCX8XaTg',
        type: 'feat',
        name: 'Tree\'s Ward',
        spells: [
            { spellId: 'K9gI08enGtmih5X1', frequency: 'once-per-day', tradition: 'primal' }, // Protector Tree
        ],
    },
    'oGPX29AOsyHj18mK': { // flower-magic
        id: 'oGPX29AOsyHj18mK',
        type: 'feat',
        name: 'Flower Magic',
        spells: [
            { spellId: 'YWrfKetOqDwVFut7', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Oaken Resilience
            { spellId: 'dileJ0Yxqg76LMvu', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // One with Plants
        ],
    },
    'Bekco7lCUkqyLi6S': { // kijimuna-whistle
        id: 'Bekco7lCUkqyLi6S',
        type: 'feat',
        name: 'Kijimuna Whistle',
        spells: [
            { spellId: 'jSRAyd57kd4WZ4yE', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Summon Plant or Fungus
        ],
    },
    'WUVNZoIZvr9XFv2x': { // first-world-adept
        id: 'WUVNZoIZvr9XFv2x',
        type: 'feat',
        name: 'First World Adept',
        spells: [
            { spellId: 'XXqE1eY3w3z6xJCB', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Invisibility
            { spellId: '0qaqksrGGDj74HXE', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Revealing Light
        ],
    },
    'n4JiVs3f72XS99f6': { // scarlet-strands
        id: 'n4JiVs3f72XS99f6',
        type: 'feat',
        name: 'Scarlet Strands',
        spells: [
            { spellId: '9s5tqqXNzcoKamWx', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 4 }, // Web
        ],
    },
    // Elemental Wrath (Elf 1): «You can call to the land to cast the Acid Splash cantrip as an innate primal spell at will, except the spell has only verbal components and deals the type
    // of damage you chose instead of acid damage» (description, Lost Omens Character Guide). The cantrip is granted; the chosen damage type and traits of the spell (ChoiceSet `element`) are
    // applied on the innate row by utils/elementalWrath.ts (withElementalWrath; Dokkaebi Fire's mental Ignition: withDokkaebiFire, lotto R4b)
    'yMfZulJcoSomQ6dO': { // elemental-wrath
        id: 'yMfZulJcoSomQ6dO',
        type: 'feat',
        name: 'Elemental Wrath',
        spells: [
            { spellId: 'gISYsBFby1TiXfBt', frequency: 'at-will', tradition: 'primal' }, // Acid Splash
        ],
    },
    'gRa4bvQn7rI1LoRl': { // dokkaebi-fire
        id: 'gRa4bvQn7rI1LoRl',
        type: 'feat',
        name: 'Dokkaebi Fire',
        spells: [
            { spellId: '6DfLZBl8wKIV03Iq', frequency: 'at-will', tradition: 'occult' }, // Ignition
        ],
    },
    'qYJyzAk8TOWPjaAL': { // whispers-in-the-night
        id: 'qYJyzAk8TOWPjaAL',
        type: 'feat',
        name: 'Whispers in the Night',
        spells: [
            { spellId: '4GE2ZdODgIQtg51c', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 2 }, // Darkness
            { spellId: 'yV7Ouzaoe7DHLESI', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 2 }, // Ventriloquism
        ],
    },
    'qr1E37Tla555tvIO': { // fade-away
        id: 'qr1E37Tla555tvIO',
        type: 'feat',
        name: 'Fade Away',
        spells: [
            { spellId: 'XXqE1eY3w3z6xJCB', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 2 }, // Invisibility
            { spellId: 'PRrZ7anETWPm90YY', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 2 }, // Disguise Magic
        ],
    },
    'RFXzsfEgz7WbDCQO': { // unhampered-passage
        id: 'RFXzsfEgz7WbDCQO',
        type: 'feat',
        name: 'Unhampered Passage',
        spells: [
            { spellId: 'aqRYNoSvxsVfqglH', frequency: 'once-per-day', tradition: 'primal' }, // Unfettered Movement
        ],
    },
    'arlZTqfppOAXBhdw': { // irriseni-ice-witch
        id: 'arlZTqfppOAXBhdw',
        type: 'feat',
        name: 'Irriseni Ice-Witch',
        spells: [
            { spellId: 'R5FHRv7VqyRnxg2t', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 5 }, // Wall of Ice
        ],
    },
    'Eoy0zhpf8tYrTHN4': { // shory-aeromancer
        id: 'Eoy0zhpf8tYrTHN4',
        type: 'feat',
        name: 'Shory Aeromancer',
        spells: [
            { spellId: 'A2JfEKe6BZcTG1S8', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 4 }, // Fly
        ],
    },
    'mBYXOPc37AawNza6': { // iivlars-boundary-break
        id: 'mBYXOPc37AawNza6',
        type: 'feat',
        name: 'Iivlar\'s Boundary Break',
        spells: [
            { spellId: 'zR67Rt3UMHKC5evy', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 4 }, // Flicker
        ],
    },
    'ytgmam8COVq8B7Do': { // ancestors-rage
        id: 'ytgmam8COVq8B7Do',
        type: 'feat',
        name: 'Ancestor\'s Rage',
        spells: [
            { spellId: 'wp09USMB3GIW1qbp', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 5, formOnly: ['canine'] }, // Animal Form
        ],
    },
    'ud2ulIyiwIAelWyV': { // impaling-bone
        id: 'ud2ulIyiwIAelWyV',
        type: 'feat',
        name: 'Impaling Bone',
        spells: [
            { spellId: 'oXeEbcUdgJGWHGEJ', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 7 }, // Impaling Spike
        ],
    },
    'P19AnciwNcSqxU7z': { // distant-cackle
        id: 'P19AnciwNcSqxU7z',
        type: 'feat',
        name: 'Distant Cackle',
        spells: [
            { spellId: 'yV7Ouzaoe7DHLESI', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 1 }, // Ventriloquism
        ],
    },
    'FZZXgmVMAmvKHWIo': { // breath-like-honey
        id: 'FZZXgmVMAmvKHWIo',
        type: 'feat',
        name: 'Breath Like Honey',
        spells: [
            { spellId: 'IihxWhRfpsBgQ5jS', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 3 }, // Enthrall
        ],
    },
    '93vQcuKBESXUKoH5': { // killing-stone
        id: '93vQcuKBESXUKoH5',
        type: 'feat',
        name: 'Killing Stone',
        spells: [
            { spellId: 'MlpbeZ61Euhl0d60', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 5 }, // Toxic Cloud
        ],
    },
    '3naQHzExExCzrjyI': { // fox-possession
        id: '3naQHzExExCzrjyI',
        type: 'feat',
        name: 'Fox Possession',
        spells: [
            { spellId: 'wU6hNzK8Yfqdmc8m', frequency: 'once-per-day', tradition: 'divine' }, // Possession
        ],
    },
    'F6bfZLBMS9fUtQiQ': { // flower-chimera
        id: 'F6bfZLBMS9fUtQiQ',
        type: 'feat',
        name: 'Flower Chimera',
        spells: [
            { spellId: 'jQdm301h6e8hIY4U', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Spiritual Guardian
        ],
    },
    'U9nJy5suyYDE0b20': { // flourish-and-ruin
        id: 'U9nJy5suyYDE0b20',
        type: 'feat',
        name: 'Flourish and Ruin',
        spells: [
            { spellId: 'x5rGOmhDRDVQPrnW', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 6 }, // Field of Life
            { spellId: 'JbAcSLu62TU1OgNF', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 6 }, // Tangling Creepers
        ],
    },
    'ffjoPXtAoIR2Drwe': { // regrowth
        id: 'ffjoPXtAoIR2Drwe',
        type: 'feat',
        name: 'Regrowth',
        spells: [
            { spellId: '2Vkd1IxylPceUAAF', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 7 }, // Regenerate
        ],
    },
    '2kAyZ3LB28BDhXKa': { // bark-and-tendril
        id: '2kAyZ3LB28BDhXKa',
        type: 'feat',
        name: 'Bark and Tendril',
        spells: [
            { spellId: 'J6vNvrUT3b1hx2iA', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Entangling Flora
            { spellId: 'YWrfKetOqDwVFut7', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Oaken Resilience
        ],
    },
    'e8DABlCNZ0h0i9OA': { // sash-of-the-wind
        id: 'e8DABlCNZ0h0i9OA',
        type: 'feat',
        name: 'Sash of the Wind',
        spells: [
            { spellId: 'A2JfEKe6BZcTG1S8', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 4 }, // Fly
        ],
    },
    'X1SPiYJqWzqwzPTs': { // primal-rampage
        id: 'X1SPiYJqWzqwzPTs',
        type: 'feat',
        name: 'Primal Rampage',
        spells: [
            { spellId: 'aqRYNoSvxsVfqglH', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 4 }, // Unfettered Movement
            { spellId: '2BV2yYPfVJ5zirZt', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 4 }, // Mountain Resilience
        ],
    },
    'FKS9nLz07v9x49sE': { // mooneater
        id: 'FKS9nLz07v9x49sE',
        type: 'feat',
        name: 'Mooneater',
        spells: [
            { spellId: '0jadeyQIItIuRgeH', frequency: 'once-per-day', tradition: 'primal' }, // Eclipse Burst
        ],
    },
    'UWOSRX6FH6MZDlEw': { // ancestral-form
        id: 'UWOSRX6FH6MZDlEw',
        type: 'feat',
        name: 'Ancestral Form',
        spells: [
            { spellId: 'wp09USMB3GIW1qbp', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 3, formOnly: ['crocodile'] }, // Animal Form
        ],
    },
    'B53sWzd5irAoLn2U': { // bone-caller
        id: 'B53sWzd5irAoLn2U',
        type: 'feat',
        name: 'Bone Caller',
        traditionFromFeat: BONE_MAGIC,
        spells: [
            { spellId: 'yhz9fF69uwRhnHix', frequency: 'once-per-day', tradition: 'primal' }, // Animal Messenger
            { spellId: 'WPKJOhEihhcIm2uQ', frequency: 'once-per-day', tradition: 'primal' }, // Marvelous Mount
        ],
    },
    'ruRhslwl9ReaVcY4': { // river-adaptation
        id: 'ruRhslwl9ReaVcY4',
        type: 'feat',
        name: 'River Adaptation',
        spells: [
            { spellId: 'RvBlSIJmxiqfCpR9', frequency: 'once-per-day', tradition: 'divine' }, // Feet to Fins
        ],
    },
    'NgPNbMSlcuYOXZRW': { // appraisers-eye
        id: 'NgPNbMSlcuYOXZRW',
        type: 'feat',
        name: 'Appraiser’s Eye',
        spells: [
            { spellId: 'OhD2Z6rIGGD5ocZA', frequency: 'at-will', tradition: 'primal' }, // Read Aura
        ],
    },
    'rBSU5s8hsKiIqOID': { // sea-witch
        id: 'rBSU5s8hsKiIqOID',
        type: 'feat',
        name: 'Sea Witch',
        spells: [
            { spellId: 'oUDNCArkQTdhllxD', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Aqueous Orb
            { spellId: 'zfn5RqAdF63neqpP', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Control Water
        ],
    },
    'kqknVqVSZ7tVAIGh': { // songs-of-the-seas-wrath
        id: 'kqknVqVSZ7tVAIGh',
        type: 'feat',
        name: 'Songs of the Sea\'s Wrath',
        spells: [
            { spellId: 'yrZA4k2VAqEP8xx7', frequency: 'once-per-day', tradition: 'occult' }, // Repulsion
            { spellId: '8Umt1AzYfFbC4fui', frequency: 'once-per-day', tradition: 'occult' }, // Spellwrack
        ],
    },
    'krQcx7hANwaLjoy0': { // into-the-labyrinth
        id: 'krQcx7hANwaLjoy0',
        type: 'feat',
        name: 'Into the Labyrinth',
        spells: [
            { spellId: 'Oj1PJBMQD9vuwCv7', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 8 }, // Quandary
        ],
    },
    '1rPcBoqCsmgFjily': { // labyrinthine-echoes
        id: '1rPcBoqCsmgFjily',
        type: 'feat',
        name: 'Labyrinthine Echoes',
        spells: [
            { spellId: 'yV7Ouzaoe7DHLESI', frequency: 'once-per-day', tradition: 'occult' }, // Ventriloquism
        ],
    },
    'XdicxD5jMJ8JSVqk': { // siphon-torment
        id: 'XdicxD5jMJ8JSVqk',
        type: 'feat',
        name: 'Siphon Torment',
        spells: [
            { spellId: '5OcZ3HBkrRFhSWCz', frequency: 'once-per-day', tradition: 'divine' }, // Claim Curse
        ],
    },
    'rq0lnwZ51AtJ0aux': { // breath-of-calamity
        id: 'rq0lnwZ51AtJ0aux',
        type: 'feat',
        name: 'Breath of Calamity',
        spells: [
            { spellId: 'TDNlDWbYb58Y55Da', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 7 }, // Chain Lightning
        ],
    },
    'SFnKHPrd65RORTgN': { // prismatic-scales
        id: 'SFnKHPrd65RORTgN',
        type: 'feat',
        name: 'Prismatic Scales',
        spells: [
            { spellId: '4nEY2BcV85wavKLO', frequency: 'once-per-day', tradition: 'occult' }, // Prismatic Armor
        ],
    },
    'XECkaKwvc8M8ec9H': { // awaken-the-obake
        id: 'XECkaKwvc8M8ec9H',
        type: 'feat',
        name: 'Awaken the Obake',
        spells: [
            { spellId: '4koZzrnMXhhosn0D', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 5 }, // Fear
        ],
    },
    '5BEY7VzDVuiAg4PX': { // impossible-gossip
        id: '5BEY7VzDVuiAg4PX',
        type: 'feat',
        name: 'Impossible Gossip',
        spells: [
            { spellId: 'YIMampGpij4Y30yE', frequency: 'once-per-day', tradition: 'arcane' }, // Speak with Stones
        ],
    },
    'dftzUTOrj9dQyN3q': { // restitch
        id: 'dftzUTOrj9dQyN3q',
        type: 'feat',
        name: 'Restitch',
        spells: [
            { spellId: '2Vkd1IxylPceUAAF', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 7 }, // Regenerate
        ],
    },
    'm64PtRsaiOkylVVk': { // cunning-tinker
        id: 'm64PtRsaiOkylVVk',
        type: 'feat',
        name: 'Cunning Tinker',
        spells: [
            { spellId: 'dINQzhqGmIsqGMUY', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 1 }, // Mending
        ],
    },
    '3yLdRzh16sT8RgFV': { // wheedle-and-jig
        id: '3yLdRzh16sT8RgFV',
        type: 'feat',
        name: 'Wheedle and Jig',
        spells: [
            { spellId: 'IihxWhRfpsBgQ5jS', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 3 }, // Enthrall
        ],
    },
    'BS6UoGLyJ12xVD9P': { // greater-than-the-sum
        id: 'BS6UoGLyJ12xVD9P',
        type: 'feat',
        name: 'Greater than the Sum',
        spells: [
            { spellId: 'wzctak6BxOW8xvFV', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 6 }, // Enlarge
        ],
    },
    '8MMYFIudSDkdo8cx': { // rat-magic
        id: '8MMYFIudSDkdo8cx',
        type: 'feat',
        name: 'Rat Magic',
        spells: [
            { spellId: 'yhz9fF69uwRhnHix', frequency: 'once-per-day', tradition: 'primal' }, // Animal Messenger
        ],
    },
    'Wu6refn3bqI1vYvi': { // secrets-of-the-past
        id: 'Wu6refn3bqI1vYvi',
        type: 'feat',
        name: 'Secrets of the Past',
        spells: [
            { spellId: 'ZYoC630tNGutgbE0', frequency: 'once-per-day', tradition: 'occult' }, // Hypercognition
        ],
    },
    'g9nHhqb8Bl1njopV': { // sheltering-jewel
        id: 'g9nHhqb8Bl1njopV',
        type: 'feat',
        name: 'Sheltering Jewel',
        spells: [
            { spellId: 'ikSb3LRGnrwXJBVX', frequency: 'once-per-day', tradition: 'occult', heightenedRank: 5 }, // Vital Beacon
        ],
    },
    'cpsyKarYRHiOF0Nd': { // none-shall-know
        id: 'cpsyKarYRHiOF0Nd',
        type: 'feat',
        name: 'None Shall Know',
        spells: [
            { spellId: 'EoKBlgf6Smt8opaU', frequency: 'once-per-day', tradition: 'occult' }, // Veil of Privacy
        ],
    },
    'M8pDuRo6tO0Kok9z': { // secret-eyes
        id: 'M8pDuRo6tO0Kok9z',
        type: 'feat',
        name: 'Secret Eyes',
        spells: [
            { spellId: 'Ek5XI0aEdZhBgm21', frequency: 'once-per-day', tradition: 'occult' }, // Scouting Eye
        ],
    },
    'Zr1sspa9Q16V8uZV': { // dig-up-secrets
        id: 'Zr1sspa9Q16V8uZV',
        type: 'feat',
        name: 'Dig up Secrets',
        spells: [
            { spellId: 'ZYoC630tNGutgbE0', frequency: 'once-per-day', tradition: 'occult' }, // Hypercognition
        ],
    },
    'LTIARSoQP8WYE33A': { // necromantic-heir
        id: 'LTIARSoQP8WYE33A',
        type: 'feat',
        name: 'Necromantic Heir',
        spells: [
            { spellId: 'wdA52JJnsuQWeyqz', frequency: 'once-per-hour', tradition: 'divine', heightenedRank: 6 }, // Harm
        ],
    },
    'gozOYxLVx7PQvOSj': { // fey-cantrips
        id: 'gozOYxLVx7PQvOSj',
        type: 'feat',
        name: 'Fey Cantrips',
        spells: [
            { spellId: 'WBmvzNDfpwka3qT4', frequency: 'at-will', tradition: 'primal' }, // Light
            { spellId: '0zU8CPejjQFnhZFI', frequency: 'at-will', tradition: 'primal' }, // Figment
            { spellId: 'gpzpAAAJ1Lza2JVl', frequency: 'at-will', tradition: 'primal', heritageIds: ['gfXSF1TafBAmZo2u'] }, // Detect Magic (Kirakor)
            { spellId: 'Qw3fnUlaUbnn7ipC', frequency: 'at-will', tradition: 'primal', heritageIds: ['zcO93E8gAW1tDYKk'] }, // Prestidigitation (Draxie)
        ],
    },
    'XzTklOArNQle7rQP': { // invisible-trickster
        id: 'XzTklOArNQle7rQP',
        type: 'feat',
        name: 'Invisible Trickster',
        spells: [
            { spellId: 'XXqE1eY3w3z6xJCB', frequency: 'once-per-hour', tradition: 'primal', heightenedRank: 4 }, // Invisibility
        ],
    },
    'GTA6QM7cH40L8H5Q': { // fey-disguise
        id: 'GTA6QM7cH40L8H5Q',
        type: 'feat',
        name: 'Fey Disguise',
        spells: [
            { spellId: 'i35dpZFI7jZcRoBo', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 1 }, // Illusory Disguise
        ],
    },
    'Qe9IUDVo7gsowMHq': { // fey-magic
        id: 'Qe9IUDVo7gsowMHq',
        type: 'feat',
        name: 'Fey Magic',
        spells: [
            // pf2e 8.7.0 (Feybound): Invisibility and Revealing Light, each once per day as a 2nd-rank spell (formerly Faerie Fire)
            { spellId: 'XXqE1eY3w3z6xJCB', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Invisibility
            { spellId: '0qaqksrGGDj74HXE', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Revealing Light
        ],
    },
    '3X8BkDZEDWp90U4u': { // ancestors-transformation
        id: '3X8BkDZEDWp90U4u',
        type: 'feat',
        name: 'Ancestor\'s Transformation',
        spells: [
            { spellId: 'NzXpEzcZAjuDTZjK', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Aerial Form
        ],
    },
    'oEvcWFvBnsZ03OGW': { // thrown-voice
        id: 'oEvcWFvBnsZ03OGW',
        type: 'feat',
        name: 'Thrown Voice',
        spells: [
            { spellId: 'yV7Ouzaoe7DHLESI', frequency: 'once-per-day', tradition: 'primal' }, // Ventriloquism
        ],
    },
    'Xwk41o4fERfM07NR': { // rokoan-arts
        id: 'Xwk41o4fERfM07NR',
        type: 'feat',
        name: 'Rokoan Arts',
        spells: [
            { spellId: 'BBvV7qoXGdw09q1C', frequency: 'once-per-day', tradition: 'primal' }, // Speak with Animals
            { spellId: 'HTou8cG05yuSkesj', frequency: 'once-per-day', tradition: 'primal' }, // Status
        ],
    },
    'bft7gWfibx3BY5BK': { // splendid-illusion
        id: 'bft7gWfibx3BY5BK',
        type: 'feat',
        name: 'Splendid Illusion',
        spells: [
            { spellId: 'Ucf8eynbZMfUucjE', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 6 }, // Illusory Scene
        ],
    },
    'UJdKgw8rbpkyoaeR': { // false-priest-form
        id: 'UJdKgw8rbpkyoaeR',
        type: 'feat',
        name: 'False Priest Form',
        spells: [
            { spellId: 'qwZBXN6zBoB9BHXE', frequency: 'at-will', tradition: 'divine' }, // Divine Lance
            { spellId: 'b5BQbwmuBhgPXTyi', frequency: 'at-will', tradition: 'divine' }, // Haunting Hymn
        ],
    },
    '18B3fL77WgEY25M1': { // phantom-orchestra
        id: '18B3fL77WgEY25M1',
        type: 'feat',
        name: 'Phantom Orchestra',
        spells: [
            { spellId: 'yV7Ouzaoe7DHLESI', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Ventriloquism
            { spellId: '0zU8CPejjQFnhZFI', frequency: 'at-will', tradition: 'primal' }, // Figment
        ],
    },
    'TmaxLWraJrvSQOkY': { // mariners-fire
        id: 'TmaxLWraJrvSQOkY',
        type: 'feat',
        name: 'Mariner\'s Fire',
        spells: [
            { spellId: '6DfLZBl8wKIV03Iq', frequency: 'at-will', tradition: 'primal' }, // Ignition
        ],
    },
    'bWyY9NtLU5wXr03y': { // storms-lash
        id: 'bWyY9NtLU5wXr03y',
        type: 'feat',
        name: 'Storm\'s Lash',
        spells: [
            { spellId: 'kBhaPuzLUSwS6vVf', frequency: 'at-will', tradition: 'primal' }, // Electric Arc
        ],
    },
    'VbHuOvF1MM9ls6Tg': { // favor-of-heaven
        id: 'VbHuOvF1MM9ls6Tg',
        type: 'feat',
        name: 'Favor of Heaven',
        spells: [
            { spellId: 'PHVHBbdHeQRfjLmE', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 6 }, // Spirit Blast
        ],
    },
    '7NsqI50oBIJ4bFwb': { // monkey-spirits
        id: '7NsqI50oBIJ4bFwb',
        type: 'feat',
        name: 'Monkey Spirits',
        spells: [
            { spellId: 'tFKJCPvOQZxKq6ON', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Mad Monkeys
        ],
    },
    'IyFz7kVF8wzPdrfJ': { // unfettering-prankster
        id: 'IyFz7kVF8wzPdrfJ',
        type: 'feat',
        name: 'Unfettering Prankster',
        spells: [
            { spellId: 'bVtkBJvGLP69qVGI', frequency: 'once-per-day', tradition: 'divine' }, // Unfettered Pack
        ],
    },
    'IlzUi1viWgeRolU8': { // legendary-size
        id: 'IlzUi1viWgeRolU8',
        type: 'feat',
        name: 'Legendary Size',
        spells: [
            { spellId: 'wzctak6BxOW8xvFV', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Enlarge
            { spellId: 'PjhUmyKnq6K5uDby', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Shrink
        ],
    },
    '8ukixWL8MBJOhPbW': { // pinch-time
        id: '8ukixWL8MBJOhPbW',
        type: 'feat',
        name: 'Pinch Time',
        spells: [
            { spellId: 'o6YCGx4lycsYpww4', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 3 }, // Haste
        ],
    },
    'Rr7GdUjXhGhV04Pe': { // supernatural-charm
        id: 'Rr7GdUjXhGhV04Pe',
        type: 'feat',
        name: 'Supernatural Charm',
        spells: [
            { spellId: 'vLA0q0WOK2YPuJs6', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 1 }, // Charm
        ],
    },
    'j7BhuP2ccnwpbQhw': { // kizidhar-magic
        id: 'j7BhuP2ccnwpbQhw',
        type: 'feat',
        name: 'Kizidhar Magic',
        spells: [
            { spellId: 'J6vNvrUT3b1hx2iA', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Entangling Flora
            { spellId: 'dileJ0Yxqg76LMvu', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // One with Plants
        ],
    },
    'Mjt89h8hvZS4nl0P': { // summon-wood-elemental
        id: 'Mjt89h8hvZS4nl0P',
        type: 'feat',
        name: 'Summon Wood Elemental',
        spells: [
            { spellId: 'lpT6LotUaQPfinjj', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Summon Elemental
        ],
    },
    '9UD7TwyMIjbUun6U': { // wooden-mantle
        id: '9UD7TwyMIjbUun6U',
        type: 'feat',
        name: 'Wooden Mantle',
        spells: [
            { spellId: '3526YUgCvB5ZsKuX', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Mantle of the Unwavering Heart
        ],
    },
    'JeMGDAD5s9AXCZ2G': { // animal-magic
        id: 'JeMGDAD5s9AXCZ2G',
        type: 'feat',
        name: 'Animal Magic',
        spells: [
            { spellId: 'yhz9fF69uwRhnHix', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Animal Messenger
            { spellId: 'b515AZlB0sridKSq', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Calm
            { spellId: 'BBvV7qoXGdw09q1C', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Speak with Animals
        ],
    },
    'kt5UJEfTzO3LiInN': { // crones-cruelty
        id: 'kt5UJEfTzO3LiInN',
        type: 'feat',
        name: 'Crone\'s Cruelty',
        spells: [
            { spellId: '8kJbiBEjMWG4VUjs', frequency: 'once-per-day', tradition: 'occult' }, // Warp Mind
        ],
    },
    'xOCmeskMkd8nCmba': { // moon-may
        id: 'xOCmeskMkd8nCmba',
        type: 'feat',
        name: 'Moon May',
        spells: [
            { spellId: 'izcxFQFwf3woCnFs', frequency: 'at-will', tradition: 'occult' }, // Guidance
        ],
    },
    'f6VPqhOPW9XfBKDr': { // virga-may
        id: 'f6VPqhOPW9XfBKDr',
        type: 'feat',
        name: 'Virga May',
        spells: [
            { spellId: 'kBhaPuzLUSwS6vVf', frequency: 'at-will', tradition: 'occult' }, // Electric Arc
        ],
    },
    'Zz5A8Yg0jGSK8GNu': { // enthralling-allure
        id: 'Zz5A8Yg0jGSK8GNu',
        type: 'feat',
        name: 'Enthralling Allure',
        spells: [
            { spellId: 'vLA0q0WOK2YPuJs6', frequency: 'once-per-day', tradition: 'divine' }, // Charm
        ],
    },
    'iRpVW1DPKVxlzIzt': { // night-magic
        id: 'iRpVW1DPKVxlzIzt',
        type: 'feat',
        name: 'Night Magic',
        spells: [
            { spellId: 'wp09USMB3GIW1qbp', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2, formOnly: ['canine'] }, // Animal Form (wolf, canine statistics)
            { spellId: '9XHmC2JgTUIQ1CCm', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Mist
        ],
    },
    'nJRcbt72wRk5Rmc4': { // symphony-of-blood
        id: 'nJRcbt72wRk5Rmc4',
        type: 'feat',
        name: 'Symphony of Blood',
        spells: [
            { spellId: 'fd31tAHSSGXyOxW6', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 7 }, // Vampiric Exsanguination
        ],
    },
    'PxWdf4HAhZ8fUB3R': { // duskwalker-magic
        id: 'PxWdf4HAhZ8fUB3R',
        type: 'feat',
        name: 'Duskwalker Magic',
        spells: [
            { spellId: '41TZEjhO6D1nWw2X', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Augury
            { spellId: 'xRgU9rrhmGAgG4Rc', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Peaceful Rest
        ],
    },
    'TPX0fm9wxndpIqpk': { // morrignas-spider-affinity
        id: 'TPX0fm9wxndpIqpk',
        type: 'feat',
        name: 'Morrigna\'s Spider Affinity',
        spells: [
            { spellId: 'yhz9fF69uwRhnHix', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Animal Messenger
            { spellId: 'BBvV7qoXGdw09q1C', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Speak with Animals
            { spellId: '5KobTMrZeZxuXMgl', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Gecko Grip
        ],
    },
    'FqZKSSBU7M4zhsXM': { // resist-ruin
        id: 'FqZKSSBU7M4zhsXM',
        type: 'feat',
        name: 'Resist Ruin',
        spells: [
            { spellId: '8ViwItUgwT4lOvvb', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 5 }, // False Vitality
        ],
    },
    'B4e8V5nExlScjojY': { // shokis-argument
        id: 'B4e8V5nExlScjojY',
        type: 'feat',
        name: 'Shoki\'s Argument',
        spells: [
            { spellId: 'kcelf6IHl3L9VXXg', frequency: 'at-will', tradition: 'divine' }, // Vitality Lash
        ],
    },
    'YrawssRNHsyqYuHi': { // onis-mask
        id: 'YrawssRNHsyqYuHi',
        type: 'feat',
        name: 'Oni\'s Mask',
        spells: [
            { spellId: 'i35dpZFI7jZcRoBo', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 1 }, // Illusory Disguise
        ],
    },
    'cIJfKlbfKezdDbwK': { // summon-fire-elemental
        id: 'cIJfKlbfKezdDbwK',
        type: 'feat',
        name: 'Summon Fire Elemental',
        spells: [
            { spellId: 'lpT6LotUaQPfinjj', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Summon Elemental
        ],
    },
    'n46s9MB8LLRQKwOp': { // agathion-magic
        id: 'n46s9MB8LLRQKwOp',
        type: 'feat',
        name: 'Agathion Magic',
        spells: [
            { spellId: 'wp09USMB3GIW1qbp', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Animal Form
            { spellId: 'b515AZlB0sridKSq', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Calm
        ],
    },
    'RTxPL1reRcJhhYeG': { // analyze-information
        id: 'RTxPL1reRcJhhYeG',
        type: 'feat',
        name: 'Analyze Information',
        spells: [
            { spellId: 'ZYoC630tNGutgbE0', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 3 }, // Hypercognition
        ],
    },
    'YryDlMt3zARg6j7T': { // arise-ye-worthy
        id: 'YryDlMt3zARg6j7T',
        type: 'feat',
        name: 'Arise, Ye Worthy!',
        spells: [
            { spellId: 'Hnc7eGi7vyZenAIm', frequency: 'once-per-day', tradition: 'divine' }, // Breath of Life
        ],
    },
    'gOv0OGTzKUhMoI8d': { // asura-magic
        id: 'gOv0OGTzKUhMoI8d',
        type: 'feat',
        name: 'Asura Magic',
        spells: [
            { spellId: 'TaaMEYdZXQXF0Sks', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Blood Vendetta
            { spellId: 'dLdRqT6UxTKlsPgp', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Death Knell
        ],
    },
    'z0v9ENqGAwVodXpu': { // devilish-wiles
        id: 'z0v9ENqGAwVodXpu',
        type: 'feat',
        name: 'Devilish Wiles',
        spells: [
            { spellId: 'vLA0q0WOK2YPuJs6', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 1 }, // Charm
        ],
    },
    'KL3Pk10ReItAHTw9': { // divine-declaration
        id: 'KL3Pk10ReItAHTw9',
        type: 'feat',
        name: 'Divine Declaration',
        spells: [
            { spellId: 'sX2o0HH4RjJDAZ8C', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 7 }, // Divine Decree
        ],
    },
    'T6yXzRKNZrYKIcDi': { // garuda-magic
        id: 'T6yXzRKNZrYKIcDi',
        type: 'feat',
        name: 'Garuda Magic',
        spells: [
            { spellId: '3JG1t3T4mWn6vTke', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Blur
            { spellId: 'jwK43yKsHTkJQvQ9', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // See the Unseen
        ],
    },
    'fYkAlUeIryOw7Ht8': { // jalmeri-rakshasa-magic
        id: 'fYkAlUeIryOw7Ht8',
        type: 'feat',
        name: 'Jalmeri Rakshasa Magic',
        spells: [
            { spellId: '9HpwDN4MYQJnW0LG', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Dispel Magic
            { spellId: 'dxOF7d5kAWusLKWF', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Reaper's Lantern
        ],
    },
    'HCxmS8QGHL5O7LUf': { // offensive-analysis
        id: 'HCxmS8QGHL5O7LUf',
        type: 'feat',
        name: 'Offensive Analysis',
        spells: [
            { spellId: 'Gb7SeieEvd0pL2Eh', frequency: 'once-per-day', tradition: 'divine' }, // Sure Strike
        ],
    },
    'JXBEnawN7vHFtdNp': { // qlippoth-magic
        id: 'JXBEnawN7vHFtdNp',
        type: 'feat',
        name: 'Qlippoth Magic',
        spells: [
            { spellId: '3JG1t3T4mWn6vTke', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Blur
            { spellId: 'gIdDLrbswTV3OBJy', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Silence
        ],
    },
    'lftLbPzfOzqAxbGW': { // rakshasa-magic
        id: 'lftLbPzfOzqAxbGW',
        type: 'feat',
        name: 'Rakshasa Magic',
        spells: [
            { spellId: '2qGqa33E4GPUCbMV', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Humanoid Form
            { spellId: 'f8SBoXiXQjlCKqly', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Illusory Creature
        ],
    },
    'rCajlx2KjGxzabAJ': { // slip-sideways
        id: 'rCajlx2KjGxzabAJ',
        type: 'feat',
        name: 'Slip Sideways',
        spells: [
            { spellId: 'VlNcjmYyu95vOUe8', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 5 }, // Translocate
        ],
    },
    'GGlpvu7i24ZXXkmX': { // tranquil-sanctuary
        id: 'GGlpvu7i24ZXXkmX',
        type: 'feat',
        name: 'Tranquil Sanctuary',
        spells: [
            { spellId: '8xRzLhwGL7Dgy3EZ', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 1 }, // Sanctuary
        ],
    },
    'gio13ryyv0SJFHPb': { // truespeech
        id: 'gio13ryyv0SJFHPb',
        type: 'feat',
        name: 'Truespeech',
        spells: [
            { spellId: 'SwUiVavHKMWG7t5K', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 5 }, // Truespeech
        ],
    },
    'cSJHihvgeDu5K44j': { // velstrac-magic
        id: 'cSJHihvgeDu5K44j',
        type: 'feat',
        name: 'Velstrac Magic',
        spells: [
            { spellId: 'mrDi3v933gsmnw25', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Telekinetic Maneuver
            { spellId: '9s5tqqXNzcoKamWx', frequency: 'once-per-day', tradition: 'divine', heightenedRank: 2 }, // Web
        ],
    },
    '8buK32r3i3aGyyOR': { // shaitan-magic
        id: '8buK32r3i3aGyyOR',
        type: 'feat',
        name: 'Shaitan Magic',
        spells: [
            { spellId: '0qaqksrGGDj74HXE', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Revealing Light
            { spellId: 'Fr58LDSrbndgld9n', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Resist Energy
        ],
    },
    'lrTRELs8uDpVpsk0': { // summon-earth-elemental
        id: 'lrTRELs8uDpVpsk0',
        type: 'feat',
        name: 'Summon Earth Elemental',
        spells: [
            { spellId: 'lpT6LotUaQPfinjj', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Summon Elemental
        ],
    },
    'zSJ0Ke8HWzG1krlq': { // reflect-foe
        id: 'zSJ0Ke8HWzG1krlq',
        type: 'feat',
        name: 'Reflect Foe',
        spells: [
            { spellId: '73rToy0v5Ra9NvL6', frequency: 'once-per-day', tradition: 'occult' }, // Duplicate Foe
        ],
    },
    'bZGCOKLtCzMnrVwk': { // replicate
        id: 'bZGCOKLtCzMnrVwk',
        type: 'feat',
        name: 'Replicate',
        spells: [
            { spellId: 'i35dpZFI7jZcRoBo', frequency: 'once-per-day', tradition: 'occult' }, // Illusory Disguise
        ],
    },
    'xDCtfNtbnaG166cy': { // janni-magic
        id: 'xDCtfNtbnaG166cy',
        type: 'feat',
        name: 'Janni Magic',
        spells: [
            { spellId: 'wzctak6BxOW8xvFV', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Enlarge
            { spellId: 'BBvV7qoXGdw09q1C', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Speak with Animals
        ],
    },
    '7bVJEZt2vwAAnILV': { // suli-amir
        id: '7bVJEZt2vwAAnILV',
        type: 'feat',
        name: 'Suli Amir',
        spells: [
            { spellId: 'pkcOby5prOausy1k', frequency: 'once-per-day', tradition: 'arcane' }, // Read Omens
            { spellId: 'XXqE1eY3w3z6xJCB', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 4 }, // Invisibility
            { spellId: 'gpzpAAAJ1Lza2JVl', frequency: 'at-will', tradition: 'arcane' }, // Detect Magic
        ],
    },
    'nHoRM1gLL7MtIiCS': { // djinni-magic
        id: 'nHoRM1gLL7MtIiCS',
        type: 'feat',
        name: 'Djinni Magic',
        spells: [
            { spellId: 'g8QqHpv2CWDwmIm1', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Gust of Wind
            { spellId: 'XXqE1eY3w3z6xJCB', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Invisibility
        ],
    },
    'S6ilPkeroXoGgZXm': { // natural-magnetism
        id: 'S6ilPkeroXoGgZXm',
        type: 'feat',
        name: 'Natural Magnetism',
        spells: [
            { spellId: '7dKtMehJ6YrXwJLR', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Magnetic Attraction
            { spellId: '24U1b9K4Lj94cgaj', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Magnetic Repulsion
        ],
    },
    'j5AFlrvDipO0s7UW': { // summon-metal-elemental
        id: 'j5AFlrvDipO0s7UW',
        type: 'feat',
        name: 'Summon Metal Elemental',
        spells: [
            { spellId: 'lpT6LotUaQPfinjj', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Summon Elemental
        ],
    },
    'hgfRHSS5BsoyQ9Fj': { // marid-magic
        id: 'hgfRHSS5BsoyQ9Fj',
        type: 'feat',
        name: 'Marid Magic',
        spells: [
            { spellId: 'jfVCuOpzC6mUrf6f', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Hydraulic Push
            { spellId: '9XHmC2JgTUIQ1CCm', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Mist
        ],
    },
    'Fn8dEIcUZVxuWJgN': { // summon-water-elemental
        id: 'Fn8dEIcUZVxuWJgN',
        type: 'feat',
        name: 'Summon Water Elemental',
        spells: [
            { spellId: 'lpT6LotUaQPfinjj', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Summon Elemental
        ],
    },
    'PbSyQ8PRlG3x42zY': { // dissolutions-sovereignty
        id: 'PbSyQ8PRlG3x42zY',
        type: 'feat',
        name: 'Dissolution\'s Sovereignty',
        spells: [
            { spellId: '73rToy0v5Ra9NvL6', frequency: 'once-per-day', tradition: 'occult' }, // Duplicate Foe
        ],
    },
    'nCVX6szvnW1Js57w': { // adamantine-mantra
        id: 'nCVX6szvnW1Js57w',
        type: 'feat',
        name: 'Adamantine Mantra',
        spells: [
            { spellId: '1b55SgYTV65JvmQd', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Blessing of Defiance
        ],
    },
    'Ce5xvrkgh9eyOJLL': { // transcend-the-azimuth
        id: 'Ce5xvrkgh9eyOJLL',
        type: 'feat',
        name: 'Transcend the Azimuth',
        spells: [
            { spellId: 'IHUs4qn27RrdFQ5Y', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 7 }, // Cosmic Form
        ],
    },
    'aW6Fg2Nowl4oB3qP': { // stem-the-tide
        id: 'aW6Fg2Nowl4oB3qP',
        type: 'feat',
        name: 'Stem the Tide',
        spells: [
            { spellId: 'K9gI08enGtmih5X1', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 1 }, // Protector Tree
        ],
    },
    'JXKbfwsyYWcqZUUl': { // horn-and-bone-incantation
        id: 'JXKbfwsyYWcqZUUl',
        type: 'feat',
        name: 'Horn and Bone Incantation',
        spells: [
            { spellId: 'wp09USMB3GIW1qbp', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Animal Form
            { spellId: '2qGqa33E4GPUCbMV', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Humanoid Form
        ],
    },
    '2sVR3Z1TPZ8pQdQ0': { // world-protectors-hospitality
        id: '2sVR3Z1TPZ8pQdQ0',
        type: 'feat',
        name: 'World-Protector\'s Hospitality',
        spells: [
            { spellId: 'Mt6ZzkVX8Q4xigFq', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Create Food
            { spellId: 'qXTB7Ec9yYh5JPPV', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 2 }, // Cleanse Cuisine
        ],
    },
    'b95x1RNTFtp5TCM3': { // brilliant-vision
        id: 'b95x1RNTFtp5TCM3',
        type: 'feat',
        name: 'Brilliant Vision',
        spells: [
            { spellId: 'jwK43yKsHTkJQvQ9', frequency: 'once-per-day', tradition: 'occult' }, // See the Unseen
        ],
    },
    'wHO5luJMODbDLXNi': { // bright-fetchling
        id: 'wHO5luJMODbDLXNi',
        type: 'heritage',
        name: 'Bright Fetchling',
        spells: [
            { spellId: 'WBmvzNDfpwka3qT4', frequency: 'at-will', tradition: 'occult' }, // Light
            { spellId: 'TVKNbcgTee19PXZR', frequency: 'at-will', tradition: 'occult' }, // Shield
        ],
    },
    'sGzhnQpgWErX1bmx': { // vigilant-goloma
        id: 'sGzhnQpgWErX1bmx',
        type: 'heritage',
        name: 'Vigilant Goloma',
        spells: [
            { spellId: 'gpzpAAAJ1Lza2JVl', frequency: 'at-will', tradition: 'arcane' }, // Detect Magic
        ],
    },
    'gfXSF1TafBAmZo2u': { // kirakor-sprite
        id: 'gfXSF1TafBAmZo2u',
        type: 'heritage',
        name: 'Kirakor Sprite',
        spells: [
            { spellId: '0zU8CPejjQFnhZFI', frequency: 'at-will', tradition: 'primal' }, // Figment (Kirakor Sprite: sounds only)
        ],
    },

    // Heritages: the player picks one cantrip (at will, heightened to half level rounded up).
    // Ragdyan Vanara: the cantrip cannot deal damage or cause direct harm (not enforced by the filter).
    'KDs97OkCmEYTLUp9': { // plane-hopper-jotunborn
        id: 'KDs97OkCmEYTLUp9',
        type: 'heritage',
        name: 'Plane-Hopper Jotunborn',
        spells: [],
        spellSelection: { frequency: 'at-will', tradition: 'occult', filter: { traditions: ['occult'], rank: 0 } },
    },
    'By1y7HCfVPgX2GmI': { // ragdyan-vanara
        id: 'By1y7HCfVPgX2GmI',
        type: 'heritage',
        name: 'Ragdyan Vanara',
        spells: [],
        spellSelection: { frequency: 'at-will', tradition: 'divine', filter: { traditions: ['divine'], rank: 0 } },
    },
    'yxZtNE87im9yZFXk': { // shadow-of-the-hermit
        id: 'yxZtNE87im9yZFXk',
        type: 'heritage',
        name: 'Shadow of the Hermit',
        spells: [],
        spellSelection: { frequency: 'at-will', tradition: 'occult', filter: { traditions: ['occult'], rank: 0 } },
    },

    // Twice-per-day / three-per-day grants (InnateSpellFrequency gained twice-per-day, three-per-day, twice-per-week). Audit item 7.1.
    'AO45is6WXyK9XzMl': { // arboreal-conversationalist
        id: 'AO45is6WXyK9XzMl',
        type: 'feat',
        name: 'Arboreal Conversationalist',
        spells: [
            { spellId: 'qvwIwJ9QBihy8R0t', frequency: 'twice-per-day', tradition: 'primal', heightenedRank: 4 }, // Speak with Plants
        ],
    },
    'qp6O9QBifW9bj7IV': { // kodama-call
        id: 'qp6O9QBifW9bj7IV',
        type: 'feat',
        name: 'Kodama Call',
        spells: [
            { spellId: 'kcYCWMd1NVCJ5Zbu', frequency: 'twice-per-day', tradition: 'primal', heightenedRank: 2 }, // Helpful Wood Spirits
        ],
    },
    '1i2Ms9egpbnzuUjQ': { // kaijus-footfalls
        id: '1i2Ms9egpbnzuUjQ',
        type: 'feat',
        name: 'Kaiju\'s Footfalls',
        spells: [
            { spellId: 'wzctak6BxOW8xvFV', frequency: 'twice-per-day', tradition: 'primal' }, // Enlarge (self only)
        ],
    },
    'fiA3rfqPcCKFCI83': { // towering-growth
        id: 'fiA3rfqPcCKFCI83',
        type: 'feat',
        name: 'Towering Growth',
        spells: [
            { spellId: 'wzctak6BxOW8xvFV', frequency: 'twice-per-day', tradition: 'primal', heightenedRank: 2 }, // Enlarge (self only)
        ],
    },
    'yWt2Em1Cz7mgDS1R': { // water-to-water
        id: 'yWt2Em1Cz7mgDS1R',
        type: 'feat',
        name: 'Water to Water',
        spells: [
            { spellId: 'VlNcjmYyu95vOUe8', frequency: 'twice-per-day', tradition: 'occult' }, // Translocate
        ],
    },
    '6WwxTbX8KvU3Xxak': { // janni-hospitality
        id: '6WwxTbX8KvU3Xxak',
        type: 'feat',
        name: 'Janni Hospitality',
        spells: [
            { spellId: 'Mt6ZzkVX8Q4xigFq', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Create Food
            { spellId: 'WzLKjSw6hsBhuklC', frequency: 'twice-per-day', tradition: 'arcane' }, // Create Water
        ],
    },
    'V6iJ4v15Qc8awVCH': { // celestial-mercy
        id: 'V6iJ4v15Qc8awVCH',
        type: 'feat',
        name: 'Celestial Mercy',
        spells: [
            { spellId: 'SUKaxVZW2TlM8lu0', frequency: 'twice-per-day', tradition: 'divine', heightenedRank: 4 }, // Cleanse Affliction
        ],
    },
    '3YByhZJi93ie5F45': { // shaitan-skin
        id: '3YByhZJi93ie5F45',
        type: 'feat',
        name: 'Shaitan Skin',
        spells: [
            { spellId: '2BV2yYPfVJ5zirZt', frequency: 'three-per-day', tradition: 'arcane', heightenedRank: 4 }, // Mountain Resilience (self only)
        ],
    },
    'mU8vTzrWX9fIlG0d': { // grandmothers-wisdom
        id: 'mU8vTzrWX9fIlG0d',
        type: 'feat',
        name: 'Grandmother\'s Wisdom',
        spells: [
            { spellId: '41TZEjhO6D1nWw2X', frequency: 'twice-per-day', tradition: 'occult', heightenedRank: 2 }, // Augury
        ],
    },
    '3OmL54xnVTx1pW25': { // flames-of-vision
        id: '3OmL54xnVTx1pW25',
        type: 'feat',
        name: 'Flames of Vision',
        spells: [
            { spellId: 'zvKWclOZ7A53DObE', frequency: 'twice-per-day', tradition: 'occult', heightenedRank: 4 }, // Clairvoyance
        ],
    },

    // Remaining unambiguous Player Core / PC2 + Tian Xia / Howl grants. Audit items 7.1 / 7.2.
    'lBSO9RuEUv2P4rnp': { // gandharva (heritage text: Summon Instrument as a divine innate cantrip)
        id: 'lBSO9RuEUv2P4rnp',
        type: 'heritage',
        name: 'Gandharva',
        spells: [
            { spellId: 'yvs1zN5Pai5U4CJX', frequency: 'at-will', tradition: 'divine' }, // Summon Instrument
        ],
    },
    'ptpK6H1rM4Bu3ry4': { // mountainkeeper-tengu (primal; the text lets the player switch each cast to divine)
        id: 'ptpK6H1rM4Bu3ry4',
        type: 'heritage',
        name: 'Mountainkeeper Tengu',
        spells: [
            { spellId: 'kcelf6IHl3L9VXXg', frequency: 'at-will', tradition: 'primal' }, // Vitality Lash
        ],
        // "Each time you cast a spell from a tengu heritage or ancestry feat, you can decide whether it's divine or primal":
        // modelled as a primal/divine choice stored in heritageChoice (applies to this heritage's cantrip)
        traditionChoice: ['primal', 'divine'],
    },
    'UKHIKipBvOGhzcSQ': { // homeward-bound
        id: 'UKHIKipBvOGhzcSQ',
        type: 'feat',
        name: 'Homeward Bound',
        spells: [
            { spellId: '5bTt2CvYHPvaR7QQ', frequency: 'twice-per-week', tradition: 'primal' }, // Interplanar Teleport (First World only)
        ],
    },
    'wfOGyLnuVMFo7Rwy': { // boneyards-call
        id: 'wfOGyLnuVMFo7Rwy',
        type: 'feat',
        name: "Boneyard's Call",
        spells: [
            { spellId: '5bTt2CvYHPvaR7QQ', frequency: 'twice-per-week', tradition: 'divine' }, // Interplanar Teleport (Boneyard only)
        ],
    },
    // ---- Choice-based Player Core / PC2 feats and heritages (spell and/or tradition picked in the Plan slots (getFeatPlanChoices) / HeritageSpellModal) ----
    '0Anj61DzUimJ1uMS': { // elytron-surki (heritage)
        id: '0Anj61DzUimJ1uMS',
        type: 'heritage',
        name: 'Elytron Surki',
        spells: [
            // Text gives no tradition; project decision: primal. Fly is a 4th-rank spell and is cast at its own rank.
            { spellId: 'A2JfEKe6BZcTG1S8', frequency: 'once-per-day', tradition: 'primal' }, // Fly
        ],
        // Fly is the glowing-wings evolution, gained with Grand Metamorphosis (Howl of the Wild), not at level 1
        requiresFeatChoice: { featIds: ['Ds4MuyTe7t2Xosks', 'grand-metamorphosis'], value: 'glowing-wings' }, // slug
    },
    'KgiYiDz1lWoBMRlF': { // otherworldly-acumen
        id: 'KgiYiDz1lWoBMRlF',
        type: 'feat',
        name: 'Otherworldly Acumen',
        spells: [],
        // Same tradition as the elf innate spell you already have: the player picks it, then a common 2nd-rank spell of that tradition
        traditionChoice: ['arcane', 'divine', 'occult', 'primal'],
        spellsFollowTradition: true,
        spellSelection: { frequency: 'once-per-day', filter: { rank: 2, rarity: 'common' } },
    },
    'ZPK2Un5ChzeNc9Dx': { // cautious-curiosity
        id: 'ZPK2Un5ChzeNc9Dx',
        type: 'feat',
        name: 'Cautious Curiosity',
        spells: [
            { spellId: 'PRrZ7anETWPm90YY', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Disguise Magic
            { spellId: 'gIdDLrbswTV3OBJy', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2 }, // Silence
        ],
        traditionChoice: ['arcane', 'occult'], // must match the tradition used for your gnome ancestry options
    },
    't6GBBIwX7hvvxYyV': { // hag-magic
        id: 't6GBBIwX7hvvxYyV',
        type: 'feat',
        name: 'Hag Magic',
        spells: [],
        // Coven spells of 4th rank or lower. The lineage-specific ones (Brine/Callow/Dream/Veil/Slag/Snow/Virga May) are offered to everyone.
        spellSelection: {
            frequency: 'once-per-day',
            tradition: 'occult',
            heightenedRank: 4,
            filter: {
                rarity: 'common',
                spellIds: [
                    '41TZEjhO6D1nWw2X', // Augury
                    'vLA0q0WOK2YPuJs6', // Charm
                    'HXhWYJviWalN5tQ2', // Clairaudience
                    'zvKWclOZ7A53DObE', // Clairvoyance
                    'yM3KTTSAIHhyuP14', // Dream Message
                    'i35dpZFI7jZcRoBo', // Illusory Disguise
                    '2qGqa33E4GPUCbMV', // Humanoid Form (Brine May)
                    'Seaah9amXg70RKw2', // Water Walk (Brine May)
                    'JyxTmqjYYn63V5LY', // Honeyed Words (Callow May)
                    'KSAEhNfZyXMO7Z7V', // Outcast's Curse (Callow May)
                    'Uqj344bezBq3ESdq', // Nightmare (Dream May / Veil May)
                    'gPvtmKMRpg9I9D7H', // Earthbind (Slag May)
                    'piMJO6aYeDJbrhEo', // Solid Fog (Snow May)
                    'Y3G6Y6EDgCY0s3fq', // Hydraulic Torrent (Virga May)
                ],
            },
        },
    },
    'esKk5XrnlqRayDPG': { // celestial-magic
        id: 'esKk5XrnlqRayDPG',
        type: 'feat',
        name: 'Celestial Magic',
        spells: [],
        spellSelections: ['spell1', 'spell2'].map((key, i) => ({
            key,
            label: `Celestial spell ${i + 1}`,
            labelIt: `Incantesimo celestiale ${i + 1}`,
            frequency: 'once-per-day' as const,
            tradition: 'divine' as const,
            heightenedRank: 2,
            filter: { spellIds: [
                'EfFMLVbmkBWmzoLF', // Clear Mind
                'ynm8JIU3sc3qUMpa', // Everlight
                '2qGqa33E4GPUCbMV', // Humanoid Form
                '0qaqksrGGDj74HXE', // Revealing Light
                'd7Lwx6KAs47MtF0q', // Share Life
                'BCuHKrDeJ4eq53M6', // Sure Footing
            ] },
        })),
    },
    'UKYO5kiOnCY1hgCD': { // fiendish-magic
        id: 'UKYO5kiOnCY1hgCD',
        type: 'feat',
        name: 'Fiendish Magic',
        spells: [],
        spellSelections: ['spell1', 'spell2'].map((key, i) => ({
            key,
            label: `Fiendish spell ${i + 1}`,
            labelIt: `Incantesimo nefando ${i + 1}`,
            frequency: 'once-per-day' as const,
            tradition: 'divine' as const,
            heightenedRank: 2,
            filter: { spellIds: [
                'PRrZ7anETWPm90YY', // Disguise Magic
                '8ViwItUgwT4lOvvb', // False Vitality
                'XXqE1eY3w3z6xJCB', // Invisibility
                'jwK43yKsHTkJQvQ9', // See the Unseen
                '1xbFBQDRs0hT5xZ9', // Shatter
                'Mkbq9xlAUxHUHyR2', // Paranoia
            ] },
        })),
    },
    'n3CbbtK4fgBznIMf': { // extraplanar-supplication
        id: 'n3CbbtK4fgBznIMf',
        type: 'feat',
        name: 'Extraplanar Supplication',
        spells: [],
        spellSelection: {
            frequency: 'once-per-day',
            tradition: 'divine',
            filter: { spellIds: ['XSujb7EsSwKl19Uu', '7ZinJNzxq0XF0oMx'] }, // Bless, Bane
        },
    },
    'L231BR4815B6hwKT': { // summon-nephilim-kin
        id: 'L231BR4815B6hwKT',
        type: 'feat',
        name: 'Summon Nephilim Kin',
        spells: [],
        spellSelection: {
            frequency: 'once-per-day',
            tradition: 'divine',
            heightenedRank: 5,
            // The data lists Summon Celestial / Fiend / Monitor ("or another 5th-rank spell" fitting the lineage)
            filter: { spellIds: ['lTDixrrNKaCvLKwX', '29ytKctjg7qSW2ff', 'ZbEHglw5tkJ3grQZ'] },
        },
    },
    'oItG5dqlPEi8wNnR': { // trickster-tengu
        id: 'oItG5dqlPEi8wNnR',
        type: 'feat',
        name: 'Trickster Tengu',
        sharedUse: true,
        spells: ['NzXpEzcZAjuDTZjK', 'dN8QBNuTiaBHCKUe'] // Aerial Form (bird only), Cursed Metamorphosis
            .map(spellId => ({ spellId, frequency: 'once-per-day' as const, tradition: 'primal' as const, heightenedRank: 7, ...(spellId === 'NzXpEzcZAjuDTZjK' ? { formOnly: ['bird'] } : {}) })),
    },
    'ELbjdZtAGppc1b30': { // evolved-spellhorn
        id: 'ELbjdZtAGppc1b30',
        type: 'feat',
        name: 'Evolved Spellhorn',
        spells: [],
        spellSelections: [1, 2].map(rank => ({
            key: `rank${rank}`,
            label: `Common ${rank === 1 ? '1st' : '2nd'}-rank arcane spell`,
            labelIt: `Incantesimo arcano comune di grado ${rank}`,
            frequency: 'once-per-day' as const,
            tradition: 'arcane' as const,
            filter: { traditions: ['arcane' as const], rank, rarity: 'common' as const },
        })),
    },
    'OP5OZFXJwxCTtJyK': { // resplendent-spellhorn
        id: 'OP5OZFXJwxCTtJyK',
        type: 'feat',
        name: 'Resplendent Spellhorn',
        spells: [],
        spellSelections: [3, 4].map(rank => ({
            key: `rank${rank}`,
            label: `Common ${rank === 3 ? '3rd' : '4th'}-rank arcane spell`,
            labelIt: `Incantesimo arcano comune di grado ${rank}`,
            frequency: 'once-per-day' as const,
            tradition: 'arcane' as const,
            filter: { traditions: ['arcane' as const], rank, rarity: 'common' as const },
        })),
    },
    'uDFgL6uCwJsaTHi3': { // call-of-the-green-man
        id: 'uDFgL6uCwJsaTHi3',
        type: 'feat',
        name: 'Call of the Green Man',
        spells: [
            // 5th rank; from level 17 it can be heightened to 6th (shown at its highest available rank)
            { spellId: 'zCcfPS4y5SrZzU2x', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5, heightenedRankByLevel: [{ minLevel: 17, rank: 6 }] }, // Plant Form
        ],
    },
    'VDOROn71nTjuQ7To': { // draconic-veil
        id: 'VDOROn71nTjuQ7To',
        type: 'feat',
        name: 'Draconic Veil',
        spells: [
            { spellId: '2qGqa33E4GPUCbMV', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 5 }, // Humanoid Form (duration 1 hour)
        ],
        traditionFromDragonblood: true,
        traditionChoice: ['arcane', 'divine', 'occult', 'primal'],
    },
    'ehiLW2Kjl5csT3fk': { // form-of-the-dragon
        id: 'ehiLW2Kjl5csT3fk',
        type: 'feat',
        name: 'Form of the Dragon',
        spells: [
            { spellId: '5c692cCcTDXjSEzk', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 8, formOnly: [EXEMPLAR_DRAGON_FORM] }, // Dragon Form
        ],
        traditionFromDragonblood: true,
        traditionChoice: ['arcane', 'divine', 'occult', 'primal'],
    },
    'XuL3g2ExgadFtWbb': { // bone-investiture
        id: 'XuL3g2ExgadFtWbb',
        type: 'feat',
        name: 'Bone Investiture',
        traditionFromFeat: BONE_MAGIC,
        spells: [
            { spellId: 'KhM8MhoUgoUjBMIz', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5 }, // Dinosaur Form
        ],
    },
    'IOlvpmeIwlk0IACr': { // fossil-rider
        id: 'IOlvpmeIwlk0IACr',
        type: 'feat',
        name: 'Fossil Rider',
        spells: [
            { spellId: 'O6VQC1Bs4aSYDa6R', frequency: 'once-per-day', tradition: 'primal' }, // Mask of Terror
        ],
        traditionFromFeat: BONE_MAGIC,
    },
};
