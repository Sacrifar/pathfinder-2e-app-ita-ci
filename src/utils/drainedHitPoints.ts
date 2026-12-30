/**
 * Current HP after a recalculation: what Drained takes, and the HP a lower level hides.
 *
 * Drained (Player Core p. 443): «You also lose a number of Hit Points equal to your level (minimum 1) times the drained value, and
 * your maximum Hit Points are reduced by the same amount»; when the value goes down the maximum rises, «but you don't immediately
 * recover the lost Hit Points». The loss is paid once, when the value goes up: `drainedValue` is the value already paid.
 *
 * Changing level is an edit of the build, not play: it never heals and never hurts, and going back gives back the same HP. The HP
 * the lower maximum hides wait in `dormantCurrent` and come back with the maximum, unless the HP were changed meanwhile. Drained that
 * changes at the lower level counts for the HP of that level (`dormantLower`): the hidden ones are not touched.
 */
import type { HitPoints } from '../types';

type Hidden = Pick<HitPoints, 'dormantCurrent' | 'dormantShown' | 'dormantLower' | 'dormantDrained' | 'dormantFull'>;
type HitPointState = Pick<HitPoints, 'current' | 'max' | 'drainedValue'> & Hidden;

interface HitPointFacts {
    /** Maximum HP without Drained: nothing that depends on the condition belongs here, or taking it would look like an edit of the build */
    baseMax: number;
    level: number;
    /** The value in force now */
    drained: number;
    /** HP Drained takes in all at a value, when a feat lowers them (Sanguine Tenacity: as if the value were 1 lower); level x value without it */
    lostAt?: (value: number) => number;
}

export function settleHitPoints(prev: HitPointState | undefined, { baseMax, level, drained, lostAt = value => Math.max(1, level) * value }: HitPointFacts): HitPointState {
    const maxWith = (value: number) => Math.max(1, baseMax - lostAt(value));
    const max = maxWith(drained);
    const settled = (current: number, hidden: Hidden = {}): HitPointState => ({
        current,
        max,
        drainedValue: drained || undefined,
        dormantCurrent: hidden.dormantCurrent,
        dormantShown: hidden.dormantShown,
        dormantLower: hidden.dormantLower?.length ? hidden.dormantLower : undefined,
        dormantDrained: hidden.dormantDrained || undefined,
        dormantFull: hidden.dormantFull || undefined,
    });
    // Never calculated yet: full
    if (!prev?.max) return settled(max);

    // A sheet saved before `drainedValue` existed: its maximum already carries the reduction, so its HP were settled then
    const paid = prev.drainedValue ?? (drained > 0 && prev.max <= max ? drained : 0);
    const before = prev.current ?? prev.max;
    const hidden = prev.dormantCurrent;
    const hiddenPaid = prev.dormantDrained ?? 0;
    const isHidden = hidden !== undefined && before === (prev.dormantShown ?? (prev.dormantFull ? prev.max : Math.min(hidden, prev.max)));
    const wasFull = isHidden ? !!prev.dormantFull : before >= prev.max;
    /** The hidden HP, as long as something still hides them */
    const keep = (current: number, hp: number, value: number, lower: Hidden['dormantLower'] = []): HitPointState => settled(current, hp >= max || lower.length
        ? { dormantCurrent: hp, dormantShown: current === Math.min(hp, max) ? undefined : current, dormantLower: lower, dormantDrained: value }
        : undefined);

    // At the minimum maximum Drained can leave a formerly full sheet at zero.
    // Keep its reserve, but never fill the sheet just because the build changed.
    if (isHidden && wasFull && before === 0 && drained === paid) return settled(0, prev);

    // Two builds can have the same reduced maximum but fall on different sides
    // of a dormantLower threshold. Resolve that threshold on every such visit.
    if (maxWith(paid) !== prev.max || (isHidden && prev.dormantLower?.length && drained === paid)) {
        if (wasFull) {
            // Full follows the maximum. While drained the number is remembered: with the condition gone the sheet is no longer full
            const [hp, value] = isHidden ? [hidden, hiddenPaid] : [before, paid];
            return settled(max, value > 0 && maxWith(value) < hp ? { dormantCurrent: hp, dormantDrained: value, dormantFull: true } : undefined);
        }
        if (!isHidden) return keep(Math.max(0, Math.min(before, max)), before, paid);
        const here = prev.dormantLower?.find(entry => baseMax <= entry.upTo)?.hp ?? hidden;
        return keep(Math.min(here, max), hidden, hiddenPaid, prev.dormantLower);
    }

    // Same build: only Drained changed, or nothing
    if (drained === paid) return settled(Math.max(0, Math.min(before, max)), isHidden ? prev : undefined);
    const rises = drained > paid; // with a feat the first point can cost nothing: it is paid all the same
    const loss = rises ? Math.max(0, lostAt(drained) - lostAt(paid)) : 0;
    const current = Math.max(0, Math.min(before, prev.max) - loss);
    if (!isHidden) return settled(current);
    // At the minimum maximum (1), the actual loss can still leave zero HP.
    // Remember the displayed value so a second calculation doesn't mistake it for damage.
    if (wasFull && rises) return settled(current, {
        dormantCurrent: hidden, dormantDrained: hiddenPaid, dormantFull: true,
        dormantShown: current === max ? undefined : current,
    });

    const above = prev.dormantLower?.filter(entry => entry.upTo > baseMax) ?? [];
    const keepHere = (now: number, hp: number, value: number) => keep(now, hp, value, now === Math.min(hp, max) ? above : [{ upTo: baseMax, hp: now }, ...above]);
    // Not above this level's own maximum: they are the HP the character has here, and they pay
    const reachable = !wasFull && hidden <= baseMax && !prev.dormantLower?.some(entry => baseMax <= entry.upTo);
    if (rises) return reachable ? keepHere(current, Math.max(0, hidden - loss), hiddenPaid + drained - paid) : keepHere(current, hidden, hiddenPaid);
    // Drained taken while they were hidden never cost them anything: as far as only that part held them down, they come back
    const back = reachable ? Math.min(hidden, maxWith(Math.max(drained, hiddenPaid))) : 0;
    return keepHere(Math.max(current, back), hidden, Math.min(hiddenPaid, drained));
}
