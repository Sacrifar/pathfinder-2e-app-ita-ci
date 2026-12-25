/**
 * Focus Points coming back: Refocus, the night, Consume Thrall, Infuse Void, Linked Focus. Every command that gives them back writes through
 * here. Leaf module (types only): the class modules import it.
 */
import type { Character } from '../types/character';

type Spellcasting = NonNullable<Character['spellcasting']>;

/**
 * The block with `current` points in the pool. A recovery starts afresh from the pool the player sees: what was remembered of another maximum
 * goes, and so do the sources of the last spend, or the point of a source that came after it would arrive full a second time
 * (updateFocusPool notes the sources of the moment when something is still missing).
 */
export function withFocusPoints(spellcasting: Spellcasting, current: number, max = spellcasting.focusPool?.max ?? 0): Spellcasting {
    const { focusSpentSources: _sources, ...rest } = spellcasting;
    return { ...rest, focusPool: { current: Math.max(0, Math.min(max, current)), max } };
}
