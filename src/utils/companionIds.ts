/** Talenti e tipi del compagno di classe: modulo senza importazioni di calcolo, letto anche dalla migrazione dentro `types/character` */
import type { Character } from '../types/character';

export type CompanionSource = 'ranger' | 'druid' | 'commander' | 'champion';

export const COMPANION_SOURCES: readonly CompanionSource[] = ['ranger', 'druid', 'commander', 'champion'];

/** Campo del personaggio che salva il compagno di ogni classe: l'unica fonte dei suoi dati */
export const COMPANION_FIELDS = {
    ranger: 'rangerCompanion',
    druid: 'druidCompanion',
    commander: 'commanderCompanion',
    champion: 'championCompanion',
} as const satisfies Record<CompanionSource, keyof Character>;

/** Foundry `_id`s of the companion feats (slugs are matched too, see featIdMatch) */
export const COMPANION_FEAT_IDS: Record<CompanionSource, { companion: string; mature: string; incredible: string; specialized: string }> = {
    ranger: {
        companion: '1JnERVwnPtX620f2',    // animal-companion-ranger, level 1
        mature: 'tpkJXDpSuGznfzGJ',       // mature-animal-companion-ranger, level 6
        incredible: 'U52NMdeSNbjSSRHE',   // incredible-companion-ranger, level 10
        specialized: 'Fai5VMyrtOrYC5JL',  // specialized-companion-ranger, level 16
    },
    druid: {
        companion: 'f2Pl5dWEL9ZvEyI1',    // animal-companion, level 1
        mature: 'yozSCfdLFHVBbTxj',       // mature-animal-companion-druid, level 4
        incredible: 'qgW8uHJXJGl3DKBS',   // incredible-companion-druid, level 8
        specialized: '3r5rg0BCqSh5RBNS',  // specialized-companion-druid, level 14
    },
    commander: {
        companion: 'cxWEBBu8oyKTrqbi',    // commanders-companion, level 1 (young)
        mature: 'x2a3Qb5pWj6Bgu6a',       // battle-tested-companion, level 6
        incredible: 'ollJpDIYG2z8oSm1',   // battle-hardened-companion, level 10
        specialized: 'hH2utNrlunNjpkKF',  // peerless-mascot-companion, level 16 (usual specialization or peerless mascot)
    },
    champion: {
        companion: '9umJBQEcV1Fax4bd',    // faithful-steed, level 1 (young mount)
        mature: 'axvGLVoAvuD9jU78',       // loyal-warhorse, level 6
        incredible: '07jxXvRZ8nD3JLF4',   // imposing-destrier, level 10
        specialized: 'uixN9wbfe0veOHRn',  // auspicious-mount, level 16 (usual specialization or auspice)
    },
};

/** Companion types of the old invented lists, mapped to the closest Player Core type */
const LEGACY_TYPE_IDS: Record<string, string> = {
    dog: 'wolf',
    reptile: 'crocodile',
    deer: 'horse',  // no deer in Player Core: the horse is the closest mount
    bear_skeletal: 'bear',
    bear_venom: 'bear',
};

/** Player Core type id for a stored companion type id (old ids still load) */
export function normalizeCompanionTypeId(id: string): string {
    return LEGACY_TYPE_IDS[id] ?? id;
}
