/**
 * Builder invariant: going down a level must not hand back spent slots (user decision 2026-11-13).
 * When a rank disappears or its maximum drops below the slots spent, the spent count is parked in `dormantSlotsUsed`
 * and restored (capped at the new maximum) when the rank comes back. Same idea as `focusPool.dormantCurrent`.
 */
import type { Character } from '../types';

type SlotMap = { [rank: number]: { max: number; used: number } };
type DormantMap = { [rank: number]: number };

/**
 * `prev`: slots and parked uses before the rebuild; `next`: the rebuilt slots (used already capped at max by the rebuild).
 * A parked value is only trusted while the slots still look like its cap (`used === min(parked, max)`): if the player
 * changed them meanwhile (a rest, a restored slot) the parked value is stale and dropped.
 */
export function parkSlotUses(prev: SlotMap | undefined, prevDormant: DormantMap | undefined, next: SlotMap, prepared?: Spellcasting['preparedSlots']): { spellSlots: SlotMap; dormant: DormantMap } {
    const spellSlots: SlotMap = { ...next };
    const dormant: DormantMap = {};
    const ranks = new Set([...Object.keys(prev ?? {}), ...Object.keys(prevDormant ?? {})].map(Number));
    for (const rank of ranks) {
        const prevMax = prev?.[rank]?.max ?? 0;
        const slot = spellSlots[rank];
        // A hidden spent preparation keeps its index, even if a visible slot was restored meanwhile.
        const rows = prepared?.[rank];
        const max = slot?.max ?? 0;
        if (rank > 0 && rows?.some((s, i) => i >= Math.min(prevMax, max) && s?.expended)) {
            const used = rows.slice(0, max).filter(s => s?.expended).length;
            if (slot) spellSlots[rank] = { ...slot, used };
            const total = rows.filter(s => s?.expended).length;
            if (total > used) dormant[rank] = total;
            continue;
        }
        const prevUsed = prev?.[rank]?.used ?? 0;
        const parked = prevDormant?.[rank];
        const parkedTrusted = parked !== undefined && (prevMax <= 0 || prevUsed === Math.min(parked, prevMax));
        // Only a trusted parked count can exceed the old maximum (malformed imports may have used > max).
        const carried = parkedTrusted ? parked : Math.min(prevUsed, prevMax);
        if (carried <= 0) continue;
        if (slot && slot.max > 0) {
            spellSlots[rank] = { ...slot, used: Math.min(carried, slot.max) };
            if (carried > slot.max) dormant[rank] = carried;
        } else {
            dormant[rank] = carried;
        }
    }
    return { spellSlots, dormant };
}

type WithSlots = { spellSlots: SlotMap; dormantSlotsUsed?: DormantMap; preparedSlots?: Spellcasting['preparedSlots'] };

/** Same as `parkSlotUses` for a whole block / entry: returns the entry with `spellSlots` and `dormantSlotsUsed` updated. */
export function parkEntrySlotUses<T extends WithSlots>(prev: WithSlots | undefined, next: T): T {
    const { spellSlots, dormant } = parkSlotUses(prev?.spellSlots, prev?.dormantSlotsUsed ?? next.dormantSlotsUsed, next.spellSlots, next.preparedSlots);
    const { dormantSlotsUsed: _drop, ...rest } = next;
    return (Object.keys(dormant).length > 0 ? { ...rest, spellSlots, dormantSlotsUsed: dormant } : { ...rest, spellSlots }) as T;
}

type RestrictedList = NonNullable<Character['spellcasting']>['restrictedSlots'];
type DormantByKey = { [source: string]: number };

const RANK_KEYED_SOURCES = ['spell-mastery'];

/**
 * Same rule as `parkSlotUses` for restricted slots (Divine Font, evolutions...), keyed by `source`: `prev`/`prevDormant` are the
 * state before the rebuild, `next` the rebuilt list (used already capped at max by the builder). Returns the list and the parking.
 */
export function parkRestrictedUses(prev: RestrictedList, prevDormant: DormantByKey | undefined, next: RestrictedList): { restrictedSlots: RestrictedList; dormant: DormantByKey } {
    const dormant: DormantByKey = {};
    const restrictedSlots = next ? [...next] : undefined;
    // A source with several ranks at once (Conscious Spell Specialization: one slot per rank) is keyed `source:rank`; a source
    // with a single entry keeps the plain `source` key (its rank moves with the level, and old saves use the plain key).
    // Sources whose single entry changes spell (and so rank) when the player re-picks (Spell Mastery) are always keyed by rank: the new
    // slot is another slot, it must not inherit the spent flag of the previous one.
    const multi = new Set<string>(RANK_KEYED_SOURCES);
    for (const list of [prev, next]) {
        const seen = new Set<string>();
        for (const s of list ?? []) {
            if (seen.has(s.source)) multi.add(s.source);
            seen.add(s.source);
        }
    }
    for (const key of Object.keys(prevDormant ?? {})) if (key.includes(':')) multi.add(key.slice(0, key.indexOf(':')));
    const keyOf = (s: { source: string; rank: number }) => (multi.has(s.source) ? `${s.source}:${s.rank}` : s.source);
    // legacy plain key of a multi-rank source (saved before the fix): it belonged to the first entry of that source
    const indexIn = (list: RestrictedList, key: string) => {
        let i = list?.findIndex(s => keyOf(s) === key) ?? -1;
        if (i < 0 && multi.has(key)) i = list?.findIndex(s => s.source === key) ?? -1;
        return i;
    };
    const keys = new Set<string>([...(prev ?? []).map(keyOf), ...Object.keys(prevDormant ?? {})]);
    for (const key of keys) {
        const beforeIndex = indexIn(prev, key);
        const before = beforeIndex >= 0 ? prev![beforeIndex] : undefined;
        const parked = prevDormant?.[key];
        const parkedTrusted = parked !== undefined && (!before || before.max <= 0 || before.used === Math.min(parked, before.max));
        const carried = parkedTrusted ? parked : before && before.used > 0 ? before.used : undefined;
        if (carried === undefined || carried <= 0) continue;
        const index = indexIn(restrictedSlots, key);
        // the dormant key is the slot's own key (a legacy plain key is migrated to `source:rank` here)
        const outKey = index >= 0 ? keyOf(restrictedSlots![index]) : key;
        if (restrictedSlots && index >= 0 && restrictedSlots[index].max > 0) {
            const slot = restrictedSlots[index];
            restrictedSlots[index] = { ...slot, used: Math.min(carried, slot.max) };
            if (carried > slot.max) dormant[outKey] = carried;
        } else {
            dormant[outKey] = carried;
        }
    }
    return { restrictedSlots, dormant };
}

type Spellcasting = NonNullable<Character['spellcasting']>;
type UsedEntry = { spellSlots: SlotMap; dormantSlotsUsed?: DormantMap };

const stripDormant = <T extends { dormantSlotsUsed?: DormantMap }>(entry: T): T => {
    if (!entry.dormantSlotsUsed) return entry;
    const { dormantSlotsUsed: _drop, ...rest } = entry;
    return rest as T;
};
const zeroUsed = <T extends UsedEntry>(entry: T): T => ({
    ...stripDormant(entry),
    spellSlots: Object.fromEntries(Object.entries(entry.spellSlots).map(([rank, slot]) => [rank, { ...slot, used: 0 }])),
});

/** A rest gives every slot back: the parked uses of the main block, restricted slots and every dedication entry go too. */
export function clearDormantSlotUses(sc: Spellcasting): Spellcasting {
    const { dormantSlotsUsed: _drop, dormantSlotsFor: _for, dormantRestrictedUsed: _restricted, ...main } = sc;
    return {
        ...main,
        ...(sc.archetypeEntry ? { archetypeEntry: stripDormant(sc.archetypeEntry) } : {}),
        ...(sc.archetypeEntries ? { archetypeEntries: sc.archetypeEntries.map(stripDormant) } : {}),
        ...(sc.dormantArchetypeEntries ? { dormantArchetypeEntries: sc.dormantArchetypeEntries.map(stripDormant) } : {}),
        ...(sc.apparitionEntry ? { apparitionEntry: stripDormant(sc.apparitionEntry) } : {}),
    };
}

/**
 * Rest (desktop and mobile "restore slots"): every slot used count goes to 0 (main block, restricted slots, active and parked
 * dedication entries, apparition entry) and everything parked is dropped. Single place, so the two UIs cannot diverge.
 */
export function restoreAllSlotUses(sc: Spellcasting): Spellcasting {
    const cleared = clearDormantSlotUses(sc);
    return {
        ...cleared,
        spellSlots: zeroUsed({ spellSlots: cleared.spellSlots }).spellSlots,
        ...(cleared.restrictedSlots ? { restrictedSlots: cleared.restrictedSlots.map(slot => ({ ...slot, used: 0 })) } : {}),
        ...(cleared.archetypeEntry ? { archetypeEntry: zeroUsed(cleared.archetypeEntry) } : {}),
        ...(cleared.archetypeEntries ? { archetypeEntries: cleared.archetypeEntries.map(zeroUsed) } : {}),
        ...(cleared.dormantArchetypeEntries ? { dormantArchetypeEntries: cleared.dormantArchetypeEntries.map(zeroUsed) } : {}),
        ...(cleared.apparitionEntry ? { apparitionEntry: zeroUsed(cleared.apparitionEntry) } : {}),
    };
}
