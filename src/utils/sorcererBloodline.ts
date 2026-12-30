/**
 * Lignaggi dello Stregone (Remaster).
 * La scelta e' salvata in classSpecializationId come 'bloodline_<slug>'. Tradizione, abilita',
 * Doni e incantesimi di focalizzazione vengono dal testo Foundry (sorcererBloodlineSpells.ts, bloodlineSkills.ts,
 * SORCERER_BLOODLINE_TRADITIONS): qui solo il riconoscimento del lignaggio scelto.
 * (La vecchia tabella con lignaggi/abilita' non ufficiali - apocryphal, aquatic, celestial, nightmare... -
 * conteneva dati inventati ed e' stata rimossa.)
 */

import { Character } from '@/types/character';

export const SORCERER_BLOODLINE_SLUGS = [
    'aberrant', 'aesir', 'angelic', 'demonic', 'diabolic', 'draconic', 'elemental', 'fey', 'genie',
    'hag', 'harrow', 'imperial', 'nymph', 'phoenix', 'psychopomp', 'shadow', 'undead', 'wyrmblessed',
] as const;

export type SorcererBloodline = (typeof SORCERER_BLOODLINE_SLUGS)[number];

/** Lignaggio scelto dal personaggio (da classSpecializationId 'bloodline_<slug>'), o null. */
export function getSorcererBloodline(character: Character): SorcererBloodline | null {
    const specializationId = character.classSpecializationId;
    if (!specializationId) return null;
    const ids = Array.isArray(specializationId) ? specializationId : [specializationId];
    for (const id of ids) {
        const m = typeof id === 'string' ? id.toLowerCase().match(/^bloodline[_-](.+)$/) : null;
        const slug = m?.[1] as SorcererBloodline | undefined;
        if (slug && (SORCERER_BLOODLINE_SLUGS as readonly string[]).includes(slug)) return slug;
    }
    return null;
}
