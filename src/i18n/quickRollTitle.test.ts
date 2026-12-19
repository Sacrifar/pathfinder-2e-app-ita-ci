import { describe, it, expect } from 'vitest';
import { en } from './en';
import { it as itDict } from './it';

describe('title dei bottoni dadi rapidi (finestra dadi)', () => {
    const title = (dict: Record<string, string>, sides: number) => dict['ui.rollDie'].replace('{n}', String(sides));

    it('in italiano è tradotto', () => {
        expect(title(itDict, 4)).toBe('Tira 1d4');
        expect(title(itDict, 20)).toBe('Tira 1d20');
    });

    it('in inglese resta "Roll 1dN"', () => {
        expect(title(en, 4)).toBe('Roll 1d4');
    });
});
