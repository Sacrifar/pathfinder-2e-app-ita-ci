import { describe, it, expect } from 'vitest';
import { getPsychicBlasts, getViolentUnleashDice } from './psychicBlasts';

describe('psychic blasts', () => {
    it('Violent Unleash is ceil(level/2) d6 force', () => {
        expect(getViolentUnleashDice(4)).toBe(2);
        expect(getViolentUnleashDice(5)).toBe(3);
    });
    it('formulas per feat', () => {
        const all = { violentUnleash: true, psiCatastrophe: true, cranialDetonation: true };
        const b = getPsychicBlasts(all, 12);
        expect(b.map(x => x.formula)).toEqual(['6d6', '12d6', '10d6']);
        expect(b[0]).toMatchObject({ damageType: 'force', areaFeet: 20 });
        expect(b[2]).toMatchObject({ damageType: 'bludgeoning', areaFeet: 15 });
    });
    it('returns only owned feats', () => {
        expect(getPsychicBlasts({ violentUnleash: false, psiCatastrophe: false, cranialDetonation: false }, 10)).toEqual([]);
    });
    it('Psi Burst is ceil(level/2) d4 with a save, Psi Strikes is 1d6 force without a save', () => {
        const b = getPsychicBlasts({ violentUnleash: false, psiCatastrophe: false, cranialDetonation: false, psiBurst: true, psiStrikes: true }, 7);
        expect(b[0]).toMatchObject({ featName: 'Psi Burst', formula: '4d4', damageType: 'bludgeoning', save: true, kind: 'burst' });
        expect(b[1]).toMatchObject({ featName: 'Psi Strikes', formula: '1d6', damageType: 'force', save: false, kind: 'strike' });
    });
});
