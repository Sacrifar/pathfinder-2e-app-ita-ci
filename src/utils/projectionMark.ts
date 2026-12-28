/**
 * Dual Class: a projection (the character seen with the second class as its class, secondaryClassView / secondaryClassModalView) is
 * not a character. Recalculated as one, the swapped classes rebuild the wrong class's grants and blocks (a second class's granted feat
 * lost, the first class's spellcasting rewritten), and its write-back would carry them to the character. The components that get a
 * projection (the second class's class modal, its spells tab) recalculate what they change as they do for the character, so the
 * projection is marked and recalculateCharacter hands a marked object back unchanged: the real recalculation is the host's, on the
 * character after the write-back, which drops the mark.
 *
 * A Symbol key: object spread keeps it (`{ ...view, ...patch }`), JSON drops it (never saved). No imports: recalculateCharacter reads it.
 */
const PROJECTION_MARK = Symbol('second-class-projection');

type Marked<T> = T & { [PROJECTION_MARK]?: true };

export function markProjection<T extends object>(value: T): T {
    return { ...value, [PROJECTION_MARK]: true } as Marked<T>;
}

export function isProjection(value: object): boolean {
    return (value as Marked<object>)[PROJECTION_MARK] === true;
}

/** The object without the mark (the same object when it has none) */
export function dropProjectionMark<T extends object>(value: T): T {
    if (!isProjection(value)) return value;
    const { [PROJECTION_MARK]: _mark, ...rest } = value as Marked<T>;
    return rest as T;
}
