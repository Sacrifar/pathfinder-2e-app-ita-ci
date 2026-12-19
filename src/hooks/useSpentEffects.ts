import { useEffect, useRef } from 'react';
import type { Character } from '../types/character';
import { getArmedModifiers, setArmedModifier, subscribeConsumedModifiers } from '../utils/optionalRollStore';
import { armedTicksOfGoneEffects, effectsSpentBy, spendEffects } from '../utils/spentEffects';
import { syncArmedTicks } from '../utils/armedTickSync';

/**
 * Effects of a single roll (Sure Strike, Bless Ally, Bit of Luck...): the roll that consumes the tick of the effect switches the effect off.
 * Listens to the consumed ticks (a roll uses them), never to a tick switched off by hand: un-arming or closing the dice window spends nothing.
 * Mounted once on the sheet page, so desktop and mobile behave the same.
 */
export function useSpentEffects(character: Character | null, onCharacterUpdate: (c: Character) => void): void {
    const characterRef = useRef(character);
    characterRef.current = character;
    const updateRef = useRef(onCharacterUpdate);
    updateRef.current = onCharacterUpdate;
    // An effect switched off by hand (or gone for any reason) takes its armed tick with it: the next roll must not be doubled by an effect that is not there
    const activeEffects = character?.activeEffects;
    useEffect(() => {
        const current = characterRef.current;
        if (!current) return;
        for (const m of armedTicksOfGoneEffects(getArmedModifiers(), current)) setArmedModifier(m, false);
    }, [activeEffects]);
    // Any other armed tick whose source is no longer there (item put away or uninvested, condition gone, another character) goes off too (armedTickSync.ts)
    useEffect(() => {
        if (character) syncArmedTicks(character);
    }, [character]);
    useEffect(() => subscribeConsumedModifiers(used => {
        const current = characterRef.current;
        if (!current) return;
        const spent = effectsSpentBy(used);
        if (spent.length === 0) return;
        const next = spendEffects(current, spent);
        if (next !== current) updateRef.current(next);
    }), []);
}
