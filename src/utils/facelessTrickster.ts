/**
 * Bard "Faceless Trickster" (Trickster Muse, level 8): Pest Form and Animal Form join the repertoire as occult spells.
 * They are signature spells in addition to the chosen ones and can't be swapped out or retrained, so they are granted
 * (like the muse spell): they appear in the repertoire without using a spell choice, locked, and always signature.
 * Feats above the character's level are ignored (builder invariant: nothing is stored, it is all derived).
 */

import type { Character } from '../types/character';
import { getEffectiveFeats } from './featSlotUsage';
import { getSpells } from '../data/pf2e-loader';

const FACELESS_TRICKSTER = { slug: 'faceless-trickster', id: '1UjbjLKStciBzeA7' };
const GRANTED_SPELL_NAMES = ['Pest Form', 'Animal Form'] as const;

let cachedSource: unknown = null;
let cachedGranted: { id: string; rank: number }[] = [];

/** The two granted spells with the ids/ranks of the loaded spell data (empty when the data is missing) */
function grantedSpells(): { id: string; rank: number }[] {
    const all = getSpells();
    if (cachedSource !== all) {
        cachedSource = all;
        cachedGranted = GRANTED_SPELL_NAMES.flatMap(name => {
            const spell = all.find(s => s.name === name);
            return spell ? [{ id: spell.id, rank: spell.rank }] : [];
        });
    }
    return cachedGranted;
}

/** The feat is Bard-only (Trickster Muse prerequisite), so the feat alone identifies it; no class lookup keeps this module free of import cycles with spellHeightening */
export function hasFacelessTrickster(character: Pick<Character, 'classId' | 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>): boolean {
    return getEffectiveFeats(character).some(f =>
        (f.featId === FACELESS_TRICKSTER.slug || f.featId === FACELESS_TRICKSTER.id) && (f.level ?? 0) <= (character.level || 1));
}

/** Pest Form and Animal Form (spell ids and base ranks) granted by the feat, [] without it */
export function getFacelessTricksterSpells(character: Pick<Character, 'classId' | 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>): { id: string; rank: number }[] {
    return hasFacelessTrickster(character) ? grantedSpells() : [];
}

export function isFacelessTricksterSpell(character: Pick<Character, 'classId' | 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>, spellId: string): boolean {
    return getFacelessTricksterSpells(character).some(s => s.id === spellId);
}
