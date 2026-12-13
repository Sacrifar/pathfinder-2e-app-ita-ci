// QA nel browser in parallelo (scripts/qa): le righe di avanzamento e i risultati devono restare nell'ordine di quando i giri
// andavano in fila, un errore deve arrivare a chi chiama (uscita 1) e la build si riusa solo se i sorgenti sono gli stessi.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { inParallelo } from '../../scripts/qa/parallelo.mjs';
import { improntaBuild } from '../../scripts/qa/impronta-build.mjs';

/** Compito che finisce quando lo dice il test: così l'ordine di arrivo si decide qui, senza attese. */
const rimandato = () => {
    let risolvi!: () => void, rifiuta!: (e: Error) => void;
    const promessa = new Promise<void>((si, no) => { risolvi = si; rifiuta = no; });
    return { promessa, risolvi, rifiuta };
};
const giro = () => new Promise<void>(si => setImmediate(si));

describe('inParallelo: stesso ordine di quando i giri andavano in fila', () => {
    it('risultati per indice e righe nell\'ordine dei compiti, anche se finisce prima l\'ultimo', async () => {
        const passi = [rimandato(), rimandato(), rimandato()];
        const scritte: string[] = [];
        const tutto = inParallelo(['a', 'b', 'c'], 3, async (nome, log, i) => {
            log(`${nome} parte`);
            await passi[i].promessa;
            log(`${nome} finisce`);
            return nome.toUpperCase();
        }, riga => scritte.push(riga));
        await giro();
        // le righe del primo non ancora chiuso escono subito, le altre aspettano
        expect(scritte).toEqual(['a parte']);
        passi[2].risolvi();
        passi[1].risolvi();
        await giro();
        expect(scritte).toEqual(['a parte']);
        passi[0].risolvi();
        await expect(tutto).resolves.toEqual(['A', 'B', 'C']);
        expect(scritte).toEqual(['a parte', 'a finisce', 'b parte', 'b finisce', 'c parte', 'c finisce']);
    });

    it('non fa girare più compiti insieme del limite', async () => {
        let insieme = 0, massimo = 0;
        await inParallelo([1, 2, 3, 4, 5, 6, 7], 3, async () => {
            massimo = Math.max(massimo, ++insieme);
            await giro();
            insieme--;
        }, () => undefined);
        expect(massimo).toBe(3);
    });

    it('con limite 1 va in fila', async () => {
        const ordine: string[] = [];
        await inParallelo(['a', 'b'], 1, async nome => { ordine.push(`inizio ${nome}`); await giro(); ordine.push(`fine ${nome}`); }, () => undefined);
        expect(ordine).toEqual(['inizio a', 'fine a', 'inizio b', 'fine b']);
    });

    it('un errore arriva a chi chiama DOPO la fine dei compiti già partiti; quelli non partiti non partono e le righe non si perdono', async () => {
        const passi = [rimandato(), rimandato()];
        const scritte: string[] = [];
        const partiti: number[] = [];
        let chiuso = false;
        const tutto = inParallelo([0, 1, 2], 2, async (n, log) => {
            partiti.push(n);
            await passi[n].promessa;
            log(`fatto ${n}`);
        }, riga => scritte.push(riga)).finally(() => { chiuso = true; });
        const esito = expect(tutto).rejects.toThrow('browser caduto');
        await giro();
        passi[1].rifiuta(new Error('browser caduto'));
        await giro();
        expect(chiuso).toBe(false); // il primo è ancora al lavoro: il suo browser va chiuso prima di uscire
        passi[0].risolvi();
        await esito;
        expect(partiti).toEqual([0, 1]);
        expect(scritte).toEqual(['fatto 0']);
    });
});

describe('improntaBuild: la build si riusa solo con gli stessi sorgenti', () => {
    let repo: string;
    const git = (...args: string[]) => execFileSync('git', args, { cwd: repo, stdio: 'pipe' });
    const scrivi = (file: string, testo: string) => writeFileSync(join(repo, file), testo);

    beforeEach(() => {
        repo = mkdtempSync(join(tmpdir(), 'pf2e-impronta-'));
        git('init', '-q');
        for (const d of ['src', 'docs', 'src/data/generated']) mkdirSync(join(repo, d), { recursive: true });
        scrivi('.gitignore', 'src/data/generated/\n.env.local\n');
        scrivi('src/app.ts', 'export const a = 1;\n');
        scrivi('docs/note.md', 'prima\n');
        scrivi('src/data/generated/dati.js', 'dati 1\n');
        git('add', '-A'); // l'impronta legge l'indice: non serve nessun commit
    });
    afterEach(() => { rmSync(repo, { recursive: true, force: true }); });

    it('è stabile e non cambia con i documenti (l\'elenco noto riscritto da --abbassa sta in docs/)', () => {
        const prima = improntaBuild(repo);
        expect(improntaBuild(repo)).toBe(prima);
        scrivi('docs/note.md', 'dopo\n');
        scrivi('docs/nuovo.json', '{}');
        expect(improntaBuild(repo)).toBe(prima);
    });

    it.each([
        ['un sorgente modificato', () => scrivi('src/app.ts', 'export const a = 2;\n')],
        ['un file nuovo non aggiunto', () => scrivi('src/nuovo.ts', 'export {};\n')],
        ['un sorgente cancellato', () => rmSync(join(repo, 'src/app.ts'))],
        ['i dati generati (ignorati da git)', () => scrivi('src/data/generated/dati.js', 'dati 2\n')],
        ['un file .env ignorato', () => scrivi('.env.local', 'VITE_X=1\n')],
        ['una modifica aggiunta con git add', () => { scrivi('src/app.ts', 'export const a = 3;\n'); git('add', 'src/app.ts'); }],
    ])('cambia con %s', (_nome, cambia) => {
        const prima = improntaBuild(repo);
        cambia();
        expect(improntaBuild(repo)).not.toBe(prima);
    });

    it('cambia con i dati generati nelle sottocartelle (i pezzi delle creature)', () => {
        mkdirSync(join(repo, 'src/data/generated/creatures'));
        scrivi('src/data/generated/creatures/uno.js', 'creatura 1\n');
        const prima = improntaBuild(repo);
        scrivi('src/data/generated/creatures/uno.js', 'creatura 2\n');
        expect(improntaBuild(repo)).not.toBe(prima);
    });

    it('cambia anche quando cambia di nuovo il contenuto di un file già modificato', () => {
        scrivi('src/app.ts', 'export const a = 2;\n');
        const prima = improntaBuild(repo);
        scrivi('src/app.ts', 'export const a = 3;\n');
        expect(improntaBuild(repo)).not.toBe(prima);
    });
});
