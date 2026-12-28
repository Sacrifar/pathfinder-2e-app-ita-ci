import type { LoadedSpell } from '../data/pf2e-loader';
import { getAutoHeightenedSpellData } from './spellHeightening';

/**
 * Damage formula shown (row, detail modal) and rolled for a spell.
 * Cantrips and focus spells heighten automatically to half the character level (rounded up), unless the spell
 * was already heightened to an explicit rank (`heightenedLevel` / `explicitRank`): then its own damage is used.
 */
export function getDisplayedSpellDamage(spell: LoadedSpell, characterLevel: number, explicitRank?: number): string | null | undefined {
    const autoHeightens = explicitRank === undefined && spell.heightenedLevel === undefined
        && (spell.rank === 0 || (spell.traits || []).includes('focus') || (spell.traits || []).includes('cantrip'));
    return autoHeightens ? getAutoHeightenedSpellData(spell, characterLevel || 1).damage : spell.damage;
}
