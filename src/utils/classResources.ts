/**
 * Class counters of the Resources panel (`customResources`): Wizard, Sorcerer, Oracle and Bard declare theirs, one function rebuilds them all.
 *
 * What is spent stays spent, what is new arrives full: a maximum that grows by N gives N more uses; one that shrinks cuts the uses left, and
 * going back up finds the earlier situation again. The last thing the player did counts: a use spent or regained at another maximum replaces
 * what was remembered (`dormantResources`). A resource whose last source leaves the plan goes with it, so taking the feat again starts afresh;
 * one that stays without the feat (Superior Bond) keeps its spent uses, like the focus pool.
 *
 * Leaf module (types only): the class modules import it, so the plan comes from the recalculation (importCycles.test.ts).
 */
import type { Character, CustomResource, DormantResource } from '../types/character';

export interface ClassResource extends Pick<CustomResource, 'id' | 'frequency'> {
    name: string | ((character: Character) => string);
    /** Maximum on this sheet, 0 when nothing gives the resource. */
    max: (character: Character) => number;
    description: (character: Character) => string;
}

/** Uses left under another maximum. */
export function projectUses(current: number, fromMax: number, toMax: number): number {
    return Math.max(0, Math.min(toMax, current + Math.max(0, toMax - fromMax)));
}

const same = (a: object, b: object) => {
    const keys = Object.keys({ ...a, ...b });
    return keys.every(k => a[k as keyof typeof a] === b[k as keyof typeof b]);
};

/** The list with `item` in the place of the entry with this id (at the end when there is none), or without it. */
function put<T extends { id: string }>(list: T[], id: string, item: T | undefined): T[] {
    if (!item) return list.filter(x => x.id !== id);
    return list.some(x => x.id === id) ? list.map(x => x.id === id ? item : x) : [...list, item];
}

/** In order of id: the sheet must not depend on the levels it went through to get here. */
function withDormant(character: Character, unsorted: DormantResource[]): Character {
    const { dormantResources: before = [], ...rest } = character;
    const dormant = [...unsorted].sort((a, b) => a.id < b.id ? -1 : 1);
    if (dormant.length === before.length && dormant.every((d, i) => same(d, before[i]))) return character;
    return dormant.length ? { ...rest, dormantResources: dormant } : rest;
}

/** What the player left behind: the remembered uses while the row still shows their projection, otherwise the row. */
function lastLeft(row: CustomResource | undefined, dormant: DormantResource | undefined): DormantResource | undefined {
    return row && (!dormant || projectUses(dormant.current, dormant.max, row.max) !== row.current) ? row : dormant;
}

/** The uses under `max`, and what to remember of the ones they come from. */
function moveUses(from: DormantResource | undefined, max: number): { current: number; dormant?: DormantResource } {
    if (!from) return { current: max };
    const { id, frequency, max: fromMax, current } = from;
    return {
        current: projectUses(current, fromMax, max),
        ...(fromMax !== max && current < fromMax ? { dormant: { id, frequency, max: fromMax, current } } : {}),
    };
}

/** The whole plan, with what the sheet hides now (resourceSourcePlan.ts). Asked for only when a resource with spent uses is missing. */
export type SourcePlan = () => Character;

/**
 * Rebuilds the given class resources from scratch, keeping the uses. Same object when nothing changes.
 * Only the recalculation knows the plan: a pass without it (slots of a new level) never forgets a spent use.
 */
export function applyClassResources(character: Character, resources: readonly ClassResource[], sourcePlan?: SourcePlan): Character {
    let rows = character.customResources ?? [];
    let dormant = character.dormantResources ?? [];
    let plan: Character | undefined;

    for (const { id, name, frequency, max: maxOn, description } of resources) {
        const row = rows.find(r => r.id === id);
        const max = maxOn(character);
        let from = lastLeft(row, dormant.find(d => d.id === id));
        if (!max && !from) continue;
        // The source is gone, not just above the level: nothing to remember
        if (!max && sourcePlan && !maxOn(plan ??= sourcePlan())) from = undefined;

        const moved = moveUses(from, max);
        dormant = put(dormant, id, moved.dormant);
        const next: CustomResource | undefined = max ? {
            id, name: typeof name === 'function' ? name(character) : name, max, current: moved.current, frequency,
            description: description(character),
        } : undefined;
        rows = put(rows, id, row && next && same(row, next) ? row : next);
    }

    const kept = withDormant(character, dormant);
    const unchanged = rows.length === (character.customResources?.length ?? 0) && rows.every((r, i) => r === character.customResources[i]);
    return unchanged ? kept : { ...kept, customResources: rows };
}

/** The same rule for a row the player loaded from the panel (Versatile Vials follow Intelligence). */
export function resizeResource(character: Character, id: string, max: number): Character {
    const row = character.customResources.find(r => r.id === id);
    if (!row) return character;
    const remembered = character.dormantResources ?? [];
    const { current, dormant } = moveUses(lastLeft(row, remembered.find(d => d.id === id)), max);
    return {
        ...withDormant(character, put(remembered, id, dormant)),
        customResources: put(character.customResources, id, { ...row, max, current }),
    };
}

/** Writes rows the player acted on (`touched`): what was remembered of them no longer counts. */
export function setResources(character: Character, customResources: CustomResource[], touched: (r: DormantResource) => boolean): Character {
    return { ...withDormant(character, (character.dormantResources ?? []).filter(d => !touched(d))), customResources };
}

/** Bloodline Conduit uses an encounter counter for a once-per-minute ability. Its reset stays manual. */
export function restoreEncounterResources(character: Character): Character {
    const resets = (r: DormantResource) => r.frequency === 'per-encounter' && r.id !== 'sorcerer-bloodline-conduit';
    const rows = character.customResources ?? [];
    if (!rows.some(r => resets(r) && r.current < r.max) && !character.dormantResources?.some(resets)) return character;
    return setResources(character, rows.map(r => resets(r) ? { ...r, current: r.max } : r), resets);
}
