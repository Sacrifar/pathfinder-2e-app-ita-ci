import type { PlanChoice } from './planChoiceTypes';

/**
 * A plan child slot (feat/feature ChoiceSet) is "required" when it has no value yet, can actually be answered (it offers
 * options or free text) and sits at or below the current level. Slots above the current level are not warned about, so
 * going back down in builder mode does not raise stray warnings (the choice itself is never deleted).
 */
export function isPlanChoiceRequired(slot: Pick<PlanChoice, 'level' | 'value' | 'options' | 'text' | 'optional'>, currentLevel: number): boolean {
    if (slot.value) return false;
    if (slot.optional) return false;
    if (slot.level > currentLevel) return false;
    return !!slot.text || slot.options.length > 0;
}
