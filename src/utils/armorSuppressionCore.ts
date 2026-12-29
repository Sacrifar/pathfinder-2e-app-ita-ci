import type { Character } from '../types';
import { instantiateEffect } from './effectInstances';
import { getEquippedArmorEntry } from './equippedDefense';

/**
 * Bonus types to AC that an active effect suppresses: `AdjustModifier` with `suppress: true`, selector `ac` and a predicate
 * `bonus:type:<type>` (Spell Effect: Vapor Form, and so Body of Air: "You lose any item bonus to your AC"). Rebuilt from the
 * active effects on every call, so switching the effect off gives the AC back. Reads only the rules of the active library
 * effects (no full rule collection), so the rule engine and the derived toggles can use it without recursion or an import
 * cycle; acSuppression.ts re-exports it.
 */
export function getSuppressedAcBonusTypes(character: Character): Set<string> {
    const types = new Set<string>();
    if (!character.activeEffects?.length) return types;
    for (const effect of character.activeEffects) {
        const instance = instantiateEffect(effect, character);
        if (!instance) continue;
        for (const rule of instance.rules as Array<Record<string, unknown>>) {
            if (rule?.key !== 'AdjustModifier' || rule.suppress !== true || String(rule.selector).toLowerCase() !== 'ac') continue;
            const predicate = Array.isArray(rule.predicate) ? rule.predicate : [rule.predicate];
            for (const term of predicate) {
                const m = typeof term === 'string' ? /^bonus:type:([a-z]+)$/.exec(term) : null;
                if (m) types.add(m[1]);
            }
        }
    }
    return types;
}

/** Vapor Form / Body of Air: the worn armor loses all its effects and bonuses (the signature is the suppressed item bonus to AC). */
export function isArmorSuppressedByForm(character: Character): boolean {
    return getSuppressedAcBonusTypes(character).has('item');
}

/** Property runes of the worn armor; none while a form suppresses the armor (they are lost with its other effects). */
export function getWornArmorRunes(character: Character): string[] {
    const runes = (getEquippedArmorEntry(character)?.runes as { propertyRunes?: string[] } | undefined)?.propertyRunes;
    return runes?.length && !isArmorSuppressedByForm(character) ? runes : [];
}
