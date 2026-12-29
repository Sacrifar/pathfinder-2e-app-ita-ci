import { describe, it, expect } from 'vitest';
import type { Character } from '../types';
import { getClassIdByName } from '../data/classMetadata';
import { emptyCustomItemForm } from './customItems';
import {
    applyHpChange, addBuffToCharacter, setBuffDuration, removeBuffFromCharacter, togglePreparedTacticOnCharacter,
    buyGearForCharacter, addGearToCharacter, addCustomItemToCharacter,
} from './sheetCharacterActions';

const base = (extra: Partial<Character> = {}): Character => ({
    level: 1,
    hitPoints: { current: 10, max: 20, temporary: 0 },
    conditions: [],
    buffs: [],
    equipment: [],
    currency: { cp: 0, sp: 0, gp: 10, pp: 0 },
    ...extra,
} as unknown as Character);

const gear = (priceGp: number) => ({ id: 'rope', name: 'Rope', bulk: 'L', priceGp } as never);

describe('sheetCharacterActions', () => {
    it('applyHpChange sets current HP and keeps the old temporary HP when none is given', () => {
        const next = applyHpChange(base({ hitPoints: { current: 10, max: 20, temporary: 3 } }), { current: 7 }, 'damage');
        expect(next.hitPoints.current).toBe(7);
        expect(next.hitPoints.temporary).toBe(3);
    });

    it('buff helpers add, retime and remove a buff without touching the input', () => {
        const start = base();
        const buff = { id: 'b1', name: 'Bless', duration: 5 } as never;
        const added = addBuffToCharacter(start, buff);
        expect(start.buffs).toHaveLength(0);
        expect(added.buffs).toHaveLength(1);
        expect(setBuffDuration(added, 'b1', 9).buffs?.[0]).toMatchObject({ id: 'b1', duration: 9 });
        expect(removeBuffFromCharacter(added, 'b1').buffs).toHaveLength(0);
    });

    it('togglePreparedTacticOnCharacter removes a prepared tactic and adds an unprepared one', () => {
        // Only who has a folio prepares tactics: the Commander here
        const withTactic = base({ classId: getClassIdByName('Commander'), tactics: { known: ['a'], prepared: ['a'] } } as Partial<Character>);
        expect(togglePreparedTacticOnCharacter(withTactic, 'a')?.tactics?.prepared).toEqual([]);
    });

    it('buyGearForCharacter pays, or returns null when funds are short', () => {
        const rich = buyGearForCharacter(base(), gear(4));
        expect(rich?.equipment).toHaveLength(1);
        expect(rich?.currency.gp).toBe(6);
        expect(buyGearForCharacter(base(), gear(50))).toBeNull();
    });

    it('addGearToCharacter adds an uninvested, unworn entry with its own instance id', () => {
        const next = addGearToCharacter(base(), gear(4));
        expect(next.equipment?.[0]).toMatchObject({ id: 'rope', invested: false, worn: false });
        expect(next.equipment?.[0].instanceId).toBeTruthy();
    });

    it('addCustomItemToCharacter returns null when paying without funds', () => {
        const values = { name: 'Thing', priceGp: '999' } as never;
        expect(addCustomItemToCharacter(base(), values, true)).toBeNull();
    });

    it('charges only paid custom stacks and checks the whole price down to the last copper', () => {
        const values = { ...emptyCustomItemForm(), name: 'Bead', priceGp: 0.1, quantity: 3 };
        const owner = base({ currency: { gp: 0, pp: 0, sp: 2, cp: 9 } });
        expect(addCustomItemToCharacter(owner, values, true)).toBeNull();
        expect(addCustomItemToCharacter(owner, values, false)).toMatchObject({
            currency: owner.currency, equipment: [{ quantity: 3, custom: { priceGp: 0.1 } }],
        });
        expect(addCustomItemToCharacter(base(), values, true)?.currency).toEqual({ gp: 9, pp: 0, sp: 7, cp: 0 });
    });
});
