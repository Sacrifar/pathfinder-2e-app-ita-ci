import type { CustomEffect } from '../types/customPack';

/** Only selectors with a tick in the sheet or the roll window. */
export function supportsCustomCondition(effect: CustomEffect): boolean {
    return effect.kind === 'extra-damage' || (effect.kind === 'bonus' &&
        ['skill', 'save', 'perception', 'initiative', 'ac', 'attack', 'damage', 'spell-attack'].includes(effect.target));
}

export function inactiveCustomCondition(effect: CustomEffect): string | undefined {
    return 'condition' in effect && !supportsCustomCondition(effect) ? effect.condition?.trim() : undefined;
}
