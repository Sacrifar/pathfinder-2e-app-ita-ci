import { describe, it, expect } from 'vitest';
import { filterBackgrounds } from './backgroundFilter';
import type { Background } from '../types';

const mk = (name: string, nameIt: string, abilityBoosts: string[], trainedSkills: string[]) =>
    ({ id: name, name, nameIt, abilityBoosts, trainedSkills, trainedLore: '', featId: '' }) as unknown as Background;
const list = [
    mk('Acolyte', 'Accolito', ['int', 'wis', 'free'], ['religion']),
    mk('Farmhand', 'Contadino', ['con', 'wis', 'free'], ['athletics']),
];

describe('filterBackgrounds', () => {
    it('cerca per nome inglese e italiano', () => {
        expect(filterBackgrounds(list, { query: 'acol' })).toHaveLength(1);
        expect(filterBackgrounds(list, { query: 'contad' })[0].name).toBe('Farmhand');
        expect(filterBackgrounds(list, { query: 'zzz' })).toHaveLength(0);
    });
    it('filtra per caratteristica e abilità', () => {
        expect(filterBackgrounds(list, { ability: 'wis' })).toHaveLength(2);
        expect(filterBackgrounds(list, { ability: 'con' })).toHaveLength(1);
        expect(filterBackgrounds(list, { skill: 'Athletics' })[0].name).toBe('Farmhand');
        expect(filterBackgrounds(list, { ability: 'wis', skill: 'religion' })).toHaveLength(1);
    });
});
