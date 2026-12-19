import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes } from '../data';
import { recalculateCharacter } from './characterRecalculator';

const rogue = classes.find(c => c.name === 'Rogue')!;
const feat = (featId: string, level: number) => ({ featId, level, source: 'class', slotType: 'class' }) as unknown as Character['feats'][number];

describe('Rogue Predictive Purchase', () => {
    it('grants Prescient Planner and Prescient Consumable, and removes them with the feat', () => {
        const a = recalculateCharacter({ ...createEmptyCharacter(), classId: rogue.id, level: 8, feats: [feat('predictive-purchase-rogue', 8)] } as Character);
        expect(a.feats.filter(f => f.grantedBy === 'rogue:predictive-purchase').map(f => f.featId)).toEqual(['prescient-planner', 'prescient-consumable']);
        const b = recalculateCharacter({ ...a, feats: a.feats.filter(f => f.featId !== 'predictive-purchase-rogue') } as Character);
        expect(b.feats.some(f => f.grantedBy === 'rogue:predictive-purchase')).toBe(false);
    });
    it('level-10 Predictive Purchase: granted feats carry level 10, not 3/7', () => {
        const a = recalculateCharacter({ ...createEmptyCharacter(), classId: rogue.id, level: 12, feats: [feat('predictive-purchase-rogue', 10)] } as Character);
        expect(a.feats.filter(f => f.grantedBy === 'rogue:predictive-purchase').map(f => [f.featId, f.level])).toEqual([['prescient-planner', 10], ['prescient-consumable', 10]]);
    });
    it('Predictive Purchase planned at level 8 grants nothing at level 7, keeps the source, and re-grants at 8', () => {
        const base = { ...createEmptyCharacter(), classId: rogue.id, level: 7, feats: [feat('predictive-purchase-rogue', 8)] } as Character;
        const low = recalculateCharacter(base);
        expect(low.feats.some(f => f.grantedBy === 'rogue:predictive-purchase')).toBe(false);
        expect(low.feats.some(f => f.featId === 'predictive-purchase-rogue')).toBe(true);
        const up = recalculateCharacter({ ...low, level: 8 } as Character);
        expect(up.feats.filter(f => f.grantedBy === 'rogue:predictive-purchase').map(f => f.level)).toEqual([8, 8]);
    });
    it('moving the source from 8 to 10 re-aligns existing granted entries; old level-3/7 saves too, no duplicates', () => {
        const a = recalculateCharacter({ ...createEmptyCharacter(), classId: rogue.id, level: 12, feats: [feat('predictive-purchase-rogue', 8)] } as Character);
        const moved = recalculateCharacter({ ...a, feats: a.feats.map(f => (f.featId === 'predictive-purchase-rogue' ? { ...f, level: 10 } : f)) } as Character);
        expect(moved.feats.filter(f => f.grantedBy === 'rogue:predictive-purchase').map(f => f.level)).toEqual([10, 10]);
        const old = recalculateCharacter({ ...moved, feats: moved.feats.map(f => (f.grantedBy ? { ...f, level: f.featId === 'prescient-planner' ? 3 : 7 } : f)) } as Character);
        expect(old.feats.filter(f => f.grantedBy === 'rogue:predictive-purchase').map(f => f.level)).toEqual([10, 10]);
    });
    it('does not duplicate a feat the player already took', () => {
        const a = recalculateCharacter({ ...createEmptyCharacter(), classId: rogue.id, level: 8, feats: [feat('predictive-purchase-rogue', 8), feat('prescient-planner', 3)] } as Character);
        expect(a.feats.filter(f => f.featId === 'prescient-planner')).toHaveLength(1);
        expect(a.feats.some(f => f.featId === 'prescient-consumable' && f.grantedBy === 'rogue:predictive-purchase')).toBe(true);
    });
    it('a manual copy taken ABOVE the source level (copy 11, source 8, character 10) does not block the grant', () => {
        const a = recalculateCharacter({ ...createEmptyCharacter(), classId: rogue.id, level: 10, feats: [feat('predictive-purchase-rogue', 8), feat('prescient-planner', 11), feat('bh2jHyyYrkLMsIdX', 11)] } as Character);
        expect(a.feats.filter(f => f.grantedBy === 'rogue:predictive-purchase').map(f => [f.featId, f.level])).toEqual([['prescient-planner', 8], ['prescient-consumable', 8]]);
        // the manual copy stays listed (builder mode: never deleted because of level); the grant holds from the source level
        expect(a.feats.some(f => f.featId === 'prescient-planner' && !f.grantedBy && f.level === 11)).toBe(true);
        const up = recalculateCharacter({ ...a, level: 11 } as Character);
        expect(up.feats.some(f => f.featId === 'prescient-planner' && f.grantedBy === 'rogue:predictive-purchase')).toBe(true);
    });
    it('a manual copy taken at or below the source level (slug or _id) stays the only one: no duplicate', () => {
        for (const [id, lvl] of [['prescient-planner', 8], ['prescient-planner', 5], ['bh2jHyyYrkLMsIdX', 8], ['lHFz4MmebvPqTb0A', 7]] as const) {
            const a = recalculateCharacter({ ...createEmptyCharacter(), classId: rogue.id, level: 10, feats: [feat('predictive-purchase-rogue', 8), feat(id, lvl)] } as Character);
            const slug = id === 'lHFz4MmebvPqTb0A' ? 'prescient-consumable' : 'prescient-planner';
            expect(a.feats.some(f => f.featId === slug && f.grantedBy === 'rogue:predictive-purchase'), `${id}@${lvl}`).toBe(false);
        }
    });
});
