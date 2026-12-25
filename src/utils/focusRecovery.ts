/**
 * Focus Points coming back: Refocus, the night, Consume Thrall, Infuse Void, Linked Focus. Every command that gives them back writes through
 * here. Leaf module (types only): the class modules import it.
 */
import type { Character } from '../types/character';

type Spellcasting = NonNullable<Character['spellcasting']>;

/**
 * The block with `current` points in the pool. A recovery starts from the pool the player sees: what was remembered of another maximum goes,
 * and so do the sources of the last spend, or the point of a source that came after it would arrive full a second time (updateFocusPool notes
 * the sources of the moment when something is still missing).
 * A partial recovery in a pool with nothing remembered goes on with the same spend, and keeps its sources: the maximum is still theirs, whole
 * (updateFocusPool leaves a `dormantCurrent` otherwise, always there with `dormantNew`). Without them, a source that came after the spend
 * would count as one of them, and losing an old one would take the recovered point away.
 */
export function withFocusPoints(spellcasting: Spellcasting, current: number, max = spellcasting.focusPool?.max ?? 0): Spellcasting {
    const { focusSpentSources, ...rest } = spellcasting;
    const pool = spellcasting.focusPool;
    const sameSpend = focusSpentSources && current < max && pool?.max === max && pool.dormantCurrent === undefined;
    return { ...rest, focusPool: { current: Math.max(0, Math.min(max, current)), max }, ...(sameSpend ? { focusSpentSources } : {}) };
}
