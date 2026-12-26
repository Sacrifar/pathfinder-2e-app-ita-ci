/**
 * Traced runes (Trace Rune / Invoke Rune), kept as a manual list: the sheet does not track targets or positions.
 * A traced rune stays only until the end of the Runesmith's next turn (manual "fade"); Invoke Rune removes it.
 * Only etched runes (or the Runic Tattoo rune) can be traced. Pure functions on Character.
 */
import type { Character } from '../types/character';
import { findRune } from '../data/runesmithRunes';
import { getRuneDC, getRunesmithData } from './runesmithRunes';

export type RuneSave = 'fortitude' | 'reflex' | 'will';

/** Invocation damage of the damaging level-1 runes (numbers only). Heightened by +1 die every 2 levels above the rune's level. */
export const RUNE_INVOCATION_DAMAGE: Record<string, { dice: number; die: number; type: string; save: RuneSave }> = {
    atryl: { dice: 1, die: 8, type: 'fire', save: 'fortitude' },
    camonica: { dice: 1, die: 4, type: 'mental', save: 'will' },
    esvadir: { dice: 1, die: 8, type: 'slashing', save: 'reflex' },
    lyskel: { dice: 1, die: 4, type: 'cold', save: 'fortitude' },
    ranshu: { dice: 1, die: 8, type: 'electricity', save: 'fortitude' },
    thullax: { dice: 1, die: 6, type: 'acid', save: 'fortitude' },
};

export interface RuneInvocationNumbers { dice: string; type: string; save: RuneSave; basic: true; dc?: number }

export function getRuneInvocationNumbers(character: Character, runeName: string): RuneInvocationNumbers | undefined {
    const rune = findRune(runeName);
    const base = rune && RUNE_INVOCATION_DAMAGE[rune.id];
    if (!rune || !base) return undefined;
    const steps = Math.max(0, Math.floor(((character.level || 1) - rune.level) / 2));
    return { dice: `${base.dice + steps}d${base.die}`, type: base.type, save: base.save, basic: true, dc: getRuneDC(character) };
}

export function getTracedRunes(character: Character): string[] {
    return getRunesmithData(character).traced ?? [];
}

export function canTraceRune(character: Character, name: string): boolean {
    const data = getRunesmithData(character);
    return data.etched.includes(name) || data.tattoo === name;
}

export function traceRune(character: Character, name: string): Character {
    const data = getRunesmithData(character);
    if (!canTraceRune(character, name) || getTracedRunes(character).includes(name)) return character;
    return { ...character, runesmithData: { ...data, traced: [...getTracedRunes(character), name] } };
}

/** Remove a traced rune (it faded, or it was invoked). */
export function removeTracedRune(character: Character, name: string): Character {
    if (!getTracedRunes(character).includes(name)) return character;
    const data = getRunesmithData(character);
    return { ...character, runesmithData: { ...data, traced: getTracedRunes(character).filter(n => n !== name) } };
}

export function fadeAllTracedRunes(character: Character): Character {
    if (getTracedRunes(character).length === 0) return character;
    return { ...character, runesmithData: { ...getRunesmithData(character), traced: [] } };
}
