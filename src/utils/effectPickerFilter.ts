import type { EffectCategory, EffectDef } from '../data/effectLibrary';

/** Category chips of the effect picker. `received` is a filter over the `received` flag (effects the character suffers from others), not an effect category */
export type EffectPickerFilter = 'all' | EffectCategory | 'received';

/** Whether a library entry shows under the chip: "all" lists everything (received ones too, with their badge), "received" only the flagged ones */
export function effectMatchesFilter(def: Pick<EffectDef, 'category' | 'received'>, filter: EffectPickerFilter): boolean {
    if (filter === 'all') return true;
    if (filter === 'received') return def.received === true;
    return def.category === filter;
}
