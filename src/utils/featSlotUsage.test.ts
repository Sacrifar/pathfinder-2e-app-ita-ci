import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { ensureCommanderShieldBlock } from './commanderSimpleFeats';
import { ensureDruidGrants } from './druidGaps';
import { getFeatSlotRows } from './featSlotRows';
import { findOpenSlotFeatIndex } from './featSelection';
import { findFeatInExtraSlot } from './customSlotRemoval';
import { occupiesFeatSlot } from './featSlotUsage';

const mk = (cls: string, level: number, feats: unknown[], extra: Partial<Character> = {}): Character => ({
    ...createEmptyCharacter(), classId: getClassIdByName(cls)!, level, feats, ...extra,
} as Character);
const picked = (featId: string, level: number, slotType: 'class' | 'skill' | 'general' = 'class', extra: Record<string, unknown> = {}) =>
    ({ featId, level, source: slotType, slotType, ...extra });

// B599 (review): a feat granted at the level of its parent must not fill a real slot of that level.
describe('occupiesFeatSlot', () => {
    it('free grants (bonus + grantedBy, specialization) do not occupy a slot; picked feats and class-archetype dedications do', () => {
        expect(occupiesFeatSlot({ source: 'bonus', grantedBy: 'feat:x' })).toBe(false);
        expect(occupiesFeatSlot({ source: 'class', grantedBy: 'specialization:y' })).toBe(false);
        expect(occupiesFeatSlot({ source: 'class' })).toBe(true);
        expect(occupiesFeatSlot({ source: 'class', grantedBy: 'class-archetype:z' })).toBe(true);
    });
});

describe('Commander L2: Lengthy Diversion granted by Deceptive Tactics does not fill the skill slot', () => {
    const base = () => ensureCommanderShieldBlock(mk('Commander', 4, [picked('deceptive-tactics', 2)]));
    const skillRow = (c: Character) => getFeatSlotRows(c, 2).find(r => r.slot.type === 'skill')!;

    it('the granted Lengthy Diversion is at level 2 and the skill slot of level 2 is empty', () => {
        const c = base();
        expect(c.feats.find(f => f.featId === 'lengthy-diversion')?.level).toBe(2);
        expect(skillRow(c).feat).toBeUndefined();
        expect(findOpenSlotFeatIndex(c, 'skill', 2, 0)).toBeUndefined();
    });

    it('a skill feat picked in that slot shows in its own row (also when the granted entry comes first)', () => {
        const c = base();
        const withPick = { ...c, feats: [...c.feats, picked('assurance', 2, 'skill')] } as Character;
        expect(skillRow(withPick).feat?.featId).toBe('assurance');
        const grantedFirst = { ...withPick, feats: [...withPick.feats.filter(f => f.featId === 'lengthy-diversion'), ...withPick.feats.filter(f => f.featId !== 'lengthy-diversion')] } as Character;
        expect(skillRow(grantedFirst).feat?.featId).toBe('assurance');
        expect(findOpenSlotFeatIndex(grantedFirst, 'skill', 2, 0)).toBe(grantedFirst.feats.findIndex(f => f.featId === 'assurance'));
    });
});

describe('Druid L2: the order feat granted by Order Explorer does not fill an extra class slot', () => {
    it('Order Explorer in the extra class slot: the extra slot holds Order Explorer, not the granted feat', () => {
        const c = ensureDruidGrants(mk('Druid', 4, [
            picked('animal-companion', 2),
            picked('order-explorer', 2, 'class', { customSlot: true, choiceMap: { order: 'storm-order' } }),
        ], { classSpecializationId: 'order_leaf', extraFeatSlots: [{ type: 'class', level: 2 }] }));
        const granted = c.feats.find(f => f.featId === 'storm-born');
        expect(granted?.level).toBe(2);
        // granted entry before the picked ones: it still must not take a slot
        const reordered = { ...c, feats: [granted!, ...c.feats.filter(f => f !== granted)] } as Character;
        const classRows = getFeatSlotRows(reordered, 2).filter(r => r.slot.type === 'class');
        expect(classRows.map(r => r.feat?.featId)).toEqual(['animal-companion', 'order-explorer']);
        expect(reordered.feats[findFeatInExtraSlot(reordered, 0)]?.featId).toBe('order-explorer');
    });
});
