import { restCustomTempHp } from './customTempHp';
import { getAbilityModifier } from './pf2e-math';
import type { Buff } from '../types/character';

/** Remaster Long Rest: regain Con modifier x level HP (minimum 1 x level). */
export function calculateLongRestHealing(conScore: number, level: number): number {
    const lvl = Math.max(1, level || 1);
    return Math.max(1, getAbilityModifier(conScore)) * lvl;
}

/** HP after a long rest, capped at max. Temporary HP is handled by the caller. */
export function applyLongRestHP(current: number, max: number, conScore: number, level: number, healingMultiplier = 1, healingAddend = 0): number {
    // `healingAddend` (Hillock Halfling: «add your level to the Hit Points regained», ActiveEffectLike `hp.recoveryAddend`) comes after the multiplier
    return Math.min(max, Math.max(0, current) + calculateLongRestHealing(conScore, level) * Math.max(1, healingMultiplier) + Math.max(0, healingAddend));
}

/** Hit points after a long rest. Temporary HP are kept (they last for their own duration). */
export function applyLongRestToHitPoints<T extends { current: number; max: number; temporary?: number; dormantCurrent?: number }>(hp: T, conScore: number, level: number, healingMultiplier = 1, healingAddend = 0) {
    // The HP parked while the level was lower (dormantCurrent) are old damage: a rest heals from the current HP, so they are dropped.
    // So is the damage remembered for hidden Custom Pack temporary HP
    const { dormantCurrent: _parked, ...rest } = restCustomTempHp(hp);
    return {
        ...rest,
        current: applyLongRestHP(hp.current, hp.max, conScore, level, healingMultiplier, healingAddend),
        max: hp.max,
        temporary: hp.temporary ?? 0,
    };
}

/** Buffs with a duration (or lasting until daily preparations) are temporary effects and expire; permanent ones stay. */
export function expireTemporaryBuffs<T extends Pick<Buff, 'duration' | 'expiry'>>(buffs: T[] | undefined): T[] {
    return (buffs || []).filter(b => (b.duration === undefined || b.duration === null) && b.expiry !== 'daily');
}
