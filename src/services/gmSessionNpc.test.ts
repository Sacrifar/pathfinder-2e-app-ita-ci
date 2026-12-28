import { describe, expect, it } from 'vitest';
import { addMonsterCopies, initiativeOrder, monsterInitiativeEntry, npcField, setCombatantNpc, showMonsterRoll, sessionRollPayload, sortInitiative, SESSION_ROLL_FIELDS, type InitiativeEntry, type SessionRoll } from './gmSessionLogic';
import { addMonsterBatch } from './gmSessionBatch';
import { prepareMonsterRoll, syncMonsterInitiative } from './gmSessionMonsterRolls';
import { applyGroupInitiative } from './gmGroupInitiative';
import { splitMonsterSkills, splitMonsterStats } from './gmRollSecrets';
import { createGMMonster } from '../data/gmMonsters';
import { cleanGMMonster } from '../utils/gmMonsterStorage';
import type { DiceRoll } from '../types/dice';

/** PNG (isNpc): flag facoltativo sulle voci mostro della sessione. Mai `false`, mai `undefined` nel documento; i documenti vecchi senza il campo restano validi. */
const entry = (over: Partial<InitiativeEntry> & { id: string }): InitiativeEntry => ({ name: over.id, total: 10, isMonster: true, dex: 0, order: 0, ...over });
const roll = (over: Partial<SessionRoll> = {}): SessionRoll => ({
    id: 'r1', formula: '1d20+5', label: 'Goblin: Iniziativa', total: 15, modifier: 5, rolls: [], timestamp: 100, isCritSuccess: false, isCritFailure: false,
    uid: 'gm', rollerName: 'GM', characterName: 'Goblin', kind: 'initiative', visibility: 'public', perception: 0, monsterId: 'gob', monsterName: 'Goblin', monsterDex: 2, ...over,
});

describe('isNpc: la parte pura', () => {
    it('npcField: presente solo come true, mai false né undefined', () => {
        expect(npcField(true)).toEqual({ isNpc: true });
        expect(npcField(false)).toEqual({});
        expect(npcField(undefined)).toEqual({});
        expect('isNpc' in { ...npcField(false) }).toBe(false);
    });

    it('setCombatantNpc: accende, spegne togliendo la chiave, stesso array se non cambia nulla', () => {
        const table = [entry({ id: 'a' }), entry({ id: 'b', isNpc: true })];
        const on = setCombatantNpc(table, 'a', true);
        expect(on[0].isNpc).toBe(true);
        expect(on[1]).toBe(table[1]);
        const off = setCombatantNpc(table, 'b', false);
        expect('isNpc' in off[1]).toBe(false);
        expect(JSON.stringify(off)).not.toContain('isNpc');
        expect(setCombatantNpc(table, 'a', false)).toBe(table);
        expect(setCombatantNpc(table, 'b', true)).toBe(table);
        expect(setCombatantNpc(table, 'sconosciuto', true)).toBe(table);
    });

    it('documento vecchio senza il campo: nessun PNG, nessuna chiave inventata', () => {
        const legacy = JSON.parse('{"id":"m1","name":"Goblin","total":12,"isMonster":true,"dex":1,"order":1}') as InitiativeEntry;
        const order = initiativeOrder([], [], [legacy]);
        expect(order).toHaveLength(1);
        expect(order[0].isNpc).toBeUndefined();
        expect('isNpc' in order[0]).toBe(false);
    });
});

describe('isNpc: l\'ordinamento non cambia', () => {
    it('stesso ordine con e senza il flag (totale, priorità, mostri prima dei PG, Destrezza, arrivo)', () => {
        const players = [entry({ id: 'p1', isMonster: false, total: 15, dex: 3, order: 0 }), entry({ id: 'p2', isMonster: false, total: 20, dex: 1, order: 1 })];
        const monsters = [
            entry({ id: 'm1', total: 15, dex: 0, order: 2 }), entry({ id: 'm2', total: 15, dex: 4, order: 3 }),
            entry({ id: 'm3', total: 9, dex: 0, order: 4 }), entry({ id: 'm4', total: 20, dex: 0, order: 5 }),
        ];
        const without = sortInitiative([...players, ...monsters]).map(e => e.id);
        const withNpc = sortInitiative([...players, ...monsters.map(m => (m.id === 'm2' || m.id === 'm4' ? { ...m, isNpc: true } : m))]).map(e => e.id);
        expect(withNpc).toEqual(without);
        expect(without).toEqual(['m4', 'p2', 'm2', 'm1', 'p1', 'm3']);
    });

    it('initiativeOrder: il PNG resta un mostro (isMonster) e porta il flag', () => {
        const order = initiativeOrder([{ uid: 'u1', characterName: 'Amiri', dex: 1 }], [], [entry({ id: 'm1', total: 0, isNpc: true })]);
        const npc = order.find(e => e.id === 'm1')!;
        expect(npc.isMonster).toBe(true);
        expect(npc.isNpc).toBe(true);
        expect(order.find(e => e.id === 'u1')!.isNpc).toBeUndefined();
    });
});

describe('isNpc: da dove entra nella tabella', () => {
    it('addMonsterCopies e addMonsterBatch: le copie nascono PNG solo se il modello lo è', () => {
        let id = 0;
        const make = () => `c${id++}`;
        const copies = addMonsterCopies([], { name: 'Mercante', dex: 0, isNpc: true }, 2, make, 1);
        expect(copies.map(c => c.isNpc)).toEqual([true, true]);
        const plain = addMonsterCopies([], { name: 'Lupo', dex: 0 }, 2, make, 1);
        expect(plain.every(c => !('isNpc' in c))).toBe(true);
        const batch = addMonsterBatch([], [{ monster: { name: 'Mercante', dex: 0, isNpc: true }, count: 1 }, { monster: { name: 'Lupo', dex: 0, isNpc: false }, count: 1 }], make, 1);
        expect(batch.map(c => 'isNpc' in c)).toEqual([true, false]);
    });

    it('il tiro dell\'iniziativa porta il PNG: prepareMonsterRoll → payload → voce della tabella', () => {
        const npc = { ...createGMMonster(), id: 'oste', name: 'Oste', isNpc: true };
        const normal = { ...createGMMonster(), id: 'lupo', name: 'Lupo' };
        const base: DiceRoll = { id: 'd1', formula: '1d20', label: 'x', total: 11, modifier: 0, rolls: [], isCritSuccess: false, isCritFailure: false, timestamp: 5, kind: 'initiative' };
        const prepared = prepareMonsterRoll(base, npc, 'Oste', 'public', { skill: 'perception', bonus: 0 });
        expect(prepared.monsterIsNpc).toBe(true);
        expect('monsterIsNpc' in prepareMonsterRoll(base, normal, 'Lupo', 'public')).toBe(false);
        const identity = { uid: 'gm', rollerName: 'GM', characterName: 'Oste', perception: 0, visibility: 'public' as const };
        const payload = sessionRollPayload(prepared, identity);
        expect(payload.monsterIsNpc).toBe(true);
        expect(SESSION_ROLL_FIELDS).toContain('monsterIsNpc');
        expect(monsterInitiativeEntry(payload).isNpc).toBe(true);
        expect('isNpc' in monsterInitiativeEntry(roll())).toBe(false);
        // tiro segreto mostrato in tabella dal GM
        expect(showMonsterRoll({ monsters: [], secretRollIds: ['r1'] }, roll({ monsterIsNpc: true })).monsters[0].isNpc).toBe(true);
    });

    it('syncMonsterInitiative: una correzione dei dadi non cancella né ripristina il PNG deciso dal GM', () => {
        const table = [entry({ id: 'r1', monsterId: 'gob', isNpc: true })];
        const corrected = syncMonsterInitiative(table, roll({ total: 18 }), undefined); // il tiro non lo porta più
        expect(corrected[0]).toMatchObject({ total: 18, isNpc: true });
        // il GM l'ha spento dopo il tiro: una correzione tardiva col vecchio valore del tiro non lo riaccende
        const switchedOff = syncMonsterInitiative([entry({ id: 'r1', monsterId: 'gob' })], roll({ total: 18, monsterIsNpc: true }), undefined);
        expect('isNpc' in switchedOff[0]).toBe(false);
        // una voce nuova parte come la creatura
        expect(syncMonsterInitiative([], roll({ monsterIsNpc: true }), undefined)[0].isNpc).toBe(true);
        expect('isNpc' in syncMonsterInitiative([], roll(), undefined)[0]).toBe(false);
    });

    it('l\'iniziativa di gruppo conserva il PNG delle voci', () => {
        const table = [entry({ id: 'a', isNpc: true }), entry({ id: 'b' })];
        const next = applyGroupInitiative(table, [{ memberIds: ['a', 'b'], total: 14, order: 1, rollId: 'g' }]);
        expect(next[0].isNpc).toBe(true);
        expect('isNpc' in next[1]).toBe(false);
    });
});

describe('isNpc: il payload della sessione', () => {
    it('resta nel documento pubblico: lo scorporo di PF/CA/competenze non lo porta via', () => {
        const withStats = entry({ id: 'm1', isNpc: true, hp: { value: 5, max: 9, temp: 0 }, ac: 14, initiativeSkill: 'stealth' });
        const skills = splitMonsterSkills([withStats]);
        const split = splitMonsterStats(skills.monsters);
        expect(split.monsters[0].isNpc).toBe(true);
        expect(split.stats.m1).toEqual({ hp: { value: 5, max: 9, temp: 0 }, ac: 14 });
        expect(JSON.stringify(split.monsters)).not.toContain('"hp"');
    });

    it('il documento serializzato non porta mai isNpc false né undefined', () => {
        const table = setCombatantNpc(setCombatantNpc([entry({ id: 'a' })], 'a', true), 'a', false);
        expect(JSON.stringify(table)).not.toContain('isNpc');
        const fromCopies = addMonsterCopies([], { name: 'Lupo', dex: 0, isNpc: false }, 1, () => 'x', 1);
        expect(JSON.stringify(fromCopies)).not.toContain('isNpc');
    });

    it('la creatura dell\'archivio: cleanGMMonster tiene isNpc solo se true (importazione e cloud)', () => {
        const base = { ...createGMMonster(), name: 'Oste' };
        expect(cleanGMMonster({ ...base, isNpc: true }).isNpc).toBe(true);
        expect('isNpc' in cleanGMMonster({ ...base, isNpc: false })).toBe(false);
        expect('isNpc' in cleanGMMonster({ ...base, isNpc: 'sì' as unknown as boolean })).toBe(false);
        expect('isNpc' in cleanGMMonster(base)).toBe(false);
    });
});
