import { describe, it, expect } from 'vitest';
import { isTextChoiceGap, suboptionFindings } from './auditLib';

describe('isTextChoiceGap', () => {
    it('flags a choice in text with no rules', () => {
        expect(isTextChoiceGap({ description: '<p>You gain one 1st- or 2nd-level monk feat.</p>', rules: [] })).not.toBeNull();
    });
    it('does not flag when a ChoiceSet exists', () => {
        expect(isTextChoiceGap({ description: 'You gain one 1st- or 2nd-level monk feat.', rules: [{ key: 'ChoiceSet' }] })).toBeNull();
    });
    it('does not flag "select this feat multiple times"', () => {
        expect(isTextChoiceGap({ description: 'You can select this feat multiple times.', rules: [] })).toBeNull();
    });
    it('does not flag when handled by our code', () => {
        expect(isTextChoiceGap({ description: 'Choose one skill.', rules: [], handled: true })).toBeNull();
    });
});

describe('suboptionFindings', () => {
    const ro = (n: number, extra: object = {}) => ({ key: 'RollOption', option: 'pick', suboptions: Array.from({ length: n }, (_, i) => ({ label: 'x', value: `val${i}` })), ...extra });
    const none = new Set<string>();
    it('flags 3 suboptions with no handling', () => {
        expect(suboptionFindings({ slug: 'a', rules: [ro(3)] }, none)).toEqual([{ option: 'pick', count: 3, changesNumbers: false }]);
    });
    it('reports numbers-changing when values appear in predicates', () => {
        const rules = [ro(3), { key: 'FlatModifier', predicate: ['pick:val1'] }];
        expect(suboptionFindings({ slug: 'a', rules }, none)[0].changesNumbers).toBe(true);
    });
    it('covered by rulesSelections', () => {
        const rules = [ro(3), { key: 'FlatModifier', value: '{item|flags.pf2e.rulesSelections.pick}' }];
        expect(suboptionFindings({ slug: 'a', rules }, none)).toEqual([]);
    });
    it('covered by handler table', () => {
        expect(suboptionFindings({ slug: 'a', rules: [ro(3)] }, new Set(['a']))).toEqual([]);
    });
    it('ignores a single suboption', () => {
        expect(suboptionFindings({ slug: 'a', rules: [ro(1)] }, none)).toEqual([]);
    });
});
