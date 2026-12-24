/**
 * Tradition of a Custom Pack "Set Proficiency" effect on spell attack / spell DC (SR19b).
 * The tradition lives in the effect's `name` (read by `customSpellTradition` in customEffects.ts): with one the effect raises only
 * the spell sources of that tradition, with none it raises the single spellcasting block, as before.
 * Pure helpers so the editor select and its tests share the same conversion.
 */

import type { CustomSetProficiencyEffect } from '../types/customPack';

export type SpellTraditionOption = 'none' | 'arcane' | 'divine' | 'occult' | 'primal';
export const SPELL_TRADITION_OPTIONS: readonly SpellTraditionOption[] = ['none', 'arcane', 'divine', 'occult', 'primal'];

/** Does this effect category take a tradition? */
export function isSpellProficiencyCategory(category: CustomSetProficiencyEffect['category']): boolean {
    return category === 'spell-attack' || category === 'spell-dc';
}

/** The option an effect shows in the select: its tradition, or `none` when `name` is empty or not a tradition. */
export function spellTraditionOf(effect: Pick<CustomSetProficiencyEffect, 'name'>): SpellTraditionOption {
    const n = (effect.name ?? '').trim().toLowerCase();
    return n === 'arcane' || n === 'divine' || n === 'occult' || n === 'primal' ? n : 'none';
}

/** The effect with the picked tradition in `name`; `none` removes `name` altogether. */
export function withSpellTradition(effect: CustomSetProficiencyEffect, option: string): CustomSetProficiencyEffect {
    const { name: _old, ...rest } = effect;
    return option === 'arcane' || option === 'divine' || option === 'occult' || option === 'primal' ? { ...rest, name: option } : rest;
}
