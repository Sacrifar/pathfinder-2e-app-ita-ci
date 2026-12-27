import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { findFeatInExtraSlot, removeExtraFeatSlot } from './customSlotRemoval';
import { applyFeatSelection } from './featSelection';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';

function base(extra: Partial<Character> = {}): Character {
    return { ...createEmptyCharacter(), level: 4, ...extra } as Character;
}
const feat = (featId: string, level: number, source: 'general' | 'skill' = 'general') => ({ featId, level, source, slotType: source });

describe('removing a custom feat slot', () => {
    it('removes the feat that sits in it, and keeps the others', () => {
        const c = base({
            extraFeatSlots: [{ type: 'general', level: 2 }],
            // level 2 has no standard general feat: the Toughness in the extra slot is the only general feat at 2
            feats: [feat('toughness', 2), feat('incredible-initiative', 3)],
        });
        expect(findFeatInExtraSlot(c, 0)).toBe(0);
        const r = recalculateCharacter(removeExtraFeatSlot(c, 0));
        expect(r.extraFeatSlots).toBeUndefined();
        expect(r.feats.map(f => f.featId)).toEqual(['incredible-initiative']);
    });

    it('with a standard slot at the same level the extra slot owns the SECOND feat of that type', () => {
        const c = base({
            extraFeatSlots: [{ type: 'general', level: 3 }],
            feats: [feat('toughness', 3), feat('incredible-initiative', 3)],
        });
        expect(findFeatInExtraSlot(c, 0)).toBe(1);
        const r = removeExtraFeatSlot(c, 0);
        expect(r.feats.map(f => f.featId)).toEqual(['toughness']);
    });

    it('removing an empty slot only removes the slot', () => {
        const c = base({ extraFeatSlots: [{ type: 'general', level: 2 }, { type: 'skill', level: 2 }], feats: [feat('toughness', 2)] });
        const r = removeExtraFeatSlot(c, 1);
        expect(findFeatInExtraSlot(c, 1)).toBe(-1);
        expect(r.extraFeatSlots).toEqual([{ type: 'general', level: 2 }]);
        expect(r.feats).toHaveLength(1);
    });

    it('removes the right slot among several of the same type and level', () => {
        const c = base({
            extraFeatSlots: [{ type: 'general', level: 2 }, { type: 'general', level: 2 }],
            feats: [feat('toughness', 2), feat('incredible-initiative', 2)],
        });
        const r = removeExtraFeatSlot(c, 0);
        expect(r.extraFeatSlots).toEqual([{ type: 'general', level: 2 }]);
        expect(r.feats.map(f => f.featId)).toEqual(['incredible-initiative']);
    });

    // User decision 2026-11-12: removing a custom slot always removes the feat picked in it (no migration to a free standard slot)
    it('feat picked in the custom slot with the standard slot free: removed with the slot', () => {
        const c = base({
            extraFeatSlots: [{ type: 'class', level: 2 }],
            feats: [{ ...feat('dueling-parry', 2, 'general'), source: 'class', slotType: 'class', customSlot: true }],
        });
        expect(findFeatInExtraSlot(c, 0)).toBe(0);
        const r = removeExtraFeatSlot(c, 0);
        expect(r.extraFeatSlots).toBeUndefined();
        expect(r.feats).toHaveLength(0);
    });

    it('feat picked in the custom slot with the standard slot taken: only the custom slot feat is removed', () => {
        const c = base({
            extraFeatSlots: [{ type: 'class', level: 2 }],
            feats: [
                { featId: 'vicious-swing', level: 2, source: 'class', slotType: 'class' },
                { featId: 'dueling-parry', level: 2, source: 'class', slotType: 'class', customSlot: true },
            ],
        });
        const r = removeExtraFeatSlot(c, 0);
        expect(r.feats.map(f => f.featId)).toEqual(['vicious-swing']);
    });

    it('applyFeatSelection stores the marker only for a feat picked in the custom slot', () => {
        const dp = getFeatById('dueling-parry')!;
        const c = base({ classId: getClassIdByName('Fighter'), extraFeatSlots: [{ type: 'class', level: 2 }], feats: [] });
        const sel = { feat: dp, source: 'class' as const, slotType: 'class' as const, level: 2 };
        expect(applyFeatSelection(c, sel, 0)!.feats.find(f => f.level === 2 && f.slotType === 'class')?.customSlot).toBeUndefined();
        const marked = applyFeatSelection(c, { ...sel, customSlot: true }, 1)!;
        expect(marked.feats.find(f => f.level === 2 && f.slotType === 'class')?.customSlot).toBe(true);
        expect(removeExtraFeatSlot(marked, 0).feats.some(f => f.level === 2 && f.slotType === 'class')).toBe(false);
    });

    it('custom slot empty and standard slot taken (unmarked feat): the standard feat stays', () => {
        const c = base({
            extraFeatSlots: [{ type: 'class', level: 2 }],
            feats: [{ featId: 'vicious-swing', level: 2, source: 'class', slotType: 'class' }],
        });
        expect(findFeatInExtraSlot(c, 0)).toBe(-1);
        expect(removeExtraFeatSlot(c, 0).feats.map(f => f.featId)).toEqual(['vicious-swing']);
    });

    it('lowering the level never removes the feat (builder invariant): only the explicit removal does', () => {
        const c = recalculateCharacter(base({ extraFeatSlots: [{ type: 'general', level: 4 }], feats: [feat('toughness', 4)] }));
        const lower = recalculateCharacter({ ...c, level: 2 });
        expect(lower.feats.some(f => f.featId === 'toughness')).toBe(true);
        expect(lower.extraFeatSlots).toHaveLength(1);
    });
});
