import { describe, expect, it } from 'vitest';
import { createGMMonster, type GMMonster } from '../data/gmMonsters';
import { MAX_ENCOUNTERS, type GMEncounter } from './gmEncounterLibrary';
import { applyImport, encountersOverLimit, exportLibrary, importLibrary, planImport, LIBRARY_BACKUP_KIND, LIBRARY_BACKUP_VERSION } from './gmEncounterLibraryBackup';
import { MAX_MONSTER_BYTES } from './gmMonsterStorage';

const monster = (id: string, name = id, updatedAt?: number): GMMonster => ({ ...createGMMonster(), id, name, ...(updatedAt === undefined ? {} : { updatedAt }) });
const enc = (id: string, name = id, updatedAt = 1): GMEncounter => ({
    id, name, creatures: [{ monsterId: 'm1', name: 'M1', count: 2 }], hazards: [], createdAt: 1, updatedAt,
});
const content = (monsters: GMMonster[] = [], encounters: GMEncounter[] = []) => ({ monsters, encounters });

describe('importLibrary', () => {
    it('un testo che non e\' JSON si rifiuta con il motivo', () => {
        expect(importLibrary('not json')).toEqual({ ok: false, error: 'invalid-json' });
        expect(importLibrary('')).toEqual({ ok: false, error: 'invalid-json' });
    });

    it('un JSON che non e\' una nostra copia (altre app, liste, oggetti vuoti) si rifiuta', () => {
        expect(importLibrary('[]')).toEqual({ ok: false, error: 'wrong-file' });
        expect(importLibrary('null')).toEqual({ ok: false, error: 'wrong-file' });
        expect(importLibrary('{}')).toEqual({ ok: false, error: 'wrong-file' });
        expect(importLibrary(JSON.stringify({ kind: 'altro', version: 1, monsters: [], encounters: [] }))).toEqual({ ok: false, error: 'wrong-file' });
        expect(importLibrary(JSON.stringify({ kind: LIBRARY_BACKUP_KIND, version: 1, monsters: 'x', encounters: [] }))).toEqual({ ok: false, error: 'wrong-file' });
    });

    it('una versione piu\' nuova della nostra si rifiuta', () => {
        const text = JSON.stringify({ kind: LIBRARY_BACKUP_KIND, version: LIBRARY_BACKUP_VERSION + 1, monsters: [], encounters: [] });
        expect(importLibrary(text)).toEqual({ ok: false, error: 'newer-version' });
    });

    it('un file senza nulla di valido non e\' una copia utile', () => {
        const text = JSON.stringify({ kind: LIBRARY_BACKUP_KIND, version: 1, monsters: [{ id: 'x' }], encounters: [{ id: 'y' }] });
        expect(importLibrary(text)).toEqual({ ok: false, error: 'empty' });
    });

    it('esporta e rilegge: stesso contenuto; le voci rovinate si saltano e si contano', () => {
        const original = content([monster('m1'), monster('m2')], [enc('e1')]);
        const back = importLibrary(exportLibrary(original, 0));
        expect(back).toEqual({ ok: true, monsters: original.monsters, encounters: original.encounters, skipped: 0 });
        const damaged = JSON.stringify({ kind: LIBRARY_BACKUP_KIND, version: 1, monsters: [monster('m1'), { id: 'rotto' }, monster('m1')], encounters: [enc('e1'), 3] });
        const result = importLibrary(damaged);
        expect(result).toMatchObject({ ok: true, skipped: 3 });
        if (result.ok) expect(result.monsters.map(m => m.id)).toEqual(['m1']);
    });
});

describe('importLibrary: id, campi in piu\' e dimensioni', () => {
    const file = (monsters: unknown[], encounters: unknown[] = []) => JSON.stringify({ kind: LIBRARY_BACKUP_KIND, version: 1, monsters, encounters });

    it('un id non valido come id di documento ("a/b") salta la voce e la conta; le altre arrivano', () => {
        const result = importLibrary(file([monster('a/b'), monster('ok')], [enc('x/y'), enc('e1')]));
        expect(result).toMatchObject({ ok: true, skipped: 2 });
        if (result.ok) {
            expect(result.monsters.map(m => m.id)).toEqual(['ok']);
            expect(result.encounters.map(e => e.id)).toEqual(['e1']);
        }
    });

    it('le chiavi in piu\' di una creatura non entrano: solo i campi noti', () => {
        const dirty = { ...monster('m1'), extra: { grande: 'x'.repeat(100) }, attacks: [{ name: 'A', bonus: 1, damage: '1d4', traits: '', altro: 1 }] };
        const result = importLibrary(file([dirty]));
        expect(result.ok).toBe(true);
        if (result.ok) {
            expect('extra' in result.monsters[0]).toBe(false);
            expect(result.monsters[0].attacks).toEqual([{ name: 'A', bonus: 1, damage: '1d4', traits: '' }]);
            expect(result.oversized).toBeUndefined();
        }
    });

    it('una creatura troppo grande per un documento Firestore si rifiuta e si conta a parte', () => {
        const huge = { ...monster('grande'), description: 'x'.repeat(MAX_MONSTER_BYTES + 1) };
        const result = importLibrary(file([huge, monster('piccola')]));
        expect(result).toMatchObject({ ok: true, skipped: 1, oversized: 1 });
        if (result.ok) expect(result.monsters.map(m => m.id)).toEqual(['piccola']);
    });
});

describe('tetto di incontri nell\'importazione', () => {
    const many = (count: number, prefix: string) => Array.from({ length: count }, (_, i) => enc(`${prefix}${i}`));

    it('i nuovi entrano fino al tetto; gli altri si scartano e si contano, quelli locali restano tutti', () => {
        const current = content([], many(MAX_ENCOUNTERS - 2, 'c'));
        const imported = content([], many(5, 'n'));
        expect(encountersOverLimit(current, imported)).toBe(3);
        const result = applyImport(current, imported, false, 1000);
        expect(result.encounters).toHaveLength(MAX_ENCOUNTERS);
        expect(result.encounters.slice(0, MAX_ENCOUNTERS - 2).map(e => e.id)).toEqual(current.encounters.map(e => e.id));
        expect(result.encounters.slice(-2).map(e => e.id)).toEqual(['n0', 'n1']);
        expect(result.droppedEncounters).toBe(3);
    });

    it('sotto il tetto non si scarta nulla; gli incontri gia\' presenti non contano come nuovi', () => {
        const current = content([], [enc('a'), enc('b')]);
        const imported = content([], [enc('a', 'diverso'), enc('c')]);
        expect(encountersOverLimit(current, imported)).toBe(0);
        const result = applyImport(current, imported, true, 1000);
        expect(result.encounters.map(e => e.id)).toEqual(['a', 'b', 'c']);
        expect(result.droppedEncounters).toBe(0);
    });
});

describe('anteprima e applicazione', () => {
    const current = content([monster('m1', 'Goblin', 5), monster('m2', 'Orco', 5)], [enc('e1', 'Imboscata', 5)]);
    const imported = content(
        [monster('m1', 'Goblin', 99), monster('m2', 'Orco modificato', 99), monster('m3', 'Troll')],
        [enc('e1', 'Imboscata', 99), enc('e2', 'Nuovo'), enc('e3', 'Altro')],
    );

    it('conta nuovi, in conflitto e identici (la data di modifica non fa conflitto)', () => {
        expect(planImport(current, imported)).toEqual({
            monsters: { added: 1, conflicts: 1, same: 1 },
            encounters: { added: 2, conflicts: 0, same: 1 },
        });
    });

    it('senza conferma i conflitti non si toccano: arrivano solo i nuovi', () => {
        const result = applyImport(current, imported, false, 1000);
        expect(result.monsters.map(m => [m.id, m.name])).toEqual([['m1', 'Goblin'], ['m2', 'Orco'], ['m3', 'Troll']]);
        expect(result.monsters[1]).toBe(current.monsters[1]);
        expect(result.encounters.map(e => e.id)).toEqual(['e1', 'e2', 'e3']);
    });

    it('con conferma il conflitto si sovrascrive e prende la data di adesso; i nuovi pure, cosi\' una lapide vecchia non li cancella', () => {
        const result = applyImport(current, imported, true, 1000);
        expect(result.monsters.map(m => [m.id, m.name, m.updatedAt])).toEqual([['m1', 'Goblin', 5], ['m2', 'Orco modificato', 1000], ['m3', 'Troll', 1000]]);
        expect(result.encounters.find(e => e.id === 'e2')?.updatedAt).toBe(1000);
    });

    it('importare due volte lo stesso file non cambia nulla la seconda volta', () => {
        const once = applyImport(current, imported, true, 1000);
        const plan = planImport(once, imported);
        expect(plan.monsters.conflicts + plan.monsters.added + plan.encounters.conflicts + plan.encounters.added).toBe(0);
    });
});
