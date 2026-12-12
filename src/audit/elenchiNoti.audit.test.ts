// @vitest-environment node
// Guardia statica (in test:guardie): ogni elenco noto e ogni base a cricchetto del repo è conosciuto dall'esportazione verso
// Obsidian, cioè sta nel registro degli audit (le sue voci diventano note) o tra le esclusioni con il motivo. Senza, un elenco
// nuovo resta fuori dal vault senza avvisi (il buco trovato da K9). Legge solo nomi di file: non esegue l'esportazione.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { AUDITS, EXCLUDED_KNOWN, unregisteredKnownFiles } from '../../scripts/obsidian/fonti.mjs';

const REPO_ROOT = path.resolve(__dirname, '..', '..');

let copy: string;
beforeAll(() => { copy = mkdtempSync(path.join(os.tmpdir(), 'pf2e-elenchi-noti-')); });
afterAll(() => { rmSync(copy, { recursive: true, force: true }); });

const put = (file: string) => {
    mkdirSync(path.dirname(path.join(copy, file)), { recursive: true });
    writeFileSync(path.join(copy, file), '');
};

describe('gli elenchi noti sono tutti conosciuti dall’esportazione', () => {
    it('nel repo ogni *.known.ts, *-noti.json e *.baseline.json sta nel registro degli audit o nelle esclusioni motivate', () => {
        expect(unregisteredKnownFiles(REPO_ROOT)).toEqual({ unregistered: [], staleExclusions: [] });
        for (const [file, reason] of Object.entries(EXCLUDED_KNOWN)) expect(reason.length, file).toBeGreaterThan(20);
    });

    it('in una copia con elenchi e basi finti la guardia li nomina; un’esclusione senza file è segnalata', () => {
        for (const file of [...AUDITS.flatMap(a => a.known), ...Object.keys(EXCLUDED_KNOWN)]) put(file);
        expect(unregisteredKnownFiles(copy)).toEqual({ unregistered: [], staleExclusions: [] });
        const fakes = ['docs/audit/nuovo-noti.json', 'src/audit/finto.known.ts', 'src/audit/nuovo.baseline.json', 'src/data/nuovo.baseline.json', 'src/utils/nuovo.baseline.json'];
        fakes.forEach(put);
        expect(unregisteredKnownFiles(copy).unregistered).toEqual(fakes);
        const gone = 'src/utils/importCycles.baseline.json';
        unlinkSync(path.join(copy, gone));
        expect(unregisteredKnownFiles(copy).staleExclusions).toEqual([gone]);
    });
});
