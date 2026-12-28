import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { ensureRunesmithGrantedFeats } from './runesmithGrantedFeats';

const base = (classId: string, feats: Character['feats'] = []) => ({ classId, level: 3, feats }) as unknown as Character;

describe('ensureRunesmithGrantedFeats', () => {
    const id = getClassIdByName('Runesmith')!;
    it('grants Shield Block and Magical Crafting to a Runesmith', () => {
        const c = ensureRunesmithGrantedFeats(base(id));
        expect(c.feats.map(f => f.featId)).toEqual(['shield-block', 'magical-crafting']);
        expect(c.feats[1].level).toBe(2);
    });
    it('is stable and does not duplicate a hand-picked copy', () => {
        const once = ensureRunesmithGrantedFeats(base(id, [{ featId: 'shield-block', level: 1, source: 'general' } as never]));
        expect(once.feats.filter(f => f.featId === 'shield-block')).toHaveLength(1);
        expect(ensureRunesmithGrantedFeats(once)).toBe(once);
    });
    it('a hand-picked copy taken ABOVE the grant level does not block the grant (copy at 5, grant at 1/2, character 3); at or below it does', () => {
        const high = ensureRunesmithGrantedFeats(base(id, [{ featId: 'shield-block', level: 5, source: 'general' } as never, { featId: 'magical-crafting', level: 4, source: 'skill' } as never]));
        expect(high.feats.filter(f => f.grantedBy).map(f => [f.featId, f.level])).toEqual([['shield-block', 1], ['magical-crafting', 2]]);
        expect(high.feats.filter(f => !f.grantedBy)).toHaveLength(2);
        const low = ensureRunesmithGrantedFeats(base(id, [{ featId: 'magical-crafting', level: 2, source: 'skill' } as never]));
        expect(low.feats.filter(f => f.featId === 'magical-crafting')).toHaveLength(1);
        expect(low.feats.some(f => f.featId === 'magical-crafting' && f.grantedBy)).toBe(false);
    });
    it('a hand-picked copy stored by Foundry _id is recognised too (no second Shield Block)', () => {
        const c = ensureRunesmithGrantedFeats(base(id, [{ featId: 'jM72TjJ965jocBV8', level: 1, source: 'general' } as never]));
        expect(c.feats.filter(f => f.featId === 'shield-block' || f.featId === 'jM72TjJ965jocBV8').filter(f => !f.grantedBy || f.grantedBy.includes('shield-block'))).toHaveLength(1);
    });
    it('removes the grants when the class changes', () => {
        const granted = ensureRunesmithGrantedFeats(base(id));
        const other = ensureRunesmithGrantedFeats({ ...granted, classId: getClassIdByName('Fighter')! });
        expect(other.feats).toHaveLength(0);
    });
});
