import { describe, expect, it } from 'vitest';
import { addMonsterBatch, batchCopyCount } from './gmSessionBatch';
import type { InitiativeEntry } from './gmSessionLogic';

const row = (id: string, name: string): InitiativeEntry => ({ id, name, total: 5, isMonster: true, dex: 0, order: 1 });
const ids = () => { let n = 0; return () => `id${++n}`; };

describe('addMonsterBatch', () => {
    it('aggiunge tutte le voci in ordine con la numerazione di L1, anche tra gruppi dello stesso nome', () => {
        const table = addMonsterBatch([row('a', 'Goblin')], [
            { monster: { name: 'Goblin', monsterId: 'g', dex: 3 }, count: 2 },
            { monster: { name: 'Orco', monsterId: 'o', dex: 1 }, count: 1 },
            { monster: { name: 'Goblin', monsterId: 'g', dex: 3 }, count: 1 },
        ], ids(), 1000);
        expect(table.map(m => m.name)).toEqual(['Goblin 1', 'Goblin 2', 'Goblin 3', 'Orco', 'Goblin 4']);
        expect(table.slice(1).map(m => m.id)).toEqual(['id1', 'id2', 'id3', 'id4']);
    });

    it('l\'ordine di tabella cresce lungo tutto l\'elenco e il numero di copie e\' limitato come altrove', () => {
        const table = addMonsterBatch([], [
            { monster: { name: 'A', dex: 0 }, count: 3 }, { monster: { name: 'B', dex: 0 }, count: 99 },
        ], ids(), 1000);
        const orders = table.map(m => m.order);
        expect([...orders].sort((x, y) => x - y)).toEqual(orders);
        expect(new Set(orders).size).toBe(orders.length);
        expect(table).toHaveLength(3 + 20);
        expect(batchCopyCount([{ monster: { name: 'A', dex: 0 }, count: 3 }, { monster: { name: 'B', dex: 0 }, count: 99 }])).toBe(23);
    });

    it('nessuna voce: la tabella resta la stessa', () => {
        const start = [row('a', 'Goblin')];
        expect(addMonsterBatch(start, [], ids(), 1)).toBe(start);
    });
});
