/**
 * Spells whose effect depends on the number of actions spent (castTime "1 to 3"):
 *  - Force Barrage: one shard (1d4+1 force) per action; Heightened (+2) one extra shard per action
 *  - Heal / Harm: 1d8 per rank; the 2-action version restores 8 more Hit Points, +8 per extra rank
 *  - Heal Animal: same numbers (1 action: touch; 2 actions: 30 ft and +8 per rank), but only 1 or 2 actions and a pure healing spell
 * Hand-written rules data (the text is not in system.damage / system.heightening). Pure.
 */

import type { LoadedSpell } from '../data/pf2e-loader';
import { getHeightenedSpellData, getAutoHeightenRank } from './spellHeightening';

export const ACTION_VARIANT_SPELLS = ['Force Barrage', 'Heal', 'Harm', 'Heal Animal'] as const;

/** Heal Animal: 1 action (touch) or 2 actions (30 ft, +8 Hit Points per rank); no 3-action version. */
const TWO_ACTION_MAX_SPELLS: readonly string[] = ['Heal Animal'];

export function hasActionVariants(spell: Pick<LoadedSpell, 'name'>): boolean {
    return (ACTION_VARIANT_SPELLS as readonly string[]).includes(spell.name);
}

/** Highest number of actions the selector offers for the spell (Heal Animal: 2; the others: 3). */
export function getVariantMaxActions(spell: Pick<LoadedSpell, 'name'>): number {
    return TWO_ACTION_MAX_SPELLS.includes(spell.name) ? 2 : 3;
}

/**
 * Rank the variant is computed at. An explicit rank (heightened slot, item rank) wins; otherwise cantrips and spells with the
 * `focus` trait heighten by themselves to half the level rounded up (Heal Animal at level 5 = rank 3), like the damage roll.
 */
export function getVariantCastRank(
    spell: Pick<LoadedSpell, 'rank' | 'traits' | 'heightenedLevel'>,
    characterLevel: number,
    explicitRank?: number,
): number {
    if (explicitRank) return explicitRank;
    if (spell.heightenedLevel) return spell.heightenedLevel;
    const traits = spell.traits || [];
    if (spell.rank === 0 || traits.includes('focus') || traits.includes('cantrip')) return getAutoHeightenRank(characterLevel || 1);
    return spell.rank;
}

/**
 * The area the version with that many actions has, when the data has none (the area of Heal / Harm lives only in the text): the 3-action version of Heal and Harm is a
 * 30-foot emanation (9 m). `null` for every other case; area rules (Overwhelming Harm) start from here (spellAreaRules.ts).
 */
export function getSpellVariantArea(spell: Pick<LoadedSpell, 'name'>, actions: number | undefined): string | null {
    return actions === 3 && (spell.name === 'Heal' || spell.name === 'Harm') ? '30-foot emanation' : null;
}

export interface SpellVariantResult {
    damage: string | null;
    /** Extra Hit Points restored by the 2-action Heal / Harm (on top of the dice) */
    extraHealing?: number;
    shards?: number;
}

/** Number of Force Barrage shards for the actions spent at a given rank. */
export function forceBarrageShards(actions: number, rank: number): number {
    return Math.max(1, Math.min(3, actions)) * (1 + Math.floor((Math.max(1, rank) - 1) / 2));
}

export function getSpellVariant(spell: LoadedSpell, actions: number, rank: number): SpellVariantResult {
    if (spell.name === 'Force Barrage') {
        const n = forceBarrageShards(actions, rank);
        return { damage: `${n}d4+${n} force`, shards: n };
    }
    if (spell.name === 'Heal' || spell.name === 'Harm' || spell.name === 'Heal Animal') {
        const base = Math.max(1, spell.rank || 1);
        const damage = getHeightenedSpellData({ ...spell, rank: base }, Math.max(rank, base)).damage;
        const result: SpellVariantResult = { damage };
        // The callers pass the heightened copy of the slot (rank = slot rank, baseRank = the spell's own rank): the 2-action
        // bonus counts the ranks above the spell's own rank, so it uses baseRank (the dice above already come from the copy).
        const ownRank = Math.max(1, spell.baseRank ?? spell.rank ?? 1);
        if (actions === 2) {
            const extra = 8 * Math.max(1, rank - ownRank + 1);
            if (spell.name === 'Heal Animal') {
                // Pure healing (no damage branch): the extra Hit Points join the formula ("3d8+24"), there is no separate healing note
                if (damage) result.damage = damage.replace(/^(\d+d\d+)(?:\s*\+\s*(\d+))?/, (_m, dice: string, flat?: string) => `${dice}+${(flat ? parseInt(flat, 10) : 0) + extra}`);
            } else {
                result.extraHealing = extra;
            }
        }
        return result;
    }
    return { damage: spell.damage };
}
