/**
 * Core Cannon (Automaton 17, Guns & Gears): «Select a potency rune. You gain a Strike [...]. The Strike has the item bonus from the selected rune» (lotto H6).
 * The rune is a ChoiceSet of the library effect «Core Cannon» (`core-cannon:potency-rune`: Weapon Potency +1 / +2 / +3; «allowNoSelection»): the three `ItemAlteration`
 * `runes-potency` rules of the effect wait for that pick, but a library effect keeps only the rules the sheet applies on its own (effectInstances.ts) and the pick is stored
 * as the compendium reference («Compendium.pf2e.equipment-srd.Item.Weapon Potency (+2)»), never as the `weapon-potency-2` the rule's predicate names. So the rune is read here, from
 * the pick of the effect that is switched on, and merged by `max` into the Strike's runes (strikeData.ts), never summed.
 */
import type { Character } from '../types';
import { instantiateEffect } from './effectInstances';

/** The ChoiceSet of the effect: the selected potency rune */
export const CORE_CANNON_RUNE_FLAG = 'core-cannon:potency-rune';
const CORE_CANNON_STRIKE_PREFIX = 'granted-core-cannon-';

/** Is this the Strike Core Cannon gives (`granted-core-cannon-core-cannon`)? */
export function isCoreCannonStrike(strike: { id: string }): boolean {
    return strike.id.startsWith(CORE_CANNON_STRIKE_PREFIX);
}

/** The potency rune (0 = none) the character picked on the switched-on effect «Core Cannon» */
export function coreCannonPotency(character: Character): number {
    for (const effect of character.activeEffects ?? []) {
        const instance = instantiateEffect(effect, character);
        if (!instance || instance.def.name !== 'Core Cannon') continue;
        // A switched-off effect has none of its rules (the plain roll option `core-cannon` is what turns the Strike on)
        if (!instance.rules.some(r => r.key === 'RollOption' && r.option === 'core-cannon')) continue;
        const picked = /\(\+([123])\)\s*$/.exec(String(instance.selections[CORE_CANNON_RUNE_FLAG] ?? ''))?.[1];
        if (picked) return Number(picked);
    }
    return 0;
}
