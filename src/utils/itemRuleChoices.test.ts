import { describe, it, expect } from 'vitest';
import { getGear, getShields } from '../data/pf2e-loader';
import { camelFlag, getItemRuleChoices, getItemSelections, ITEM_CHOICE_SKILLS } from './itemRuleChoices';

describe('itemRuleChoices', () => {
    it('camelFlag camelCases the option slug', () => {
        expect(camelFlag('druid-crown-type')).toBe('druidCrownType');
        expect(camelFlag('broadleaf-shield-resistance')).toBe('broadleafShieldResistance');
    });

    it('finds the RollOption suboptions of Broadleaf Shield', () => {
        const sh = getShields().find(s => s.name === 'Broadleaf Shield')!;
        const choices = getItemRuleChoices(sh.rules);
        expect(choices).toHaveLength(1);
        expect(choices[0].flag).toBe('broadleafShieldResistance');
        expect([...choices[0].options].sort()).toEqual(['cold', 'fire', 'poison', 'void']);
    });

    it('keeps only picks that are among the options', () => {
        const sh = getShields().find(s => s.name === 'Broadleaf Shield')!;
        expect(getItemSelections(sh.rules, { broadleafShieldResistance: 'Fire' })).toEqual({ broadleafShieldResistance: 'fire' });
        expect(getItemSelections(sh.rules, { broadleafShieldResistance: 'sonic' })).toEqual({});
        expect(getItemSelections(sh.rules, undefined)).toEqual({});
    });

    it('ChoiceSet with config skills offers the skill list; items without choices give none', () => {
        const rules = [{ key: 'ChoiceSet', flag: 'skill', choices: { config: 'skills' } }];
        expect(getItemRuleChoices(rules)[0].options).toEqual(ITEM_CHOICE_SKILLS);
        expect(getItemRuleChoices([{ key: 'ChoiceSet', flag: 'k', choices: [{ value: 'A' }, { value: 'b' }] }])[0].options).toEqual(['a', 'b']);
        expect(getItemRuleChoices(getGear().find(g => g.name === 'Heartstone')!.rules)).toEqual([]);
        expect(getItemRuleChoices(undefined)).toEqual([]);
    });
});
