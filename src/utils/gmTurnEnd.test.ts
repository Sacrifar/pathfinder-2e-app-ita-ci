import { describe, expect, it } from 'vitest';
import { applyConditionOp, damageFormulaAverage, persistentDamageOutranking, sameConditions, sanitizeConditions, type CombatantCondition } from '../services/gmCombatantConditions';
import {
    persistentDamageItems, persistentEndOp, persistentFlatCheckEnds, planTurnEndDrop, planTurnEndUndo, recordTurnEndTick, rollTotalFor, takeTurnEndTick, turnEndMark,
    type DroppedCondition,
} from './gmTurnEnd';

const apply = (conditions: CombatantCondition[], ops: ReturnType<typeof planTurnEndDrop>['ops']) => ops.reduce<CombatantCondition[]>((list, op) => applyConditionOp(list, op), conditions);
const T1 = turnEndMark(1, 'g'); // «1:g»: il turno del Goblin nel round 1
const plan = (conditions: CombatantCondition[]) => planTurnEndDrop(conditions, T1);
const undoOps = (dropped?: DroppedCondition[], turn = T1) => planTurnEndUndo(dropped, turn);

describe('B475: Spaventato cala di 1 alla fine del turno', () => {
    it('Spaventato 2 → 1 (col marcatore del turno); da 1 → condizione rimossa', () => {
        const two = plan([{ id: 'frightened', value: 2 }]);
        expect(two.dropped).toEqual([{ id: 'frightened', from: 2 }]);
        expect(apply([{ id: 'frightened', value: 2 }], two.ops)).toEqual([{ id: 'frightened', value: 1, droppedAt: T1 }]);
        const one = plan([{ id: 'frightened', value: 1 }]);
        expect(apply([{ id: 'frightened', value: 1 }], one.ops)).toEqual([]);
    });

    it('idempotente: un secondo Avanti sullo stesso turno non cala di nuovo, un altro turno sì', () => {
        const once = apply([{ id: 'frightened', value: 2 }], plan([{ id: 'frightened', value: 2 }]).ops);
        // anche con le props vecchie (nessun marcatore ancora visibile) lo scrittore rilegge e salta
        expect(apply(once, plan([{ id: 'frightened', value: 2 }]).ops)).toEqual([{ id: 'frightened', value: 1, droppedAt: T1 }]);
        // con il marcatore visibile il piano è vuoto
        expect(plan(once)).toEqual({ ops: [], dropped: [] });
        // il turno del round dopo cala (e ricorda il nuovo turno)
        expect(apply(once, planTurnEndDrop(once, turnEndMark(2, 'g')).ops)).toEqual([]);
    });

    it('il marcatore sopravvive alla lettura dal documento; dati vecchi senza marcatore si caricano', () => {
        expect(sanitizeConditions([{ id: 'frightened', value: 1, droppedAt: T1 }])).toEqual([{ id: 'frightened', value: 1, droppedAt: T1 }]);
        expect(sanitizeConditions([{ id: 'frightened', value: 2 }])).toEqual([{ id: 'frightened', value: 2 }]);
        // un marcatore non valido o su un'altra condizione si scarta
        expect(sanitizeConditions([{ id: 'frightened', value: 2, droppedAt: 'x y' }, { id: 'sickened', value: 1, droppedAt: T1 }])).toEqual([{ id: 'frightened', value: 2 }, { id: 'sickened', value: 1 }]);
        expect(sameConditions([{ id: 'frightened', value: 1 }], [{ id: 'frightened', value: 1, droppedAt: T1 }])).toBe(false);
    });

    it('una modifica a mano del GM toglie il marcatore', () => {
        const list: CombatantCondition[] = [{ id: 'frightened', value: 1, droppedAt: T1 }];
        expect(applyConditionOp(list, { type: 'add', id: 'frightened', value: 3 })).toEqual([{ id: 'frightened', value: 3 }]);
    });

    it('le altre condizioni non cambiano (Malato, Stordito, Rallentato, Condannato, Prono, Danni persistenti)', () => {
        const list: CombatantCondition[] = [
            { id: 'sickened', value: 2 }, { id: 'stunned', value: 1 }, { id: 'slowed', value: 1 }, { id: 'doomed', value: 1 },
            { id: 'prone' }, { id: 'persistent-damage', formula: '1d6', damageType: 'fire' },
        ];
        const p = plan(list);
        expect(p).toEqual({ ops: [], dropped: [] });
        expect(apply(list, p.ops)).toEqual(list);
    });

    it('Spaventato accanto ad altre condizioni: solo Spaventato cala', () => {
        const list: CombatantCondition[] = [{ id: 'prone' }, { id: 'frightened', value: 3 }, { id: 'sickened', value: 1 }];
        expect(apply(list, plan(list).ops)).toEqual([{ id: 'prone' }, { id: 'frightened', value: 2, droppedAt: T1 }, { id: 'sickened', value: 1 }]);
    });

    it('nessuna condizione → piano vuoto', () => {
        expect(planTurnEndDrop(undefined, T1)).toEqual({ ops: [], dropped: [] });
        expect(planTurnEndDrop([], T1)).toEqual({ ops: [], dropped: [] });
    });

    describe('tornare indietro col turno', () => {
        it('rida il valore: 2 → 1 → di nuovo 2 (senza marcatore); 1 → rimosso → di nuovo 1 (lo ricorda la storia)', () => {
            const a = [{ id: 'frightened', value: 2 }];
            const planA = plan(a);
            const afterA = apply(a, planA.ops);
            expect(apply(afterA, undoOps(planA.dropped))).toEqual(a);
            const b = [{ id: 'frightened', value: 1 }];
            const planB = plan(b);
            const afterB = apply(b, planB.ops);
            expect(afterB).toEqual([]);
            expect(apply(afterB, undoOps(planB.dropped))).toEqual(b);
        });

        it('Indietro senza marcatore (altro turno, o valore cambiato a mano) → invariato', () => {
            expect(apply([{ id: 'frightened', value: 2 }], undoOps())).toEqual([{ id: 'frightened', value: 2 }]);
            expect(apply([{ id: 'frightened', value: 1, droppedAt: '2:g' }], undoOps())).toEqual([{ id: 'frightened', value: 1, droppedAt: '2:g' }]);
            // nessuna voce e nessuna storia: non si inventa nulla
            expect(apply([], undoOps())).toEqual([]);
            // Spaventato 1 rimosso ma ora il GM l'ha rimesso a 3: non si tocca
            expect(apply([{ id: 'frightened', value: 3 }], undoOps([{ id: 'frightened', from: 1 }]))).toEqual([{ id: 'frightened', value: 3 }]);
        });

        it('funziona anche dopo una ricarica (nessuna storia: basta il marcatore nel dato)', () => {
            expect(apply([{ id: 'frightened', value: 1, droppedAt: T1 }], undoOps(undefined))).toEqual([{ id: 'frightened', value: 2 }]);
        });

        it('un ciclo avanti-indietro-avanti dà un solo calo', () => {
            let history = recordTurnEndTick([], { id: 'g', round: 1, dropped: [] });
            let list: CombatantCondition[] = [{ id: 'frightened', value: 3 }];
            // fine turno del Goblin (round 1)
            let p = plan(list);
            list = apply(list, p.ops);
            history = recordTurnEndTick(history, { id: 'g', round: 1, dropped: p.dropped });
            expect(list).toEqual([{ id: 'frightened', value: 2, droppedAt: T1 }]);
            // turno precedente: si torna al Goblin (round 1)
            const taken = takeTurnEndTick(history, 'g', 1);
            history = taken.rest;
            list = apply(list, undoOps(taken.tick!.dropped));
            expect(list).toEqual([{ id: 'frightened', value: 3 }]);
            // di nuovo avanti: un solo calo
            p = plan(list);
            list = apply(list, p.ops);
            expect(list).toEqual([{ id: 'frightened', value: 2, droppedAt: T1 }]);
        });

        it('Avanti e subito Indietro prima dello snapshot, poi un altro Avanti: cala una volta sola', () => {
            // le tre scritture arrivano in coda con le props ancora vecchie (Spaventato 2): ognuna è valutata sulla lista letta al momento
            const stale: CombatantCondition[] = [{ id: 'frightened', value: 2 }];
            const first = plan(stale);
            const back = undoOps(first.dropped);
            const second = plan(stale);
            expect(apply(stale, [...first.ops, ...back, ...second.ops])).toEqual([{ id: 'frightened', value: 1, droppedAt: T1 }]);
        });
    });

    describe('storia dei fine turno', () => {
        it('ricorda per combattente e round, sostituisce, e non tiene i fine turno senza calo', () => {
            const d: DroppedCondition[] = [{ id: 'frightened', from: 2 }];
            let h = recordTurnEndTick([], { id: 'a', round: 1, dropped: d });
            h = recordTurnEndTick(h, { id: 'a', round: 2, dropped: d });
            h = recordTurnEndTick(h, { id: 'b', round: 1, dropped: [] });
            expect(h.map(t => `${t.id}@${t.round}`)).toEqual(['a@1', 'a@2']);
            expect(takeTurnEndTick(h, 'a', 1).tick?.round).toBe(1);
            expect(takeTurnEndTick(h, 'a', 1).rest.map(t => t.round)).toEqual([2]);
            expect(takeTurnEndTick(h, 'zz', 1).tick).toBeUndefined();
            expect(recordTurnEndTick(h, { id: 'a', round: 1, dropped: [] }).map(t => t.round)).toEqual([2]);
        });

        it('è limitata', () => {
            let h: ReturnType<typeof recordTurnEndTick> = [];
            for (let i = 0; i < 200; i++) h = recordTurnEndTick(h, { id: 'a', round: i + 1, dropped: [{ id: 'frightened', from: 1 }] });
            expect(h.length).toBeLessThanOrEqual(60);
            expect(h[h.length - 1].round).toBe(200);
        });
    });
});

describe('B476: totale del tiro dei danni persistenti', () => {
    const base = { formula: '1d6', total: 4, rolls: [] };
    it('in volo → nessun totale; fermo → quello vero; registro svuotato → ultimo visto, poi quello pre-tirato', () => {
        expect(rollTotalFor({ ...base, landed: false }, undefined, { total: 3 })).toBeUndefined();
        expect(rollTotalFor({ ...base, landed: true }, undefined, { total: 3 })).toBe(4);
        expect(rollTotalFor(undefined, 5, { total: 3 })).toBe(5);
        expect(rollTotalFor(undefined, undefined, { total: 3 })).toBe(3);
        expect(rollTotalFor(undefined, undefined, undefined)).toBeUndefined();
    });
});

describe('B476: danni persistenti nel tracker', () => {
    const burning: CombatantCondition = { id: 'persistent-damage', formula: '1d6', damageType: 'fire' };

    it('si aggiungono con formula e tipo, uno per tipo di danno', () => {
        let list = applyConditionOp([], { type: 'add', id: 'persistent-damage', formula: '1d6', damageType: 'fire' });
        expect(list).toEqual([burning]);
        list = applyConditionOp(list, { type: 'add', id: 'persistent-damage', formula: '2 d 4'.replace(/ /g, ''), damageType: 'bleed' });
        expect(list.map(c => c.damageType)).toEqual(['fire', 'bleed']);
        // stesso tipo, più alto: sostituisce, non duplica
        list = applyConditionOp(list, { type: 'add', id: 'persistent-damage', formula: '2d6', damageType: 'fire' });
        expect(list).toEqual([{ id: 'persistent-damage', formula: '2d6', damageType: 'fire' }, { id: 'persistent-damage', formula: '2d4', damageType: 'bleed' }]);
    });

    describe('stesso tipo: resta il più alto (Player Core p. 445)', () => {
        const add = (list: CombatantCondition[], formula: string, damageType = 'fire') => applyConditionOp(list, { type: 'add', id: 'persistent-damage', formula, damageType });
        const fire = (formula: string): CombatantCondition => ({ id: 'persistent-damage', formula, damageType: 'fire' });

        it('medie delle formule', () => {
            expect(damageFormulaAverage('1d6')).toBe(3.5);
            expect(damageFormulaAverage('2d6')).toBe(7);
            expect(damageFormulaAverage('2d8+3')).toBe(12);
            expect(damageFormulaAverage('4')).toBe(4);
            expect(damageFormulaAverage(undefined)).toBe(0);
        });

        it('1d6 poi 2d6 fuoco → 2d6; 2d6 poi 1d4 fuoco → resta 2d6', () => {
            expect(add([fire('1d6')], '2d6')).toEqual([fire('2d6')]);
            expect(add([fire('2d6')], '1d4')).toEqual([fire('2d6')]);
            // pari: resta l'esistente
            expect(add([fire('1d6')], '1d6')).toEqual([fire('1d6')]);
            expect(add([fire('2d6')], '7')).toEqual([fire('2d6')]);
            // un fisso più alto di una formula la sostituisce
            expect(add([fire('1d6')], '4')).toEqual([fire('4')]);
        });

        it('il modulo sa che resta quella esistente (persistentDamageOutranking)', () => {
            expect(persistentDamageOutranking([fire('2d6')], '1d4', 'fire')).toEqual(fire('2d6'));
            expect(persistentDamageOutranking([fire('1d6')], '2d6', 'fire')).toBeUndefined();
            expect(persistentDamageOutranking([fire('2d6')], '1d4', 'bleed')).toBeUndefined();
            expect(persistentDamageOutranking(undefined, '1d4', 'fire')).toBeUndefined();
        });

        it('tipi diversi coesistono', () => {
            expect(add([fire('2d6')], '1d4', 'bleed')).toEqual([fire('2d6'), { id: 'persistent-damage', formula: '1d4', damageType: 'bleed' }]);
        });

        it('lettura dal documento: due voci dello stesso tipo → la più alta, in qualunque ordine', () => {
            expect(sanitizeConditions([fire('2d6'), fire('1d4')])).toEqual([fire('2d6')]);
            expect(sanitizeConditions([fire('1d4'), fire('2d6')])).toEqual([fire('2d6')]);
        });
    });

    it('formula o tipo non validi: non si aggiunge nulla', () => {
        expect(applyConditionOp([], { type: 'add', id: 'persistent-damage', formula: 'abc', damageType: 'fire' })).toEqual([]);
        expect(applyConditionOp([], { type: 'add', id: 'persistent-damage', formula: '1d6', damageType: 'Fire!' })).toEqual([]);
    });

    it('si rimuove solo quello del tipo indicato', () => {
        const list: CombatantCondition[] = [burning, { id: 'persistent-damage', formula: '1d4', damageType: 'bleed' }, { id: 'frightened', value: 1 }];
        expect(applyConditionOp(list, { type: 'remove', id: 'persistent-damage', damageType: 'fire' })).toEqual([list[1], list[2]]);
    });

    it('la lettura dal documento tiene formula e tipo, scarta i valori non validi', () => {
        expect(sanitizeConditions([burning, { id: 'persistent-damage', formula: 'x', damageType: 'fire' }])).toEqual([burning]);
        // una voce vecchia, senza formula né tipo, resta leggibile
        expect(sanitizeConditions([{ id: 'persistent-damage' }])).toEqual([{ id: 'persistent-damage' }]);
    });

    it('1d6 fuoco presente a fine turno → una voce del promemoria con formula e tipo; assenti → nessuna', () => {
        expect(persistentDamageItems([{ id: 'frightened', value: 1 }, burning])).toEqual([{ key: 'persistent-damage:fire', formula: '1d6', damageType: 'fire' }]);
        expect(persistentDamageItems([{ id: 'frightened', value: 1 }])).toEqual([]);
        expect(persistentDamageItems(undefined)).toEqual([]);
        // una voce vecchia senza formula resta nel promemoria (prova semplice e rimozione sì, tiro no)
        expect(persistentDamageItems([{ id: 'persistent-damage' }])).toEqual([{ key: 'persistent-damage:' }]);
    });

    it('prova semplice CD 15: 15 o più → il danno finisce, 14 → no; con aiuto adatto CD 10', () => {
        expect(persistentFlatCheckEnds(15)).toBe(true);
        expect(persistentFlatCheckEnds(20)).toBe(true);
        expect(persistentFlatCheckEnds(14)).toBe(false);
        expect(persistentFlatCheckEnds(10, true)).toBe(true);
        expect(persistentFlatCheckEnds(9, true)).toBe(false);
    });

    it('la rimozione al clic toglie quella voce e lascia le altre', () => {
        const list: CombatantCondition[] = [burning, { id: 'persistent-damage', formula: '1d4', damageType: 'bleed' }];
        const [item] = persistentDamageItems(list);
        expect(applyConditionOp(list, persistentEndOp(item))).toEqual([list[1]]);
    });
});
