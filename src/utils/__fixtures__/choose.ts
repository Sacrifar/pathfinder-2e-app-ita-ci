import { expect } from 'vitest';
import type { Character } from '../../types/character';
import type { PlanChoice } from '../planChoiceTypes';

/**
 * Selects `value` in a plan box, failing if a closed menu does not offer it. Checked before selecting: a saved value is put back
 * in the list, so a look at the box afterwards would not tell.
 */
export function choose(box: PlanChoice, character: Character, value: string): Character {
    if (!box.text) expect(box.options.map(o => o.value), `${box.id}: options`).toContain(value);
    return box.select(character, value);
}
