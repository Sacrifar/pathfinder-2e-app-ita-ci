// Pulizia del disco dopo i giri di QA e di prove: `npm run pulizia:temp` (scripts/pulizia-temp*.mjs) e i profili usa e getta del
// kit (scripts/qa/profilo.mjs). Solo cartelle finte: la Temp vera non si tocca mai, il comando gira con LOCALAPPDATA finta.
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { elimina, trova } from '../../scripts/pulizia-temp-lib.mjs';
import { apriConProfilo, cartellaProfilo } from '../../scripts/qa/profilo.mjs';

const ORA = 3600_000;
const NOME_CACHE = 'aB3_-aB3_-aB3_-aB3_-x';
const SHA = '002c70bfdbedd6c3ce036e582daef0f64e42823e';
let casa: string;
let temp: string;

beforeEach(() => {
    casa = mkdtempSync(join(realpathSync.native(tmpdir()), 'pulizia-finta-'));
    temp = join(casa, 'Temp');
    mkdirSync(join(temp, 'claude'), { recursive: true });
});
afterEach(() => rmSync(casa, { recursive: true, force: true }));

/** Mette l'età a tutto l'albero, dalle foglie in su. */
function invecchia(dir: string, ore: number) {
    if (lstatSync(dir).isSymbolicLink()) return;
    if (lstatSync(dir).isDirectory()) for (const n of readdirSync(dir)) invecchia(join(dir, n), ore);
    const quando = new Date(Date.now() - ore * ORA);
    utimesSync(dir, quando, quando);
}
function profilo(percorso: string, ore: number, extra: string[] = []) {
    const dir = join(temp, percorso);
    mkdirSync(join(dir, 'Default', 'Cache'), { recursive: true });
    writeFileSync(join(dir, 'Local State'), '{}');
    writeFileSync(join(dir, 'Default', 'Cache', 'data_0'), 'x'.repeat(1000));
    for (const f of extra) writeFileSync(join(dir, f), 'x');
    invecchia(dir, ore);
    return dir;
}
function cache(nome: string, ore: number, parti = ['ssr', 'web'], file = SHA) {
    const dir = join(temp, nome);
    for (const p of parti) { mkdirSync(join(dir, p), { recursive: true }); writeFileSync(join(dir, p, file), 'x'.repeat(500)); }
    invecchia(dir, ore);
    return dir;
}
const contesto = (processi: { comando: string; avvio: number }[] = []) => ({ adesso: Date.now(), processi });
const motivi = (processi?: { comando: string; avvio: number }[]) =>
    Object.fromEntries(trova(temp, contesto(processi)).map(v => [v.dir.slice(temp.length + 1).replace(/\\/g, '/'), v.motivo]));

describe('pulizia:temp, che cosa si riconosce', () => {
    it('profili sotto Temp/claude a qualunque profondità, fermi da 6 ore; mai fuori, mai la radice', () => {
        profilo('claude/s/1/scratchpad/qa/p1', 7);
        profilo('claude/s/1/scratchpad/qa/p2', 5);
        profilo('altrove/p3', 99);
        profilo('claude/s/1/node_modules/p4', 99);
        writeFileSync(join(temp, 'claude', 'Local State'), '');
        mkdirSync(join(temp, 'claude', 'Default'));
        expect(motivi()).toEqual({ 'claude/s/1/scratchpad/qa/p1': null, 'claude/s/1/scratchpad/qa/p2': 'usato da meno di 6 ore' });
    });

    it('conta l\'ultima modifica in tutto l\'albero, non quella della cartella', () => {
        const dir = profilo('claude/p', 50);
        const adesso = new Date();
        utimesSync(join(dir, 'Default', 'Cache', 'data_0'), adesso, adesso);
        expect(motivi()).toEqual({ 'claude/p': 'usato da meno di 6 ore' });
    });

    it('una cartella di lavoro che somiglia a un profilo, o un segnaposto, si lascia', () => {
        profilo('claude/lavoro', 50, ['report.md']);
        profilo('claude/login', 50, ['TIENI.txt']);
        mkdirSync(join(temp, 'claude', 'meta', 'Default'), { recursive: true }); // senza «Local State»: non è un profilo
        expect(motivi()).toEqual({ 'claude/lavoro': 'contiene altro oltre al profilo', 'claude/login': 'contiene altro oltre al profilo' });
    });

    it('in uso: lockfile di Chromium, o il percorso intero nella riga di comando di un processo', () => {
        profilo('claude/a', 50, ['lockfile']);
        const b = profilo('claude/b', 50);
        profilo('claude/b2', 50);
        const riga = (dir: string) => [{ comando: `chrome.exe "--user-data-dir=${dir.replace(/\\/g, '/').toUpperCase()}" about:blank`, avvio: 0 }];
        expect(motivi(riga(b))).toEqual({ 'claude/a': 'in uso', 'claude/b': 'in uso', 'claude/b2': null });
        expect(motivi(riga(b + '2'))).toEqual({ 'claude/a': 'in uso', 'claude/b': null, 'claude/b2': 'in uso' });
    });

    it('cache di vitest: nome di 21 caratteri, solo ssr/web con file in sha1, ferme da 24 ore', () => {
        cache(NOME_CACHE, 25);
        cache('bB3_-aB3_-aB3_-aB3_-x', 25, ['ssr']);
        cache('cB3_-aB3_-aB3_-aB3_-x', 23, ['web']);
        cache('dB3_-aB3_-aB3_-aB3_-x', 99, ['ssr', 'report']);
        cache('eB3_-aB3_-aB3_-aB3_-x', 99, ['ssr'], 'appunti.md');
        cache('nome-corto', 99);
        mkdirSync(join(temp, 'fB3_-aB3_-aB3_-aB3_-x')); // vuota
        cache('claude/' + NOME_CACHE, 99); // solo al primo livello di Temp
        expect(motivi()).toEqual({ [NOME_CACHE]: null, 'bB3_-aB3_-aB3_-aB3_-x': null, 'cB3_-aB3_-aB3_-aB3_-x': 'usato da meno di 24 ore' });
    });

    it('cache: si lascia se è vivo un vitest partito prima dell\'ultima scrittura', () => {
        cache(NOME_CACHE, 48);
        const vitest = (ore: number) => [{ comando: 'node node_modules/vitest/vitest.mjs', avvio: Date.now() - ore * ORA }];
        expect(motivi(vitest(72))).toEqual({ [NOME_CACHE]: 'forse di un vitest ancora aperto' });
        expect(motivi(vitest(1))).toEqual({ [NOME_CACHE]: null });
    });

    it('collegamenti: non si seguono, e un profilo che ne contiene uno resta', () => {
        const fuori = profilo('altrove/vero', 99);
        symlinkSync(join(temp, 'altrove'), join(temp, 'claude', 'ponte'), 'junction');
        const dir = profilo('claude/p', 50);
        symlinkSync(fuori, join(dir, 'Default', 'ponte'), 'junction');
        invecchia(dir, 50);
        expect(motivi()).toEqual({ 'claude/p': 'contiene collegamenti' });
        expect(elimina(temp, { tipo: 'profilo', dir: join(temp, 'claude', 'ponte', 'vero') }, contesto())).toBe('il percorso passa da un collegamento');
        expect(existsSync(join(fuori, 'Local State'))).toBe(true);
    });
});

describe('pulizia:temp, eliminazione', () => {
    it('ricontrolla da capo: tornato in uso, cambiato o fuori dalla cartella ammessa = resta', () => {
        const p = profilo('claude/p', 50), c = cache(NOME_CACHE, 50), fuori = profilo('altrove/p', 99);
        expect(elimina(temp, { tipo: 'profilo', dir: p }, contesto([{ comando: `chrome --user-data-dir=${p}`, avvio: 0 }]))).toBe('in uso');
        expect(elimina(temp, { tipo: 'profilo', dir: fuori }, contesto())).toBe('fuori dalla cartella ammessa');
        expect(elimina(temp, { tipo: 'profilo', dir: join(temp, 'claude') }, contesto())).toBe('fuori dalla cartella ammessa');
        writeFileSync(join(c, 'ssr', 'appunti.md'), '');
        expect(elimina(temp, { tipo: 'cache', dir: c }, contesto())).toBe('non è più riconoscibile');
        expect([p, c, fuori].every(existsSync)).toBe(true);
        expect(elimina(temp, { tipo: 'profilo', dir: p }, contesto())).toBeNull();
        expect(existsSync(p)).toBe(false);
    });

    const comando = (...args: string[]) => spawnSync(process.execPath, ['scripts/pulizia-temp.mjs', ...args], { encoding: 'utf8', env: { ...process.env, LOCALAPPDATA: casa } });

    it('il comando elenca soltanto; toglie con --esegui e lascia il resto; un\'opzione sbagliata non fa niente', () => {
        const vecchio = profilo('claude/s/vecchio', 50), nuovo = profilo('claude/s/nuovo', 1), c = cache(NOME_CACHE, 50);
        const report = join(temp, 'claude', 's', 'report.md');
        writeFileSync(report, 'consegna');

        const elenco = comando();
        expect(elenco.stderr).toBe('');
        expect(elenco.stdout).toMatch(/da togliere: 1 \(.*\n.*usato da meno di 6 ore: 1 \([\s\S]*da togliere: 1 \([\s\S]*Solo elenco, niente è stato tolto/);
        expect(comando('--esegui-tutto').status).toBe(2);
        expect([vecchio, nuovo, c, report].every(existsSync)).toBe(true);

        const fatto = comando('--esegui');
        expect(fatto.stdout).toContain('Tolte: 2 (');
        expect(fatto.status).toBe(0);
        expect([vecchio, nuovo, c, report].map(existsSync)).toEqual([false, true, false, true]);
    }, 60_000);
});

describe('profili usa e getta del kit QA', () => {
    const finto = (dir: string, chiudi = async () => {}) => async () => { mkdirSync(join(dir, 'Default'), { recursive: true }); return { close: chiudi }; };

    it('nuovo: parte vuoto e si elimina alla chiusura, anche se la chiusura o l\'apertura falliscono', async () => {
        const dir = profilo('p', 0);
        const ctx = await apriConProfilo(dir, async () => { expect(existsSync(dir)).toBe(false); return finto(dir)(); }, { nuovo: true });
        expect(existsSync(dir)).toBe(true);
        await ctx.close();
        expect(existsSync(dir)).toBe(false);

        const rotto = await apriConProfilo(dir, finto(dir, async () => { throw new Error('chiusura'); }), { nuovo: true });
        await expect(rotto.close()).rejects.toThrow('chiusura');
        expect(existsSync(dir)).toBe(false);

        await expect(apriConProfilo(dir, async () => { await finto(dir)(); throw new Error('avvio'); }, { nuovo: true })).rejects.toThrow('avvio');
        expect(existsSync(dir)).toBe(false);
    });

    it('riusato: resta, salvo tieni: false; nuovo con tieni: true resta', async () => {
        const dir = join(temp, 'p');
        await (await apriConProfilo(dir, finto(dir))).close();
        expect(existsSync(dir)).toBe(true);
        await (await apriConProfilo(dir, finto(dir), { nuovo: true, tieni: true })).close();
        expect(existsSync(dir)).toBe(true);
        await (await apriConProfilo(dir, finto(dir), { tieni: false })).close();
        expect(existsSync(dir)).toBe(false);
    });

    it('mai la cartella di lavoro stessa, né fuori', () => {
        expect(cartellaProfilo(temp, 'flussi/p1')).toBe(join(temp, 'flussi', 'p1'));
        for (const nome of ['', '.', '..', '../altro', temp]) expect(() => cartellaProfilo(temp, nome), nome).toThrow('sottocartella');
    });

    it('uno script che esce senza chiudere (eccezione o process.exit) non lascia il profilo', () => {
        const modulo = JSON.stringify(new URL('../../scripts/qa/profilo.mjs', import.meta.url).href);
        for (const fine of ['throw new Error("prova fallita")', 'process.exit(1)']) {
            const dir = join(temp, 'p');
            const codice = `import { mkdirSync } from 'node:fs'; import { apriConProfilo } from ${modulo};
                const dir = ${JSON.stringify(dir)};
                await apriConProfilo(dir, async () => { mkdirSync(dir, { recursive: true }); return { close: async () => {} }; }, { nuovo: true });
                ${fine};`;
            expect(spawnSync(process.execPath, ['--input-type=module', '-e', codice], { encoding: 'utf8' }).status).toBe(1);
            expect(existsSync(dir)).toBe(false);
        }
    }, 30_000);
});
