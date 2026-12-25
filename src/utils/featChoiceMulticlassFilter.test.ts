import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { parseFeatChoices } from './featChoiceParsing';
import { getChoiceOptions } from './featChoiceOptions';

const feat = (name: string) => {
    const f = getFeats().find(x => x.name === name);
    if (!f) throw new Error(`feat not found: ${name}`);
    return f;
};
const optionFeats = (featName: string) => {
    const choice = parseFeatChoices(feat(featName)).find(c => c.type === 'feat');
    if (!choice) throw new Error(`no feat choice on ${featName}`);
    const ids = getChoiceOptions(choice, { ...createEmptyCharacter(), level: 9 });
    const byId = new Map(getFeats().map(f => [f.id, f]));
    return ids.map(id => byId.get(id)!);
};

describe('Multitalented: only multiclass Dedications', () => {
    for (const name of ['Multitalented']) {
        it(`${name} offers class Dedications with the multiclass trait only`, () => {
            const options = optionFeats(name);
            const names = options.map(f => f.name);
            expect(names).toContain('Wizard Dedication');
            expect(names).toContain('Rogue Dedication');
            expect(options.every(f => f.traits.includes('dedication') && f.traits.includes('multiclass'))).toBe(true);
            expect(options.every(f => f.category === 'class')).toBe(true);
        });
        it(`${name} excludes non-multiclass Dedications`, () => {
            const names = optionFeats(name).map(f => f.name);
            for (const excluded of ['Aldori Duelist Dedication', 'Eagle Knight Dedication', 'Pathfinder Agent Dedication']) {
                expect(names).not.toContain(excluded);
            }
        });
    }
    it('Multitalented is limited to 2nd-level Dedications', () => {
        expect(optionFeats('Multitalented').every(f => f.level === 2)).toBe(true);
    });
});
