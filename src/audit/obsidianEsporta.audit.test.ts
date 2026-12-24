// @vitest-environment node
/**
 * `npm run obsidian:esporta` (scripts/obsidian/esporta.mjs) su una cartella temporanea fatta come un vault. Severo su ciò che
 * conta: il manifest, la seconda corsa identica, nessun file di altri toccato; e sulla forma di quello che lo script scrive
 * (frontmatter, link, tag, vista Bases). Tollerante sui documenti scritti a mano (HANDOFF, glossario, inventario): una sezione
 * che manca è un avviso, non un errore, e qui non si pretendono zero avvisi. Non fissa conteggi: i lotti dei fix li cambieranno.
 * Non scrive mai nel vault vero. Sta in src/audit (audit:effects) perché diventa rosso se cambia forma un file dei noti.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { BUG_NAME_LENGTH, bugNoteName, checkDestination, exportToVault, fileName, writeNotes } from '../../scripts/obsidian/esporta.mjs';
import { AUDITS, readAudits } from '../../scripts/obsidian/fonti.mjs';
import { DEFECT_BUGS, DUPLICATES, REGISTER, SEEN, bugState, parseRegister, resolveLinks } from '../../scripts/obsidian/collegamenti.mjs';
import { KNOWN_BUGS as K10_BUGS, KNOWN_CASES as K10_CASES } from './k10Matrix.known';
// solo tipi da k9ParityLib: l'elenco si importa senza caricare l'app
import { EXT_KNOWN, EXT_KNOWN_CASES } from './k9Ext.known';
import { KNOWN_BUGS as PARITY_BUGS } from './k9Parity.known';
import { KNOWN_BUGS as TALENT_BUGS, KNOWN_CASES as TALENT_CASES, KNOWN_QI_CASES as TALENT_QI } from './sceltaTalenti.known';
import { KNOWN_CASES as TD_CASES } from './tipiDanno.known';
import { KNOWN_CASES_EN as EN_CASES, KNOWN_EN as EN_BUGS } from './testoItEn.known';
import { glossaryDecisions, namesTheUser, parseInventory, section, userDecisionsOnly } from '../../scripts/obsidian/testi.mjs';

const SCRIPT = path.resolve(__dirname, '..', '..', 'scripts', 'obsidian', 'esporta.mjs');

let root: string;
let vault: string;
let target: string;
/** File di altri, dentro e fuori la cartella del progetto: nessuna corsa deve toccarli */
const foreign = new Map<string, string>();

const run = (destination: string, env: Record<string, string> = {}) =>
    execFileSync(process.execPath, [SCRIPT, '--vault', destination, '--data', '2026-01-02'], { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, ...env } });
const failure = (destination: string, env: Record<string, string> = {}): string => {
    try { run(destination, env); } catch (error) { return String((error as { stderr?: string }).stderr); }
    throw new Error('la corsa doveva fallire');
};

const walk = (dir: string, base = dir): string[] => readdirSync(dir, { withFileTypes: true })
    .flatMap(e => (e.isDirectory() ? walk(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).split(path.sep).join('/')]));
const read = (rel: string) => readFileSync(path.join(target, rel), 'utf8');
const manifest = () => JSON.parse(read('.esportato.json')) as { generatore: string; data: string; file: string[] };
const snapshot = () => new Map(walk(root).map(rel => [rel, readFileSync(path.join(root, rel), 'utf8')]));
/** Il frontmatter è una riga «chiave: valore JSON» per proprietà: JSON è YAML valido, e una riga che non lo è fa fallire */
const frontmatter = (text: string): Record<string, unknown> => {
    const match = /^---\n([\s\S]*?)\n---\n/.exec(text);
    expect(match, text.slice(0, 80)).not.toBeNull();
    return Object.fromEntries(match![1].split('\n').map(line => {
        const entry = /^([a-z_]+): (.+)$/.exec(line);
        expect(entry, line).not.toBeNull();
        return [entry![1], JSON.parse(entry![2]) as unknown];
    }));
};
/** Quello che Obsidian leggerebbe come tag: «#» all'inizio o dopo uno spazio o una parentesi, con almeno un carattere non numerico */
const accidentalTags = (text: string) => text.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/(`+)[\s\S]*?\1/g, '`').replace(/\]\([^)]*\)/g, ']').replace(/\[\[[^\]]*\]\]/g, '')
    .match(/(?:^|[\s([{«"'>])#\p{N}*[\p{L}_/-][\p{L}\p{N}_/-]*/gmu) ?? [];
/** I wikilink fuori dai pezzi di codice (lì Obsidian non li legge) */
const wikilinks = (text: string) => [...text.replace(/(`+)[\s\S]*?\1/g, '').matchAll(/(?<!\\)\[\[([^\]\n]+?)\]\]/g)].map(m => m[1].split(/\\?\|/)[0]);

function put(file: string, content: string) {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
    foreign.set(file, content);
}
const expectForeignUntouched = () => {
    for (const [file, content] of foreign) expect(readFileSync(file, 'utf8'), file).toBe(content);
};

beforeAll(() => {
    root = mkdtempSync(path.join(os.tmpdir(), 'pf2e-obsidian-test-'));
    vault = path.join(root, 'vault');
    target = path.join(vault, 'Pathfinder 2e');
    put(path.join(vault, '.obsidian', 'app.json'), '{}');
    put(path.join(vault, 'Benvenuto.md'), 'nota del vault');
    put(path.join(target, 'Nota mia.md'), 'appunti nella cartella del progetto');
    put(path.join(target, 'Difetti', 'mio appunto.md'), 'appunti tra i difetti');
    run(target);
}, 180000);

afterAll(() => { rmSync(root, { recursive: true, force: true }); });

describe('esportazione verso Obsidian', () => {
    it('il manifest elenca tutti e soli i file generati', () => {
        const { generatore, data, file } = manifest();
        expect(generatore).toBe('scripts/obsidian/esporta.mjs');
        expect(data).toBe('2026-01-02');
        for (const fixed of ['Indice.md', 'Copertura.md', 'Decisioni.md', 'Difetti.base']) expect(file).toContain(fixed);
        expect(file.filter(f => f.startsWith('Audit/')).length).toBeGreaterThan(0);
        expect(file.filter(f => f.startsWith('Difetti/')).length).toBeGreaterThan(0);
        const onDisk = walk(target).filter(rel => rel !== '.esportato.json' && !foreign.has(path.join(target, rel)));
        expect(onDisk.sort()).toEqual([...file].sort());
        expectForeignUntouched();
    });

    it('ogni nota di difetto ha il frontmatter richiesto, e i conteggi dell’indice sono quelli delle note', () => {
        const notes = manifest().file.filter(f => f.startsWith('Difetti/')).map(f => frontmatter(read(f)));
        for (const note of notes) {
            expect(note.tags).toEqual(['pf2e-difetto']);
            for (const key of ['audit', 'chiave', 'gravita', 'zona', 'natura']) expect(typeof note[key], `${key} di ${String(note.chiave)}`).toBe('string');
            expect(['alta', 'media', 'bassa']).toContain(note.gravita);
            expect(['difetto', 'da verificare']).toContain(note.natura);
            expect(Number.isInteger(note.casi)).toBe(true);
            expect(note.stato).toBe('aperto');
        }
        const rows = [...read('Indice.md').matchAll(/^\| \[\[[^|]*?Audit\/[^\\]+\\\|([^\]]+)\]\] \| (\d+) \| (\d+) \| (\d+) \| (\d+) \|/gm)];
        // una riga dell'indice per ogni nota di audit, quante che siano
        expect(rows.map(r => `Audit/${r[1]}.md`).sort()).toEqual(manifest().file.filter(f => f.startsWith('Audit/')).sort());
        expect(read('Indice.md')).toMatch(/campi modificati a mano nel vault \(anche `stato` di un difetto\) vengono riscritti alla corsa successiva: le fonti sono nel repo/);
        for (const [, audit, all, high, medium, low] of rows) {
            const mine = notes.filter(n => n.audit === audit);
            expect([mine.length, mine.filter(n => n.gravita === 'alta').length, mine.filter(n => n.gravita === 'media').length, mine.filter(n => n.gravita === 'bassa').length], audit)
                .toEqual([Number(all), Number(high), Number(medium), Number(low)]);
            expect(frontmatter(read(`Audit/${audit}.md`)).note_di_difetto, audit).toBe(mine.length);
        }
    });

    it('i link interni puntano a note esistenti, dalla radice del vault, e l’indice le nomina tutte', () => {
        const files = manifest().file;
        const linked = new Set<string>();
        for (const rel of files.filter(f => f.endsWith('.md'))) {
            const text = read(rel);
            frontmatter(text);
            for (const link of wikilinks(text)) {
                expect(link.startsWith('Pathfinder 2e/'), `${rel} → ${link}`).toBe(true);
                const [target, block] = link.split('#^');
                const file = target.endsWith('.base') ? target : `${target}.md`;
                expect(existsSync(path.join(vault, file)), `${rel} → ${link}`).toBe(true);
                // un rimando a un blocco: in fondo a una riga della nota di arrivo c'è quel nome, una volta sola
                if (block) expect(readFileSync(path.join(vault, file), 'utf8').split('\n').filter(line => line.endsWith(` ^${block}`)), `${rel} → ${link}`).toHaveLength(1);
                if (rel === 'Indice.md') linked.add(file.slice('Pathfinder 2e/'.length));
            }
            // i link relativi dei documenti del repo sono diventati indirizzi del repo
            expect(text, rel).not.toMatch(/\]\((?![a-z][a-z0-9+.-]*:)[^)\s]*\.(?:md|ts|json)\)/i);
        }
        expect([...linked].sort()).toEqual(files.filter(f => f !== 'Indice.md').sort());
    });

    it('i testi copiati non creano tag per sbaglio', () => {
        for (const rel of manifest().file.filter(f => f.endsWith('.md'))) expect(accidentalTags(read(rel)), rel).toEqual([]);
        expect(accidentalTags('(#331-#335) e #R5')).toHaveLength(2);
        expect(accidentalTags('la PR #341, `#grezzo`, \\#spento, ## Titolo')).toEqual([]);
    });

    it('la vista Bases filtra sul tag delle note di difetto e ordina per gravità', () => {
        const base = read('Difetti.base');
        expect(base).not.toContain('\t');
        expect(base).toMatch(/^filters:\n {2}and:\n {4}- 'file\.hasTag\("pf2e-difetto"\)'$/m);
        expect(base).toMatch(/^ {2}ordine: 'if\(gravita == "alta", 1, if\(gravita == "media", 2, 3\)\)'$/m);
        const views = base.split(/^views:$/m)[1].split(/^ {2}- type: table$/m).slice(1);
        expect(views.length).toBeGreaterThanOrEqual(5);
        const names = views.map(view => JSON.parse(/^ {4}name: (".*")$/m.exec(view)![1]) as string);
        expect(new Set(names).size).toBe(names.length);
        for (const [i, view] of views.entries()) {
            for (const column of ['note.gravita', 'note.audit', 'note.zona']) expect(view, names[i]).toContain(`      - ${column}\n`);
            expect(view, names[i]).toMatch(/^ {4}sort:\n {6}- property: formula\.ordine\n {8}direction: ASC$/m);
        }
    });

    it('una seconda corsa è idempotente: stessi file, stesso contenuto, niente di altri toccato', () => {
        const before = snapshot();
        expect(run(target)).toMatch(/scritti 0, invariati \d+, tolti 0/);
        expect(snapshot()).toEqual(before);
        expectForeignUntouched();
    });

    it('toglie solo i file del manifest che non servono più', () => {
        const previous = manifest();
        writeFileSync(path.join(target, 'Difetti', 'difetto corretto.md'), 'era generato');
        writeFileSync(path.join(target, '.esportato.json'), JSON.stringify({ ...previous, file: [...previous.file, 'Difetti/difetto corretto.md'] }));
        expect(run(target)).toMatch(/tolti 1/);
        expect(existsSync(path.join(target, 'Difetti', 'difetto corretto.md'))).toBe(false);
        expect(manifest().file).toEqual(previous.file);
        expectForeignUntouched();
    });

    it('le vecchie note dei bug col solo numero (Bug/B004.md) spariscono alla corsa dopo; un B004.md non nel manifest resta', () => {
        const previous = manifest();
        const old = previous.file.filter(rel => rel.startsWith('Bug/')).slice(0, 2).map(rel => `${rel.slice(0, 'Bug/B000'.length)}.md`);
        expect(old).toHaveLength(2);
        for (const rel of old) writeFileSync(path.join(target, rel), 'nota vecchia');
        writeFileSync(path.join(target, '.esportato.json'), JSON.stringify({ ...previous, file: [...previous.file, old[0]] }));
        expect(run(target)).toMatch(/tolti 1\b/);
        expect(existsSync(path.join(target, old[0]))).toBe(false);
        // il secondo non l'ha scritto lo script (non è nel manifest): resta dov'è
        expect(readFileSync(path.join(target, old[1]), 'utf8')).toBe('nota vecchia');
        unlinkSync(path.join(target, old[1]));
        expect(manifest().file).toEqual(previous.file);
        expectForeignUntouched();
    });

    it('non sovrascrive un file che non ha scritto: si ferma prima di toccare qualsiasi cosa', () => {
        const other = path.join(vault, 'Altro progetto');
        put(path.join(other, 'Indice.md'), 'il mio indice');
        expect(failure(other)).toMatch(/non li ha scritti lo script/);
        expect(walk(other)).toEqual(['Indice.md']);
        expectForeignUntouched();
    });

    it('un manifest che nomina file non suoi, o fuori dalla cartella, ferma tutto', () => {
        for (const entry of ['../Benvenuto.md', 'Nota mia.md', 'Difetti/../../Benvenuto.md']) {
            const trap = path.join(vault, `Trappola ${foreign.size}`);
            put(path.join(trap, '.esportato.json'), JSON.stringify({ generatore: 'scripts/obsidian/esporta.mjs', data: '2026-01-01', file: [entry] }));
            expect(failure(trap), entry).toMatch(/non genera|esce dalla destinazione/);
            expect(walk(trap), entry).toEqual(['.esportato.json']);
        }
        expectForeignUntouched();
    });

    it('rifiuta la radice del vault e la cartella .obsidian', () => {
        expect(failure(vault)).toMatch(/radice del vault/);
        expect(failure(path.join(vault, '.obsidian', 'dentro'))).toMatch(/dentro \.obsidian/);
        expect(existsSync(path.join(vault, 'Indice.md'))).toBe(false);
        expectForeignUntouched();
    });
});

// Ogni destinazione sta nella cartella temporanea del test: se una protezione mancasse, si scriverebbe solo lì
describe('destinazioni rifiutate', () => {
    const inside = (...parts: string[]) => path.join(root, 'destinazioni', ...parts);

    it('una cartella che contiene .git', () => {
        put(inside('conrepo', '.git', 'HEAD'), 'ref');
        expect(failure(inside('conrepo'))).toMatch(/contiene \.git/);
        expect(walk(inside('conrepo'))).toEqual(['.git/HEAD']);
    });

    it('una cartella dentro un repository, anche quando .git è un file (un worktree)', () => {
        put(inside('repo', '.git'), 'gitdir: altrove');
        put(inside('repo', 'docs', 'nota.md'), 'un documento del repo');
        for (const destination of [inside('repo', 'docs'), inside('repo', 'docs', 'vista')]) {
            expect(failure(destination), destination).toMatch(/sta dentro un repository/);
        }
        expect(walk(inside('repo')).sort()).toEqual(['.git', 'docs/nota.md']);
        expectForeignUntouched();
    });

    it('un percorso relativo è risolto prima di risalire gli antenati (funzione lanciata da una cartella del repo finto)', () => {
        put(inside('relativo', '.git', 'HEAD'), 'ref');
        mkdirSync(inside('relativo', 'docs'), { recursive: true });
        const code = `const { checkDestination } = await import(${JSON.stringify(pathToFileURL(SCRIPT).href)}); checkDestination('vista');`;
        expect(() => execFileSync(process.execPath, ['--input-type=module', '-e', code], { cwd: inside('relativo', 'docs'), encoding: 'utf8', stdio: 'pipe' }))
            .toThrow(/sta dentro un repository/);
    });

    it('una cartella che ha un repository tra i figli diretti', () => {
        put(inside('padre', 'progetto', '.git', 'HEAD'), 'ref');
        expect(failure(inside('padre'))).toMatch(/contiene un repository \(«progetto»\)/);
        expect(walk(inside('padre'))).toEqual(['progetto/.git/HEAD']);
    });

    it('un vault tenuto sotto git va bene: la cartella del progetto è dentro il vault', () => {
        const underGit = inside('vaultgit');
        put(path.join(underGit, '.git', 'HEAD'), 'ref');
        put(path.join(underGit, '.obsidian', 'app.json'), '{}');
        expect(run(path.join(underGit, 'Pathfinder 2e'))).toMatch(/scritti \d+, invariati 0/);
        expectForeignUntouched();
    }, 60000);

    it('la cartella personale (quella vera non si tocca: se ne finge una)', () => {
        const home = inside('casa');
        mkdirSync(home, { recursive: true });
        expect(failure(home, { USERPROFILE: home, HOME: home })).toMatch(/è la tua cartella personale/);
        expect(walk(home)).toEqual([]);
    });

    it('la radice del disco, con il suo messaggio (provata come funzione: lo script non si lancia mai su una radice vera)', () => {
        const disk = path.parse(os.tmpdir()).root;
        expect(() => checkDestination(disk, inside('casa'))).toThrow(/è la radice del disco/);
    });

    it('una cartella Difetti che è un collegamento: si ferma e la cartella esterna resta com’era', () => {
        const project = inside('giunzione', 'Progetto');
        const external = inside('giunzione', 'esterna');
        put(path.join(external, 'mio.md'), 'fuori dal progetto');
        // dentro un vault: fuori la cartella verrebbe già rifiutata perché non vuota, senza arrivare al collegamento
        put(inside('giunzione', '.obsidian', 'app.json'), '{}');
        mkdirSync(project, { recursive: true });
        const link = path.join(project, 'Difetti');
        symlinkSync(external, link, 'junction');
        try {
            expect(lstatSync(link).isSymbolicLink()).toBe(true);
            expect(failure(project)).toMatch(/non è una cartella normale/);
            expect(walk(external)).toEqual(['mio.md']);
            expect(readdirSync(project)).toEqual(['Difetti']);
            expectForeignUntouched();
        } finally { unlinkSync(link); }
    });
});

describe('fuori da un vault: solo una cartella nuova, vuota o già nostra', () => {
    const outside = (...parts: string[]) => path.join(root, 'fuorivault', ...parts);
    const refused = /è fuori da un vault e contiene cose non esportate da qui .* nuova, vuota o già esportata/;

    it('un Desktop finto con un file qualsiasi è rifiutato e resta com’era', () => {
        put(outside('Desktop', 'foto.png'), 'una foto');
        expect(failure(outside('Desktop'))).toMatch(refused);
        expect(walk(outside('Desktop'))).toEqual(['foto.png']);
        expect(readFileSync(outside('Desktop', 'foto.png'), 'utf8')).toBe('una foto');
        expectForeignUntouched();
    });

    it('un .esportato.json che non è il nostro non basta', () => {
        for (const [name, content] of [['altrui', '{"generatore":"un altro script","file":[]}'], ['rotto', 'non è JSON'], ['nullo', 'null']]) {
            put(outside(name, '.esportato.json'), content);
            expect(failure(outside(name)), name).toMatch(refused);
            expect(walk(outside(name)), name).toEqual(['.esportato.json']);
            expect(readFileSync(outside(name, '.esportato.json'), 'utf8'), name).toBe(content);
        }
    });

    it('una cartella che non esiste è accettata, e lo script la crea', () => {
        const destination = outside('che', 'non', 'esiste');
        expect(run(destination)).toMatch(/scritti [1-9]\d*, invariati 0/);
        expect(existsSync(path.join(destination, '.esportato.json'))).toBe(true);
    }, 60000);

    it('una cartella vuota è accettata, e poi resta accettata perché ha il nostro manifest, anche con un file estraneo', () => {
        const destination = outside('vuota');
        mkdirSync(destination, { recursive: true });
        expect(run(destination)).toMatch(/scritti [1-9]\d*, invariati 0/);
        put(path.join(destination, 'appunti.md'), 'miei');
        expect(run(destination)).toMatch(/scritti 0, .* tolti 0/);
        expect(readFileSync(path.join(destination, 'appunti.md'), 'utf8')).toBe('miei');
        // senza il manifest la stessa cartella non è più riconosciuta
        unlinkSync(path.join(destination, '.esportato.json'));
        expect(failure(destination)).toMatch(refused);
    }, 60000);
});

const REPO_ROOT = path.resolve(__dirname, '..', '..');

describe('collegamenti: doppioni, bug del registro e zone', () => {
    const defects = () => manifest().file.filter(rel => rel.startsWith('Difetti/') && rel.endsWith('.md'))
        .map(rel => ({ rel, text: read(rel), properties: frontmatter(read(rel)) }));
    const linkTo = (rel: string) => `[[Pathfinder 2e/${rel.replace(/\.md$/, '')}|`;
    /** La nota di un bug si chiama «B004 · sintesi»: la si trova dal numero nel manifest */
    const bugRel = (id: string) => {
        const found = manifest().file.filter(rel => rel.startsWith(`Bug/${id} · `) || rel === `Bug/${id}.md`);
        expect(found, id).toHaveLength(1);
        return found[0];
    };
    const defectByKey = (key: string) => {
        const found = defects().find(d => d.properties.chiave === key);
        expect(found, key).toBeDefined();
        return found!;
    };

    it('ogni nome delle tabelle dichiarate esiste ancora: difetti, righe del confronto, frasi dei documenti, bug', async () => {
        const warnings: string[] = [];
        const { audits } = await readAudits(REPO_ROOT, []);
        const all = audits.flatMap(a => a.defects.map(d => ({ audit: a.note, key: d.key, rows: d.rows })));
        const repoText = (file: string) => (existsSync(path.join(REPO_ROOT, file)) ? readFileSync(path.join(REPO_ROOT, file), 'utf8') : undefined);
        const bugs = parseRegister(repoText(REGISTER)!, warnings);
        const out = resolveLinks({ defects: all, bugs, audits: new Set(audits.map(a => a.note)), read: repoText }, warnings);
        expect(warnings).toEqual([]);
        expect(out.duplicates.map(g => g.members.length)).toEqual(DUPLICATES.map(g => g.members.length));
        expect(DUPLICATES.every(g => g.members.length > 1 && g.members.some(m => 'audit' in m))).toBe(true);
        expect([out.seen.length, out.defectBugs.length]).toEqual([SEEN.length, DEFECT_BUGS.length]);
    });

    it('un nome che non esiste più diventa un avviso, per ogni specie di voce, e non entra nelle note', () => {
        const comparison = '| A1 | B001: x | K14 flussi | **sì** | visto | flussi | |\n| A2 | B001: y | nessuno | no | | | |';
        const bugs = parseRegister('| B001 | d | qa | a | s | c | PR | fuori | altro | - |', []);
        const run = (tables: Parameters<typeof resolveLinks>[2]) => {
            const warnings: string[] = [];
            const out = resolveLinks({ defects: [{ audit: 'X', key: 'x-1' }], bugs, audits: new Set(['X', 'K14 flussi']), read: file => (file === 'doc.md' ? 'una frase' : file.endsWith('confronto-audit-bug.md') ? comparison : undefined) }, warnings, tables);
            return { warnings, out };
        };
        const group = (...members: object[]) => ({ duplicates: [{ id: 'g', title: 't', members: members as never }], seen: [], defectBugs: [] });
        expect(run(group({ audit: 'X', key: 'x-1' }, { file: 'doc.md', quote: 'una frase', label: 'l' })).warnings).toEqual([]);
        expect(run(group({ audit: 'X', key: 'x-2' })).warnings.join()).toMatch(/«x-2» di «X» non c'è più/);
        expect(run(group({ file: 'doc.md', quote: 'un’altra frase', label: 'l' })).warnings.join()).toMatch(/non c'è più «un’altra frase»/);
        expect(run(group({ file: 'sparito.md', quote: 'q', label: 'l' })).warnings).toHaveLength(1);
        const seen = (bug: string, row: string, audit = 'K14 flussi') => run({ duplicates: [], defectBugs: [], seen: [{ bug, audit, row }] });
        expect(seen('B001', 'A1').out.seen).toHaveLength(1);
        for (const [bug, row, audit] of [['B002', 'A1'], ['B001', 'A2'], ['B001', 'A9'], ['B001', 'A1', 'sparito']]) {
            const result = seen(bug, row, audit);
            expect([result.warnings.length, result.out.seen.length], `${bug} ${row} ${audit ?? ''}`).toEqual([1, 0]);
        }
        const tied = (quote: string, key = 'x-1') => run({ duplicates: [], seen: [], defectBugs: [{ bug: 'B001', audit: 'X', key, file: 'doc.md', quote }] });
        expect(tied('una frase').out.defectBugs).toHaveLength(1);
        expect([tied('tolta').warnings.length, tied('una frase', 'x-9').warnings.length]).toEqual([1, 1]);
    });

    it('lo stato di un bug: «chiuso» solo se il Fix comincia dicendolo; parziale, voluto, o «vedi Fix»', () => {
        const bugs = parseRegister(readFileSync(path.join(REPO_ROOT, REGISTER), 'utf8'), []);
        expect(['B250', 'B485', 'B306', 'B735', 'B525'].map(id => [id, bugs.get(id)!.state]))
            .toEqual([['B250', 'chiuso in parte'], ['B485', 'chiuso in parte'], ['B306', 'voluto'], ['B735', 'chiuso'], ['B525', 'chiuso']]);
        // B525: il Fix è il solo hash del commit, tra apici rovesciati
        expect(bugs.get('B525')!.fix).toMatch(/^`[0-9a-f]{9}`/);
        const states: Array<[string, string]> = [
            ['aperto (bassa)', 'aperto'], ['non riprodotto (QA)', 'non riprodotto'], ['voluto (con conferma)', 'voluto'], ['parziale: restano i ranghi alti', 'chiuso in parte'],
            ['in gran parte chiuso (B6)', 'chiuso in parte'], ['corretto in parte (l’etichetta)', 'chiuso in parte'], ['PR #1 per una cosa; l’altra EN aperto', 'chiuso in parte'],
            ['corretto (1a2b3c4)', 'chiuso'], ['Risolto in fase 2', 'chiuso'], ['PR #335', 'chiuso'], ['commit del 2026-11-03', 'chiuso'],
            ['fix-lingua (merge d9d8a94e; resta un alias, voluto)', 'vedi Fix'], ['buff-chiusura F1', 'vedi Fix'], ['correzione da fare', 'vedi Fix'], ['Prossima fase', 'vedi Fix'],
            // l'hash di un commit (7-40 caratteri esadecimali, con almeno una cifra: «accadde» è esadecimale)
            ['6efbf6512', 'chiuso'], ['`9e02ce0b` (test CR2)', 'chiuso'], ['abc1234', 'chiuso'], ['0123456789abcdef0123456789abcdef01234567', 'chiuso'], ['d73d73398, parziale', 'chiuso in parte'],
            ['abc123', 'vedi Fix'], ['0123456789abcdef0123456789abcdef012345678', 'vedi Fix'], ['accadde dopo il merge', 'vedi Fix'], ['2780e86c3z', 'vedi Fix'],
        ];
        expect(states.map(([fix]) => [fix, bugState(fix)])).toEqual(states);
    });

    it('una coppia sbagliata in SEEN ferma l’esportazione: l’audit non è quello della riga del confronto', () => {
        const comparison = '| A1 | B001: x | testo-it, regola `inglese` | **sì** | visto | effects | |';
        const bugs = parseRegister('| B001 | d | qa | a | s | c | PR #1 | fuori | altro | - |', []);
        const run = (audit: string) => resolveLinks(
            { defects: [], bugs, audits: new Set(['Testo italiano', 'K9 parità', 'Audit nuovo']), read: file => (file.endsWith('confronto-audit-bug.md') ? comparison : undefined) },
            [], { duplicates: [], defectBugs: [], seen: [{ bug: 'B001', audit, row: 'A1' }] });
        expect(run('Testo italiano').seen).toHaveLength(1);
        expect(() => run('K9 parità')).toThrow(/la riga A1 del confronto non nomina «K9 parità»/);
        expect(() => run('Audit nuovo')).toThrow(/non ha la parola con cui il confronto lo nomina/);
    });

    it('nel doppione «status» ogni riga delle note deve avere la parola, anche se tagliata: altrimenti avviso', () => {
        const run = (rows: string[]) => {
            const warnings: string[] = [];
            const out = resolveLinks(
                { defects: [{ audit: 'X', key: 'nota', rows: rows.map(key => ({ key })) }, { audit: 'X', key: 'altra' }], bugs: new Map(), audits: new Set(['X']), read: file => (file === 'testi.ts' ? '"a": "Frase lunga che costa 5 e dà −4 di status",\n"b": "Frase che resta di stato",' : undefined) },
                warnings, { seen: [], defectBugs: [], duplicates: [{ id: 'g', title: 't', everyRow: { word: 'status', fullTexts: ['testi.ts'] }, members: [{ audit: 'X', key: 'nota' }, { audit: 'X', key: 'altra' }] }] });
            expect(out.duplicates[0].members).toHaveLength(2);
            return warnings;
        };
        expect(run(['bonus di status', 'Status (stato)', 'Frase lunga che costa # e dà…'])).toEqual([]);
        for (const row of ['Furtivo: termine fuori glossario', 'Frase che resta…', 'Frase che non c’è più…']) expect(run([row]), row).toHaveLength(1);
    });

    it('i doppioni si collegano nei due sensi, con «Visto anche da»', () => {
        // i membri vengono dalle tabelle dichiarate (oggi nessuna: l'ultimo doppione, «status», è corretto)
        const dichiarati = new Set<string>();
        for (const group of DUPLICATES) {
            const notes = group.members.flatMap(m => ('audit' in m ? [defectByKey(m.key)] : []));
            for (const from of notes) {
                dichiarati.add(from.rel);
                expect(from.text, from.rel).toContain('## Visto anche da');
                for (const to of notes) if (to !== from) expect(from.text, from.rel).toContain(linkTo(to.rel));
                // un membro che è un documento del repo si vede con la sua etichetta e il percorso
                for (const m of group.members) if ('file' in m) for (const piece of [m.label, m.file]) expect(from.text, from.rel).toContain(piece);
            }
        }
        // chi non è in un doppione non ha la sezione
        expect(defects().filter(d => d.text.includes('## Visto anche da') && !dichiarati.has(d.rel)).map(d => d.rel)).toEqual([]);
    });

    // con zero doppioni dichiarati il test qui sopra non prova la sezione: qui un gruppo finto fra due difetti veri qualsiasi
    it('un doppione finto fa scrivere «Visto anche da» nelle due note, con i link reciproci e il documento', async () => {
        const { audits } = await readAudits(REPO_ROOT, []);
        const members = audits.filter(a => a.defects.length).slice(0, 2).map(a => ({ audit: a.note, key: a.defects[0].key }));
        expect(members).toHaveLength(2);
        const documented = { file: 'docs/GLOSSARIO-IT.md', quote: '# Glossario italiano', label: 'Documento di prova' };
        const temporary = mkdtempSync(path.join(os.tmpdir(), 'obsidian-doppione-'));
        try {
            const destination = path.join(temporary, 'Prova');
            await exportToVault({ vault: destination, date: '2026-01-02', tables: { duplicates: [{ id: 'finto', title: 'doppione di prova', members: [...members, documented] }], seen: [], defectBugs: [] } });
            const written = walk(destination).filter(rel => rel.startsWith('Difetti/') && rel.endsWith('.md'))
                .map(rel => ({ rel, text: readFileSync(path.join(destination, rel), 'utf8') }));
            const notes = members.map(member => {
                const note = written.find(w => frontmatter(w.text).audit === member.audit && frontmatter(w.text).chiave === member.key);
                expect(note, `${member.audit} ${member.key}`).toBeDefined();
                return note!;
            });
            for (const [from, to] of [[notes[0], notes[1]], [notes[1], notes[0]]]) {
                const seenAlso = /\n## Visto anche da\n([\s\S]*?)(?=\n## |$)/.exec(from.text)?.[1] ?? '';
                expect(seenAlso, from.rel).toContain('Stesso difetto: doppione di prova.');
                // fuori da un vault il wikilink non ha prefisso; la nota nomina l'altra, non se stessa
                expect(seenAlso, from.rel).toContain(`[[${to.rel.replace(/\.md$/, '')}|`);
                expect(seenAlso, from.rel).not.toContain(`[[${from.rel.replace(/\.md$/, '')}|`);
                expect(seenAlso, from.rel).toContain(`- ${documented.label}: [${documented.file}](`);
            }
            expect(written.filter(w => w.text.includes('## Visto anche da')).map(w => w.rel).sort()).toEqual(notes.map(n => n.rel).sort());
        } finally {
            rmSync(temporary, { recursive: true, force: true });
        }
    }, 60_000);

    it('le note dei bug hanno sintomo, causa, fix e stato dal registro, e legano audit e difetti nei due sensi', () => {
        const bugNotes = manifest().file.filter(rel => rel.startsWith('Bug/'));
        expect(bugNotes.length).toBeGreaterThan(50);
        for (const rel of bugNotes) {
            const text = read(rel);
            for (const heading of ['## Sintomo', '## Causa', '## Fix', '## Visto da']) expect(text, `${rel} ${heading}`).toContain(heading);
            expect(['aperto', 'chiuso', 'chiuso in parte', 'voluto', 'vedi Fix', 'non riprodotto'], rel).toContain(frontmatter(text).stato_bug);
        }
        const parity = read(bugRel('B735'));
        expect(parity).toMatch(/## Visto da\n\n- \[\[[^\]]*Audit\/K9 parità\|K9 parità\]\] — riga A9 del confronto, esito «sì»/);
        expect(read('Audit/K9 parità.md')).toContain(linkTo(bugRel('B735')));
        // un bug solo nominato non risulta visto
        const quotedOnly = bugNotes.find(rel => read(rel).includes('Nessun audit risulta vederlo'));
        expect(quotedOnly).toBeDefined();
        // i legami dichiarati difetto ↔ bug (oggi nessuno: l'ultimo, K9-05 / B032, è corretto), nei due sensi
        for (const link of DEFECT_BUGS) {
            const tied = defectByKey(link.key);
            expect(tied.text, link.key).toMatch(new RegExp(`## Bug del registro[\\s\\S]*Bug/${link.bug} · [^|\\]]*\\|${link.bug} · `));
            expect(read(bugRel(link.bug)), link.bug).toContain(linkTo(tied.rel));
        }
        // ogni nota di audit rimanda a bug che esistono e che rimandano a lei (e qualcuna ne nomina: il ciclo non gira a vuoto)
        let audited = 0;
        for (const rel of manifest().file.filter(f => f.startsWith('Audit/'))) {
            for (const id of new Set([...read(rel).matchAll(/Bug\/(B\d{3}) · [^|\]]*\|/g)].map(m => m[1]))) {
                expect(read(bugRel(id)), `${rel} → ${id}`).toContain(linkTo(rel));
                audited++;
            }
        }
        expect(audited).toBeGreaterThan(0);
    });

    it('i bug si capiscono senza aprirli: nome «B004 · sintesi», titolo col sintomo intero, alias leggibile ovunque', () => {
        const bugs = parseRegister(readFileSync(path.join(REPO_ROOT, REGISTER), 'utf8'), []);
        const bugNotes = manifest().file.filter(rel => rel.startsWith('Bug/'));
        for (const rel of bugNotes) {
            const name = path.posix.basename(rel, '.md');
            const id = /^(B\d{3}) · /.exec(name)?.[1];
            expect(id, rel).toBeDefined();
            expect(name, rel).toBe(bugNoteName(id!, bugs.get(id!)!.symptom));
            expect(name.length, rel).toBeLessThanOrEqual(BUG_NAME_LENGTH);
            const text = read(rel);
            // il titolo, subito dopo il frontmatter, ha il sintomo intero; il frontmatter lo porta come proprietà
            expect(text.replace(/^---\n[\s\S]*?\n---\n/, '').trimStart().split('\n')[0], rel).toMatch(new RegExp(`^# ${id} · \\S`));
            expect(frontmatter(text).sintomo, rel).toBe(bugs.get(id!)!.symptom);
        }
        // nessun link a un bug con il solo numero: l'alias è il nome della nota, in tutte le note
        let links = 0;
        for (const rel of manifest().file.filter(f => f.endsWith('.md'))) {
            for (const m of read(rel).matchAll(/\[\[[^\]]*?\/Bug\/([^\]|\\]+)\\?\|([^\]]+)\]\]/g)) {
                expect(m[2], `${rel} → ${m[1]}`).toBe(m[1]);
                links++;
            }
        }
        expect(links).toBeGreaterThan(bugNotes.length);
        // nell'indice un bug per riga, con l'area, in un riquadro per stato
        const index = read('Indice.md');
        const lines = index.split('\n').filter(line => /^> - \[\[[^\]]*\/Bug\//.test(line));
        expect(lines).toHaveLength(bugNotes.length);
        for (const line of lines) expect(line).toMatch(/^> - \[\[[^\]]+\]\] — area \S/);
        expect(index).toMatch(/^> \[!bug\][+-] Stato «chiuso» \(\d+\)$/m);
    });

    it('il nome di un bug: senza markdown, parentesi e caratteri vietati; tagliato su una parola; il solo numero senza sintomo', () => {
        expect(bugNoteName('B004', 'Titolo e colore del tiro Danno senza tipo di danno (Drago perforante / Capra contundente)'))
            .toBe('B004 · Titolo e colore del tiro Danno senza tipo di danno');
        expect(bugNoteName('B006', '`audit:effects` rosso: REMOVE_RESIDUE ×37 su `spellcasting` (Bard/Beastmaster) togliendo il talento'))
            .toBe('B006 · audit effects rosso - REMOVE_RESIDUE ×37 su…');
        expect(bugNoteName('B733', 'Danno extra con i tipi pre-Remaster (Malvagio, Buono); suggerimento in inglese')).toBe('B733 · Danno extra con i tipi pre-Remaster');
        expect(bugNoteName('B001', 'Link [#12](x) | a/b: c? "d" <e> * f^g [h] #tag')).not.toMatch(/[\\/:*?"<>|#^[\]`]/);
        expect(bugNoteName('B002', '')).toBe('B002');
        // se togliendo le parentesi non resta niente, si tiene il sintomo com'è
        expect(bugNoteName('B003', '(tutto tra parentesi)')).toBe('B003 · (tutto tra parentesi)');
        const long = bugNoteName('B005', 'parola '.repeat(30));
        expect(long.length).toBeLessThanOrEqual(BUG_NAME_LENGTH);
        expect(long).toMatch(/ parola…$/);
    });

    it('una nota per zona, con tutti i difetti di quella zona e i conteggi; ogni difetto rimanda alla sua', () => {
        const zoneNotes = manifest().file.filter(rel => rel.startsWith('Zone/'));
        const all = defects();
        const names = new Set(zoneNotes.map(rel => String(frontmatter(read(rel)).zona)));
        for (const defect of all) expect(names.has(String(defect.properties.zona)), String(defect.properties.zona)).toBe(true);
        let linked = 0;
        for (const rel of zoneNotes) {
            const text = read(rel);
            const properties = frontmatter(text);
            const mine = all.filter(d => d.properties.zona === properties.zona);
            expect([properties.note, properties.alte, properties.medie, properties.basse], rel)
                .toEqual([mine.length, ...['alta', 'media', 'bassa'].map(g => mine.filter(d => d.properties.gravita === g).length)]);
            for (const defect of mine) {
                expect(text, `${rel} → ${defect.rel}`).toContain(linkTo(defect.rel));
                expect(defect.text, defect.rel).toContain(`Zona: ${linkTo(rel)}`);
            }
            linked += mine.length;
            expect(text, rel).toMatch(/\[\[Pathfinder 2e\/Copertura#\^zona-[a-z0-9-]+\|Riga in Copertura\]\]/);
        }
        expect(linked).toBe(all.length);
    });
});

describe('K10 e K14', () => {
    const adapter = (note: string) => {
        const audit = AUDITS.find(a => a.note === note);
        expect(audit, note).toBeDefined();
        return audit!;
    };
    /** Le note di difetto generate per un audit: il loro frontmatter */
    const generated = (note: string) => manifest().file.filter(rel => rel.startsWith('Difetti/') && rel.endsWith('.md'))
        .map(rel => frontmatter(read(rel))).filter(properties => properties.audit === note);

    it('K10: una nota per difetto noto, con tanti casi quante celle; la somma è quella dell’audit', () => {
        const notes = generated('K10 matrice');
        expect(notes.map(n => n.chiave).sort()).toEqual(K10_BUGS.map(b => b.id).sort());
        expect(notes.reduce((n, p) => n + (p.casi as number), 0)).toBe(K10_CASES.completa);
    });

    it('scelte dei talenti: una nota per difetto, ognuna nella sua zona; i casi sono quelli dell’audit', () => {
        const notes = generated('Scelte dei talenti');
        expect(notes.map(n => n.chiave).sort()).toEqual(TALENT_BUGS.map(b => b.id).sort());
        expect(notes.reduce((n, p) => n + (p.casi as number), 0)).toBe(TALENT_CASES.completa + TALENT_QI);
        // la seconda zona («Background, eredità, stirpi») era di ST-07 e ST-09, chiusi dal lotto 1J
        expect(new Set(notes.map(n => n.zona))).toEqual(new Set(['Talenti e archetipi']));
    });

    it('scelte dei talenti: casi che non tornano, o un difetto senza zona o senza righe, fermano tutto', () => {
        const bug = (id: string, keys: Record<string, number>) => ({ id, severity: 'bassa', title: 'T', keys });
        const read = (bugs: unknown[], completa: number, qi: number) => adapter('Scelte dei talenti').read({
            'sceltaTalenti.known': { KNOWN_BUGS: bugs, KNOWN_SILENT: { a: 2, b: 3 }, KNOWN_BLOCKED: { normale: { background: 1 }, completa: { background: 4 } }, KNOWN_CASES: { normale: 1, completa }, KNOWN_QI_CASES: qi },
        }, 'inesistente', []);
        const bugs = [bug('ST-01', { k: 2 }), bug('ST-07', {}), bug('ST-08', { q: 1 }), bug('ST-09', {})];
        expect(read(bugs, 11, 1).defects.map(d => [d.key, d.cases, d.rows.length])).toEqual([['ST-01', 2, 1], ['ST-07', 5, 2], ['ST-08', 1, 1], ['ST-09', 4, 1]]);
        expect(() => read(bugs, 10, 1)).toThrow(/KNOWN_CASES/);
        expect(() => read(bugs, 11, 2)).toThrow(/KNOWN_QI_CASES/);
        expect(() => read([bug('ST-99', { k: 1 })], 1, 0)).toThrow(/non ha una zona/);
        expect(() => read([bug('ST-01', {})], 0, 0)).toThrow(/non ha righe/);
    });

    it('K14: i casi delle note sono quelli dell’elenco noto dei flussi', () => {
        // `n` è un numero, o {normale, completa} per i percorsi che cambiano con AUDIT_FULL=1: le note contano il giro completo
        const listed = JSON.parse(readFileSync(path.resolve(__dirname, '..', '..', 'docs', 'audit', 'flussi-noti.json'), 'utf8')) as { voci: Record<string, { n: number | { normale?: number; completa?: number } }> };
        expect(generated('K14 flussi').reduce((n, p) => n + (p.casi as number), 0))
            .toBe(Object.values(listed.voci).reduce((n, v) => n + (typeof v.n === 'number' ? v.n : v.n.completa ?? v.n.normale ?? 0), 0));
    });

    it('K10: il valore di una cella non è un conteggio; celle che non tornano con KNOWN_CASES, o ripetute, fermano tutto', () => {
        const bug = (id: string, cells: Record<string, number>) => ({ id, severity: 'media', title: 'T', file: 'F', cells });
        const readK10 = (bugs: unknown[], completa: number) => adapter('K10 matrice').read(
            { 'k10Matrix.known': { KNOWN_BUGS: bugs, KNOWN_CASES: { normale: 1, completa } } }, 'inesistente', []);
        const out = readK10([bug('K10-01', { 'a|x': 0, 'b|x': 7 })], 2);
        expect(out.defects).toMatchObject([{ key: 'K10-01', cases: 2, gravity: 'media', nature: 'difetto' }]);
        expect(out.defects[0].rows.map(r => r.cases)).toEqual([1, 1]);
        expect(() => readK10([bug('K10-01', { 'a|x': 0 })], 2)).toThrow(/KNOWN_CASES/);
        expect(() => readK10([bug('K10-01', { 'a|x': 0 }), bug('K10-02', { 'a|x': 0 })], 2)).toThrow(/due volte/);
    });

    const readK14 = (voci: unknown, warnings: string[] = [], soloCompleti: unknown = ['rune@375']) => {
        const repo = path.join(root, 'k14finto');
        mkdirSync(path.join(repo, 'docs', 'audit'), { recursive: true });
        writeFileSync(path.join(repo, 'docs', 'audit', 'flussi-noti.json'), JSON.stringify({ soloCompleti, attese: { 'gm@1440': 10, 'rune@1440': 3, 'rune@375': 3 }, voci }));
        return adapter('K14 flussi').read({}, repo, warnings);
    };

    it('K14: unisce larghezze e attese dello stesso passo; la gravità si legge dalla nota', () => {
        const warnings: string[] = [];
        const out = readK14({
            'rune@1440|Passo|prima attesa': { n: 1, es: 'x', nota: 'Difetto (alta): y' },
            'rune@375|Passo|prima attesa': { n: 2, es: 'x', nota: 'Difetto (alta): y' },
            'rune@375|Passo|seconda | con barra': { n: 1, es: 'z', nota: 'Difetto (alta): y' },
        }, warnings);
        expect(out.defects).toMatchObject([{ name: 'Flussi - rune (alta) - Passo', gravity: 'alta', nature: 'difetto', cases: 4 }]);
        // rune@375 gira solo con AUDIT_FULL=1: la riga lo dice
        expect(out.defects[0].rows.map(r => [r.key, r.extra, r.cases])).toEqual([['prima attesa', '1440 px', 1], ['prima attesa', '375 px · solo nel giro completo', 2], ['seconda | con barra', '375 px · solo nel giro completo', 1]]);
        expect(out.numbers).toEqual([
            ['Giro normale: attese e percorsi per larghezza', '13 attese, 2 percorsi'],
            ['Giro completo (AUDIT_FULL=1): attese e percorsi per larghezza', '16 attese, 3 percorsi'],
            ['Voci note', 3],
        ]);
        expect(warnings).toEqual([]);
    });

    it('K14: casi diversi fra i due modi: la nota conta il giro completo e la riga dice quelli del normale', () => {
        const warnings: string[] = [];
        const out = readK14({
            'rune@1440|Passo|più nel completo': { n: { normale: 1, completa: 7 }, nota: 'Difetto (alta): y' },
            'rune@1440|Passo|uguale': { n: { normale: 2, completa: 2 }, nota: 'Difetto (alta): y' },
            'rune@1440|Passo|solo nel completo': { n: { completa: 4 }, nota: 'Difetto (alta): y' },
        }, warnings);
        expect(out.defects).toMatchObject([{ cases: 13 }]);
        expect(out.defects[0].rows.map(r => [r.key, r.extra, r.cases])).toEqual([
            ['più nel completo', '1440 px · nel giro normale: 1', 7], ['uguale', '1440 px', 2], ['solo nel completo', '1440 px · nel giro normale: 0', 4],
        ]);
        expect(warnings).toEqual([]);
    });

    it('K14: una voce registrata solo nel giro normale conta quel numero, con un avviso', () => {
        const warnings: string[] = [];
        const out = readK14({ 'gm@1440|Passo|attesa': { n: { normale: 3 }, nota: 'Difetto (media): z' } }, warnings);
        expect(out.defects).toMatchObject([{ cases: 3 }]);
        expect(warnings).toHaveLength(1);
        expect(warnings[0]).toMatch(/giro completo/);
    });

    it('K14: senza l’elenco dei percorsi solo completi non si indovina; casi vuoti o con altre chiavi fermano tutto', () => {
        // il quarto argomento: `null` finisce nel file, come un elenco scritto senza il campo
        expect(() => readK14({ 'gm@1440|Passo|attesa': { n: 1 } }, [], null)).toThrow(/soloCompleti/);
        expect(() => readK14({ 'gm@1440|Passo|attesa': { n: {} } })).toThrow(/forma non attesa/);
        expect(() => readK14({ 'gm@1440|Passo|attesa': { n: { normale: 1, altro: 2 } } })).toThrow(/forma non attesa/);
        expect(() => readK14({ 'gm@1440|Passo|attesa': { n: { completa: '2' } } })).toThrow(/forma non attesa/);
    });

    it('K14: una voce senza gravità non si perde e non ferma: media, «da verificare», con un avviso', () => {
        const warnings: string[] = [];
        const out = readK14({ 'gm@1440|Passo|attesa': { n: 1, es: 'x' }, 'gm@1440|Passo|altra': { n: 1, es: 'y', nota: 'Difetto (media): z' } }, warnings);
        expect(out.defects.map(d => [d.name, d.gravity, d.nature, d.cases])).toEqual([
            ['Flussi - gm (media, da verificare) - Passo', 'media', 'da-verificare', 1], ['Flussi - gm (media) - Passo', 'media', 'difetto', 1],
        ]);
        expect(out.defects[0].text).toMatch(/non indica la gravità/);
        expect(warnings).toHaveLength(1);
    });

    it('K14: con un passo lungo il nome tagliato non perde la gravità né «da verificare»', () => {
        const step = 'un passo scritto per esteso '.repeat(5);
        const out = readK14({
            [`gm@1440|${step}|a`]: { n: 1, nota: 'Difetto (alta): x' }, [`gm@1440|${step}|b`]: { n: 1, nota: 'Difetto (media): x' }, [`gm@1440|${step}|c`]: { n: 1 },
        });
        expect(new Set(out.defects.map(d => fileName(d.name))).size).toBe(3);
    });

    it('K14: una voce in una forma non attesa, o un percorso senza zona, ferma tutto', () => {
        expect(() => readK14({ 'gm|Passo|attesa': { n: 1 } })).toThrow(/forma non attesa/);
        expect(() => readK14({ 'gm@1440|Passo': { n: 1 } })).toThrow(/forma non attesa/);
        expect(() => readK14({ 'gm@1440|Passo|attesa': { n: '1' } })).toThrow(/forma non attesa/);
        expect(() => readK14({ 'nuovo@1440|Passo|attesa': { n: 1 } })).toThrow(/non ha una zona/);
        expect(() => readK14(undefined)).toThrow(/manca «voci»/);
    });
});

describe('K9: parità ed estensione', () => {
    const adapter = () => {
        const audit = AUDITS.find(a => a.note === 'K9 parità');
        expect(audit).toBeDefined();
        return audit!;
    };
    const notes = () => manifest().file.filter(rel => rel.startsWith('Difetti/') && rel.endsWith('.md')).map(rel => ({ properties: frontmatter(read(rel)), text: read(rel) }))
        .filter(note => note.properties.audit === 'K9 parità');

    it('i difetti di k9Ext.known stanno sotto la nota di K9, ognuno con i casi del giro completo, la sua zona e la PR dell’estensione', () => {
        const extension = notes().filter(n => String(n.properties.chiave).startsWith('K9E-'));
        expect(extension.map(n => n.properties.chiave).sort()).toEqual(EXT_KNOWN.map(b => b.id).sort());
        for (const note of extension) {
            const id = String(note.properties.chiave);
            expect([note.properties.casi, note.properties.gravita], id).toEqual([EXT_KNOWN_CASES[id].completa, EXT_KNOWN.find(b => b.id === id)!.severity]);
            expect(note.text, id).toMatch(/\[PR #352\]/);
        }
        // la parità resta con la sua PR
        const parity = notes().filter(n => !String(n.properties.chiave).startsWith('K9E-'));
        // lotto 2F: corretto l'ultimo difetto della parità (K9-02/03/04) l'elenco può essere vuoto
        expect(parity.map(n => n.properties.chiave).sort()).toEqual(PARITY_BUGS.map(b => b.id).sort());
        for (const note of parity) expect(note.text, String(note.properties.chiave)).toMatch(/\[PR #338\]/);
        expect(read('Audit/K9 parità.md')).toContain('src/audit/k9Ext.known.ts');
    });

    const bug = (id: string, family: string) => ({ id, family, severity: 'bassa', description: 'D' });
    const modules = (extensionBugs: unknown[], cases: Record<string, unknown>) => ({
        'k9Parity.known': { KNOWN_BUGS: [bug('K9-01', 'strikes')], KNOWN_CASES: { 'K9-01': { normale: 1, completa: 4 } }, K9_EXCEPTIONS: [{}] },
        'k9Ext.known': { EXT_KNOWN: extensionBugs, EXT_KNOWN_CASES: cases, EXT_EXCEPTIONS: [] },
    });

    it('i numeri sommano i due elenchi; un difetto dell’estensione senza zona o senza casi ferma tutto', () => {
        const out = adapter().read(modules([bug('K9E-01', 'names')], { 'K9E-01': { normale: 6, completa: 33 } }), 'inesistente', []);
        expect(out.defects.map(d => [d.key, d.cases, d.pr])).toEqual([['K9-01', 4, undefined], ['K9E-01', 33, 352]]);
        expect(out.numbers).toEqual([['Casi nel giro normale (difetti)', 7], ['Differenze volute (eccezioni)', 1]]);
        expect(() => adapter().read(modules([bug('K9E-99', 'names')], { 'K9E-99': { normale: 1, completa: 1 } }), 'inesistente', [])).toThrow(/non ha una zona/);
        expect(() => adapter().read(modules([bug('K9E-01', 'names')], {}), 'inesistente', [])).toThrow(/non ha i casi/);
        expect(() => adapter().read({ ...modules([], {}), 'k9Ext.known': {} }, 'inesistente', [])).toThrow(/k9Ext\.known\.ts non esporta più EXT_KNOWN/);
    });
});

describe('testo in inglese e tipi di danno', () => {
    const adapter = (note: string) => AUDITS.find(a => a.note === note)!;
    const generated = (note: string) => manifest().file.filter(rel => rel.startsWith('Difetti/') && rel.endsWith('.md'))
        .map(rel => frontmatter(read(rel))).filter(properties => properties.audit === note);
    const casesOf = (notes: Record<string, unknown>[]) => notes.reduce((n, p) => n + (p.casi as number), 0);

    it('tipi di danno: una nota per difetto noto, con i casi di KNOWN_CASES', () => {
        const notes = generated('Tipi di danno');
        expect(Object.fromEntries(notes.map(n => [n.chiave, n.casi]))).toEqual(TD_CASES);
    });

    it('testo in inglese: i casi delle note sono quelli del giro completo, e ogni causa è una riga di una nota', () => {
        const notes = generated('Testo in inglese');
        expect(casesOf(notes)).toBe(Object.values(EN_CASES).reduce((n, c) => n + c.casi, 0));
        const rows = manifest().file.filter(rel => rel.startsWith('Difetti/Testo EN - '))
            .reduce((n, rel) => n + Number(/^## Righe dell’audit \((\d+)\)$/m.exec(read(rel))?.[1]), 0);
        expect(rows).toBe(EN_BUGS.length);
    });

    it('un difetto sui tipi di danno che non torna con KNOWN_CASES, o senza zona, ferma tutto', () => {
        const bug = (id: string) => ({ id, gravita: 'media', titolo: 'T', casi: { 'a.ts#L|x': 2 } });
        const readTd = (bugs: unknown[], cases: Record<string, number>) => adapter('Tipi di danno').read(
            { 'tipiDanno.known': { DIFETTI: bugs, KNOWN_CASES: cases, ECCEZIONI: [] } }, 'inesistente', []);
        expect(readTd([bug('TD-01')], { 'TD-01': 2 }).defects).toMatchObject([{ key: 'TD-01', cases: 2 }]);
        expect(() => readTd([bug('TD-01')], { 'TD-01': 1 })).toThrow(/KNOWN_CASES/);
        expect(() => readTd([bug('TD-01')], { 'TD-01': 2, 'TD-02': 1 })).toThrow(/KNOWN_CASES/);
        expect(() => readTd([bug('TD-99')], { 'TD-99': 2 })).toThrow(/non ha una zona/);
    });

    it('testo in inglese: le cause con lo stesso motivo e la stessa gravità fanno una nota; casi mancanti o gravità ignota fermano tutto', () => {
        const cause = (chiave: string, gravita = 'bassa') => ({ chiave, gravita, nota: 'motivo', casi: 3, casiCampione: 1 });
        const readEn = (rows: ReturnType<typeof cause>[], cases = Object.fromEntries(rows.map(r => [r.chiave, { casi: r.casi, casiCampione: r.casiCampione }]))) =>
            adapter('Testo in inglese').read({ 'testoItEn.known': { KNOWN_EN: rows, KNOWN_CASES_EN: cases } }, 'inesistente', []);
        expect(readEn([cause('tratto-slug|A'), cause('tratto-slug|B')]).defects).toMatchObject([{ cases: 6, rows: [{ key: 'A' }, { key: 'B' }] }]);
        expect(() => readEn([cause('tratto-slug|A')], {})).toThrow(/KNOWN_CASES_EN/);
        expect(() => readEn([cause('tratto-slug|A', 'da decidere')])).toThrow(/gravità/);
    });
});

describe('nomi delle note', () => {
    it('una chiave con i puntini viene esportata, e il suo manifest si rilegge', () => {
        expect(fileName('Loading... Dice')).toBe('Loading. Dice');
        const destination = path.join(root, 'nomi');
        const files = new Map([['Indice.md', 'x'], [`Difetti/${fileName('Loading... Dice')}.md`, 'y'], ['Difetti/a..b.md', 'z']]);
        expect(writeNotes(destination, files, '2026-01-02')).toMatchObject({ total: 3, written: 3 });
        // la seconda corsa rilegge il manifest: due punti dentro un nome non sono un «torna su»
        expect(writeNotes(destination, files, '2026-01-02')).toMatchObject({ written: 0, removed: 0 });
        expect(walk(destination).sort()).toEqual(['.esportato.json', 'Difetti/Loading. Dice.md', 'Difetti/a..b.md', 'Indice.md']);
    });
});

describe('documenti che cambiano forma: avvisi, non errori', () => {
    it('una sezione che manca diventa un riquadro di avviso e un avviso', () => {
        const warnings: string[] = [];
        expect(section('## Testata\n\ntesto', 'Testata', 'docs/HANDOFF.md', warnings)).toBe('testo');
        expect(warnings).toEqual([]);
        expect(section('## Testata\n\ntesto', 'Coda', 'docs/HANDOFF.md', warnings)).toMatch(/^> \[!warning\].*\n> docs\/HANDOFF\.md: manca la sezione «## Coda»/);
        expect(warnings).toHaveLength(1);
    });

    it('un inventario senza la tabella delle zone non ferma niente: zone vuote e avvisi', () => {
        const warnings: string[] = [];
        const inventory = parseInventory('# Inventario\n\n## Zone per rischio\n\nnessuna tabella\n', warnings);
        expect(inventory.zones).toEqual([]);
        expect(inventory.zonesWarning).toContain('non si legge');
        expect(inventory.risk).toBe('nessuna tabella');
        // manca anche il registro: il riquadro resta intero, con il suo messaggio
        expect(inventory.registry).toMatch(/^> \[!warning\].*\n> .*manca la sezione «## \(d\) Registro dei bug»/);
        expect(warnings.length).toBeGreaterThan(0);
        expect(() => parseInventory('', [])).not.toThrow();
    });

    it('dentro una sezione intera escono i punti decisi da altri che non nominano l’utente', () => {
        const glossary = [
            '# Glossario', '', "## Privilegi (approvati dall'utente 2026-01-01)", '',
            '- A = Alfa.', '- X (scelta del coordinatore).', "- M (decisione del coordinatore, poi approvata dall'utente).",
            '- Z, scelto dai delegati.', '- W = Vu:', '  scelta del delegato.', '- B = Beta.',
        ].join('\n');
        expect(glossaryDecisions(glossary, []).split('\n').filter(line => line.startsWith('-') || line.startsWith('  '))).toEqual([
            '- A = Alfa.', "- M (decisione del coordinatore, poi approvata dall'utente).", '- B = Beta.',
        ]);
    });

    it('un glossario senza decisioni dell’utente lascia un avviso', () => {
        const warnings: string[] = [];
        expect(glossaryDecisions('## Termini\n\n- Bane = Flagello (decisione del coordinatore 2026-01-01)\n', warnings)).toMatch(/\[!warning\]/);
        expect(warnings).toHaveLength(1);
    });
});

describe('le decisioni dell’utente', () => {
    it('da HANDOFF tiene solo i punti che attribuiscono la decisione all’utente, come per il glossario', () => {
        const handoff = [
            "- Termini approvati dall'utente il 2026-01-01: A.", '- Bacchette: B (glossario).', '- Decisi dal coordinatore: C.',
            "- Approvati dall'utente (D), riferiti dal coordinatore.", '- «Ripristina» segna E (decisione coordinatore).',
            '- F, modificabile dall’utente.', '- Approvati il 2026-01-02', "  dall'utente: G.", '- H, deciso il 2026-01-03', '  senza dire da chi.',
        ].join('\n');
        const warnings: string[] = [];
        // un punto andato a capo si tiene o si toglie intero
        expect(userDecisionsOnly(handoff, warnings).split('\n')).toEqual([
            "- Termini approvati dall'utente il 2026-01-01: A.", "- Approvati dall'utente (D), riferiti dal coordinatore.",
            '- Approvati il 2026-01-02', "  dall'utente: G.",
        ]);
        expect(warnings).toEqual([]);
    });

    it('da HANDOFF: il riquadro della sezione mancante resta intero, e una sezione senza decisioni dell’utente dà un avviso', () => {
        const warnings: string[] = [];
        const block = section('# HANDOFF\n', 'Decisioni da riportare all\'utente', 'docs/HANDOFF.md', warnings);
        expect(userDecisionsOnly(block, warnings)).toBe(block);
        expect(warnings).toHaveLength(1);
        expect(userDecisionsOnly('- Bacchette: B (glossario).', warnings)).toMatch(/^> \[!warning\][\s\S]*nessuna decisione/);
        expect(warnings).toHaveLength(2);
    });

    it('conta la decisione attribuita all’utente, non quella che l’utente può cambiare o deve confermare', () => {
        for (const yes of ['(decisione utente 2026-11-15)', 'approvato dall’utente 2026-11-26', "approvati dall'utente", '(utente 2026-11-24)', 'correzione dell’utente', "decisione del coordinatore; il resto: decisione dell'utente"]) {
            expect(namesTheUser(yes), yes).toBe(true);
        }
        for (const no of ["(decisione del coordinatore 2026-11-18, modificabile dall'utente)", 'decisione del coordinatore, da confermare dall’utente', 'decisione coordinatore 2026-11-16, richiesta utente', '(decisione del coordinatore 2026-11-15)', 'interfaccia degli utenti']) {
            expect(namesTheUser(no), no).toBe(false);
        }
    });

    it('prende le sezioni con l’utente nel titolo (senza le voci di altri) e altrove le sole righe sue, con l’intestazione delle tabelle', () => {
        const glossary = [
            '# Glossario', '', '## Descrizioni (approvate dall’utente 2026-01-01)', '', '- Voce A (scelta del coordinatore)', '- Voce B', '',
            '## Meccaniche', '', '| Inglese | Italiano |', '|---|---|', '| Vessel spell | Incantesimo del Vaso (utente 2026-01-02) |',
            "| Encounter | incontro (decisione del coordinatore, modificabile dall'utente) |", '', '- Subtle = Celato (decisione utente 2026-01-03)', '- Mitico (decisione del coordinatore 2026-01-04)', '',
            '## Pannello (decisioni del coordinatore 2026-01-05)', '', '- Voce C',
        ].join('\n');
        const out = glossaryDecisions(glossary, []);
        for (const kept of ['### Descrizioni', 'Voce B', '| Inglese | Italiano |\n|---|---|\n| Vessel spell', 'Subtle = Celato']) expect(out, kept).toContain(kept);
        for (const dropped of ['Voce A', 'Encounter', 'Mitico', 'Voce C', 'Pannello']) expect(out, dropped).not.toContain(dropped);
    });
});
