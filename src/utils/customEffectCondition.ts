import type { CustomEffect } from '../types/customPack';

export function showsCustomCondition(effect: CustomEffect): boolean {
    return ['resistance', 'weakness', 'immunity', 'sense', 'speed'].includes(effect.kind);
}

export function supportsCustomCondition(effect: CustomEffect): boolean {
    return showsCustomCondition(effect) || effect.kind === 'extra-damage' || (effect.kind === 'bonus' &&
        ['skill', 'save', 'perception', 'initiative', 'ac', 'attack', 'damage', 'spell-attack'].includes(effect.target));
}

export function inactiveCustomCondition(effect: CustomEffect): string | undefined {
    return 'condition' in effect && !supportsCustomCondition(effect) ? effect.condition?.trim() : undefined;
}
