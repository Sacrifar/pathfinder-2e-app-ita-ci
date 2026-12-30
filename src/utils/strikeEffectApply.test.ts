import { describe, expect, it, vi } from 'vitest';
import { applyConditionOp, applyPlayerConditionOp, sanitizeConditions, type CombatantCondition, type ConditionOp, type PlayerConditions } from '../services/gmCombatantConditions';
import { applyConditionsToTarget, buildStrikeApplyTargets, conditionOpsFor, strikeApplyKey } from './strikeEffectApply';

/** Tabella in memoria che si comporta come i due servizi di sessione: stessa `applyConditionOp`, nessuna scrittura (e risposta `false`) se la riga/il membro non c'è. */
function fakeTable(rows: Record<string, CombatantCondition[]>, members: string[]) {
    const state = { rows: { ...rows }, players: {} as PlayerConditions, writes: 0 };
    return {
        state,
        onMonsterCondition: async (id: string, op: ConditionOp) => {
            if (!(id in state.rows)) return false;
            state.rows[id] = applyConditionOp(state.rows[id], op);
            state.writes++;
            return true;
        },
        onPlayerCondition: async (uid: string, op: ConditionOp) => {
            if (!members.includes(uid)) return false;
            state.players = applyPlayerConditionOp(state.players, uid, op);
            state.writes++;
            return true;
        },
    };
}

describe('conditionOpsFor', () => {
    it('una add per condizione, senza duplicati; il valore solo dove la condizione ne ha uno', () => {
        expect(conditionOpsFor(['grabbed'])).toEqual([{ type: 'add', id: 'grabbed' }]);
        expect(conditionOpsFor(['grabbed', 'grabbed', 'prone'])).toEqual([{ type: 'add', id: 'grabbed' }, { type: 'add', id: 'prone' }]);
        expect(conditionOpsFor(['frightened'])).toEqual([{ type: 'add', id: 'frightened', value: 1 }]);
        expect(conditionOpsFor([])).toEqual([]);
    });

    it('Trattenuto sostituisce Afferrato: prima si toglie Afferrato, poi si aggiunge Trattenuto', () => {
        expect(conditionOpsFor(['restrained'])).toEqual([{ type: 'remove', id: 'grabbed' }, { type: 'add', id: 'restrained' }]);
        // se le due arrivano insieme non si tocca nulla (lo decide chi le propone)
        expect(conditionOpsFor(['grabbed', 'restrained'])).toEqual([{ type: 'add', id: 'grabbed' }, { type: 'add', id: 'restrained' }]);
    });

    it('sul bersaglio già Afferrato, il successo critico lascia solo Trattenuto', async () => {
        const table = fakeTable({ m1: [{ id: 'grabbed' }, { id: 'prone' }] }, []);
        await applyConditionsToTarget(table, { kind: 'monster', id: 'm1' }, ['restrained']);
        expect(table.state.rows.m1).toEqual([{ id: 'prone' }, { id: 'restrained' }]);
    });
});

describe('strikeApplyKey', () => {
    it('cambia a ogni tiro nuovo e a ogni esito diverso, resta uguale a parità di tiro ed esito', () => {
        expect(strikeApplyKey('r1', ['grabbed'])).toBe(strikeApplyKey('r1', ['grabbed']));
        expect(strikeApplyKey('r1', ['grabbed'])).not.toBe(strikeApplyKey('r2', ['grabbed']));
        expect(strikeApplyKey('r1', ['grabbed'])).not.toBe(strikeApplyKey('r1', ['restrained']));
        expect(strikeApplyKey(undefined, ['prone'])).toBe(':prone');
    });
});

describe('applyConditionsToTarget', () => {
    it('«Applica Afferrato» a una riga aggiunge { id: grabbed } una volta sola; il secondo clic non duplica', async () => {
        const table = fakeTable({ m1: [] }, []);
        await applyConditionsToTarget(table, { kind: 'monster', id: 'm1' }, ['grabbed']);
        await applyConditionsToTarget(table, { kind: 'monster', id: 'm1' }, ['grabbed']);
        expect(sanitizeConditions(table.state.rows.m1)).toEqual([{ id: 'grabbed' }]);
    });

    it('riga rimossa nel frattempo: nessuna scrittura', async () => {
        const table = fakeTable({ m1: [] }, []);
        // risponde false: la finestra non deve dire «applicato»
        expect(await applyConditionsToTarget(table, { kind: 'monster', id: 'gone' }, ['grabbed'])).toBe(false);
        expect(table.state.writes).toBe(0);
        expect(table.state.rows).toEqual({ m1: [] });
        expect(await applyConditionsToTarget(table, { kind: 'player', id: 'ghost' }, ['grabbed'])).toBe(false);
        expect(await applyConditionsToTarget(table, { kind: 'monster', id: 'm1' }, ['grabbed'])).toBe(true);
    });

    it('un gestore che non risponde nulla (void) conta come applicato; false al primo passo ferma gli altri', async () => {
        expect(await applyConditionsToTarget({ onMonsterCondition: () => undefined, onPlayerCondition: () => undefined }, { kind: 'monster', id: 'x' }, ['prone'])).toBe(true);
        const onMonsterCondition = vi.fn(async () => false);
        expect(await applyConditionsToTarget({ onMonsterCondition, onPlayerCondition: vi.fn() }, { kind: 'monster', id: 'x' }, ['restrained'])).toBe(false);
        expect(onMonsterCondition).toHaveBeenCalledTimes(1);
    });

    it('applicato a un PG: scrive in playerConditions per quell\'uid e non tocca le righe-mostro', async () => {
        const table = fakeTable({ m1: [] }, ['u1', 'u2']);
        await applyConditionsToTarget(table, { kind: 'player', id: 'u1' }, ['restrained']);
        expect(table.state.players).toEqual({ u1: [{ id: 'restrained' }] });
        expect(table.state.rows).toEqual({ m1: [] });
        await applyConditionsToTarget(table, { kind: 'player', id: 'ghost' }, ['restrained']);
        expect(table.state.players).toEqual({ u1: [{ id: 'restrained' }] });
    });

    it('instrada ogni bersaglio al suo gestore, con l\'operazione add', async () => {
        const onMonsterCondition = vi.fn();
        const onPlayerCondition = vi.fn();
        await applyConditionsToTarget({ onMonsterCondition, onPlayerCondition }, { kind: 'monster', id: 'm1' }, ['prone']);
        await applyConditionsToTarget({ onMonsterCondition, onPlayerCondition }, { kind: 'player', id: 'u1' }, ['prone']);
        expect(onMonsterCondition.mock.calls).toEqual([['m1', { type: 'add', id: 'prone' }]]);
        expect(onPlayerCondition.mock.calls).toEqual([['u1', { type: 'add', id: 'prone' }]]);
    });
});

describe('buildStrikeApplyTargets', () => {
    const rows = [{ id: 'a', name: 'Lupo', total: 18 }, { id: 'b', name: 'Lupo', total: 14 }, { id: 'c', name: 'Orco', total: 9 }];
    const players = [{ uid: 'u1', characterName: 'Aldo' }];

    it('esclude l\'attaccante ma conserva il numero d\'ordine tra tutti gli omonimi (con l\'iniziativa): «Lupo (2)» resta la stessa riga', () => {
        const result = buildStrikeApplyTargets({ rows, excludeRowId: 'a', players });
        expect(result.monsters).toEqual([{ id: 'b', label: 'Lupo (2) · 14' }, { id: 'c', label: 'Orco · 9' }]);
        expect(result.players).toEqual([{ id: 'u1', label: 'Aldo' }]);
        expect(buildStrikeApplyTargets({ rows, players }).monsters.map(m => m.label)).toEqual(['Lupo (1) · 18', 'Lupo (2) · 14', 'Orco · 9']);
    });

    it('un solo omonimo rimasto dopo l\'esclusione non perde il numero; senza iniziativa niente suffisso', () => {
        expect(buildStrikeApplyTargets({ rows: [{ id: 'a', name: 'Lupo' }, { id: 'b', name: 'Lupo' }], excludeRowId: 'b', players: [] }).monsters)
            .toEqual([{ id: 'a', label: 'Lupo (1)' }]);
    });

    it('sessione senza GM: nessun PG tra i bersagli', () => {
        expect(buildStrikeApplyTargets({ rows, players, gmless: true }).players).toEqual([]);
    });
});
