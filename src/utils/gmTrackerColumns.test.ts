import { describe, expect, it } from 'vitest';
import { DEFAULT_TRACKER_COLUMNS, effectiveTrackerColumns, TRACKER_COLUMNS_STORAGE_KEY, parseTrackerColumns, readTrackerColumns, writeTrackerColumns } from './gmTrackerColumns';

const memory = (initial?: string) => {
    const data = new Map<string, string>();
    if (initial !== undefined) data.set(TRACKER_COLUMNS_STORAGE_KEY, initial);
    return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); } };
};

describe('F6 L15: colonne del tracker GM', () => {
    it('nessun valore salvato → tutte visibili', () => {
        expect(readTrackerColumns(memory())).toEqual({ hp: true, ac: true, conditions: true, note: true });
    });
    it('valori corrotti → default: JSON rotto, array, numero, null', () => {
        for (const raw of ['{rotto', '[1,2]', '42', 'null', '"testo"', '']) {
            expect(parseTrackerColumns(raw)).toEqual(DEFAULT_TRACKER_COLUMNS);
        }
    });
    it('un campo di tipo sbagliato torna al default, gli altri restano', () => {
        expect(parseTrackerColumns('{"hp":false,"ac":"no","conditions":0,"note":false}')).toEqual({ hp: false, ac: true, conditions: true, note: false });
    });
    it('chiavi sconosciute ignorate e non salvate', () => {
        const store = memory();
        writeTrackerColumns({ hp: false, ac: true, conditions: true, note: true, extra: 1 } as never, store);
        expect(JSON.parse(store.data.get(TRACKER_COLUMNS_STORAGE_KEY)!)).toEqual({ hp: false, ac: true, conditions: true, note: true });
    });
    it('scrivere e rileggere: PF e commento nascosti persistono', () => {
        const store = memory();
        expect(writeTrackerColumns({ hp: false, ac: true, conditions: true, note: false }, store)).toBe(true);
        expect(readTrackerColumns(store)).toEqual({ hp: false, ac: true, conditions: true, note: false });
    });
    it('memoria assente o che lancia: letture ai default, scrittura false, nessuna eccezione', () => {
        const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('full'); } };
        expect(readTrackerColumns(throwing)).toEqual(DEFAULT_TRACKER_COLUMNS);
        expect(writeTrackerColumns({ ...DEFAULT_TRACKER_COLUMNS }, throwing)).toBe(false);
        expect(readTrackerColumns(null)).toEqual(DEFAULT_TRACKER_COLUMNS);
        expect(writeTrackerColumns({ ...DEFAULT_TRACKER_COLUMNS }, null)).toBe(false);
    });
    it('senza interruttori (nessun editor delle statistiche) tutte le colonne restano visibili anche con preferenze che le nascondono', () => {
        const hidden = { hp: false, ac: false, conditions: false, note: false };
        expect(effectiveTrackerColumns(hidden, false)).toEqual(DEFAULT_TRACKER_COLUMNS);
        expect(effectiveTrackerColumns(hidden, true)).toEqual(hidden);
    });
    it('il risultato non condivide l\'oggetto dei default (modificarlo non li cambia)', () => {
        const columns = parseTrackerColumns(null);
        columns.hp = false;
        expect(DEFAULT_TRACKER_COLUMNS.hp).toBe(true);
    });
});
