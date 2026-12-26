/**
 * Bard "Faceless Trickster" (Trickster Muse, level 8): Pest Form and Animal Form join the repertoire as occult spells.
 * They are signature spells in addition to the chosen ones and can't be swapped out or retrained, so they are granted
 * (like the muse spell): they appear in the repertoire without using a spell choice, locked, and always signature.
 * Feats above the character's level are ignored (builder invariant: nothing is stored, it is all derived).
 */

import type { ArchetypeSpellcastingEntry, Character } from '../types/character';
import { getClassNameById } from '../data/classMetadata';
import { getMaxSlotRank } from './spellRanks';
import { getDedicationSpellcastingList } from './dedicationSpellcasting';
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

/** The feat may also come from Advanced Muse's Whispers. */
export function hasFacelessTrickster(character: Pick<Character, 'classId' | 'feats' | 'level'> & Partial<Pick<Character, 'variantRules'>>): boolean {
    return getEffectiveFeats(character).some(f =>
        (f.featId === FACELESS_TRICKSTER.slug || f.featId === FACELESS_TRICKSTER.id) && (f.level ?? 0) <= (character.level || 1));
}

/** The class or dedication owning this repertoire, never another caster on the same sheet. */
export function getFacelessTricksterSpells(character: Character, entry?: ArchetypeSpellcastingEntry): { id: string; rank: number }[] {
    if (entry && entry.archetypeSlug !== 'bard') return [];
    if (!hasFacelessTrickster(character)) return [];
    if (getClassNameById(character.classId) === 'Bard') return entry ? [] : grantedSpells();
    if (!entry && character.spellcasting?.archetypeCasting !== 'Bard Archetype') return [];
    const max = getMaxSlotRank({ spellcasting: entry ?? character.spellcasting });
    return grantedSpells().filter(s => s.rank <= max);
}

export function isFacelessTricksterSpell(character: Character, spellId: string, entry?: ArchetypeSpellcastingEntry): boolean {
    return getFacelessTricksterSpells(character, entry).some(s => s.id === spellId);
}

/** Below the dedication, the current entry may be empty or absent. Check the planned slots. */
export function plannedFacelessTricksterGrant(plan: Character, id: string): boolean {
    if (!hasFacelessTrickster(plan)) return false;
    const grant = grantedSpells().find(s => s.id === id);
    return !!grant && getDedicationSpellcastingList(plan).some(e => e.archetypeSlug === 'bard' && e.slots[grant.rank] > 0);
}
