import type { InnateSpellSource, InnateTradition } from './innateSpellSources';

/**
 * Innate spells of the Hellknight order benefits (Hellfire Dispatches p. 27-29), granted by utils/hellknightOrderBenefits.ts.
 * The benefit feats carry no traits, so they are not in the archetype registries. Keyed by the Foundry _id of the feat.
 * Devil Allies can summon only devils: summonRules.ts reads it from the source name.
 * Type-only import: no circular dependency; innateSpellSources.ts merges this record.
 */
const ALL_TRADITIONS: InnateTradition[] = ['arcane', 'divine', 'occult', 'primal'];

export const HELLKNIGHT_INNATE_SPELL_SOURCES: Record<string, InnateSpellSource> = {
    jrDCPvkruz8y740Z: { // locate-lawbreakers: Locate
        id: 'jrDCPvkruz8y740Z', type: 'feat', name: 'Locate Lawbreakers', nameIt: 'Individuare i Fuorilegge',
        spells: [{ spellId: 'LQzlKbYjZSMFQawP', frequency: 'once-per-day', tradition: 'arcane' }],
        traditionChoice: ALL_TRADITIONS,
        rankWithFeatChoice: { featIds: ['qhs0mWbaLKsdckZX', 'hellknight-dedication'], value: 'gate', minLevel: 14, rank: 5 },
    },
    w7dOgJvqAqyqSeSQ: { // devil-allies: Summon Fiend, 6th rank, one more at 14th and every 2 levels
        id: 'w7dOgJvqAqyqSeSQ', type: 'feat', name: 'Devil Allies', nameIt: 'Alleati Diavoli',
        spells: [{
            spellId: '29ytKctjg7qSW2ff', frequency: 'once-per-day', tradition: 'arcane', heightenedRank: 6,
            heightenedRankByLevel: [14, 16, 18, 20].map((minLevel, i) => ({ minLevel, rank: i + 7 })),
        }],
        traditionChoice: ALL_TRADITIONS,
    },
    Kz4E8heU12IGcYoi: { // righteous-resistance: Resist Energy, only on yourself
        id: 'Kz4E8heU12IGcYoi', type: 'feat', name: 'Righteous Resistance', nameIt: 'Resistenza Virtuosa',
        spells: [{ spellId: 'Fr58LDSrbndgld9n', frequency: 'twice-per-day', tradition: 'divine' }],
    },
};
