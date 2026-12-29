/**
 * Class Progression Data
 *
 * Armor/weapon proficiency, saving throws, perception, class DC, spellcasting
 * proficiency, hit points and feat progression for every class.
 *
 * Verified against the FoundryVTT pf2e class features bundled in src/data/pf2e
 * (Player Core 1/2, Secrets of Magic, Guns & Gears, Dark Archive, Rage of Elements,
 * Battlecry!, War of Immortals). Each rank below corresponds to a class feature text
 * such as "Your proficiency rank for Fortitude saves increases to master".
 *
 * Progressions are arrays indexed by level - 1 (index 0 = level 1).
 * Values: 0 = untrained, 1 = trained, 2 = expert, 3 = master, 4 = legendary
 */


export type ProficiencyLevel = 0 | 1 | 2 | 3 | 4; // untrained, trained, expert, master, legendary

/** Rank of a weapon group (e.g. firearms) separate from the simple/martial/advanced categories. */
export interface WeaponGroupProgression {
    /** Weapon group slug as found on LoadedWeapon.group (lowercase), e.g. 'firearm', 'bomb'. */
    group: string;
    /** Rank for simple/martial/unarmed weapons of this group */
    nonAdvanced: ProficiencyLevel[];
    /** Rank for advanced weapons of this group */
    advanced: ProficiencyLevel[];
}

export interface ClassProgression {
    armorProficiencies: {
        light: ProficiencyLevel[];
        medium: ProficiencyLevel[];
        heavy: ProficiencyLevel[];
        unarmored: ProficiencyLevel[];
    };
    weaponProficiencies: {
        simple: ProficiencyLevel[];
        martial: ProficiencyLevel[];
        unarmed: ProficiencyLevel[];
        advanced?: ProficiencyLevel[];
    };
    /** Fixed weapon-group proficiencies (firearms/crossbows for Gunslinger, bombs for Alchemist) */
    weaponGroupProficiencies?: WeaponGroupProgression[];
    savingThrows?: {
        fortitude: ProficiencyLevel[];
        reflex: ProficiencyLevel[];
        will: ProficiencyLevel[];
    };
    perception?: ProficiencyLevel[];
    /** Class DC rank by level. Defaults to trained for every level when absent. */
    classDC?: ProficiencyLevel[];
    /** Spell attack / spell DC rank by level for classes with their own spellcasting. */
    spellcasting?: ProficiencyLevel[];
    hitPointsPerLevel?: number;
    featProgression?: {
        classFeats: number[];
        generalFeats: number[];
        skillFeats: number[];
        skillIncreases: number[];
        ancestryFeats: number[];
    };
}

// ---------------------------------------------------------------------------
// Local helpers
// ---------------------------------------------------------------------------

type Step = [level: number, rank: ProficiencyLevel];

/** Build a 20-entry array: `base` at level 1, then each [level, rank] step applies from that level onward. */
function prog(base: ProficiencyLevel, ...steps: Step[]): ProficiencyLevel[] {
    const out = Array<ProficiencyLevel>(20).fill(base);
    for (const [level, rank] of steps) {
        for (let i = Math.max(0, level - 1); i < 20; i++) out[i] = rank;
    }
    return out;
}

const NONE = (): ProficiencyLevel[] => prog(0);

const CLASS_FEATS_FROM_1 = [1, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
const CLASS_FEATS_FROM_2 = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20]; // No class feat at level 1
const GENERAL_FEATS = [3, 7, 11, 15, 19];
const SKILL_FEATS = [2, 4, 6, 8, 10, 12, 14, 16, 18, 20];
const SKILL_INCREASES = [3, 5, 7, 9, 11, 13, 15, 17, 19];
const ANCESTRY_FEATS = [1, 5, 9, 13, 17];

function feats(
    classFeats: number[],
    skillFeats: number[] = SKILL_FEATS,
    skillIncreases: number[] = SKILL_INCREASES
): NonNullable<ClassProgression['featProgression']> {
    return {
        classFeats: [...classFeats],
        generalFeats: [...GENERAL_FEATS],
        skillFeats: [...skillFeats],
        skillIncreases: [...skillIncreases],
        ancestryFeats: [...ANCESTRY_FEATS],
    };
}

/** Full casters (Bard, Druid, Oracle, Psychic, Sorcerer, Witch, Wizard, Animist): expert 7, master 15, legendary 19 */
const FULL_CASTER = (): ProficiencyLevel[] => prog(1, [7, 2], [15, 3], [19, 4]);
/** Magus caster proficiency: expert 9, master 17 */
const MAGUS_CASTER = (): ProficiencyLevel[] => prog(1, [9, 2], [17, 3]);
const SUMMONER_CASTER = (): ProficiencyLevel[] => prog(1, [9, 2], [17, 3]);

/** Skill feats / increases for classes that get them every level */
const EVERY_LEVEL_FROM_2 = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];

/**
 * Fighter Weapon Mastery (level 5) / Weapon Legend (level 13): proficiency rank in ONE chosen weapon group.
 * The group is stored on Character.fighterWeaponGroup / fighterWeaponLegendGroup.
 * (Category-wide ranks - expert at 1, master at 13, legendary at 19 - live in the Fighter progression.)
 */
export const FIGHTER_WEAPON_MASTERY_GROUP: Omit<WeaponGroupProgression, 'group'> = {
    nonAdvanced: prog(0, [5, 3]),
    advanced: prog(0, [5, 2]),
};
export const FIGHTER_WEAPON_LEGEND_GROUP: Omit<WeaponGroupProgression, 'group'> = {
    nonAdvanced: prog(0, [13, 4]),
    advanced: prog(0, [13, 3]),
};

/**
 * Monk Path to Perfection: master in one chosen save at 7, a second at 11, and one of those
 * becomes legendary at 15. Returns the rank bonus for a chosen list of saves.
 */
export function getMonkPathToPerfectionRank(
    level: number,
    save: 'fortitude' | 'reflex' | 'will',
    choices: Array<'fortitude' | 'reflex' | 'will'>
): ProficiencyLevel {
    // choices[0] = first path (L7), choices[1] = second path (L11), choices[2] = third path (L15, legendary)
    const first = choices[0];
    const second = choices[1];
    const third = choices[2] ?? first;
    let rank: ProficiencyLevel = 2;
    if (level >= 7 && save === first) rank = 3;
    if (level >= 11 && save === second) rank = 3;
    if (level >= 15 && save === third) rank = 4;
    return rank;
}
/** Used when the player has not recorded their Path to Perfection choices. */
export const DEFAULT_MONK_PATH_TO_PERFECTION: Array<'fortitude' | 'reflex' | 'will'> = ['will', 'fortitude', 'will'];

/**
 * Class Progressions Map
 * Key: Class ID (Foundry _id from classes.json)
 */
export const classProgressions: Record<string, ClassProgression> = {
    // ALCHEMIST  (HP 8)
    // L7 Weapon Expertise (simple, unarmed, bombs) + Will expert; L9 Perception + class DC expert;
    // L11 Fort master; L13 light/medium/unarmored expert; L15 weapons/bombs master + Reflex master;
    // L17 class DC master; L19 light/medium/unarmored master
    'XwfcJuskrhI9GIjX': {
        armorProficiencies: {
            light: prog(1, [13, 2], [19, 3]),
            medium: prog(1, [13, 2], [19, 3]),
            heavy: NONE(),
            unarmored: prog(1, [13, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [7, 2], [15, 3]),
            martial: NONE(),
            unarmed: prog(1, [7, 2], [15, 3]),
        },
        weaponGroupProficiencies: [
            { group: 'bomb', nonAdvanced: prog(1, [7, 2], [15, 3]), advanced: NONE() },
        ],
        savingThrows: {
            fortitude: prog(2, [11, 3]),
            reflex: prog(2, [15, 3]),
            will: prog(1, [7, 2]),
        },
        perception: prog(1, [9, 2]),
        classDC: prog(1, [9, 2], [17, 3]),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // BARBARIAN  (HP 12)
    // L5 weapons expert; L7 Fort master; L9 Reflex expert; L11 class DC expert; L13 Fort legendary,
    // light/medium/unarmored expert, weapons master; L15 Will master; L17 Perception master;
    // L19 light/medium/unarmored master, class DC master
    'YDRiP7uVvr9WRhOI': {
        armorProficiencies: {
            light: prog(1, [13, 2], [19, 3]),
            medium: prog(1, [13, 2], [19, 3]),
            heavy: NONE(),
            unarmored: prog(1, [13, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(2, [7, 3], [13, 4]),
            reflex: prog(1, [9, 2]),
            will: prog(2, [15, 3]),
        },
        perception: prog(2, [17, 3]),
        classDC: prog(1, [11, 2], [19, 3]),
        hitPointsPerLevel: 12,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // BARD  (HP 8)
    // L3 Reflex expert; L7/15/19 spellcasting; L9 Will master + Fort expert; L11 weapons expert + Perception master;
    // L13 light/unarmored expert; L17 Will legendary
    '3gweRQ5gn7szIWAv': {
        armorProficiencies: {
            light: prog(1, [13, 2]),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: prog(1, [11, 2]),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(1, [9, 2]),
            reflex: prog(1, [3, 2]),
            will: prog(2, [9, 3], [17, 4]),
        },
        perception: prog(2, [11, 3]),
        classDC: prog(1),
        spellcasting: FULL_CASTER(),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_2),
    },

    // CHAMPION  (HP 10)
    // L5 weapons expert; L7 all armor expert; L9 class DC + divine spells expert, Reflex expert, Fort master;
    // L11 Will master, Perception expert; L13 armor master, weapons master; L17 class DC + divine spells master, legendary armor
    'x8iwnpdLbfcoZkHA': {
        armorProficiencies: {
            light: prog(1, [7, 2], [13, 3], [17, 4]),
            medium: prog(1, [7, 2], [13, 3], [17, 4]),
            heavy: prog(1, [7, 2], [13, 3], [17, 4]),
            unarmored: prog(1, [7, 2], [13, 3], [17, 4]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(2, [9, 3]),
            reflex: prog(1, [9, 2]),
            will: prog(2, [11, 3]),
        },
        perception: prog(1, [11, 2]),
        classDC: prog(1, [9, 2], [17, 3]),
        spellcasting: prog(1, [9, 2], [17, 3]),
        hitPointsPerLevel: 10,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // CLERIC  (HP 8) - defaults to the Cloistered Cleric doctrine; see clericDoctrineOverrides for Warpriest.
    // Cloistered: Fort expert L3, spellcasting expert L7 / master L15 / legendary L19, simple+unarmed expert L11.
    // L5 Perception expert; L9 Will master; L11 Reflex expert; L13 Divine Defense (unarmored expert)
    // NOTE: deity favored weapon proficiency is not modelled (needs the deity's weapon).
    'EizrWvUPMS67Pahd': {
        armorProficiencies: {
            light: NONE(),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: NONE(),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(1, [3, 2]),
            reflex: prog(1, [11, 2]),
            will: prog(2, [9, 3]),
        },
        perception: prog(1, [5, 2]),
        classDC: prog(1),
        spellcasting: prog(1, [7, 2], [15, 3], [19, 4]),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_2),
    },

    // DRUID  (HP 8)
    // L3 Fort + Perception expert; L5 Reflex expert; L11 Will master, simple/unarmed expert;
    // L13 light/medium/unarmored expert
    '7s57JDCaiYYCAdFx': {
        armorProficiencies: {
            light: prog(1, [13, 2]),
            medium: prog(1, [13, 2]),
            heavy: NONE(),
            unarmored: prog(1, [13, 2]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: NONE(),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(1, [3, 2]),
            reflex: prog(1, [5, 2]),
            will: prog(2, [11, 3]),
        },
        perception: prog(1, [3, 2]),
        classDC: prog(1),
        spellcasting: FULL_CASTER(),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_2),
    },

    // FIGHTER  (HP 10) - Player Core 2 Remaster
    // L1  expert in simple/martial/unarmed, trained in advanced, all armor trained
    // L3  Bravery: Will expert
    // L5  Fighter Weapon Mastery: master in ONE chosen weapon group (Character.fighterWeaponGroup), expert for its advanced weapons
    // L7  Battlefield Surveyor: Perception master
    // L9  Battle Hardened: Fort master
    // L11 Fighter Expertise: class DC expert; Armor Expertise: all armor expert
    // L13 Weapon Legend: simple/martial/unarmed master (advanced expert); one group legendary
    // L15 Tempered Reflexes: Reflex master
    // L17 Armor Mastery: all armor master
    // L19 Versatile Legend: simple/martial/unarmed legendary (advanced master); class DC master
    '8zn3cD6GSmoo1LW4': {
        armorProficiencies: {
            light: prog(1, [11, 2], [17, 3]),
            medium: prog(1, [11, 2], [17, 3]),
            heavy: prog(1, [11, 2], [17, 3]),
            unarmored: prog(1, [11, 2], [17, 3]),
        },
        weaponProficiencies: {
            simple: prog(2, [13, 3], [19, 4]),
            martial: prog(2, [13, 3], [19, 4]),
            unarmed: prog(2, [13, 3], [19, 4]),
            advanced: prog(1, [13, 2], [19, 3]),
        },
        savingThrows: {
            fortitude: prog(2, [9, 3]),
            reflex: prog(2, [15, 3]),
            will: prog(1, [3, 2]),
        },
        perception: prog(2, [7, 3]),
        classDC: prog(1, [11, 2], [19, 3]),
        hitPointsPerLevel: 10,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // INVESTIGATOR  (HP 8)
    // L5 weapons expert; L7 Perception master; L9 Fort expert + class DC expert; L11 Will master;
    // L13 weapons master, light/unarmored expert, Perception legendary; L15 Reflex master;
    // L17 Will legendary; L19 light/unarmored master, class DC master
    '4wrSCyX6akmyo7Wj': {
        armorProficiencies: {
            light: prog(1, [13, 2], [19, 3]),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(1, [9, 2]),
            reflex: prog(2, [15, 3]),
            will: prog(2, [11, 3], [17, 4]),
        },
        perception: prog(2, [7, 3], [13, 4]),
        classDC: prog(1, [9, 2], [19, 3]),
        hitPointsPerLevel: 8,
        // UNIQUE: skill feats and skill increases at EVERY level from 2
        featProgression: feats(CLASS_FEATS_FROM_1, EVERY_LEVEL_FROM_2, EVERY_LEVEL_FROM_2),
    },

    // KINETICIST  (HP 8)
    // L3 Will expert; L7 Fort master + class DC expert; L9 Perception expert; L11 Reflex master, simple/unarmed expert;
    // L13 light/unarmored expert; L15 class DC master + Fort legendary; L19 light/unarmored master + class DC legendary
    // (martial weapons stay untrained - the old "trained at 5" entry was wrong)
    'RggQN3bX5SEcsffR': {
        armorProficiencies: {
            light: prog(1, [13, 2], [19, 3]),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: NONE(),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(2, [7, 3], [15, 4]),
            reflex: prog(2, [11, 3]),
            will: prog(1, [3, 2]),
        },
        perception: prog(1, [9, 2]),
        classDC: prog(1, [7, 2], [15, 3], [19, 4]),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // MAGUS  (HP 8)
    // L5 weapons expert + Reflex expert; L9 Perception expert, Will master, spellcasting expert;
    // L11 light/medium/unarmored expert; L13 weapons master; L15 Fort master;
    // L17 light/medium/unarmored master, spellcasting master
    'HQBA9Yx2s8ycvz3C': {
        armorProficiencies: {
            light: prog(1, [11, 2], [17, 3]),
            medium: prog(1, [11, 2], [17, 3]),
            heavy: NONE(),
            unarmored: prog(1, [11, 2], [17, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(2, [15, 3]),
            reflex: prog(1, [5, 2]),
            will: prog(2, [9, 3]),
        },
        perception: prog(1, [9, 2]),
        classDC: prog(1),
        spellcasting: MAGUS_CASTER(),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_2),
    },

    // MONK  (HP 10)
    // Unarmored expert at 1; L5 simple/unarmed expert + Perception expert; L7/11 Path to Perfection (chosen saves master),
    // L9 class DC expert; L13 unarmored master, weapons master; L15 Third Path (chosen save legendary);
    // L17 unarmored legendary, class DC master
    // Saves here are the base (expert); the Path to Perfection choices are applied in the recalculator
    // (Character.monkPathToPerfection, see getMonkPathToPerfectionRank).
    'YPxpk9JbMnKjbNLc': {
        armorProficiencies: {
            light: NONE(),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(2, [13, 3], [17, 4]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: NONE(),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(2),
            reflex: prog(2),
            will: prog(2),
        },
        perception: prog(1, [5, 2]),
        classDC: prog(1, [9, 2], [17, 3]),
        spellcasting: prog(1, [9, 2], [17, 3]), // qi / warden focus spells: expert 9, master 17
        hitPointsPerLevel: 10,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // ORACLE  (HP 8)
    // L7 Will master + spellcasting expert; L9 Fort expert; L11 simple/unarmed expert + Perception expert;
    // L13 Reflex expert, light/unarmored expert; L17 Will legendary
    'pWHx4SXcft9O2udP': {
        armorProficiencies: {
            light: prog(1, [13, 2]),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: NONE(),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(1, [9, 2]),
            reflex: prog(1, [13, 2]),
            will: prog(2, [7, 3], [17, 4]),
        },
        perception: prog(1, [11, 2]),
        classDC: prog(1),
        spellcasting: FULL_CASTER(),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_2),
    },

    // RANGER  (HP 10)
    // L3 Will expert; L5 weapons expert; L7 Reflex master + Perception master; L9 class DC expert;
    // L11 light/medium/unarmored expert + Fort master; L13 weapons master; L15 Reflex + Perception legendary;
    // L17 class DC master; L19 light/medium/unarmored master
    'Yix76sfxrIlltSTJ': {
        armorProficiencies: {
            light: prog(1, [11, 2], [19, 3]),
            medium: prog(1, [11, 2], [19, 3]),
            heavy: NONE(),
            unarmored: prog(1, [11, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(2, [11, 3]),
            reflex: prog(2, [7, 3], [15, 4]),
            will: prog(1, [3, 2]),
        },
        perception: prog(2, [7, 3], [15, 4]),
        classDC: prog(1, [9, 2], [17, 3]),
        spellcasting: prog(1, [9, 2], [17, 3]), // qi / warden focus spells: expert 9, master 17
        hitPointsPerLevel: 10,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // ROGUE  (HP 8) - Player Core 1 Remaster
    // L5 Weapon Tricks: simple/martial/unarmed EXPERT (was left at trained)
    // L7 Evasive Reflexes (Reflex master) + Vigilant Senses (Perception master)
    // L9 Fort expert; L11 class DC expert (Will stays expert from L1; the old "Will expert at 11" was redundant)
    // L13 Master Tricks (weapons master), light/unarmored expert, Reflex + Perception legendary
    // L17 Agile Mind: Will master; L19 light/unarmored master, class DC master
    'LO9STvskJemPkiAI': {
        armorProficiencies: {
            light: prog(1, [13, 2], [19, 3]),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(1, [9, 2]),
            reflex: prog(2, [7, 3], [13, 4]),
            will: prog(2, [17, 3]),
        },
        perception: prog(2, [7, 3], [13, 4]),
        classDC: prog(1, [11, 2], [19, 3]),
        hitPointsPerLevel: 8,
        // UNIQUE: skill feats at EVERY level, skill increases at every level from 2
        featProgression: feats(
            CLASS_FEATS_FROM_1,
            [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
            EVERY_LEVEL_FROM_2
        ),
    },

    // SORCERER  (HP 6)
    // L5 Fort expert; L7/15/19 spellcasting; L9 Reflex expert; L11 Perception + simple/unarmed expert;
    // L13 unarmored expert; L17 Will master
    '15Yc1r6s9CEhSTMe': {
        armorProficiencies: {
            light: NONE(),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: NONE(),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(1, [5, 2]),
            reflex: prog(1, [9, 2]),
            will: prog(2, [17, 3]),
        },
        perception: prog(1, [11, 2]),
        classDC: prog(1),
        spellcasting: FULL_CASTER(),
        hitPointsPerLevel: 6,
        featProgression: feats(CLASS_FEATS_FROM_2),
    },

    // SWASHBUCKLER  (HP 10)
    // L3 Fort expert; L5 weapons expert; L7 Reflex master; L9 class DC expert; L11 Perception master (Vigilant Senses);
    // L13 weapons master, light/unarmored expert, Reflex legendary; L17 Will master; L19 class DC master, light/unarmored master
    'uJ5aCzlw34GGdWjp': {
        armorProficiencies: {
            light: prog(1, [13, 2], [19, 3]),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(1, [3, 2]),
            reflex: prog(2, [7, 3], [13, 4]),
            will: prog(2, [17, 3]),
        },
        perception: prog(2, [11, 3]),
        classDC: prog(1, [9, 2], [19, 3]),
        hitPointsPerLevel: 10,
        featProgression: feats(CLASS_FEATS_FROM_1, [2, 3, 4, 6, 7, 8, 10, 12, 14, 15, 16, 18, 20]),
    },

    // WIZARD  (HP 6)
    // L5 Reflex expert; L7/15/19 spellcasting; L9 Fort expert; L11 Perception + simple/unarmed expert;
    // L13 unarmored expert; L17 Will master
    'RwjIZzIxzPpUglnK': {
        armorProficiencies: {
            light: NONE(),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: NONE(),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(1, [9, 2]),
            reflex: prog(1, [5, 2]),
            will: prog(2, [17, 3]),
        },
        perception: prog(1, [11, 2]),
        classDC: prog(1),
        spellcasting: FULL_CASTER(),
        hitPointsPerLevel: 6,
        featProgression: feats(CLASS_FEATS_FROM_2),
    },

    // ANIMIST  (HP 8)
    // L3 Fort expert; L7/15/19 spellcasting; L9 Perception expert; L11 simple/unarmed + light/medium/unarmored + Reflex expert;
    // L13 Will master
    '9KiqZVG9r5g8mC4V': {
        armorProficiencies: {
            light: prog(1, [11, 2]),
            medium: prog(1, [11, 2]),
            heavy: NONE(),
            unarmored: prog(1, [11, 2]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: NONE(),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(1, [3, 2]),
            reflex: prog(1, [11, 2]),
            will: prog(2, [13, 3]),
        },
        perception: prog(1, [9, 2]),
        classDC: prog(1),
        spellcasting: FULL_CASTER(),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_2),
    },

    // NECROMANCER  (HP 8) - Impossible Magic. Keyed by class name; the Foundry id is resolved at runtime
    // (see foundryIdToClassName below). Occult prepared caster, key Int.
    // L3 Will expert (Mental Wards); L5 Reflex expert; L7 Perception expert + spellcasting expert;
    // L11 Fort master (Unnatural Fortitude) + simple/unarmed expert; L13 light/unarmored expert;
    // L15 spellcasting master; L17 Fort legendary (Undying Resilience); L19 spellcasting legendary.
    // Reaper fatal method adds martial (trained, expert 11) and medium armor (trained, expert 13) - see NECROMANCER_REAPER_OVERRIDE.
    'x0vpqoK830wozKMH': { // Necromancer
        armorProficiencies: {
            light: prog(1, [13, 2]),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: NONE(),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(2, [11, 3], [17, 4]),
            reflex: prog(1, [5, 2]),
            will: prog(1, [3, 2]),
        },
        perception: prog(1, [7, 2]),
        classDC: prog(1),
        spellcasting: FULL_CASTER(),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // COMMANDER  (HP 8) - Battlecry!
    // Base: all armor trained, martial trained, Perception expert, Reflex + Will expert
    // L5 weapons expert; L7 class DC expert; L9 Fort expert; L11 Will master + all armor expert;
    // L13 weapons master + Perception master; L15 class DC master + Reflex master; L17 all armor master; L19 class DC legendary
    'Oyee5Ds9uwYLEkD0': {
        armorProficiencies: {
            light: prog(1, [11, 2], [17, 3]),
            medium: prog(1, [11, 2], [17, 3]),
            heavy: prog(1, [11, 2], [17, 3]),
            unarmored: prog(1, [11, 2], [17, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(1, [9, 2]),
            reflex: prog(2, [15, 3]),
            will: prog(2, [11, 3]),
        },
        perception: prog(2, [13, 3]),
        classDC: prog(1, [7, 2], [15, 3], [19, 4]),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // RUNESMITH  (HP 8) - Impossible Magic, key Int
    // Base: light/medium/unarmored trained, simple/martial/unarmed trained, Perception trained,
    // Fort expert + Will expert, Reflex trained, class DC (rune DC) trained.
    // L5 weapons expert; L7 Reflex expert + class DC expert; L11 Fort master; L13 weapons master,
    // Perception expert, light/medium/unarmored expert; L15 class DC master; L19 light/medium/unarmored master + class DC legendary
    '5RK0O6eiijmC7NmA': { // Runesmith (resolved by name elsewhere via getClassIdByName)
        armorProficiencies: {
            light: prog(1, [13, 2], [19, 3]),
            medium: prog(1, [13, 2], [19, 3]),
            heavy: NONE(),
            unarmored: prog(1, [13, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(2, [11, 3]),
            reflex: prog(1, [7, 2]),
            will: prog(2),
        },
        perception: prog(1, [13, 2]),
        classDC: prog(1, [7, 2], [15, 3], [19, 4]),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // GUARDIAN  (HP 12) - Battlecry!
    // L5 medium/heavy armor expert + weapons expert; L7 Perception + Reflex expert; L9 Fort master + class DC expert;
    // L11 medium/heavy master, light/unarmored expert; L13 weapons master; L15 medium/heavy legendary, light/unarmored master;
    // L17 Will master; L19 class DC master
    '1L7geK3aoosye3Xj': {
        armorProficiencies: {
            light: prog(1, [11, 2], [15, 3]),
            medium: prog(1, [5, 2], [11, 3], [15, 4]),
            heavy: prog(1, [5, 2], [11, 3], [15, 4]),
            unarmored: prog(1, [11, 2], [15, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(2, [9, 3]),
            reflex: prog(1, [7, 2]),
            will: prog(2, [17, 3]),
        },
        perception: prog(1, [7, 2]),
        classDC: prog(1, [9, 2], [19, 3]),
        hitPointsPerLevel: 12,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // GUNSLINGER  (HP 8)
    // Simple + martial firearms/crossbows are EXPERT at 1, master at 5, legendary at 13 (weapon group "firearm"/"crossbow");
    // advanced firearms/crossbows trained at 1, expert at 5, master at 13 (Guns & Gears Remaster).
    // L3 Will expert; L5 weapons expert; L7 Perception master; L9 class DC expert; L11 Reflex master;
    // L13 light/medium/unarmored expert, weapons master; L17 class DC master + Fort master; L19 Perception legendary, armor master
    'Z9li154CPNmun29Q': {
        armorProficiencies: {
            light: prog(1, [13, 2], [19, 3]),
            medium: prog(1, [13, 2], [19, 3]),
            heavy: NONE(),
            unarmored: prog(1, [13, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        weaponGroupProficiencies: [
            { group: 'firearm', nonAdvanced: prog(2, [5, 3], [13, 4]), advanced: prog(1, [5, 2], [13, 3]) },
            { group: 'crossbow', nonAdvanced: prog(2, [5, 3], [13, 4]), advanced: prog(1, [5, 2], [13, 3]) },
        ],
        savingThrows: {
            fortitude: prog(2, [17, 3]),
            reflex: prog(2, [11, 3]),
            will: prog(1, [3, 2]),
        },
        perception: prog(2, [7, 3], [19, 4]),
        classDC: prog(1, [9, 2], [17, 3]),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // INVENTOR  (HP 8)
    // L5 weapons expert; L7 Reflex expert; L9 class DC expert; L11 light/medium/unarmored expert + Will master;
    // L13 Perception expert + weapons master; L17 Fort master + class DC master; L19 light/medium/unarmored master
    '30qVs46dVNflgQNx': {
        armorProficiencies: {
            light: prog(1, [11, 2], [19, 3]),
            medium: prog(1, [11, 2], [19, 3]),
            heavy: NONE(),
            unarmored: prog(1, [11, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(2, [17, 3]),
            reflex: prog(1, [7, 2]),
            will: prog(2, [11, 3]),
        },
        perception: prog(1, [13, 2]),
        classDC: prog(1, [9, 2], [17, 3]),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // PSYCHIC  (HP 6)
    // L5 Reflex expert; L7/15/19 spellcasting; L9 Fort expert; L11 Perception + simple/unarmed expert + Will master;
    // L13 unarmored expert; L17 Will legendary
    'Inq4gH3P5PYjSQbD': {
        armorProficiencies: {
            light: NONE(),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: NONE(),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(1, [9, 2]),
            reflex: prog(1, [5, 2]),
            will: prog(2, [11, 3], [17, 4]),
        },
        perception: prog(1, [11, 2]),
        classDC: prog(1),
        spellcasting: FULL_CASTER(),
        hitPointsPerLevel: 6,
        featProgression: feats(CLASS_FEATS_FROM_2),
    },

    // SUMMONER  (HP 10)
    // L3 Perception expert; L9 Reflex expert + spellcasting expert; L11 Fort master + simple/unarmed expert;
    // L13 unarmored expert; L15 Will master; L17 spellcasting master
    'YtOm245r8GFSFYeD': {
        armorProficiencies: {
            light: NONE(),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: NONE(),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(2, [11, 3]),
            reflex: prog(1, [9, 2]),
            will: prog(2, [15, 3]),
        },
        perception: prog(1, [3, 2]),
        classDC: prog(1),
        spellcasting: SUMMONER_CASTER(),
        hitPointsPerLevel: 10,
        featProgression: feats(CLASS_FEATS_FROM_2),
    },

    // THAUMATURGE  (HP 8)
    // L3 Reflex expert; L5 weapons expert; L7 Will master; L9 class DC expert + Perception master (Vigilant Senses);
    // L11 light/medium/unarmored expert; L13 weapons master + Will legendary; L15 Fort master;
    // L17 class DC master; L19 light/medium/unarmored master
    'Y5GsHqzCzJlKka6x': {
        armorProficiencies: {
            light: prog(1, [11, 2], [19, 3]),
            medium: prog(1, [11, 2], [19, 3]),
            heavy: NONE(),
            unarmored: prog(1, [11, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(2, [15, 3]),
            reflex: prog(1, [3, 2]),
            will: prog(2, [7, 3], [13, 4]),
        },
        perception: prog(2, [9, 3]),
        classDC: prog(1, [9, 2], [17, 3]),
        hitPointsPerLevel: 8,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },

    // WITCH  (HP 6)
    // L5 Fort expert; L7/15/19 spellcasting; L9 Reflex expert; L11 Perception + simple/unarmed expert;
    // L13 unarmored expert; L17 Will master
    'bYDXk9HUMKOuym9h': {
        armorProficiencies: {
            light: NONE(),
            medium: NONE(),
            heavy: NONE(),
            unarmored: prog(1, [13, 2]),
        },
        weaponProficiencies: {
            simple: prog(1, [11, 2]),
            martial: NONE(),
            unarmed: prog(1, [11, 2]),
        },
        savingThrows: {
            fortitude: prog(1, [5, 2]),
            reflex: prog(1, [9, 2]),
            will: prog(2, [17, 3]),
        },
        perception: prog(1, [11, 2]),
        classDC: prog(1),
        spellcasting: FULL_CASTER(),
        hitPointsPerLevel: 6,
        featProgression: feats(CLASS_FEATS_FROM_2),
    },

    // EXEMPLAR  (HP 10) - War of Immortals
    // L5 weapons expert; L7 Will master; L9 Perception + Reflex + class DC expert; L13 Will legendary, weapons master,
    // light/medium/unarmored expert; L15 Fort master; L17 class DC master + Perception master; L19 light/medium/unarmored master
    'vZ0jL7pwthV2pm4A': {
        armorProficiencies: {
            light: prog(1, [13, 2], [19, 3]),
            medium: prog(1, [13, 2], [19, 3]),
            heavy: NONE(),
            unarmored: prog(1, [13, 2], [19, 3]),
        },
        weaponProficiencies: {
            simple: prog(1, [5, 2], [13, 3]),
            martial: prog(1, [5, 2], [13, 3]),
            unarmed: prog(1, [5, 2], [13, 3]),
        },
        savingThrows: {
            fortitude: prog(2, [15, 3]),
            reflex: prog(1, [9, 2]),
            will: prog(2, [7, 3], [13, 4]),
        },
        perception: prog(1, [9, 2], [17, 3]),
        classDC: prog(1, [9, 2], [17, 3]),
        hitPointsPerLevel: 10,
        featProgression: feats(CLASS_FEATS_FROM_1),
    },
};

/**
 * Overrides applied on top of a class progression for a class specialization
 * (Character.classSpecializationId). Currently: Cleric doctrines.
 * The default Cleric entry above is the Cloistered Cleric.
 */
export const classSpecializationOverrides: Record<string, Record<string, Partial<ClassProgression>>> = {
    // Inventor
    '30qVs46dVNflgQNx': {
        // Light Mortar Innovation (Munitions Master): class DC expert at 7 / master at 15 (Inventive Expertise / Mastery come earlier)
        'YbYrSnBL5VLGosxO': { classDC: prog(1, [7, 2], [15, 3]) },
    },
    // Cleric
    'EizrWvUPMS67Pahd': {
        // Warpriest: light+medium armor trained (expert at 13 with Divine Defense), Fort expert at 1,
        // martial trained at 3, all weapons expert at 7, spellcasting expert at 11 / master 19.
        'doctrine_warpriest': {
            armorProficiencies: {
                light: prog(1, [13, 2]),
                medium: prog(1, [13, 2]),
                heavy: NONE(),
                unarmored: prog(1, [13, 2]),
            },
            weaponProficiencies: {
                simple: prog(1, [7, 2]),
                martial: prog(0, [3, 1], [7, 2]),
                unarmed: prog(1, [7, 2]),
            },
            savingThrows: {
                fortitude: prog(2, [15, 3]),
                reflex: prog(1, [11, 2]),
                will: prog(2, [9, 3]),
            },
            spellcasting: prog(1, [11, 2], [19, 3]),
        },
        // Battle Creed (Battle Harbinger): the creeds replace the doctrines
        // Initial Creed 1: light+medium trained, martial trained, Fort expert; Divine Defense (13) -> light/medium expert, Final Creed (19) -> master;
        // Lesser Creed 5: all weapons expert, class DC expert; Greater 11: spellcasting expert; Major 13: Fort master; True 15: Will master, class DC master
        // (Will is expert at 1 and never gets Resolute Faith's master at 9); Final 19: light/medium/unarmored master, class DC legendary.
        'doctrine_battle_creed': {
            armorProficiencies: {
                light: prog(1, [13, 2], [19, 3]),
                medium: prog(1, [13, 2], [19, 3]),
                heavy: NONE(),
                unarmored: prog(1, [13, 2], [19, 3]),
            },
            weaponProficiencies: {
                simple: prog(1, [5, 2]),
                martial: prog(1, [5, 2]),
                unarmed: prog(1, [5, 2]),
            },
            savingThrows: {
                fortitude: prog(2, [13, 3]),
                reflex: prog(1, [11, 2]),
                will: prog(2, [15, 3]),
            },
            classDC: prog(1, [5, 2], [15, 3], [19, 4]),
            spellcasting: prog(1, [11, 2]),
        },
    },
    // Rogue
    'LO9STvskJemPkiAI': {
        // Ruffian: armatura media addestrata, esperta con Light Armor Expertise (13), maestra con Light Armor Mastery (19)
        'racket_ruffian': {
            armorProficiencies: {
                light: prog(1, [13, 2], [19, 3]),
                medium: prog(1, [13, 2], [19, 3]),
                heavy: NONE(),
                unarmored: prog(1, [13, 2], [19, 3]),
            },
        },
        // Avenger: stessa progressione del Ruffian (media addestrata, come la leggera dal 13 e dal 19)
        'racket_avenger': {
            armorProficiencies: {
                light: prog(1, [13, 2], [19, 3]),
                medium: prog(1, [13, 2], [19, 3]),
                heavy: NONE(),
                unarmored: prog(1, [13, 2], [19, 3]),
            },
        },
    },
};

/**
 * Mapping of Foundry IDs to class names for lookup
 */
export const foundryIdToClassName: Record<string, string> = {
    'XwfcJuskrhI9GIjX': 'alchemist',
    '9KiqZVG9r5g8mC4V': 'animist',
    'YDRiP7uVvr9WRhOI': 'barbarian',
    '3gweRQ5gn7szIWAv': 'bard',
    'x8iwnpdLbfcoZkHA': 'champion',
    'EizrWvUPMS67Pahd': 'cleric',
    '7s57JDCaiYYCAdFx': 'druid',
    'Oyee5Ds9uwYLEkD0': 'commander',
    'vZ0jL7pwthV2pm4A': 'exemplar',
    '1L7geK3aoosye3Xj': 'guardian',
    'Z9li154CPNmun29Q': 'gunslinger',
    '30qVs46dVNflgQNx': 'inventor',
    '4wrSCyX6akmyo7Wj': 'investigator',
    'RggQN3bX5SEcsffR': 'kineticist',
    'HQBA9Yx2s8ycvz3C': 'magus',
    'YPxpk9JbMnKjbNLc': 'monk',
    'pWHx4SXcft9O2udP': 'oracle',
    'Inq4gH3P5PYjSQbD': 'psychic',
    'Yix76sfxrIlltSTJ': 'ranger',
    'LO9STvskJemPkiAI': 'rogue',
    '15Yc1r6s9CEhSTMe': 'sorcerer',
    'YtOm245r8GFSFYeD': 'summoner',
    'uJ5aCzlw34GGdWjp': 'swashbuckler',
    'Y5GsHqzCzJlKka6x': 'thaumaturge',
    '5RK0O6eiijmC7NmA': 'runesmith',
    'x0vpqoK830wozKMH': 'necromancer',
    'bYDXk9HUMKOuym9h': 'witch',
    '8zn3cD6GSmoo1LW4': 'fighter',
    'RwjIZzIxzPpUglnK': 'wizard',
};

/** Necromancer Reaper fatal method (Foundry _id of the class feature): martial trained (expert 11), medium armor trained (expert 13). */
const NECROMANCER_REAPER_ID = 'u9U4ySRgjX77gwsq';
const NECROMANCER_REAPER_OVERRIDE = (): Partial<ClassProgression> => ({
    armorProficiencies: {
        light: prog(1, [13, 2]),
        medium: prog(1, [13, 2]),
        heavy: NONE(),
        unarmored: prog(1, [13, 2]),
    },
    weaponProficiencies: {
        simple: prog(1, [11, 2]),
        martial: prog(1, [11, 2]),
        unarmed: prog(1, [11, 2]),
    },
});

// Default progression for unknown classes: trained in light armor / unarmored, simple + unarmed
const defaultProgression = (): ClassProgression => ({
    armorProficiencies: {
        light: prog(1),
        medium: NONE(),
        heavy: NONE(),
        unarmored: prog(1),
    },
    weaponProficiencies: {
        simple: prog(1),
        martial: NONE(),
        unarmed: prog(1),
    },
});

/**
 * Get class progression by class ID (Foundry ID) or class name.
 * When `specializationId` matches an entry of classSpecializationOverrides (e.g. a Cleric doctrine)
 * the override is merged on top.
 * Falls back to default progression if class not found.
 */
export function getClassProgression(classId: string, specializationIds?: string | string[]): ClassProgression {
    // A character may hold several specialization ids (e.g. Necromancer fatal method + grim fascination)
    const specList = Array.isArray(specializationIds) ? specializationIds : specializationIds ? [specializationIds] : [];
    let base: ClassProgression | undefined = classProgressions[classId];
    let resolvedId = classId;

    if (!base) {
        const className = foundryIdToClassName[classId];
        if (className && classProgressions[className]) base = classProgressions[className];
    }
    if (!base) {
        const lowerKey = classId.toLowerCase();
        if (classProgressions[lowerKey]) base = classProgressions[lowerKey];
        // Resolve a class name ('fighter') back to its Foundry id for specialization overrides
        const idForName = Object.entries(foundryIdToClassName).find(([, n]) => n === lowerKey)?.[0];
        if (idForName) {
            resolvedId = idForName;
            base = base ?? classProgressions[idForName];
        }
    }
    if (!base) return defaultProgression();

    let override: Partial<ClassProgression> | undefined;
    for (const id of specList) {
        override = classSpecializationOverrides[resolvedId]?.[id] ?? override;
    }
    if (foundryIdToClassName[resolvedId] === 'necromancer' && specList.includes(NECROMANCER_REAPER_ID)) {
        override = NECROMANCER_REAPER_OVERRIDE();
    }
    return override ? { ...base, ...override } : base;
}

const levelIndex = (level: number) => Math.max(0, Math.min(19, Math.floor(level) - 1));

/**
 * Get armor proficiency at a specific level for a class
 */
export function getArmorProficiencyAtLevel(
    classId: string,
    category: 'light' | 'medium' | 'heavy' | 'unarmored',
    level: number,
    specializationId?: string
): ProficiencyLevel {
    return getClassProgression(classId, specializationId).armorProficiencies[category][levelIndex(level)];
}

/**
 * Get weapon proficiency at a specific level for a class
 */
export function getWeaponProficiencyAtLevel(
    classId: string,
    category: 'simple' | 'martial' | 'unarmed' | 'advanced',
    level: number,
    specializationId?: string
): ProficiencyLevel {
    // advanced is optional - return 0 (untrained) if not defined
    return getClassProgression(classId, specializationId).weaponProficiencies[category]?.[levelIndex(level)] ?? 0;
}

/**
 * Convert proficiency level number to proficiency name
 */
export function proficiencyLevelToName(level: ProficiencyLevel): 'untrained' | 'trained' | 'expert' | 'master' | 'legendary' {
    const names: ('untrained' | 'trained' | 'expert' | 'master' | 'legendary')[] =
        ['untrained', 'trained', 'expert', 'master', 'legendary'];
    return names[level];
}

/**
 * Get saving throw proficiency at a specific level for a class
 */
export function getSavingThrowAtLevel(
    classId: string,
    save: 'fortitude' | 'reflex' | 'will',
    level: number,
    specializationId?: string
): ProficiencyLevel {
    return getClassProgression(classId, specializationId).savingThrows?.[save]?.[levelIndex(level)] ?? 1; // Default to trained
}

/**
 * Get perception proficiency at a specific level for a class
 */
export function getPerceptionAtLevel(classId: string, level: number, specializationId?: string): ProficiencyLevel {
    return getClassProgression(classId, specializationId).perception?.[levelIndex(level)] ?? 1; // Default to trained
}

/**
 * Get the class DC proficiency rank at a specific level (trained when the class has no class DC progression).
 */
export function getClassDCAtLevel(classId: string, level: number, specializationId?: string): ProficiencyLevel {
    return getClassProgression(classId, specializationId).classDC?.[levelIndex(level)] ?? 1;
}

/**
 * Get the spell attack / spell DC proficiency rank at a specific level.
 * Returns undefined for classes without their own spellcasting progression.
 */
export function getSpellcastingProficiencyAtLevel(
    classId: string,
    level: number,
    specializationId?: string
): ProficiencyLevel | undefined {
    return getClassProgression(classId, specializationId).spellcasting?.[levelIndex(level)];
}

/**
 * Get hit points per level for a class
 */
export function getHitPointsPerLevel(classId: string): number {
    return getClassProgression(classId).hitPointsPerLevel ?? 8; // Default to 8 HP
}

/**
 * Check if a class gains a feat type at a specific level
 */
export function hasFeatAtLevel(
    classId: string,
    featType: 'classFeats' | 'generalFeats' | 'skillFeats' | 'skillIncreases' | 'ancestryFeats',
    level: number
): boolean {
    const levels = getClassProgression(classId).featProgression?.[featType];
    return levels ? levels.includes(level) : false;
}

/**
 * Get all feat levels for a specific feat type
 */
export function getFeatLevels(
    classId: string,
    featType: 'classFeats' | 'generalFeats' | 'skillFeats' | 'skillIncreases' | 'ancestryFeats'
): number[] {
    return getClassProgression(classId).featProgression?.[featType] ?? [];
}
