import type { InnateSpellGrant, InnateSpellSelection, InnateSpellSource, InnateTradition } from './innateSpellSources';

/**
 * Innate spells granted by archetype feats, second batch (E2, audit archetype B9): every feat below was checked by hand against
 * its full Foundry description. Keyed by the Foundry _id of the feat (the comment gives the slug), like innateSpellSourcesArchetype.ts.
 * Spell ids are Foundry spell _ids (the comment gives the name). A fixed `heightenedRank` is only set when the text states a rank;
 * "heightened to half your level" is the default heightening of the sheet.
 * Deliberately NOT registered (documented in the test matrix as table exceptions): Unstable Patronage
 * (another creature casts the spell), Cathartic Focus Spell (focus spell depends
 * on the emotion table, which the data does not carry), Seeker of Truths (granted Domain Initiate: handled by the cleric domain system).
 * Type-only import: no circular dependency; innateSpellSources.ts merges this record.
 */

type Freq = InnateSpellGrant['frequency'];
const ALL_TRADITIONS: InnateTradition[] = ['arcane', 'divine', 'occult', 'primal'];

const g = (spellId: string, frequency: Freq, tradition: InnateTradition, heightenedRank?: number): InnateSpellGrant =>
    ({ spellId, frequency, tradition, ...(heightenedRank ? { heightenedRank } : {}) });

/** "+1 rank at 5th level and every 2 levels thereafter" (Manipulative Charm, Nocturnal Kindred: 1st-rank base, 9th at 19th) */
const ODD_LEVEL_STEPS = [5, 7, 9, 11, 13, 15, 17, 19].map((minLevel, i) => ({ minLevel, rank: i + 2 }));

const src = (id: string, name: string, spells: InnateSpellGrant[], extra: Partial<InnateSpellSource> = {}): [string, InnateSpellSource] =>
    [id, { id, type: 'feat', name, spells, ...extra }];

const pick = (key: string, label: string, frequency: Freq, filter: InnateSpellSelection['filter'], extra: Partial<InnateSpellSelection> = {}): InnateSpellSelection =>
    ({ key, label, frequency, filter, tradition: 'divine', ...extra });

const LORE_SEEKER_SPELLS = ['vTQvfYu2llKQedmY', 'Et8RSCLx8w7uOLvo', 'jwK43yKsHTkJQvQ9']; // Translate, Sound Body, See the Unseen
const CRIMSON_STEPS = [{ minLevel: 14, rank: 5 }, { minLevel: 16, rank: 6 }];

export const ARCHETYPE_INNATE_SPELL_SOURCES_E2: Record<string, InnateSpellSource> = Object.fromEntries([
    // ---- fixed spells
    src('J1MURfqf0kbxrKG9', 'Warding Light', [g('WBmvzNDfpwka3qT4', 'at-will', 'divine')]), // warding-light: Light (Peaceful Rest on death is not tracked)
    src('DpmdmRNMg6LZpNB0', 'Simple Crystal Magic', [g('OhD2Z6rIGGD5ocZA', 'at-will', 'arcane'), g('AUctDF2fqPZN2w4W', 'at-will', 'arcane')]), // simple-crystal-magic: Read Aura, Sigil
    src('XXOc3MxbkEBMgFeT', 'Cross the Threshold', [g('D2nPKbIS67m9199U', 'once-per-day', 'occult')]), // cross-the-threshold: Ethereal Jaunt
    src('D6bncWAOvFYX7hCE', 'Strident Command', [g('aIHY2DArKFweIrpf', 'once-per-10-minutes', 'occult', 1)]), // strident-command: Command, once every 10 minutes
    src('Eo8YhsaxIA2KxxW2', 'The Devil Inside', [g('dR53f0p15EW7D0xC', 'once-per-day', 'divine', 6)]), // the-devil-inside: Devil Form
    src('oWABw81zqCAu5aDu', 'Devil in Disguise', [g('i35dpZFI7jZcRoBo', 'once-per-day', 'divine', 3)]), // devil-in-disguise: Illusory Disguise
    src('oyIswzxeih08b4rA', 'Return to the Pit!', [g('bay4AfSu2iIozNNW', 'once-per-day', 'divine')]), // return-to-the-pit: Banishment
    src('lfw7OFBNN7joVftG', 'Proscribe Devilry', [g('bay4AfSu2iIozNNW', 'once-per-day', 'divine', 5)]), // proscribe-devilry: Banishment (devils only)
    // commandeer-hellmouth: Teleport, or "instead" Interplanar Teleport after 8 hours on the contracts (one daily use for the two)
    src('NKCeu18Y8VoZyfsX', 'Commandeer Hellmouth', [g('69L70wKfGDY66Mk9', 'once-per-day', 'divine', 6), g('5bTt2CvYHPvaR7QQ', 'once-per-day', 'divine', 7)], { sharedUse: true }),
    src('bO5ULM0yxTZVydtn', 'May Death Itself Reconsider', [g('Hnc7eGi7vyZenAIm', 'three-per-day', 'divine', 5)]), // may-death-itself-reconsider: Breath of Life
    src('chmQgMamyaZX90Tc', 'Magical Edification', [g('izcxFQFwf3woCnFs', 'at-will', 'occult'), g('vLzFcIaSXs7YTIqJ', 'at-will', 'occult'), g('AUctDF2fqPZN2w4W', 'at-will', 'occult')]), // magical-edification: Guidance, Message, Sigil
    src('SVfD887ocfUFikVA', 'Starlit Spells', [g('0qaqksrGGDj74HXE', 'once-per-day', 'occult'), g('DyiD239dNS7RIxZE', 'once-per-day', 'occult', 3)]), // starlit-spells: Revealing Light, Holy Light
    src('k0h4jvjxK0fYFvOU', 'Pact of Eldritch Eyes', [g('Ek5XI0aEdZhBgm21', 'once-per-hour', 'occult')]), // pact-of-eldritch-eyes: Scouting Eye
    src('PVx3D9ndoytRAPca', 'Rivethun Adept', [g('YIMampGpij4Y30yE', 'once-per-day', 'divine', 5), g('jQdm301h6e8hIY4U', 'once-per-day', 'divine', 5)]), // rivethun-adept: Speak with Stones, Spiritual Guardian (7th if legendary in Religion: not tracked)
    src('ESSdufyTeO6h4H5W', 'Rivethun Devotion', [g('jwK43yKsHTkJQvQ9', 'once-per-day', 'divine', 2), g('yHujiDQPdtXW797e', 'once-per-day', 'divine', 2)]), // rivethun-devotion: See the Unseen, Spirit Link (3rd/4th at master/legendary Religion: not tracked)
    src('9mpjAbkfQD59RIpn', 'Fit for the Role', [g('i35dpZFI7jZcRoBo', 'once-per-day', 'occult', 7)]), // fit-for-the-role: Illusory Disguise
    src('Bf5rqe6tJyR6GoS3', 'More Real Than Real', [g('6s0UW4bujggma9TC', 'once-per-day', 'occult')]), // more-real-than-real: Fabricated Truth
    src('lCE4VYWM2HRPHocD', 'Desperate Wish', [g('Hnc7eGi7vyZenAIm', 'once-per-day', 'arcane')]), // desperate-wish: Breath of Life (only while in sentinel form)
    src('jyNLPVWczMYA1ZXR', 'Salt Kissed', [g('W69zswpj0Trdy5rj', 'once-per-day', 'divine', 4), g('MZGkMsPBztFN0pUO', 'once-per-day', 'divine', 4)]), // salt-kissed: Air Bubble, Water Breathing
    src('qf25HIPLdGVjui88', 'Call the Worm', [g('4YnON9JHYqtLzccu', 'once-per-day', 'primal', 9)]), // call-the-worm: Summon Animal (purple worm; elite at 20th)
    src('SInV0npOgmsTBJVt', 'Venomous Touch', [g('ayRXv0wQH00TTNZe', 'once-per-day', 'primal')]), // venomous-touch: Purple Worm Sting
    src('kYYB7ziQZjlgQWWu', 'Call Ursine Ally', [{ ...g('4YnON9JHYqtLzccu', 'once-per-hour', 'primal', 3), heightenedRankByLevel: [{ minLevel: 10, rank: 4 }, { minLevel: 12, rank: 5 }, { minLevel: 14, rank: 6 }] }]), // call-ursine-ally: Summon Animal (bears only)
    src('yqIorA6QGWmbKoOz', 'Dominating Gaze', [{ ...g('OsOhx3TGIZ7AhD0P', 'once-per-day', 'divine', 7), heightenedRankByLevel: [{ minLevel: 18, rank: 8 }, { minLevel: 20, rank: 9 }] }]), // dominating-gaze: Dominate
    src('lkLwEfc3ZhLJSkVr', 'Manipulative Charm', [{ ...g('vLA0q0WOK2YPuJs6', 'once-per-day', 'divine', 1), heightenedRankByLevel: ODD_LEVEL_STEPS }]), // manipulative-charm: Charm
    src('8bDwJieEVCjrceM7', 'Nocturnal Kindred', [{ ...g('Aap7nGpC7neTWm78', 'once-per-day', 'divine', 1), heightenedRankByLevel: ODD_LEVEL_STEPS }]), // nocturnal-kindred: Animal Allies
    // Stonebound Magic: each grant unlocks at its own level (6 / 8 / 10 / 12)
    src('1dfr22286eUdl0D4', 'Stonebound Magic', [ // stonebound-magic
        { ...g('zA0jNIBRgLsyTpbm', 'at-will', 'primal'), minLevel: 6 }, // Scatter Scree
        { ...g('vh1RpbWfqdNC4L3P', 'once-per-day', 'primal'), minLevel: 8 }, // One with Stone
        { ...g('McnPlLFvKtQVXNcG', 'once-per-day', 'primal'), minLevel: 10 }, // Shape Stone
        { ...g('kOa055FIrO9Smnya', 'once-per-day', 'primal'), minLevel: 12 }, // Wall of Stone
    ]),

    // ---- tradition picked by the player (the text does not fix it)
    src('7hucfLLgeNeX5Pkw', 'Call Draconic Ally', [g('kghwmH3tQjMIhdH1', 'once-per-day', 'arcane')], { traditionChoice: ALL_TRADITIONS, traditionFromDragonblood: true }), // call-draconic-ally: Summon Dragon (while Channeling Draconic Essence; tradition of the draconic exemplar)
    src('1F4FD5OdDCEyiEvk', 'Deny the Songs of War', [g('fZPCv2VHuM2yPbC8', 'once-per-day', 'divine'), g('gIdDLrbswTV3OBJy', 'once-per-day', 'divine', 4)], { traditionChoice: ALL_TRADITIONS }), // deny-the-songs-of-war: Deafness, Silence (tradition chosen with Nantambu Chime-Ringer Dedication)
    src('dj0aOPPcDOqmptpX', "Storyteller's Mask", [g('qsNeG9KZpODSACMq', 'once-per-day', 'arcane')], { traditionChoice: ['arcane', 'primal'] }), // storytellers-mask: Foresight (arcane with Wizard Dedication, primal with Druid Dedication)
    src('ejGRaQTZYWFSFIW0', "Patron's Glamour", [g('i35dpZFI7jZcRoBo', 'once-per-day', 'arcane')], { traditionChoice: ALL_TRADITIONS }), // patrons-glamour: Illusory Disguise (tradition of the former patron)
    src('byLeVAcRoSWgT5DK', "Patron's Whisper", [g('vLzFcIaSXs7YTIqJ', 'at-will', 'arcane')], { traditionChoice: ALL_TRADITIONS }), // patrons-whisper: Message (tradition of the former patron)
    src('BFgrPAK2v3GSKQ5e', 'Lore Seeker', LORE_SEEKER_SPELLS.map(id => g(id, 'once-per-day', 'arcane')), { traditionChoice: ALL_TRADITIONS }), // lore-seeker: Translate, Sound Body, See the Unseen

    // ---- the player picks the spell
    src('TICDIaGvSqWHncox', "Pirate's Pet", [], { // pirates-pet
        nameIt: 'Animale da Compagnia del Pirata', validateSelections: true,
        spellSelections: [pick('spell', "Spell for your pirate's pet", 'once-per-day', {
            // Player Core p. 214: "companion" includes familiars, "animal companion" does not.
            spellIds: [
                'F1nlmqOIucch3Cmt', // Pet Cache
                'QpybbsRXXeYFgsRh', // Groom Companion
                'KFpBT6FPfSFhxQ27', // Juvenile Companion
                'ddYqkCoMWbuS3lgo', // Familiar's Resurrection
                'aZHjRVBDV9dyo1ro', // Floating Harness
                'OhgfPzB5gymZ0IZM', // Timely Tutor
                'mAmevDmIy5wxxyfm', // Watchdog
                'mMgLHTLHjjGa206q', // Thundering Dominance
                'fTK6ysisGhy3hRvz', // Rapid Adaptation
                'rMOI8JFJ0nT2mrCF', // Phase Familiar
            ],
        }, {
            labelIt: 'Incantesimo per il tuo animale da compagnia del pirata', tradition: 'primal',
            overrides: { rMOI8JFJ0nT2mrCF: { frequency: 'once-per-hour', heightenedRank: 1, removedTraits: ['focus'] } },
        })],
    }),
    // words-of-unraveling: one curse per day among Daydreamer's / Outcast's / Sage's Curse, chosen at each casting.
    // «If you couldn't already cast occult spells, these spells use Intelligence as your spellcasting ability»
    src('JgidFws6bOoGQcti', 'Words of Unraveling', ['dARE6VfJ3Uoq5M53', 'KSAEhNfZyXMO7Z7V', 'APDrC83QljsyHenB']
        .map(spellId => ({ spellId, frequency: 'once-per-day' as const, tradition: 'occult' as const })),
    { sharedUse: true, keyAbilityIfNotCasting: { tradition: 'occult', keyAbility: 'int' } }),
    src('OyOpHPOXC08bffVR', 'Determined Lore Seeker', [], { // determined-lore-seeker: the chosen Lore Seeker spell three times per day
        spellSelection: { frequency: 'three-per-day', tradition: 'arcane', filter: { spellIds: LORE_SEEKER_SPELLS } },
        traditionChoice: ALL_TRADITIONS,
    }),
    src('EsA2F4R3UwUdI8Px', 'Cycle Spell', [], { // cycle-spell: Bless, Infuse Vitality or Heal (only while the spiral glows)
        spellSelection: { frequency: 'once-per-day', tradition: 'divine', filter: { spellIds: ['XSujb7EsSwKl19Uu', '2iQKhCQBijhj5Rf3', 'rfZpqmj0AIIdkVIs'] } },
    }),
    src('qmORiUubF2CVgIva', 'Reclaimant Plea', [], { // reclaimant-plea: 4th-rank, 5th at 14th, 6th at 16th
        spellSelections: [pick('spell1', 'Crimson Oath spell', 'once-per-day', { spellIds: ['b5sGjGlBf58f8jn0', 'ksLCg62cLOojw3gN', 'aqRYNoSvxsVfqglH', 'XXqE1eY3w3z6xJCB', 'SUKaxVZW2TlM8lu0', 'DyiD239dNS7RIxZE'] }, { heightenedRank: 4, heightenedRankByLevel: CRIMSON_STEPS })],
    }),
    src('lIpfj1JeFFS7Zn6D', 'Vigilant Benediction', [], { // vigilant-benediction: any spell of the Any Deity list or of a deity list; 4th-rank, 5th at 14th, 6th at 16th
        spellSelections: [pick('spell1', 'Vigilant spell', 'once-per-day', { spellIds: ['aqRYNoSvxsVfqglH', 'SUKaxVZW2TlM8lu0', 'Fr58LDSrbndgld9n', 'tgIhRUFtgDSELpJE', 'HTou8cG05yuSkesj', 'YWrfKetOqDwVFut7', 'YrzBLPLd3r9m6t1p', '2BV2yYPfVJ5zirZt', 'aAbfKn8maGjJjk2W', 'IarZrgCeaiUqOuRu'] }, { heightenedRank: 4, heightenedRankByLevel: CRIMSON_STEPS })],
    }),
    // Starstone Aspirant: common divine spells of the stated ranks
    src('TUeIJ8TVGxIyd8dr', 'Minor Deific Power', [], { // minor-deific-power
        spellSelections: [
            pick('cantrip', 'Divine cantrip', 'at-will', { traditions: ['divine'], rank: 0, rarity: 'common' }),
            pick('rank1', '1st-rank divine spell', 'once-per-day', { traditions: ['divine'], rank: 1, rarity: 'common' }),
        ],
    }),
    src('SHhuzlK4VkOMlZBh', 'Advanced Deific Power', [], { // advanced-deific-power
        spellSelections: [2, 3].map(r => pick(`rank${r}`, `${r}-rank divine spell`, 'once-per-day', { traditions: ['divine'], rank: r, rarity: 'common' })),
    }),
    src('1bEfezBi7cLzU47m', 'Greater Deific Power', [], { // greater-deific-power
        spellSelections: [4, 5].map(r => pick(`rank${r}`, `${r}-rank divine spell`, 'once-per-day', { traditions: ['divine'], rank: r, rarity: 'common' })),
    }),
    src('ol8PwEDWmkl5zdOy', 'Major Deific Power', [], { // major-deific-power
        spellSelections: [6, 7, 8].map(r => pick(`rank${r}`, `${r}-rank divine spell`, 'once-per-day', { traditions: ['divine'], rank: r, rarity: 'common' })),
    }),
]);
