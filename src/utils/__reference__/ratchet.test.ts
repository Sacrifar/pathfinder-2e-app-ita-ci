/**
 * Prova dell'infrastruttura del ratchet (ratchet.ts): una `known` su un grado (o su altri campi non numerici di scheda)
 * viene rispettata, e una `known` superflua o non più vera fa fallire il test.
 */
import { describe, it, expect } from 'vitest';
import { checkField } from './ratchet';
import type { KnownDiff } from './referenceSpec';

const known = (k: Partial<KnownDiff> & Pick<KnownDiff, 'field' | 'sheet'>): KnownDiff => ({ level: 5, bug: 'BTEST', ...k });
const ctx = (list: KnownDiff[] | undefined, level = 5) => ({ specId: 'prova', level, known: list });

describe('ratchet delle divergenze note', () => {
    it('senza known: scheda = oracolo passa, scheda ≠ oracolo fallisce (anche per gradi, modificatori, incantesimi)', () => {
        expect(() => checkField(ctx(undefined), 'rank:fortitude', 'E', 'E')).not.toThrow();
        expect(() => checkField(ctx(undefined), 'rank:fortitude', 'T', 'E')).toThrow();
        expect(() => checkField(ctx(undefined), 'mod:str', 4, 4)).not.toThrow();
        expect(() => checkField(ctx(undefined), 'mod:str', 3, 4)).toThrow();
        expect(() => checkField(ctx(undefined), 'spell:ability', 'int', 'int')).not.toThrow();
        expect(() => checkField(ctx(undefined), 'spell:rank', 'T', 'E')).toThrow();
    });

    it('una known su un grado viene rispettata: la scheda sbagliata nota passa', () => {
        const list = [known({ field: 'rank:weapon', sheet: 'E' })];
        expect(() => checkField(ctx(list), 'rank:weapon', 'E', 'M')).not.toThrow();
        // altri livelli e altri campi non sono coperti dalla known
        expect(() => checkField(ctx(list, 10), 'rank:weapon', 'E', 'M')).toThrow();
        expect(() => checkField(ctx(list), 'rank:armor', 'E', 'M')).toThrow();
    });

    it('known superflua (scheda già uguale all\'oracolo) fa fallire il ratchet', () => {
        const list = [known({ field: 'rank:weapon', sheet: 'M' })];
        expect(() => checkField(ctx(list), 'rank:weapon', 'M', 'M')).toThrow();
    });

    it('known non più vera (la scheda mostra un altro valore sbagliato) fa fallire il ratchet', () => {
        const list = [known({ field: 'mod:dex', sheet: 3 })];
        expect(() => checkField(ctx(list), 'mod:dex', 2, 4)).toThrow();
        expect(() => checkField(ctx(list), 'mod:dex', 3, 4)).not.toThrow();
    });

    it('l\'àncora scritta a mano deve coincidere con l\'oracolo anche con una known', () => {
        const list = [known({ field: 'ac', sheet: 20 })];
        expect(() => checkField(ctx(list), 'ac', 20, { value: 22, why: 'prova' }, 22)).not.toThrow();
        expect(() => checkField(ctx(list), 'ac', 20, { value: 22, why: 'prova' }, 21)).toThrow();
    });
});
