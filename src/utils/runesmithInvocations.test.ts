import { describe, it, expect } from 'vitest';
import type { Character } from '../types/character';
import { getRunesmithInvocationInfo } from './runesmithInvocations';

const mk = (level: number, ids: string[]) => ({
    classId: '5RK0O6eiijmC7NmA', level, classKeyAbility: 'int',
    abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
    abilityBoosts: { ancestry: [], background: [], class: 'int', free: [], levelUp: {} },
    feats: ids.map(featId => ({ featId, level: 1 })),
}) as unknown as Character;

describe('Runesmith invocation numbers', () => {
    it('computes Chain of Words dice, healing and save kinds', () => {
        const info = getRunesmithInvocationInfo(mk(14, ['chain-of-words', 'icSHA9Bx0SfIuqRo', 'clashing-compound-invocation', 'orbiting-runestone']));
        expect(info.find(i => i.id === 'chain-of-words')).toMatchObject({ dice: '7d6', save: 'reflex', basic: true });
        expect(info.find(i => i.id === 'vital-compound-invocation')?.dice).toBe('33');
        expect(info.find(i => i.id === 'clashing-compound-invocation')).toMatchObject({ save: 'fortitude', condition: 'sickened' });
        expect(info.find(i => i.id === 'orbiting-runestone')).toMatchObject({ dice: '10', dc: 11 });
    });
    it('Chain of Words has a floor of 5d6', () => {
        expect(getRunesmithInvocationInfo(mk(10, ['chain-of-words']))[0].dice).toBe('5d6');
        expect(getRunesmithInvocationInfo(mk(1, []))).toHaveLength(0);
    });
});
