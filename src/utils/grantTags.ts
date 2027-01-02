/**
 * Source tags of granted feat entries (`CharacterFeat.grantedBy`) that more than one module reads. No imports: low-level readers
 * (featSlotUsage, redundantFeatCopies) use it without pulling in the game data.
 */
export const WARRIOR_OF_LEGEND_GRANT = 'class-feature:warrior-of-legend:diehard';
export const BATTLE_CREED_REACTIVE_STRIKE_GRANT = 'doctrine:battle-creed:reactive-strike';

/** Dual Class: an entry granted by the SECOND class carries this prefix before the tag the same grant has for the first class. */
export const SECOND_CLASS_GRANT_PREFIX = 'second-class:';

/** Granted by the second class (Dual Class). */
export function isSecondClassGrantTag(tag: string | undefined): boolean {
    return !!tag && tag.startsWith(SECOND_CLASS_GRANT_PREFIX);
}

/** Granted by a class specialization, of the first class (`specialization:…`) or of the second (`second-class:specialization:…`). */
export function isSpecializationGrantTag(tag: string | undefined): boolean {
    if (!tag) return false;
    const own = isSecondClassGrantTag(tag) ? tag.slice(SECOND_CLASS_GRANT_PREFIX.length) : tag;
    return own.startsWith('specialization:');
}
