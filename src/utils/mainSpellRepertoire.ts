import type { Character } from '../types';
import type { LoadedSpell } from '../data/pf2e-loader';
import { getFixedRankSpell, getSpontaneousHeightenedSpells, spontaneousSpellRanks } from './spellHeightening';
import { groupSpellsByRank, type SpellResolver } from './spellListData';

/** Panel and print share the same learned rows. A placed spell replaces its base row, unlike an additional version. */
export function mainSpellRepertoire(view: Character, ids: string[], resolve: SpellResolver) {
    const entries = spontaneousSpellRanks(view, resolve, ids.map(resolve).filter((s): s is LoadedSpell => !!s));
    const byRank = groupSpellsByRank(ids, id => {
        const spell = resolve(id);
        if (!spell || spell.rank === 0 || view.spellcasting?.spellcastingType !== 'spontaneous') return spell;
        const rank = entries.get(spell.id)?.placed;
        return rank === undefined ? undefined : rank > spell.rank ? getFixedRankSpell(spell, rank) : spell;
    });
    // Heighten from the original spell, never from a copy whose damage was already heightened.
    const extraAtRank = (rank: number) => getSpontaneousHeightenedSpells(view, entries, rank);
    const placesAt = (rank: number) => [...entries.values()].filter(e => e.learned.has(rank)).length;
    return { byRank, extraAtRank, placesAt, entries };
}
