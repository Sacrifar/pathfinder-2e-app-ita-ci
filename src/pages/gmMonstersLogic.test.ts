import { describe, expect, it } from 'vitest';
import { createGMMonster } from '../data/gmMonsters';
import { appendMonsterCopy } from './gmMonstersLogic';

describe('appendMonsterCopy', () => {
    it('empty bestiary: the copy is the only monster and its id is the one to select', () => {
        const source = { ...createGMMonster(), id: 'db:goblin-warrior', name: 'Goblin Warrior', level: -1 };
        const result = appendMonsterCopy([], source, 'copy-1', 1000);
        expect(result.monsters).toHaveLength(1);
        expect(result.monsters[0]).toBe(result.copy);
        expect(result.copy.id).toBe('copy-1');
        expect(result.copy.id).not.toBe(source.id);
        expect(result.copy.name).toBe('Goblin Warrior');
        expect(result.copy.updatedAt).toBe(1000);
        // The page does setSelectedId(copy.id): the selected monster exists in the list
        expect(result.monsters.find(m => m.id === result.copy.id)).toBeDefined();
    });

    it('non-empty bestiary: the copy goes last and the input array and source are untouched', () => {
        const first = { ...createGMMonster(), id: 'a' };
        const source = { ...createGMMonster(), id: 'db:x', name: 'X' };
        const input = [first];
        const result = appendMonsterCopy(input, source, 'b', 5);
        expect(result.monsters.map(m => m.id)).toEqual(['a', 'b']);
        expect(input).toHaveLength(1);
        expect(source.id).toBe('db:x');
    });
});
