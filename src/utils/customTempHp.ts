/**
 * Temporary HP granted by Custom Pack effects. «You can have temporary Hit Points from only one source at a time» (Player Core p. 410): they
 * never add up, the highest source counts, and each source keeps its own spent HP (`hitPoints.customTempHp.spent`, at the maximum of the last
 * change). Same rule as the other resources (classResources.ts): what is spent stays spent, what is new arrives full, going back finds the
 * earlier situation again, the last change counts, a source that leaves the plan is forgotten.
 *
 * The sheet has one number (`hitPoints.temporary`). A change of it since the last recalculation (`shown`) belongs to the source that was
 * showing, unless it can only come from elsewhere: more than the source grants, claimed by the Rage or an effect, or what is left of such a
 * pool. Taking those HP replaces the ones of the source.
 */
import type { Character, HitPoints } from '../types/character';
import { projectUses } from './classResources';
import { getCustomTempHp } from './customEffects';
import { resourceSourcePlan } from './resourceSourcePlan';

type Record = NonNullable<HitPoints['customTempHp']>;
type Spent = NonNullable<Record['spent']>[number];

/** HP left of a source at the maximum `max`. */
const leftOf = (spent: Spent | undefined, max: number) => spent ? projectUses(spent.current, spent.max, max) : max;

/** The sheet with the temporary HP of the Custom Pack settled for its level and sources. Same object when it has none. */
export function applyCustomTempHp(character: Character, fullPlan?: Character): Character {
    const hp = character.hitPoints;
    const granted = getCustomTempHp(character);
    const { customTempHpGrant: oldMax = 0, customTempHp: record, ...rest } = hp;
    if (!granted.size && !oldMax && !record) return character;

    // Dragon Transformation adds its HP on top of the pool: they stay apart, and leave with the form
    const form = character.battleForm;
    const onTop = form?.tempHpStacked && !character.activeRage?.tempHpLeft ? Math.min(hp.temporary || 0, form.tempHpGranted ?? 0) : 0;
    const pool = (hp.temporary || 0) - onTop;

    const spent = new Map((record?.spent ?? []).map(s => [s.id, s]));
    /** The highest source; on a tie the one with less left, so that a second one as high gives nothing back */
    const best = () => [...granted].map(([id, max]) => ({ id, max, left: leftOf(spent.get(id), max) })).sort((a, b) => b.max - a.max || a.left - b.left)[0];
    // A sheet saved before the record knows only how much was granted
    const source = record ? record.source : oldMax ? best()?.id : undefined;
    let other = source === undefined ? pool : record?.other ?? 0;
    if (source !== undefined && pool !== record?.shown) {
        const wasOther = other > leftOf(spent.get(source), oldMax);
        const claimed = !!character.tempHpFromEffect || !!character.activeRage?.tempHpLeft;
        const fromElsewhere = pool > oldMax || claimed || (wasOther && pool < record!.shown);
        other = fromElsewhere ? pool : 0;
        spent.set(source, { id: source, max: oldMax, current: fromElsewhere ? 0 : pool });
    }

    if (spent.size) {
        const planned = getCustomTempHp(resourceSourcePlan(character, fullPlan ?? character), true);
        for (const [id, s] of spent) if (!planned.has(id) || s.current >= s.max) spent.delete(id);
    }
    const now = best();
    const shown = Math.max(now?.left ?? 0, other);
    const kept = [...spent.values()].sort((a, b) => a.id < b.id ? -1 : 1);
    return {
        ...character,
        hitPoints: {
            ...rest,
            temporary: shown + onTop,
            ...(now ? { customTempHpGrant: now.max } : {}),
            ...(now || kept.length ? { customTempHp: {
                shown,
                ...(now ? { source: now.id } : {}),
                ...(now && other ? { other } : {}),
                ...(kept.length ? { spent: kept } : {}),
            } } : {}),
        },
    };
}

/** A long rest: the temporary HP on the sheet stay, what was remembered of the hidden ones is gone. */
export function restCustomTempHp<T extends Partial<HitPoints>>(hp: T): T {
    const { customTempHp: record, customTempHpGrant: max = 0, ...rest } = hp;
    if (!record) return hp;
    if (record.source === undefined) return rest as unknown as T;
    const { source, shown, other = 0, spent } = record;
    const left = leftOf(spent?.find(s => s.id === source), max);
    return { ...hp, customTempHp: { source, shown, ...(other > left ? { other } : {}), ...(left < max ? { spent: [{ id: source, max, current: left }] } : {}) } };
}
