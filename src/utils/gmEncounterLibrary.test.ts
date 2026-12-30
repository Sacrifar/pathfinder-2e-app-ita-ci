import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import {
    addEncounter, creatureLine, duplicateEncounter, GM_ENCOUNTER_LIBRARY_KEY, loadGMEncounters, MAX_ENCOUNTER_COUNT, MAX_ENCOUNTER_CREATURES,
    planEncounterStart, readGMEncounters, removeEncounter, renameEncounter, saveGMEncounters, sanitizeEncounter, sanitizeEncounterLibrary, updateEncounter,
    type EncounterDraft, type GMEncounter,
} from './gmEncounterLibrary';
import { _resetSafeStorageForTests } from './safeStorage';

const monster = (id: string, level = 1, name = id): GMMonster => ({ ...createGMMonster(), id, name, level });
const draft = (name = 'Imboscata', extra: Partial<EncounterDraft> = {}): EncounterDraft => ({
    name, creatures: [creatureLine(monster('goblin', 1, 'Goblin'), 'Goblin', 3, 'ai lati')], hazards: [{ level: 2, complex: false, name: 'Trappola' }], ...extra,
});
const one = (name = 'Imboscata', now = 100, id = 'e1'): GMEncounter[] => addEncounter([], draft(name), now, id)!;

describe('modello dell\'incontro', () => {
    it('aggiungere salva nome, creature con numero e nota, pericoli e date', () => {
        const [e] = one();
        expect(e).toMatchObject({ id: 'e1', name: 'Imboscata', createdAt: 100, updatedAt: 100 });
        expect(e.creatures).toEqual([{ monsterId: 'goblin', name: 'Goblin', level: 1, count: 3, note: 'ai lati' }]);
        expect(e.hazards).toEqual([{ level: 2, complex: false, name: 'Trappola' }]);
    });

    it('un nome vuoto non si salva', () => {
        expect(addEncounter([], draft('   '), 1, 'x')).toBeUndefined();
    });

    it('duplica: id nuovo, stesso contenuto, subito dopo l\'originale', () => {
        const base = [...one('A', 100, 'a'), ...addEncounter([], draft('B'), 100, 'b')!];
        const next = duplicateEncounter(base, 'a', 'A (copia)', 200, 'a2')!;
        expect(next.map(e => e.id)).toEqual(['a', 'a2', 'b']);
        expect(next[1]).toMatchObject({ name: 'A (copia)', createdAt: 200, updatedAt: 200 });
        expect(next[1].creatures).toEqual(next[0].creatures);
        // la copia e' indipendente: cambiare una non tocca l'altra
        const edited = updateEncounter(next, 'a2', { ...draft('A (copia)'), creatures: [] }, 300)!;
        expect(edited[0].creatures).toHaveLength(1);
        expect(edited[1].creatures).toHaveLength(0);
    });

    it('rinomina cambia il nome e la data di modifica, non l\'id', () => {
        const next = renameEncounter(one(), 'e1', '  Notte al ponte  ', 500)!;
        expect(next[0]).toMatchObject({ id: 'e1', name: 'Notte al ponte', createdAt: 100, updatedAt: 500 });
        expect(renameEncounter(one(), 'e1', '  ', 500)).toBeUndefined();
        expect(renameEncounter(one(), 'manca', 'X', 500)).toBeUndefined();
    });

    it('la data di modifica avanza anche con orologio indietro', () => {
        expect(updateEncounter(one('A', 900), 'e1', draft('A'), 50)![0].updatedAt).toBe(901);
    });

    it('elimina toglie solo l\'incontro indicato', () => {
        const base = [...one('A', 1, 'a'), ...addEncounter([], draft('B'), 1, 'b')!];
        expect(removeEncounter(base, 'a').map(e => e.id)).toEqual(['b']);
    });

    it('numero di copie tra 1 e il tetto; righe e pericoli rovinati si scartano, l\'incontro resta', () => {
        const e = sanitizeEncounter({
            id: 'x', name: 'N', creatures: [
                { monsterId: 'a', name: 'A', count: 99 }, { monsterId: 'b', name: 'B', count: 0 }, { monsterId: 'c', name: 'C', count: 2.7 },
                { name: 'senza id', count: 1 }, null, 'testo',
            ],
            hazards: [{ level: 3, complex: true }, { level: 99, complex: true }, { level: 1, complex: 'si' }], createdAt: 5,
        })!;
        expect(e.creatures.map(c => c.count)).toEqual([MAX_ENCOUNTER_COUNT, 1, 2]);
        expect(e.hazards).toEqual([{ level: 3, complex: true }]);
        expect(e.updatedAt).toBe(5);
    });

    it('tetto di righe per incontro', () => {
        const creatures = Array.from({ length: 60 }, (_, i) => ({ monsterId: `m${i}`, name: `M${i}`, count: 1 }));
        expect(sanitizeEncounter({ id: 'x', name: 'N', creatures, hazards: [] })!.creatures).toHaveLength(MAX_ENCOUNTER_CREATURES);
    });

    it('un id che non puo\' essere un id di documento Firestore scarta l\'incontro (non blocca la sincronizzazione degli altri)', () => {
        for (const id of ['a/b', '.', '..', '__x__', 'a'.repeat(129), '   ']) {
            expect(sanitizeEncounter({ id, name: 'N' })).toBeUndefined();
        }
        expect(sanitizeEncounter({ id: 'a'.repeat(128), name: 'N' })).toBeDefined();
        expect(sanitizeEncounterLibrary([{ id: 'a/b', name: 'rotto' }, { id: 'ok', name: 'buono' }]).map(e => e.id)).toEqual(['ok']);
    });

    it('una libreria rovinata si legge incontro per incontro: id doppi e voci non valide saltati', () => {
        const list = sanitizeEncounterLibrary([
            { id: 'a', name: 'A', creatures: [], hazards: [] }, { id: 'a', name: 'doppio', creatures: [], hazards: [] },
            { id: '', name: 'senza id' }, { id: 'b' }, 42, { id: 'c', name: 'C' },
        ]);
        expect(list.map(e => e.id)).toEqual(['a', 'c']);
        expect(sanitizeEncounterLibrary('non una lista')).toEqual([]);
    });
});

describe('archivio locale', () => {
    let storage: Map<string, string>;
    beforeEach(() => {
        storage = new Map();
        vi.stubGlobal('localStorage', {
            getItem: (k: string) => storage.get(k) ?? null,
            setItem: (k: string, v: string) => { storage.set(k, v); },
            removeItem: (k: string) => { storage.delete(k); },
        });
    });
    afterEach(() => { vi.unstubAllGlobals(); _resetSafeStorageForTests(); });

    it('salva e rilegge; un testo che non e\' JSON da lista vuota, senza errori', () => {
        expect(loadGMEncounters()).toEqual([]);
        expect(saveGMEncounters(one())).toBe(true);
        expect(loadGMEncounters()).toEqual(one());
        storage.set(GM_ENCOUNTER_LIBRARY_KEY, 'not json');
        expect(loadGMEncounters()).toEqual([]);
    });

    it('readGMEncounters distingue "vuoto" da "illeggibile": un testo rovinato o non una lista e\' ok:false e non si tocca', () => {
        expect(readGMEncounters()).toEqual({ encounters: [], ok: true });
        storage.set(GM_ENCOUNTER_LIBRARY_KEY, 'not json');
        expect(readGMEncounters()).toEqual({ encounters: [], ok: false });
        storage.set(GM_ENCOUNTER_LIBRARY_KEY, '{"a":1}');
        expect(readGMEncounters()).toEqual({ encounters: [], ok: false });
        expect(storage.get(GM_ENCOUNTER_LIBRARY_KEY)).toBe('{"a":1}');
        storage.set(GM_ENCOUNTER_LIBRARY_KEY, '[]');
        expect(readGMEncounters()).toEqual({ encounters: [], ok: true });
    });

    it('archivio pieno o non disponibile: save risponde false', () => {
        vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} });
        expect(saveGMEncounters(one())).toBe(false);
    });
});

describe('avvio nella sessione', () => {
    const encounter = (): GMEncounter => addEncounter([], {
        name: 'Imboscata',
        creatures: [creatureLine(monster('goblin', 1), 'Goblin', 3), creatureLine(monster('ghoul', 3), 'Ghoul', 1, 'boss'), creatureLine(monster('sparito', 5), 'Sparito', 2)],
        hazards: [{ level: 2, complex: false, name: 'Fossa' }, { level: 4, complex: true }],
    }, 1, 'e1')![0];

    it('le creature del bestiario diventano copie con il loro numero; le mancanti sono segnalate, non perse in silenzio', () => {
        let n = 0;
        const plan = planEncounterStart(encounter(), [monster('goblin'), monster('ghoul')], 0, () => `h${++n}`);
        expect(plan.copies.map(c => [c.monster.id, c.count, c.note])).toEqual([['goblin', 3, undefined], ['ghoul', 1, 'boss']]);
        expect(plan.missing.map(m => [m.monsterId, m.name, m.count])).toEqual([['sparito', 'Sparito', 2]]);
    });

    it('i pericoli prendono id nuovi, ad ogni avvio', () => {
        let n = 0;
        const plan = planEncounterStart(encounter(), [], 0, () => `h${++n}`);
        expect(plan.hazards).toEqual([{ id: 'h1', level: 2, complex: false, name: 'Fossa' }, { id: 'h2', level: 4, complex: true }]);
        expect(plan.droppedHazards).toBe(0);
    });

    it('con la sessione quasi piena di pericoli, quelli in piu\' si contano', () => {
        const plan = planEncounterStart(encounter(), [], 29, () => 'x');
        expect(plan.hazards).toHaveLength(1);
        expect(plan.droppedHazards).toBe(1);
    });
});
