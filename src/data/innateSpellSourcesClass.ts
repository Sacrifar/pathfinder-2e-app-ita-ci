import type { InnateSpellSource } from './innateSpellSources';

/**
 * Innate spells granted by class feats whose text says "you can cast X as an innate spell" (audit item 7.4, class §7),
 * keyed by the Foundry _id of the feat (the comment gives the slug). Fixed spell, tradition and frequency only.
 * Heightening that depends on the caster's slots is not modelled: those spells are listed at their base rank.
 *  - Grown of Oak: Oaken Resilience at will, "one rank lower than your highest rank" (heightenedRankByLevel, druid slots)
 *  - Plant Shape: Plant Form once per day, "heightened to your highest-rank druid slot" (heightenedRankByLevel: ceil(level / 2),
 *    rank 5 at level 10, 6 at 11, ... 10 at 19); the Untamed Form alternative (adds plant shapes to the wild shape list) is not part of this registry
 *  - Sacral Lord / Sacral Monarch: only "while in your territory" (the territory itself is not tracked)
 * Type-only import: no circular dependency; innateSpellSources.ts merges this record.
 */
export const CLASS_INNATE_SPELL_SOURCES: Record<string, InnateSpellSource> = {
    'FrlhErsjR6fEn6kX': { // minor-magic (rogue): tradition of your choice, two common cantrips at will; Charisma, trained attack/DC (innate stats)
        id: 'FrlhErsjR6fEn6kX',
        type: 'feat',
        name: 'Minor Magic',
        spells: [],
        traditionChoice: ['arcane', 'divine', 'occult', 'primal'],
        spellsFollowTradition: true,
        spellSelections: ['cantrip1', 'cantrip2'].map((key, i) => ({
            key,
            label: `Cantrip ${i + 1}`,
            labelIt: `Trucchetto ${i + 1}`,
            frequency: 'at-will' as const,
            filter: { rank: 0, rarity: 'common' as const },
        })),
    },
    'GmSY4YVyzgAZ4I78': { // grown-of-oak
        id: 'GmSY4YVyzgAZ4I78',
        type: 'feat',
        name: 'Grown of Oak',
        spells: [
            { // Oaken Resilience: one rank below the highest rank of druid spells (ceil(level / 2) - 1)
                spellId: 'YWrfKetOqDwVFut7', frequency: 'at-will', tradition: 'primal', heightenedRank: 2,
                heightenedRankByLevel: [7, 9, 11, 13, 15, 17, 19].map((minLevel, i) => ({ minLevel, rank: 3 + i })),
            },
        ],
    },
    'I9rSWQyueWHQyNxe': { // plant-shape
        id: 'I9rSWQyueWHQyNxe',
        type: 'feat',
        name: 'Plant Shape',
        spells: [
            { // Plant Form: heightened to the highest-rank druid slot (ceil(level / 2)): rank 5 at level 10, then 6 at 11 ... 10 at 19
                spellId: 'zCcfPS4y5SrZzU2x', frequency: 'once-per-day', tradition: 'primal', heightenedRank: 5,
                heightenedRankByLevel: [11, 13, 15, 17, 19].map((minLevel, i) => ({ minLevel, rank: 6 + i })),
            }, // Plant Form
        ],
    },
    'wbS8f7R7KqHkwOzM': { // sacral-lord
        id: 'wbS8f7R7KqHkwOzM',
        type: 'feat',
        name: 'Sacral Lord',
        spells: [
            { spellId: 'gpzpAAAJ1Lza2JVl', frequency: 'at-will', tradition: 'divine' }, // Detect Magic (in your territory)
            { spellId: 'izcxFQFwf3woCnFs', frequency: 'at-will', tradition: 'divine' }, // Guidance
            { spellId: 'AUctDF2fqPZN2w4W', frequency: 'at-will', tradition: 'divine' }, // Sigil
        ],
    },
    'psr9lxsnj9aOiqlK': { // sacral-monarch
        id: 'psr9lxsnj9aOiqlK',
        type: 'feat',
        name: 'Sacral Monarch',
        spells: [
            { spellId: 'bay4AfSu2iIozNNW', frequency: 'once-per-day', tradition: 'divine' }, // Banishment (in your territory)
            { spellId: '8THDHP0UC7SgOYYF', frequency: 'once-per-day', tradition: 'divine' }, // Inevitable Disaster
        ],
    },
};

// Runesmith: "half your level rounded up", tradition chosen by the player (skill rank requirement is not checked)
const runesmithRankByLevel = (from: number) => {
    const out: { minLevel: number; rank: number }[] = [];
    for (let lvl = from + 1; lvl <= 20; lvl++) if (lvl % 2 === 1) out.push({ minLevel: lvl, rank: Math.ceil(lvl / 2) });
    return out;
};
const RUNESMITH_TRADITIONS: ('arcane' | 'divine' | 'occult' | 'primal')[] = ['arcane', 'divine', 'occult', 'primal'];

CLASS_INNATE_SPELL_SOURCES['v2MEJI6jEchstnMN'] = { // writing-on-the-wall: Embed Message 1/day, expert in the related skill
    id: 'v2MEJI6jEchstnMN',
    type: 'feat',
    name: 'Writing On the Wall',
    spells: [
        { spellId: 'eIQ86FOXK34HiNLs', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 2, heightenedRankByLevel: runesmithRankByLevel(4) },
    ],
    traditionChoice: RUNESMITH_TRADITIONS,
};
CLASS_INNATE_SPELL_SOURCES['dyapTyfHVQ4n8kRn'] = { // maze-of-runes: Quandary 1/day, legendary in the related skill
    id: 'dyapTyfHVQ4n8kRn',
    type: 'feat',
    name: 'Maze of Runes',
    spells: [
        { spellId: 'Oj1PJBMQD9vuwCv7', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 8, heightenedRankByLevel: runesmithRankByLevel(16) },
    ],
    traditionChoice: RUNESMITH_TRADITIONS,
};
CLASS_INNATE_SPELL_SOURCES['R5TEEndpNd0kjP96'] = { // backup-runic-enhancement: Sigil at will + Runic Body or Runic Weapon 1/day
    id: 'R5TEEndpNd0kjP96',
    type: 'feat',
    name: 'Backup Runic Enhancement',
    spells: [],
    spellSelections: [
        { key: 'cantrip', label: 'Cantrip', labelIt: 'Trucchetto', frequency: 'at-will', filter: { spellIds: ['AUctDF2fqPZN2w4W'] } }, // Sigil
        {
            key: 'enhancement', label: 'Runic Body or Runic Weapon', labelIt: 'Corpo Runico o Arma Runica', frequency: 'once-per-day',
            heightenedRank: 1, heightenedRankByLevel: runesmithRankByLevel(1),
            filter: { spellIds: ['EE7Q5BHIrfWNCPtT', 'TFitdEOpQC4SzKQQ'] }, // Runic Body, Runic Weapon
        },
    ],
    traditionChoice: RUNESMITH_TRADITIONS,
};
