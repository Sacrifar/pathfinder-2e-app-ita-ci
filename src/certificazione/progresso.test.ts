// @vitest-environment node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { preparaCampione, progresso } from './progresso';

let dir: string;
beforeEach(() => {
    dir = fs.mkdtempSync(join(tmpdir(), 'cert-progresso-'));
    vi.stubEnv('CERT_PROGRESSO', dir);
    vi.stubEnv('CERT_PARTI', undefined);
    vi.stubEnv('CERT_PARTE', undefined);
});
afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    fs.rmSync(dir, { recursive: true, force: true });
});

const leggi = (nome: string) => JSON.parse(fs.readFileSync(join(dir, nome), 'utf8'));

it('pubblica lo stato prima del generatore e mostra il PG in costruzione senza contarlo', () => {
    const fermo = { fatti: 0, totali: 2, percentuale: 0, scarti: 0, ultimo: null, fineStimata: null };
    const ids = ['rogue-01', 'bard-08'];
    const casi = preparaCampione('comandi', ids.length, function* (segnala) {
        expect(leggi('comandi.json')).toMatchObject(fermo);
        for (const id of ids) {
            segnala(id);
            expect(leggi('comandi.json')).toMatchObject({ ...fermo, fase: 'costruzione', inCostruzione: id });
            expect(execFileSync(process.execPath, ['scripts/progresso-banco.mjs'], { encoding: 'utf8' }))
                .toContain('comandi 0/2 (0%), in costruzione ' + id);
            yield id;
        }
    });
    expect(casi).toEqual(ids);
    expect(leggi('comandi.json')).not.toHaveProperty('inCostruzione');
    const finito = progresso('comandi', casi.length);
    finito(casi[0], 1);
    expect(leggi('comandi.json')).toMatchObject({ fatti: 1, ultimo: ids[0], scarti: 1 });
});

it('pubblica in modo atomico il cumulativo, la percentuale arrotondata e la fine media', () => {
    const ora = vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-17T10:00:00Z'));
    const scrivi = vi.spyOn(fs, 'writeFileSync');
    const rinomina = vi.spyOn(fs, 'renameSync');
    const finito = progresso('scheda', 3);
    expect(leggi('scheda.json')).toMatchObject({ fatti: 0, ultimo: null, fineStimata: null });
    ora.mockReturnValue(Date.parse('2026-12-17T10:01:00Z'));
    finito('rogue-01', 2);
    expect(leggi('scheda.json')).toEqual({
        strato: 'scheda', fatti: 1, totali: 3, percentuale: 33, ultimo: 'rogue-01', scarti: 2,
        eseguiti: [{ id: 'rogue-01', scarti: 2 }],
        inizio: '2026-12-17T10:00:00.000Z', aggiornamento: '2026-12-17T10:01:00.000Z',
        fineStimata: '2026-12-17T10:03:00.000Z',
    });
    ora.mockReturnValue(Date.parse('2026-12-17T10:04:00Z'));
    finito('rogue-02', 1);
    expect(leggi('scheda.json')).toMatchObject({ fatti: 2, percentuale: 67, scarti: 3, fineStimata: '2026-12-17T10:06:00.000Z' });
    finito('bard-08', 0);
    expect(leggi('scheda.json')).toMatchObject({ fatti: 3, percentuale: 100, scarti: 3, ultimo: 'bard-08', fineStimata: '2026-12-17T10:04:00.000Z' });
    expect(scrivi).toHaveBeenCalledTimes(4);
    expect(rinomina).toHaveBeenCalledTimes(4);
    for (const [i, [percorso]] of scrivi.mock.calls.entries()) {
        const temporaneo = String(percorso);
        expect(dirname(temporaneo)).toBe(dir);
        expect(temporaneo).not.toMatch(/\.json$/);
        expect(rinomina.mock.calls[i]).toEqual([temporaneo, join(dir, 'scheda.json')]);
        const ordine = scrivi.mock.invocationCallOrder[i];
        if (i > 0) expect(ordine).toBeGreaterThan(rinomina.mock.invocationCallOrder[i - 1]);
        expect(ordine).toBeLessThan(rinomina.mock.invocationCallOrder[i]);
    }
    expect(fs.readdirSync(dir)).toEqual(['scheda.json']);
});

it('senza CERT_PROGRESSO non crea cartelle né scrive file', () => {
    vi.stubEnv('CERT_PROGRESSO', undefined);
    const crea = vi.spyOn(fs, 'mkdirSync');
    const scrivi = vi.spyOn(fs, 'writeFileSync');
    progresso('scelte', 1)('bard-01', 1);
    expect(crea).not.toHaveBeenCalled();
    expect(scrivi).not.toHaveBeenCalled();
});

it('registra ogni PG concluso con gli scarti propri, anche se ripetuto', () => {
    const finito = progresso('comandi', 3);
    finito('rogue-01', 2);
    finito('bard-08', 0);
    finito('rogue-01', 1);
    expect(leggi('comandi.json').eseguiti).toEqual([
        { id: 'rogue-01', scarti: 2 },
        { id: 'bard-08', scarti: 0 },
        { id: 'rogue-01', scarti: 1 },
    ]);
});

it('stampa solo gli avanzamenti browser, anche con un copione illeggibile nella stessa cartella', () => {
    progresso('browser', 1)('rogue-01', 0);
    vi.stubEnv('CERT_PARTI', '2');
    vi.stubEnv('CERT_PARTE', '1');
    progresso('browser', 1)('bard-08', 1);
    fs.writeFileSync(join(dir, 'browser-1-di-2.json'), '{');
    const righe = execFileSync(process.execPath, ['scripts/progresso-banco.mjs'], { encoding: 'utf8' }).trim().split(/\r?\n/);
    expect(righe).toHaveLength(2);
    expect(righe).toEqual(expect.arrayContaining([
        expect.stringContaining('browser 1/1 (100%), ultimo rogue-01, scarti 0'),
        expect.stringContaining('browser [parte 1/2] 1/1 (100%), ultimo bard-08, scarti 1'),
    ]));
    expect(leggi('progresso-browser.json').fatti).toBe(1);
    expect(leggi('progresso-browser-1-di-2.json').fatti).toBe(1);
});

it('separa strati e parti e stampa una riga per file anche durante il giro', () => {
    vi.stubEnv('CERT_PARTI', '28');
    vi.stubEnv('CERT_PARTE', '0');
    const primo = progresso('comandi', 2);
    progresso('pannelli', 2);
    vi.stubEnv('CERT_PARTE', '1');
    progresso('comandi', 2)('rogue-02', 1);
    for (const parte of ['10', '2']) {
        vi.stubEnv('CERT_PARTE', parte);
        progresso('comandi', 2);
    }
    primo('rogue-01', 0);
    const righe = execFileSync(process.execPath, ['scripts/progresso-banco.mjs'], { encoding: 'utf8' }).trim().split(/\r?\n/);
    expect(righe).toHaveLength(5);
    for (const [i, parte] of [0, 1, 2, 10].entries()) {
        expect(righe[i]).toContain(`comandi [parte ${parte}/28]`);
    }
    expect(righe[0]).toMatch(/1\/2 \(50%\), ultimo rogue-01, scarti 0, fine stimata \d\d:\d\d/);
    expect(righe[1]).toContain('ultimo rogue-02, scarti 1');
    expect(righe[4]).toContain('pannelli [parte 0/28] 0/2 (0%)');
});
