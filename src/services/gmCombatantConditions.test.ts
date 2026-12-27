import { describe, expect, it } from 'vitest';
import { addCondition, applyConditionOp, applyPlayerConditionOp, maxConditionValue, parseConditionValue, readPlayerConditions, removeCondition, sameConditions, samePlayerConditions, sanitizeConditions, sanitizePlayerConditions, type CombatantCondition } from './gmCombatantConditions';

describe('condizioni informative sui PG (F6 L17-10)', () => {
    const stored = { u1: [{ id: 'grabbed' }, { id: 'frightened', value: 2 }], u2: [{ id: 'prone' }] };
    it('round-trip: una mappa valida resta identica dopo sanitize (e dopo JSON, come nel documento)', () => {
        expect(sanitizePlayerConditions(stored)).toEqual(stored);
        expect(sanitizePlayerConditions(JSON.parse(JSON.stringify(sanitizePlayerConditions(stored))))).toEqual(stored);
    });
    it('sanitize scarta voci rovinate, liste vuote e uid malformati', () => {
        const dirty = { u1: [{ id: 'prone' }, { id: 7 }, null, { id: 'frightened', value: 'x' }], u2: [], u3: 'x', 'a/b': [{ id: 'prone' }], '': [{ id: 'prone' }] };
        expect(sanitizePlayerConditions(dirty)).toEqual({ u1: [{ id: 'prone' }] });
        for (const raw of [undefined, null, 'x', 3, [], [{ id: 'prone' }]]) expect(sanitizePlayerConditions(raw)).toEqual({});
    });
    it('un uid che non è più tra i membri viene ignorato in lettura', () => {
        expect(readPlayerConditions({ playerConditions: stored }, ['u2', 'u9'])).toEqual({ u2: [{ id: 'prone' }] });
        expect(readPlayerConditions({ playerConditions: stored }, [])).toEqual({});
    });
    it('in una sessione gmless il campo è ignorato, anche se presente', () => {
        expect(readPlayerConditions({ gmless: true, playerConditions: stored }, ['u1', 'u2'])).toEqual({});
        expect(readPlayerConditions(null, ['u1'])).toEqual({});
        expect(readPlayerConditions({}, ['u1'])).toEqual({});
    });
    it('Morente e Condannato arrivano al massimo a 4, come per i mostri; sopra è rifiutato e non cambia nulla', () => {
        const dying4 = applyPlayerConditionOp({}, 'u1', { type: 'add', id: 'dying', value: 4 });
        expect(dying4).toEqual({ u1: [{ id: 'dying', value: 4 }] });
        expect(applyPlayerConditionOp(dying4, 'u1', { type: 'add', id: 'dying', value: 5 })).toEqual(dying4);
        const doomed = applyPlayerConditionOp({}, 'u1', { type: 'add', id: 'doomed', value: 4 });
        expect(applyPlayerConditionOp(doomed, 'u1', { type: 'add', id: 'doomed', value: 5 })).toEqual(doomed);
        expect(applyPlayerConditionOp({}, 'u1', { type: 'add', id: 'frightened', value: 9 })).toEqual({ u1: [{ id: 'frightened', value: 9 }] });
    });
    it('applyPlayerConditionOp aggiunge, aggiorna senza duplicare e toglie la chiave a lista vuota', () => {
        const a = applyPlayerConditionOp(undefined, 'u1', { type: 'add', id: 'frightened', value: 2 });
        const b = applyPlayerConditionOp(a, 'u1', { type: 'add', id: 'frightened', value: 3 });
        expect(b).toEqual({ u1: [{ id: 'frightened', value: 3 }] });
        expect(a).toEqual({ u1: [{ id: 'frightened', value: 2 }] });
        expect(applyPlayerConditionOp(stored, 'u2', { type: 'remove', id: 'prone' })).toEqual({ u1: stored.u1 });
        expect(applyPlayerConditionOp(stored, 'u1', { type: 'remove', id: 'blinded' })).toEqual(stored);
        expect(applyPlayerConditionOp({}, 'a/b', { type: 'add', id: 'prone' })).toEqual({});
    });
    it('uid come __proto__, constructor, prototype sono rifiutati; toString & co. si comportano come uid normali', () => {
        const withProto = JSON.parse('{"__proto__":[{"id":"prone"}],"constructor":[{"id":"prone"}],"prototype":[{"id":"prone"}],"u1":[{"id":"prone"}]}');
        expect(sanitizePlayerConditions(withProto)).toEqual({ u1: [{ id: 'prone' }] });
        for (const bad of ['__proto__', 'constructor', 'prototype']) {
            expect(applyPlayerConditionOp({}, bad, { type: 'add', id: 'prone' })).toEqual({});
            expect(Object.getPrototypeOf(applyPlayerConditionOp(stored, bad, { type: 'add', id: 'prone' }))).toBe(Object.prototype);
        }
        // un uid che coincide con un metodo di Object.prototype non eredita nulla
        const added = applyPlayerConditionOp({}, 'toString', { type: 'add', id: 'prone' });
        expect(added).toEqual({ toString: [{ id: 'prone' }] });
        expect(applyPlayerConditionOp(stored, 'hasOwnProperty', { type: 'remove', id: 'prone' })).toEqual(stored);
        expect(samePlayerConditions({}, { toString: [{ id: 'prone' }] })).toBe(false);
    });
    it('samePlayerConditions: campo assente = mappa vuota, mappa diversa non coincide', () => {
        expect(samePlayerConditions({}, undefined)).toBe(true);
        expect(samePlayerConditions(stored, stored)).toBe(true);
        expect(samePlayerConditions({ u1: stored.u1 }, stored)).toBe(false);
        expect(samePlayerConditions({}, 'x')).toBe(false);
    });
});

describe('addCondition (F6 L4)', () => {
    it('una condizione con valore entra con il valore', () => {
        expect(addCondition([], 'frightened', 2)).toEqual([{ id: 'frightened', value: 2 }]);
    });
    it('riaggiungerla con un valore più alto aggiorna invece di duplicare', () => {
        const list = addCondition([], 'frightened', 2);
        const next = addCondition(list, 'frightened', 3);
        expect(next).toEqual([{ id: 'frightened', value: 3 }]);
        expect(list).toEqual([{ id: 'frightened', value: 2 }]); // l'originale non cambia
    });
    it('con un valore più basso lo abbassa e mantiene la posizione', () => {
        const list: CombatantCondition[] = [{ id: 'frightened', value: 3 }, { id: 'prone' }, { id: 'sickened', value: 1 }];
        expect(addCondition(list, 'frightened', 1)).toEqual([{ id: 'frightened', value: 1 }, { id: 'prone' }, { id: 'sickened', value: 1 }]);
    });
    it('la stessa condizione con lo stesso valore restituisce la stessa lista', () => {
        const list = addCondition([], 'frightened', 2);
        expect(addCondition(list, 'frightened', 2)).toBe(list);
    });
    it('una condizione senza valore entra senza `value`', () => {
        const next = addCondition([], 'prone');
        expect(next).toEqual([{ id: 'prone' }]);
        expect('value' in next[0]).toBe(false);
    });
    it('un valore non numerico è rifiutato: lista invariata, nessun azzeramento', () => {
        expect(addCondition([], 'frightened', 'abc')).toEqual([]);
        const list = addCondition([], 'frightened', 2);
        expect(addCondition(list, 'frightened', 'abc')).toBe(list);
    });
    it('un valore fuori da 1..9 o non intero è rifiutato', () => {
        for (const bad of [0, -1, 10, 2.5, NaN, Infinity, '', ' ', {}]) expect(addCondition([], 'frightened', bad)).toEqual([]);
    });
    it('un valore scritto come testo numerico vale come numero', () => {
        expect(addCondition([], 'frightened', '3')).toEqual([{ id: 'frightened', value: 3 }]);
    });
    it('un valore su una condizione senza valore è ignorato', () => {
        expect(addCondition([], 'prone', 2)).toEqual([{ id: 'prone' }]);
    });
    it('una condizione con valore aggiunta senza valore parte da 1', () => {
        expect(addCondition([], 'frightened')).toEqual([{ id: 'frightened', value: 1 }]);
    });
    it('Morente e Condannato arrivano al massimo a 4, le altre a 9', () => {
        expect(addCondition([], 'dying', 4)).toEqual([{ id: 'dying', value: 4 }]);
        expect(addCondition([], 'dying', 5)).toEqual([]);
        expect(addCondition([], 'doomed', 5)).toEqual([]);
        expect(addCondition([], 'doomed', 4)).toEqual([{ id: 'doomed', value: 4 }]);
        expect(addCondition([], 'frightened', 9)).toEqual([{ id: 'frightened', value: 9 }]);
        expect(addCondition([], 'wounded', 9)).toEqual([{ id: 'wounded', value: 9 }]);
        expect(maxConditionValue('dying')).toBe(4);
        expect(maxConditionValue('stunned')).toBe(9);
    });
    it('un id che non è uno slug è rifiutato', () => {
        expect(addCondition([], '')).toEqual([]);
        expect(addCondition([], 'Frightened')).toEqual([]);
        expect(addCondition([], 'a/b')).toEqual([]);
    });
    it('non supera il massimo di condizioni per combattente', () => {
        let list: CombatantCondition[] = [];
        for (let i = 0; i < 40; i++) list = addCondition(list, `custom-${i}`);
        expect(list).toHaveLength(30);
    });
    it('parte da `undefined` (voce senza condizioni)', () => {
        expect(addCondition(undefined, 'prone')).toEqual([{ id: 'prone' }]);
    });
});

describe('removeCondition (F6 L4)', () => {
    it('toglie la condizione e lascia le altre', () => {
        const list: CombatantCondition[] = [{ id: 'frightened', value: 2 }, { id: 'prone' }];
        expect(removeCondition(list, 'frightened')).toEqual([{ id: 'prone' }]);
        expect(list).toHaveLength(2);
    });
    it('se non c\'era restituisce la stessa lista', () => {
        const list: CombatantCondition[] = [{ id: 'prone' }];
        expect(removeCondition(list, 'frightened')).toBe(list);
        expect(removeCondition(undefined, 'frightened')).toEqual([]);
    });
});

describe('parseConditionValue / sanitizeConditions / applyConditionOp', () => {
    it('parseConditionValue accetta solo interi 1..9', () => {
        expect(parseConditionValue(4)).toBe(4);
        expect(parseConditionValue('4')).toBe(4);
        expect(parseConditionValue('abc')).toBeNull();
        expect(parseConditionValue(undefined)).toBeNull();
    });
    it('sanitizeConditions scarta voci non valide e duplicati di un documento pubblico', () => {
        const raw = [{ id: 'frightened', value: 2 }, { id: 'frightened', value: 3 }, { id: 'frightened', value: 'x' }, { id: 7 }, null, 'prone', { id: 'prone', value: 5 }];
        expect(sanitizeConditions(raw)).toEqual([{ id: 'frightened', value: 3 }, { id: 'prone' }]);
        expect(sanitizeConditions('boom')).toEqual([]);
        expect(sanitizeConditions(undefined)).toEqual([]);
    });
    it('applyConditionOp legge con cautela la lista salvata (una stringa o voci rovinate)', () => {
        expect(applyConditionOp('x', { type: 'add', id: 'prone' })).toEqual([{ id: 'prone' }]);
        expect(applyConditionOp([{ id: 7 }, { id: 'frightened', value: 'x' }, { id: 'prone' }], { type: 'add', id: 'blinded' })).toEqual([{ id: 'prone' }, { id: 'blinded' }]);
        expect(applyConditionOp('x', { type: 'remove', id: 'prone' })).toEqual([]);
    });
    it('sameConditions: campo mancante = lista vuota; qualcosa che non è una lista non coincide mai', () => {
        expect(sameConditions([], undefined)).toBe(true);
        expect(sameConditions([{ id: 'prone' }], undefined)).toBe(false);
        expect(sameConditions([], 'x')).toBe(false);
        expect(sameConditions([{ id: 'frightened', value: 2 }], [{ id: 'frightened', value: 2 }])).toBe(true);
        expect(sameConditions([{ id: 'frightened', value: 3 }], [{ id: 'frightened', value: 2 }])).toBe(false);
    });
    it('applyConditionOp applica aggiunta e rimozione', () => {
        const added = applyConditionOp(undefined, { type: 'add', id: 'frightened', value: 2 });
        expect(added).toEqual([{ id: 'frightened', value: 2 }]);
        expect(applyConditionOp(added, { type: 'remove', id: 'frightened' })).toEqual([]);
    });
});
