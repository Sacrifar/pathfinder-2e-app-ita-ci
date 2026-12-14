// @vitest-environment happy-dom
/**
 * SF2-UX L10: importCharacterFileAsNew (helper condiviso dal menu della scheda e dalla lista personaggi).
 * Esito del salvataggio locale (`saved`): memoria piena → ok=false, niente conferma di successo per i chiamanti.
 * Pragma valido solo per questo file (serve localStorage).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { importCharacterFileAsNew } from './characterExport';
import { createEmptyCharacter } from '../types';
import { CHARACTERS_STORAGE_KEY, _resetCharacterStorageForTests } from './characterStorage';

const fileOf = (data: unknown) => new Blob([JSON.stringify(data)]) as File;

describe('importCharacterFileAsNew (SF2-UX L10)', () => {
    beforeEach(() => {
        localStorage.clear();
        _resetCharacterStorageForTests();
        vi.stubGlobal('FileReader', class {
            onload?: (event: { target: { result: string } }) => void;
            readAsText(file: Blob) {
                void file.text().then(result => this.onload?.({ target: { result } }));
            }
        });
    });
    afterEach(() => {
        vi.unstubAllGlobals();
        localStorage.clear();
        _resetCharacterStorageForTests();
    });

    it('salvataggio riuscito: id nuovo, saved.ok, scritto in localStorage', async () => {
        const source = { ...createEmptyCharacter(), id: 'id-del-file', name: 'Ok' };
        const { character, saved, missingCustom } = await importCharacterFileAsNew(fileOf(source));
        expect(saved.ok).toBe(true);
        expect(character.id).not.toBe('id-del-file');
        expect(missingCustom).toEqual([]);
        const stored = JSON.parse(localStorage.getItem(CHARACTERS_STORAGE_KEY) ?? '[]') as { id: string }[];
        expect(stored.map(c => c.id)).toEqual([character.id]);
    });

    it('memoria piena (QuotaExceededError): saved.ok = false, reason quota, nulla in localStorage', async () => {
        const writes: string[] = [];
        vi.stubGlobal('localStorage', {
            getItem: () => null,
            setItem: (k: string) => { writes.push(k); throw new DOMException('full', 'QuotaExceededError'); },
            removeItem: () => {},
        });
        const { character, saved } = await importCharacterFileAsNew(fileOf({ ...createEmptyCharacter(), name: 'Piena' }));
        // Una sola scrittura dell'intera lista (niente secondo flush che la rifà e logga due volte)
        expect(writes).toEqual([CHARACTERS_STORAGE_KEY]);
        expect(saved.ok).toBe(false);
        if (!saved.ok) expect(saved.reason).toBe('quota');
        expect(character.name).toBe('Piena');
    });

    it('contenuto personalizzato referenziato ma assente: elencato in missingCustom', async () => {
        const source = { ...createEmptyCharacter(), name: 'Custom', heritageId: 'custom:zzz-test-mancante' };
        const { missingCustom } = await importCharacterFileAsNew(fileOf(source));
        expect(missingCustom).toContain('custom:zzz-test-mancante');
    });

    it('file non valido: rifiuta e non scrive nulla', async () => {
        await expect(importCharacterFileAsNew(fileOf({ build: { name: 'Altro' } }))).rejects.toThrow('Not a valid character file');
        expect(localStorage.getItem(CHARACTERS_STORAGE_KEY)).toBeNull();
    });
});
