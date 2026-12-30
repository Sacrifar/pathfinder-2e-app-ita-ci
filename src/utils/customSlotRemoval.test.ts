import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { recalculateCharacter } from './characterRecalculator';
import { findFeatInExtraSlot, removeExtraFeatSlot } from './customSlotRemoval';
import { applyFeatSelection, findOpenSlotFeatIndex, openedFeatTarget } from './featSelection';
import { pickFeat, removeFeat } from './featActions';
import { getFeatSlotRows } from './featSlotRows';
import { parseGrantedItems } from './featChoiceParsing';
import { prepareStoredCharacter } from './prepareStoredCharacter';
import { getFeatById } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';

function base(extra: Partial<Character> = {}): Character {
    return { ...createEmptyCharacter(), level: 4, ...extra } as Character;
}
const feat = (featId: string, level: number, source: 'general' | 'skill' = 'general') => ({ featId, level, source, slotType: source });

describe('removing a custom feat slot', () => {
    it('B2012 preserves the ordinary mask and its grant when the custom copy goes away', () => {
        const mask = 'cunning-trickster-mask';
        const copy = 'conceal-spell';
        const place = (selectionSlotIndex: number) => ({ selectionType: 'classFeat', selectionLevel: 20, selectionSlotIndex, entryIndex: null });
        const start = base({ level: 20, classId: getClassIdByName('Wizard'), extraFeatSlots: [{ type: 'class', level: 20 }],
            feats: [{ featId: 'druid-dedication', source: 'class', level: 2, slotType: 'class' }] });
        const rows = (pg: Character) => getFeatSlotRows(pg, 20).filter(r => r.slot.type === 'class');
        const take = (pg: Character, slug: string, slot: number) => {
            const feat = getFeatById(slug)!;
            return pickFeat(pg, place(slot), { feat, source: 'class', grantedItems: parseGrantedItems(feat) })!;
        };
        const first = take(start, copy, 1);
        const both = take(first, mask, rows(first).find(r => !r.feat)!.slotIndex);
        const saved = prepareStoredCharacter(JSON.parse(JSON.stringify(both)));
        const after = recalculateCharacter(removeExtraFeatSlot(saved, 0));
        expect(after.feats.find(f => f.featId === mask)?.customSlot).toBeUndefined();
        expect(after.feats.filter(f => f.featId === copy)).toMatchObject([{ grantedBy: mask }]);
        expect(rows(first).map(r => !!r.feat)).toEqual([false, true]);
        expect(openedFeatTarget(first, findFeatInExtraSlot(first, 0))?.slotIndex).toBe(1);
        expect(findOpenSlotFeatIndex(first, 'class', 20, 0)).toBeUndefined();
        expect(rows(saved).map(r => r.feat?.featId)).toEqual([mask, copy]);
        const removed = removeFeat(saved, place(1), copy)!;
        expect(rows(removed).map(r => r.feat?.featId)).toEqual([mask, undefined]);
        expect(findFeatInExtraSlot(removed, 0)).toBe(-1);
        // A5 W11/W12: togliere dalla riga al 1°, riaprire, poi eliminare il posto vuoto.
        const low = recalculateCharacter({ ...saved, level: 1 });
        const reopened = prepareStoredCharacter(JSON.parse(JSON.stringify(removeFeat(low, place(1), copy)!)));
        expect(rows(reopened).map(r => r.feat?.featId)).toEqual([mask, undefined]);
        expect(reopened.feats.find(f => f.featId === mask)?.customSlot).toBeUndefined();
        expect(findFeatInExtraSlot(reopened, 0)).toBe(-1);
        const high = recalculateCharacter({ ...removeExtraFeatSlot(reopened, 0), level: 20 });
        expect(rows(high).map(r => r.feat?.featId)).toEqual([mask]);
        expect(high.feats.filter(f => f.featId === copy)).toMatchObject([{ grantedBy: mask }]);
        const last = removeFeat(removed, place(0), mask)!;
        expect(last.feats.some(f => f.featId === copy || f.featId === mask)).toBe(false);
        const reversed = take(take(start, mask, 0), copy, 1);
        expect(rows(reversed).map(r => !!r.feat?.customSlot)).toEqual([false, true]);
    });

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
