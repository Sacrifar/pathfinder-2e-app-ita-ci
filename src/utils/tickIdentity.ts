/**
 * Finding an armed tick again in a newer list. The ids of the ticks end with the position of the rule among the active ones, which any change of
 * the sheet can move (and a neighbour can then take the old number): a tick is the same when its shape is, under the same id or under the same id
 * without that number.
 * Leaf module: optionalRollStore.ts and armedTickSync.ts import it.
 */
import type { OptionalRollModifier } from './situationalEffects';

/** `feat:x:FlatModifier:12` (or `...:12:athletics`) without the position */
const withoutPosition = (id: string): string => id.replace(/:\d+(?=(?::[a-z-]+)?$)/, '');

/** The same tick but for its numbers: same source, same rolls, same conditions, same kind of effect */
const shape = (m: OptionalRollModifier): string => {
    // Custom ticks already carry the definition id, including on a weapon. The author can rename that definition.
    const source = /^(?:weapon:.*\|)?(?:buff:)?customPack:/.test(m.id) ? withoutPosition(m.id) : m.source;
    return JSON.stringify([source, m.selectors, m.conditions, m.bonusType, m.rollTwice ?? null, m.degreeRule ?? null, m.dice ? 'dice' : '']);
};

export function findTickAgain(tick: OptionalRollModifier, offered: OptionalRollModifier[]): OptionalRollModifier | undefined {
    const sameId = offered.find(m => m.id === tick.id && shape(m) === shape(tick));
    if (sameId) return sameId;
    const base = withoutPosition(tick.id);
    const moved = offered.filter(m => withoutPosition(m.id) === base && shape(m) === shape(tick));
    return moved.find(m => m.bonus === tick.bonus && m.dice === tick.dice) ?? moved[0];
}
