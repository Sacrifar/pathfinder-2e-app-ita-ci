import { describe, it, expect } from 'vitest';
import { getFeats } from '../data/pf2e-loader';
import { parseFeatChoices } from './featChoiceParsing';

describe('object-valued ChoiceSet options (Clan Lore)', () => {
    it('are offered as distinct JSON strings, never "[object Object]"', () => {
        const feat = getFeats().find(f => f.name === 'Clan Lore');
        expect(feat).toBeDefined();
        const options = parseFeatChoices(feat!)[0].options!;
        expect(options.length).toBeGreaterThan(5);
        expect(options.some(o => o.value === '[object Object]')).toBe(false);
        expect(new Set(options.map(o => o.value)).size).toBe(options.length);
        expect(JSON.parse(options[0].value)).toHaveProperty('skillOne');
    });
});
