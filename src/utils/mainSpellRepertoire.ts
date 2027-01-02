import type { Character } from '../types';
import type { LoadedSpell } from '../data/pf2e-loader';
import { getFixedRankSpell, getSpontaneousHeightenedSpells, repertoireSpellRanks } from './spellHeightening';
import { groupSpellsByRank, type SpellResolver } from './spellListData';
import { isPreparedCaster } from './preparedSlots';
import { bloodragerCasting, spelldrinkerLoan } from './spelldrinker';

/** Panel and print share the same learned rows. A placed spell replaces its base row, unlike an additional version. */
export function mainSpellRepertoire(view: Character, ids: string[], resolve: SpellResolver) {
    const entries = repertoireSpellRanks(view, resolve, ids.map(resolve).filter((s): s is LoadedSpell => !!s));
    const byRank = groupSpellsByRank(ids, id => {
        const spell = resolve(id);
        if (!spell || spell.rank === 0 || isPreparedCaster(view)) return spell;
        const rank = entries.get(spell.id)?.placed;
        return rank === undefined ? undefined : rank > spell.rank ? getFixedRankSpell(spell, rank) : spell;
    });
    // Heighten from the original spell, never from a copy whose damage was already heightened.
    const loan = bloodragerCasting(view) === view.spellcasting ? spelldrinkerLoan(view) : undefined;
    const extraAtRank = (rank: number) => {
        const extra = getSpontaneousHeightenedSpells(view, entries, rank);
        if (loan?.rank === rank && (loan.spell.spelldrinker?.breath ||
            (!byRank[rank]?.some(s => s.id === loan.spell.id) && !extra.some(s => s.id === loan.spell.id)))) {
            extra.push(getFixedRankSpell(loan.spell, rank));
        }
        return extra;
    };
    const placesAt = (rank: number) => [...entries.values()].filter(e => e.learned.has(rank)).length;
    return { byRank, extraAtRank, placesAt, entries };
}
