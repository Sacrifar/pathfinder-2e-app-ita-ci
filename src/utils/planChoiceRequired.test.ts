import { describe, expect, it } from 'vitest';
import { isPlanChoiceRequired } from './planChoiceRequired';

const slot = (over: Partial<Parameters<typeof isPlanChoiceRequired>[0]> = {}) => ({ level: 3, value: '', options: [{ value: 'a', label: 'A' }], text: false, ...over });

describe('isPlanChoiceRequired', () => {
    it('flags an unanswered slot that can be answered, at or below the current level', () => {
        expect(isPlanChoiceRequired(slot(), 3)).toBe(true);
        expect(isPlanChoiceRequired(slot({ level: 1 }), 5)).toBe(true);
        expect(isPlanChoiceRequired(slot({ options: [], text: true }), 3)).toBe(true);
    });

    it('does not flag an answered slot', () => {
        expect(isPlanChoiceRequired(slot({ value: 'a' }), 3)).toBe(false);
    });

    it('does not flag slots above the current level (builder mode keeps them without warnings)', () => {
        expect(isPlanChoiceRequired(slot({ level: 4 }), 3)).toBe(false);
    });

    it('does not flag an optional ("up to N") slot, answered or not', () => {
        expect(isPlanChoiceRequired(slot({ optional: true }), 3)).toBe(false);
        expect(isPlanChoiceRequired(slot({ optional: false }), 3)).toBe(true);
    });

    it('does not flag a slot with nothing to pick', () => {
        expect(isPlanChoiceRequired(slot({ options: [] }), 3)).toBe(false);
    });
});
