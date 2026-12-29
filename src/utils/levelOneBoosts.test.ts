import { describe, it, expect } from 'vitest';
import { getLevelOneBoostProgress } from './levelOneBoosts';
import type { Character } from '../types/character';

describe('getLevelOneBoostProgress', () => {
    const boosts = { ancestry: ['dex', 'int', 'wis'], background: ['str', 'con'], class: 'dex', free: ['a', 'b', 'c', 'd'], levelUp: {} } as unknown as Character['abilityBoosts'];
    it('3-boost ancestry needs 10', () => {
        const r = getLevelOneBoostProgress({ abilityBoosts: boosts }, { abilityBoosts: ['dex', 'int', 'free'] }, { abilityBoosts: ['str', 'con', 'free'] });
        expect(r).toEqual({ current: 10, max: 10 });
    });
    it('human 2-boost ancestry needs 9, ignores blank entries', () => {
        const b = { ...boosts, ancestry: ['dex', 'int'], background: ['str', ''] } as unknown as Character['abilityBoosts'];
        const r = getLevelOneBoostProgress({ abilityBoosts: b }, { abilityBoosts: ['free', 'free'] }, { abilityBoosts: ['str', 'con', 'free'] });
        expect(r).toEqual({ current: 8, max: 9 });
    });
    it('three-free background', () => {
        const r = getLevelOneBoostProgress({ abilityBoosts: boosts }, { abilityBoosts: ['free', 'free'] }, { abilityBoosts: ['free', 'free', 'free'] });
        expect(r.max).toBe(10);
    });
});
