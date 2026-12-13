import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { buildCharacterExportFilename, exportCharacterAsJSON, importCharacterFromJSON, prepareImportedCharacter } from './characterExport';
import { createEmptyCharacter } from '../types';
import { recalculateCharacter } from './characterRecalculator';
import { initializeSpellcastingForClass } from './spellcastingInitializer';
import { getClassIdByName } from '../data/classMetadata';

afterEach(() => { vi.unstubAllGlobals(); });

describe('buildCharacterExportFilename (B557)', () => {
    const named = (name: string, id: string) => ({ name, id });

    it('«Valeros» con id uuid → pf2e-valeros-a1b2c3d4.json', () => {
        expect(buildCharacterExportFilename(named('Valeros', 'a1b2c3d4-e5f6-7890-abcd-ef1234567890'))).toBe('pf2e-valeros-a1b2c3d4.json');
    });

    it('toglie accenti e caratteri non validi nei nomi file («Æsir: Liù / Test!»)', () => {
        const file = buildCharacterExportFilename(named('Æsir: Liù / Test!', 'a1b2c3d4-0000'));
        expect(file).toBe('pf2e-aesir-liu-test-a1b2c3d4.json');
        expect(file).not.toMatch(/[/:!\\?*"<>|ùÆ\s]/);
    });

    it('nome vuoto o fatto di soli simboli → pf2e-character-<id8>.json', () => {
        expect(buildCharacterExportFilename(named('', 'a1b2c3d4-x'))).toBe('pf2e-character-a1b2c3d4.json');
        expect(buildCharacterExportFilename(named('  ///!!! ', 'a1b2c3d4-x'))).toBe('pf2e-character-a1b2c3d4.json');
    });

    it('nome di 80 caratteri: la parte nome è al massimo 40 e non finisce con un trattino', () => {
        const file = buildCharacterExportFilename(named('abcdefghi '.repeat(8), 'a1b2c3d4-x'));
        const slug = file.replace(/^pf2e-/, '').replace(/-a1b2c3d4\.json$/, '');
        expect(slug.length).toBeLessThanOrEqual(40);
        expect(slug).not.toMatch(/-$/);
        expect(file.endsWith('-a1b2c3d4.json')).toBe(true);
    });

    it('due personaggi con lo stesso nome e id diversi → file diversi', () => {
        expect(buildCharacterExportFilename(named('Valeros', 'aaaaaaaa-1'))).not.toBe(buildCharacterExportFilename(named('Valeros', 'bbbbbbbb-1')));
    });

    it('id con trattini: prende i primi 8 caratteri alfanumerici; id vuoto non rompe il nome', () => {
        expect(buildCharacterExportFilename(named('Ezren', 'ab-cd-ef-gh-ij'))).toBe('pf2e-ezren-abcdefgh.json');
        expect(buildCharacterExportFilename(named('Ezren', ''))).toBe('pf2e-ezren-noid.json');
    });

    it('exportCharacterAsJSON scarica con quel nome file', () => {
        const link = { href: '', download: '', click: vi.fn() };
        vi.stubGlobal('document', { createElement: () => link, body: { appendChild: vi.fn(), removeChild: vi.fn() } });
        vi.stubGlobal('URL', { createObjectURL: () => 'blob:x', revokeObjectURL: vi.fn() });
        const c = createEmptyCharacter();
        c.name = 'Valeros';
        c.id = 'a1b2c3d4-1111';
        exportCharacterAsJSON(c);
        expect(link.download).toBe('pf2e-valeros-a1b2c3d4.json');
        expect(link.click).toHaveBeenCalledOnce();
    });
});

describe('prepareImportedCharacter', () => {
    it('assigns a new id and keeps content', () => {
        const c = createEmptyCharacter();
        c.name = 'Imported';
        const n = prepareImportedCharacter(c);
        expect(n.id).not.toBe(c.id);
        expect(n.name).toBe('Imported');
    });
});

describe('JSON file and pasted-JSON import pipeline', () => {
    it('loads a partial export into finite sheet stats without changing the original', async () => {
        // Both menu inputs supply a JSON File to this same FileReader pipeline.
        vi.stubGlobal('FileReader', class {
            onload?: (event: { target: { result: string } }) => void;
            readAsText(file: Blob) {
                void file.text().then(result => this.onload?.({ target: { result } }));
            }
        });
        const data = {
            id: 'original', name: 'Imported hero', level: 3, classId: getClassIdByName('Fighter'),
            abilityScores: { str: 18 }, abilityBoosts: { class: 'str' },
            hitPoints: { current: 0, max: 30, temporary: null, maxOverride: null },
            currency: { gp: '12.5' }, equipment: [null], conditions: null,
        };
        const imported = await importCharacterFromJSON(new Blob([JSON.stringify(data)]) as File);
        const sheet = recalculateCharacter(initializeSpellcastingForClass(prepareImportedCharacter(imported)));
        expect(sheet.id).not.toBe(data.id);
        expect(sheet.name).toBe('Imported hero');
        expect(sheet.hitPoints.current).toBe(0);
        expect(sheet.hitPoints.max).toBeGreaterThan(0);
        expect(sheet.hitPoints.temporary).toBe(0);
        expect(Object.values(sheet.abilityScores).every(Number.isFinite)).toBe(true);
        expect(sheet.currency).toEqual({ cp: 0, sp: 0, gp: 12.5, pp: 0 });
        expect(sheet.equipment).toEqual([]);
        expect(data.abilityBoosts).toEqual({ class: 'str' });
    });
});

describe('import: formato non nostro', () => {
    beforeEach(() => {
        vi.stubGlobal('FileReader', class {
            onload?: (event: { target: { result: string } }) => void;
            readAsText(file: Blob) {
                void file.text().then(result => this.onload?.({ target: { result } }));
            }
        });
    });

    it('un JSON nel formato di export di Pathbuilder viene rifiutato', async () => {
        const pathbuilderLike = { success: true, build: { name: 'X', class: 'Fighter', level: 3, abilities: { str: 18, dex: 12 } } };
        await expect(importCharacterFromJSON(new Blob([JSON.stringify(pathbuilderLike)]) as File)).rejects.toThrow('Not a valid character file');
    });

    it('un personaggio esportato dalla nostra app viene reimportato', async () => {
        const c = createEmptyCharacter();
        const imported = await importCharacterFromJSON(new Blob([JSON.stringify(c)]) as File);
        expect(imported.level).toBe(c.level);
    });
});

describe('biografia: alleati, nemici, organizzazioni nel JSON', () => {
    it('round trip export/import conserva i tre campi', async () => {
        vi.stubGlobal('FileReader', class {
            onload?: (event: { target: { result: string } }) => void;
            readAsText(file: Blob) {
                void file.text().then(result => this.onload?.({ target: { result } }));
            }
        });
        const c = createEmptyCharacter();
        c.biography = { allies: 'Ana la fabbra', enemies: 'Il Barone', organizations: 'Gilda dei Cartografi' };
        const imported = await importCharacterFromJSON(new Blob([JSON.stringify(c)]) as File);
        expect(imported.biography).toEqual({ allies: 'Ana la fabbra', enemies: 'Il Barone', organizations: 'Gilda dei Cartografi' });
    });
});
