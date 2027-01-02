import { describe, it, expect } from 'vitest';
import { getStrategicStrikeDice, canUseIntForStratagemStrike, getStratagemStrikeModifiers } from './investigatorDeviseStratagem';
import { getClassIdByName } from '../data/classMetadata';
import type { Character } from '../types';
import { stackOptionalBonus } from './optionalRollStore';

const inv = (level: number, abilities: Record<string, number> = {}) =>
    ({ classId: getClassIdByName('Investigator'), level, feats: [], abilityScores: { str: 10, dex: 14, con: 10, int: 18, wis: 10, cha: 10, ...abilities } } as unknown as Character);

describe('Strategic Strike', () => {
    it('già Int senza Stratagemma Certo: solo danno, nessun cambio di caratteristica', () => {
        expect(getStratagemStrikeModifiers(inv(5), { traits: ['agile'], range: null }, 'int').map(m => m.source)).toEqual(['Strategic Strike']);
    });
    it('is Nd6 from the progression, not the Int modifier', () => {
        expect([1, 4, 5, 9, 13, 17, 20].map(l => getStrategicStrikeDice(inv(l)))).toEqual([1, 1, 2, 3, 4, 5, 5]);
        expect(getStrategicStrikeDice({ ...inv(5), classId: 'other' } as Character)).toBe(0);
    });
    it('Int replaces the ability only with agile/finesse melee, ranged or a sap', () => {
        expect(canUseIntForStratagemStrike({ traits: ['agile'], range: null })).toBe(true);
        expect(canUseIntForStratagemStrike({ traits: ['finesse'], range: null })).toBe(true);
        expect(canUseIntForStratagemStrike({ traits: [], range: null })).toBe(false);
        expect(canUseIntForStratagemStrike({ traits: ['thrown-20'], range: 20 })).toBe(false);
        expect(canUseIntForStratagemStrike({ traits: ['thrown-20', 'agile'], range: 20 })).toBe(true);
        expect(canUseIntForStratagemStrike({ traits: [], range: 100 })).toBe(true);
        expect(canUseIntForStratagemStrike({ name: 'Sap', traits: [], range: null })).toBe(true);
    });
    it('offers the Int attack bonus and the precision dice as optional modifiers', () => {
        const mods = getStratagemStrikeModifiers(inv(5), { traits: ['agile', 'finesse'], range: null });
        const atk = mods.find(m => m.id.endsWith(':attack'))!;
        expect(atk.bonus).toBe(4 - 2); // Int +4 instead of Dex +2
        expect(mods.find(m => m.dice)!.dice).toBe('2d6');
        expect(getStratagemStrikeModifiers(inv(5), { traits: [], range: null })).toEqual([]);
    });
    it('R10 sostituisce anche le penalità e ricalcola il cumulo con le altre spunte', () => {
        const c = { ...inv(5), conditions: [{ id: 'clumsy', value: 2 }, { id: 'stupefied', value: 1 }],
            buffs: [{ id: 'argento', name: 'Argento', type: 'item', selector: 'dex-attack', bonus: 2 }] } as Character;
        const arma = { traits: ['finesse'], range: null };
        const int = getStratagemStrikeModifiers(c, arma, 'dex').find(m => m.id.endsWith(':attack'))!;
        expect.soft(int.bonus).toBe(1); // Int +4 −1, Des +2 +2 −2
        const extra = { id: 'extra', name: 'Extra', bonus: 2, bonusType: 'item', selectors: ['attack'], conditions: [], source: 'test' };
        expect.soft(stackOptionalBonus([int, extra], 'attack', [{ type: 'item', selector: 'attack', bonus: 2 }])).toBe(3);
        expect(getStratagemStrikeModifiers(c, arma, 'dex', 2).find(m => m.id.endsWith(':attack'))?.bonus).toBe(3);
    });
    it('N5 Int si può scegliere anche in perdita o a parità, la nota richiede Stratagemma Certo', () => {
        const arma = { traits: ['finesse'], range: null };
        for (const int of [16, 18]) {
            const c = { ...inv(5, { int }), buffs: [{ id: 'argento', name: 'Argento', type: 'item', selector: 'dex-attack', bonus: 2 }] } as Character;
            const attacco = (pg: Character) => getStratagemStrikeModifiers(pg, arma).find(m => m.id.endsWith(':attack'));
            const delta = int === 16 ? -1 : 0;
            expect.soft(attacco(c)?.bonus).toBe(delta);
            expect.soft(attacco(c)?.outcomeNotes).toBeUndefined();
            const pg: Character = { ...c, feats: [{ featId: 'gyrIwJN0CTPp08em', level: 2, source: 'class' }] };
            const nota = attacco(pg);
            expect(getStratagemStrikeModifiers(pg, arma, 'int').find(m => m.id.endsWith(':attack'))?.outcomeNotes).toHaveLength(1);
            expect(nota).toMatchObject({ bonus: delta, name: 'Devise a Stratagem (Int)',
                outcomeNotes: [{ sourceIt: 'Stratagemma Certo', outcomes: ['failure', 'criticalFailure'] }] });
            const extra = { id: 'extra', name: 'Extra', bonus: 2, bonusType: 'item', selectors: ['attack'], conditions: [], source: 'test' };
            expect.soft(stackOptionalBonus([nota!, extra], 'attack', [{ type: 'item', selector: 'attack', bonus: 2 }])).toBe(delta + 2);
        }
    });
    it('Takedown Expert lets a one-handed club-group weapon use Int', () => {
        const club = { traits: [], range: null, group: 'club', hands: 1 };
        expect(canUseIntForStratagemStrike(club)).toBe(false);
        expect(canUseIntForStratagemStrike(club, true)).toBe(true);
        expect(canUseIntForStratagemStrike({ ...club, hands: 2 }, true)).toBe(false);
        const ch = { ...inv(5), feats: [{ featId: 'takedown-expert' }] } as unknown as Character;
        expect(getStratagemStrikeModifiers(ch, club).some(m => m.id.endsWith(':attack'))).toBe(true);
    });
    it('Ongoing Strategy offers flat precision damage equal to the dice', () => {
        const ch = { ...inv(9), feats: [{ featId: 'ongoing-strategy' }] } as unknown as Character;
        const m = getStratagemStrikeModifiers(ch, { traits: ['agile'], range: null }).find(x => x.id.includes('ongoing-strategy'))!;
        expect(m.bonus).toBe(3);
        expect(getStratagemStrikeModifiers(inv(9), { traits: ['agile'], range: null }).some(x => x.id.includes('ongoing-strategy'))).toBe(false);
    });
    it('Certain Stratagem offers the Strategic Strike dice halved on a miss', () => {
        const ch = { ...inv(5), feats: [{ featId: 'certain-stratagem' }] } as unknown as Character;
        const m = getStratagemStrikeModifiers(ch, { traits: ['agile'], range: null }).find(x => x.halfOnMiss)!;
        expect(m.dice).toBe('2d6');
        expect(getStratagemStrikeModifiers(inv(5), { traits: ['agile'], range: null }).some(x => x.halfOnMiss)).toBe(false);
    });
});
