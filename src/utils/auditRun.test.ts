/**
 * `check:delegato --audit`: pulizia sicura della copia temporanea della base e flusso, con fs / git / spawn FINTI (nessun processo vero).
 * Il rischio da provare: la junction di node_modules non deve mai essere attraversata da `git worktree remove` o da una rimozione ricorsiva
 * (su questa macchina cancellerebbero il node_modules vero del delegato). Ordine obbligato: junction → verifica → git worktree remove → rm.
 * I test girano due volte, con i percorsi di Windows (path.win32) e di Linux (path.posix): la CI è su ubuntu-latest e la logica non deve dipendere
 * dal sistema (i percorsi passano da `deps.path`; le attese usano i percorsi normalizzati con `/`).
 */
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { locateNodeModules, runAuditCheck, runVitestJson, safeCleanup, sweepStale, type AuditDeps } from '../../scripts/checkDelegato/auditRun.mjs';

interface Scenario {
  /** la junction non si lascia togliere: rmdir non fa nulla (resta) */
  junctionStuck?: boolean;
  /** rmdir lancia (EBUSY) */
  rmdirThrows?: boolean;
  /** hard link e copia dei dati generati falliscono (EBUSY) */
  linkFails?: boolean;
  /** il vitest del branch ha un test rosso; sulla base: 'green' | 'same' | 'other' */
  branchRed?: boolean;
  onBase?: 'green' | 'same' | 'other';
  /** uscita non zero senza test rossi */
  unhandled?: boolean;
  /** nomi di cartelle già presenti in tmpdir() (per lo sweep) */
  stale?: string[];
  alivePids?: number[];
  /** percorsi (relativi a tmpdir, con `/`) che sono cartelle vere e non junction */
  realDirs?: string[];
  /** lstat di questi percorsi (relativi a tmpdir, con `/`) fallisce con questo codice */
  lstatErrors?: Record<string, string>;
  worktreeRemoveFails?: boolean;
  /** output di `git diff -M --name-status` (per la rigenerazione dei dati) */
  diffStdout?: string;
  /** git-common-dir assoluto (worktree collegato) */
  commonDirAbs?: boolean;
  /** il secondo `git status` mostra un file in più */
  statusChanges?: boolean;
  generatorFails?: boolean;
  /** il primo vitest "riceve" un SIGINT */
  signalOnFirstVitest?: boolean;
  /** piattaforma finta (default 'win32'): il percorso (win32/posix) e la piattaforma sono indipendenti */
  platform?: string;
}

describe.each([
  ['win32', path.win32, 'C:\\Repo\\wt', 'C:\\Temp'],
  ['posix', path.posix, '/repo/wt', '/tmp'],
] as const)('check:delegato --audit con percorsi %s', (_name, P, ROOT, TMPDIR) => {
  const norm = (p: string) => p.split(TMPDIR).join('<tmpdir>').replace(/\\/g, '/');
  const tmp = P.join(TMPDIR, 'cdelegato-999-x1');
  const junction = P.join(tmp, 'node_modules');
  const wt = P.join(tmp, 'base');
  const commonAbs = P.join(P.dirname(ROOT), 'main', '.git');
  const adminDir = P.join(commonAbs, 'worktrees', 'wt1');

  function vitestJson(cwd: string, red: string | null, success = true): string {
    const name = `${cwd.replace(/\\/g, '/')}/src/audit/a.audit.test.ts`;
    const tests = [{ fullName: 'ok', status: 'passed', failureMessages: [] as string[] }];
    if (red) tests.push({ fullName: 'aggregato', status: 'failed', failureMessages: [`AssertionError: ${red}\n    at ${name}:1:1`] });
    return JSON.stringify({ success: success && !red, testResults: [{ name, status: red ? 'failed' : 'passed', assertionResults: tests }] });
  }

  function makeFake(s: Scenario = {}) {
    const entries = new Set<string>([TMPDIR, ...(s.stale ?? []).map(n => P.join(TMPDIR, n))]);
    const files = new Map<string, string>();
    const calls: string[] = [];
    const runs: { cmd: string; args: string[]; cwd: string; env?: Record<string, string> }[] = [];
    const symlinks: { target: string; path: string }[] = [];
    const handlers = new Map<string, (sig: string) => void>();
    const exits: number[] = [];
    const written: string[] = [];
    let statusCalls = 0;
    const children = (dir: string) => [...entries].filter(e => e.startsWith(`${dir}${P.sep}`) && !e.slice(dir.length + 1).includes(P.sep)).map(e => e.slice(dir.length + 1));
    const keyOf = (p: string) => norm(p).replace('<tmpdir>/', '');
    const rmTree = (p: string) => { for (const e of [...entries]) if (e === p || e.startsWith(`${p}${P.sep}`)) entries.delete(e); };
    const deps = {
      path: P,
      proc: {
        once: (sig: string, fn: (sig: string) => void) => { handlers.set(sig, fn); },
        removeListener: (sig: string) => { handlers.delete(sig); },
        exit: (code: number) => { exits.push(code); },
        write: (t: string) => { written.push(t); },
        killChild: () => { calls.push('killChild'); },
      },
      fs: {
        lstat: (p: string) => {
          const code = (s.lstatErrors ?? {})[keyOf(p)];
          if (code) throw Object.assign(new Error(code), { code });
          if (!entries.has(p)) throw Object.assign(new Error('ENOENT'), { code: 'ENOENT' });
          return { isSymbolicLink: () => !(s.realDirs ?? []).includes(keyOf(p)) };
        },
        rmdir: (p: string) => { calls.push(`rmdir ${norm(p)}`); if (s.rmdirThrows) throw new Error('EBUSY'); if (!s.junctionStuck) entries.delete(p); },
        rm: (p: string) => { calls.push(`rm ${norm(p)}`); rmTree(p); },
        exists: (p: string) => entries.has(p),
        mkdir: (p: string) => { entries.add(p); },
        mkdtemp: (prefix: string) => { const p = `${prefix}x1`; entries.add(p); return p; },
        readdir: (p: string, o?: { withFileTypes?: boolean }) => {
          if (p === P.join(ROOT, 'src/utils')) return o?.withFileTypes ? [{ name: 'u.audit.test.ts', isDirectory: () => false }] : ['u.audit.test.ts'];
          return children(p);
        },
        readFile: (p: string) => { const v = files.get(p); if (v === undefined) throw new Error(`ENOENT ${p}`); return v; },
        link: () => { calls.push('link'); if (s.linkFails) throw new Error('EBUSY'); },
        copy: () => { calls.push('copy'); if (s.linkFails) throw new Error('EBUSY'); },
        symlink: (target: string, p: string) => { calls.push(`symlink ${norm(p)}`); symlinks.push({ target, path: p }); entries.add(p); },
      },
      git: (args: string[]) => {
        calls.push(`git ${norm(args.join(' '))}`);
        const ok = (stdout = '') => ({ status: 0, stdout, stderr: '' });
        if (args[0] === 'worktree' && args[1] === 'add') { entries.add(args[3]); entries.add(P.join(args[3], 'src/audit/a.audit.test.ts')); return ok(); }
        if (args[0] === 'worktree' && args[1] === 'remove') {
          if (s.worktreeRemoveFails) return { status: 1, stdout: '', stderr: 'fatal: cannot remove' };
          rmTree(args[3]);
          return ok();
        }
        if (args[0] === 'merge-base') return ok('abc1234567\n');
        if (args[0] === 'rev-parse') return ok(s.commonDirAbs ? `${commonAbs}\n` : '.git\n');
        if (args[0] === 'status') { statusCalls += 1; return ok(s.statusChanges && statusCalls > 1 ? ' M docs/audit/archetype-testmatrix.md\n' : ''); }
        if (args[0] === 'diff') return ok(s.diffStdout ?? '');
        if (args[0] === 'ls-files' && args.includes('--ignored')) return ok('src/data/generated/x.js\n');
        return ok();
      },
      run: async (cmd: string, args: string[], cwd: string, env?: Record<string, string>) => {
        runs.push({ cmd, args, cwd, env });
        if (args.length === 1 && args[0].startsWith('scripts/')) return { status: s.generatorFails ? 1 : 0, stdout: '', stderr: s.generatorFails ? 'boom' : '' };
        if (s.signalOnFirstVitest && runs.filter(r => r.args[0]?.endsWith('vitest.mjs')).length === 1) handlers.get('SIGINT')?.('SIGINT');
        const out = args.find(a => a.startsWith('--outputFile='))?.slice('--outputFile='.length);
        if (!out) return { status: 0, stdout: '', stderr: '' };
        const onBase = cwd !== ROOT;
        const red = onBase ? (s.onBase === 'same' ? 'atteso []' : s.onBase === 'other' ? 'atteso [x]' : null) : (s.branchRed ? 'atteso []' : null);
        files.set(out, s.unhandled ? vitestJson(cwd, null, false) : vitestJson(cwd, red));
        entries.add(out);
        return { status: s.unhandled || files.get(out)!.includes('"failed"') ? 1 : 0, stdout: '', stderr: '' };
      },
      tmpdir: () => TMPDIR,
      platform: s.platform ?? 'win32',
      pid: 999,
      isPidAlive: (pid: number) => (s.alivePids ?? []).includes(pid),
      node: 'node',
    };
    return { deps: deps as unknown as AuditDeps, entries, calls, runs, symlinks, files, handlers, exits, written };
  }

  const seed = (f: ReturnType<typeof makeFake>, dir = tmp) => { [dir, P.join(dir, 'node_modules'), P.join(dir, 'base'), P.join(dir, 'base', 'src')].forEach(p => f.entries.add(p)); };
  const vitestRuns = (f: ReturnType<typeof makeFake>) => f.runs.filter(r => r.args[0]?.endsWith('vitest.mjs'));
  const cleanupOrder = (f: ReturnType<typeof makeFake>) => f.calls.filter(c => c.startsWith('rmdir') || c.includes('worktree remove') || c.startsWith('rm '));
  const forbidden = (f: ReturnType<typeof makeFake>) => f.calls.filter(c => c.includes('worktree remove') || c.startsWith('rm '));

  describe('safeCleanup: la junction di node_modules non si attraversa mai', () => {
    it('ordine: rmdir della junction → git worktree remove → rm della cartella', () => {
      const f = makeFake(); seed(f);
      const r = safeCleanup({ root: ROOT, tmp }, f.deps);
      expect(r.ok).toBe(true);
      expect(f.calls).toEqual(['rmdir <tmpdir>/cdelegato-999-x1/node_modules', `git worktree remove --force ${norm(wt)}`, 'rm <tmpdir>/cdelegato-999-x1']);
    });

    it('la junction resta dopo rmdir (verifica con lstat): niente git worktree remove, niente rm, istruzioni per la pulizia a mano', () => {
      const f = makeFake({ junctionStuck: true }); seed(f);
      const r = safeCleanup({ root: ROOT, tmp }, f.deps);
      expect(r.ok).toBe(false);
      expect(r.leftover).toBe(junction);
      expect(r.help).toMatch(/rmdir/);
      expect(r.help).toMatch(/SENZA \/s/);
      expect(f.calls.filter(c => c.startsWith('git') || c.startsWith('rm '))).toEqual([]);
      expect(f.entries.has(wt)).toBe(true);
    });

    it('rmdir lancia (EBUSY): stesso esito, niente rimozioni ricorsive né git', () => {
      const f = makeFake({ rmdirThrows: true }); seed(f);
      const r = safeCleanup({ root: ROOT, tmp }, f.deps);
      expect(r.ok).toBe(false);
      expect(f.calls.some(c => c.startsWith('git') || c.startsWith('rm '))).toBe(false);
    });

    it('lstat della junction fallisce con un errore diverso da ENOENT (EPERM): stato ignoto, non si rimuove niente', () => {
      const f = makeFake({ lstatErrors: { 'cdelegato-999-x1/node_modules': 'EPERM' } }); seed(f);
      const r = safeCleanup({ root: ROOT, tmp }, f.deps);
      expect(r.ok).toBe(false);
      expect(r.leftover).toBe(junction);
      expect(f.calls).toEqual([]);
    });

    it('lstat del worktree fallisce con EACCES: nessun git worktree remove, nessun rm', () => {
      const f = makeFake({ lstatErrors: { 'cdelegato-999-x1/base': 'EACCES' } }); seed(f);
      const r = safeCleanup({ root: ROOT, tmp }, f.deps);
      expect(r.ok).toBe(false);
      expect(r.leftover).toBe(wt);
      expect(forbidden(f)).toEqual([]);
    });

    it('git worktree remove fallisce: ok false, nessun rm della cartella', () => {
      const f = makeFake({ worktreeRemoveFails: true }); seed(f);
      const r = safeCleanup({ root: ROOT, tmp }, f.deps);
      expect(r.ok).toBe(false);
      expect(r.leftover).toBe(wt);
      expect(r.help).toMatch(/node_modules NON è stato toccato/);
      expect(f.calls.some(c => c.startsWith('rm '))).toBe(false);
    });

    it('una cartella vera node_modules dentro il worktree (la cache di vitest, non una junction) non blocca la pulizia: la toglie git worktree remove', () => {
      const f = makeFake({ realDirs: ['cdelegato-999-x1/base/node_modules'] }); seed(f); f.entries.add(P.join(wt, 'node_modules'));
      const r = safeCleanup({ root: ROOT, tmp }, f.deps);
      expect(r.ok).toBe(true);
      expect(f.calls.filter(c => c.startsWith('rmdir'))).toEqual(['rmdir <tmpdir>/cdelegato-999-x1/node_modules']);
      expect(f.calls.some(c => c.includes('worktree remove'))).toBe(true);
    });

    it('una junction nella posizione vecchia (dentro il worktree) si toglie comunque per prima', () => {
      const f = makeFake(); [tmp, wt, P.join(wt, 'node_modules')].forEach(p => f.entries.add(p));
      const r = safeCleanup({ root: ROOT, tmp }, f.deps);
      expect(r.ok).toBe(true);
      expect(f.calls[0]).toBe('rmdir <tmpdir>/cdelegato-999-x1/base/node_modules');
    });

    it('worktree già sparito ma ancora registrato: toglie solo la sua voce in .git/worktrees, anche con git-common-dir ASSOLUTO (worktree collegato)', () => {
      const g = makeFake({ commonDirAbs: true });
      [tmp].forEach(p => g.entries.add(p));
      [P.join(commonAbs, 'worktrees'), adminDir].forEach(p => g.entries.add(p));
      g.files.set(P.join(adminDir, 'gitdir'), `${wt.replace(/\\/g, '/')}/.git\n`);
      const r = safeCleanup({ root: ROOT, tmp }, g.deps);
      expect(r.ok).toBe(true);
      expect(g.calls).toContain(`rm ${norm(adminDir)}`);
      expect(g.calls).not.toContain(`rm ${norm(P.join(ROOT, commonAbs, 'worktrees', 'wt1'))}`);
      expect(g.calls.some(c => c.includes('worktree remove'))).toBe(false);
    });
  });

  describe('sweepStale: pulizia all\'avvio delle copie lasciate da esecuzioni interrotte', () => {
    it('toglie solo le cartelle cdelegato-<pid>-* il cui processo non esiste più; mai quelle di un processo vivo né le altre', () => {
      const f = makeFake({ stale: ['cdelegato-111-aa', 'cdelegato-222-bb', 'altro', 'cdelegato-senzapid'], alivePids: [222] });
      const r = sweepStale({ root: ROOT }, f.deps);
      expect(r.cleaned).toEqual([P.join(TMPDIR, 'cdelegato-111-aa')]);
      expect(f.entries.has(P.join(TMPDIR, 'cdelegato-222-bb'))).toBe(true);
      expect(f.entries.has(P.join(TMPDIR, 'altro'))).toBe(true);
      expect(f.entries.has(P.join(TMPDIR, 'cdelegato-senzapid'))).toBe(true);
    });

    it('cartella stantia con una junction dentro: prima la junction (rmdir), poi git worktree remove, poi rm', () => {
      const f = makeFake({ stale: ['cdelegato-111-aa'] }); seed(f, P.join(TMPDIR, 'cdelegato-111-aa'));
      const r = sweepStale({ root: ROOT }, f.deps);
      expect(r.cleaned).toHaveLength(1);
      expect(cleanupOrder(f)).toEqual(['rmdir <tmpdir>/cdelegato-111-aa/node_modules', `git worktree remove --force ${norm(P.join(TMPDIR, 'cdelegato-111-aa', 'base'))}`, 'rm <tmpdir>/cdelegato-111-aa']);
    });

    it('cartella stantia con una junction che non si toglie: finisce in leftovers con le istruzioni, nessun remove né rm', () => {
      const f = makeFake({ stale: ['cdelegato-111-aa'], junctionStuck: true }); seed(f, P.join(TMPDIR, 'cdelegato-111-aa'));
      const r = sweepStale({ root: ROOT }, f.deps);
      expect(r.cleaned).toEqual([]);
      expect(r.leftovers).toHaveLength(1);
      expect(r.leftovers[0].help).toMatch(/cmd \/c rmdir/);
      expect(forbidden(f)).toEqual([]);
    });
  });

  describe('locateNodeModules: worktree con node_modules vuoto (MODULE_NOT_FOUND nei passi --audit)', () => {
    it('usa il node_modules del worktree se contiene vitest', () => {
      const f = makeFake(); f.entries.add(P.join(ROOT, 'node_modules', 'vitest', 'vitest.mjs'));
      expect(locateNodeModules(ROOT, f.deps)).toBe(P.join(ROOT, 'node_modules'));
    });
    it('risale al node_modules del checkout principale quando quello del worktree è vuoto', () => {
      const f = makeFake(); const up = P.dirname(P.dirname(ROOT));
      f.entries.add(P.join(up, 'node_modules', 'vitest', 'vitest.mjs'));
      expect(locateNodeModules(ROOT, f.deps)).toBe(P.join(up, 'node_modules'));
    });
    it('se non trova nulla ripiega su <root>/node_modules', () => {
      expect(locateNodeModules(ROOT, makeFake().deps)).toBe(P.join(ROOT, 'node_modules'));
    });
  });

  describe('runVitestJson: un\'esecuzione che non è verde non deve mai risultare verde', () => {
    it('uscita non zero e success=false senza test rossi (errore non gestito) → error', async () => {
      const f = makeFake({ unhandled: true });
      const r = await runVitestJson({ root: ROOT, cwd: ROOT, kind: 'audit', files: [], tmp }, f.deps);
      expect(r.error).toMatch(/errore non gestito|codice 1/);
    });
    it('lancia node vitest.mjs (senza shell, senza npx) con il config giusto, senza flag di pool per l\'audit, con AUDIT_OUT se dato', async () => {
      const f = makeFake();
      await runVitestJson({ root: ROOT, cwd: ROOT, kind: 'audit', files: [], tmp, env: { AUDIT_OUT: 'x' } }, f.deps);
      await runVitestJson({ root: ROOT, cwd: ROOT, kind: 'default', files: ['src/utils/u.audit.test.ts'], tmp }, f.deps);
      expect(f.runs[0].cmd).toBe('node');
      expect(f.runs[0].args[0]).toBe(P.join(ROOT, 'node_modules/vitest/vitest.mjs'));
      expect(f.runs[0].args).toContain('vitest.audit.config.ts');
      expect(f.runs[0].args.some(a => a.startsWith('--poolOptions'))).toBe(false);
      expect(f.runs[0].env).toEqual({ AUDIT_OUT: 'x' });
      expect(f.runs[1].args).toContain('--poolOptions.forks.maxForks=3');
    });
  });

  describe('runAuditCheck: flusso con fs / git / spawn finti', () => {
    const run = (s: Scenario, installSignals = false) => { const f = makeFake(s); return runAuditCheck({ root: ROOT, base: 'main', installSignals }, f.deps).then(res => ({ f, res })); };

    it('tutto verde sul branch: i generatori girano in ROOT PRIMA di vitest, AUDIT_OUT sta nella cartella temporanea, nessuna copia della base, cartella rimossa', async () => {
      const { f, res } = await run({});
      expect(res.failed).toEqual([]);
      expect(res.errors).toEqual([]);
      const firstVitest = f.runs.findIndex(r => r.args[0]?.endsWith('vitest.mjs'));
      expect(f.runs.slice(0, firstVitest).map(r => `${r.args[0]}@${r.cwd}`)).toEqual(['scripts/generate-pf2e-data.mjs', 'scripts/generate-creature-index.mjs'].map(s => `${s}@${ROOT}`));
      expect(vitestRuns(f).every(r => r.env?.AUDIT_OUT === P.join(tmp, 'audit-out'))).toBe(true);
      expect(f.calls.some(c => c.includes('worktree add'))).toBe(false);
      expect(f.entries.has(tmp)).toBe(false);
    });

    it.each(['linux', 'darwin'])('su %s --audit rifiuta di partire con un errore chiaro e non crea né esegue nulla (la junction è solo Windows)', async platform => {
      const { f, res } = await run({ platform, stale: ['cdelegato-111-aa'] });
      expect(res.errors).toHaveLength(1);
      expect(res.errors[0]).toMatch(/supportato solo su Windows.*npm run audit:effects/);
      expect(res.failed).toEqual([]);
      expect(f.runs).toEqual([]);
      expect(f.calls).toEqual([]);
      expect(f.entries.has(tmp)).toBe(false);
      expect(f.entries.has(P.join(TMPDIR, 'cdelegato-111-aa'))).toBe(true);
    });

    it('generatore che fallisce sul branch: errore, vitest non parte, cartella ripulita', async () => {
      const { f, res } = await run({ generatorFails: true });
      expect(res.errors.join('\n')).toMatch(/generate-pf2e-data.*fallito/);
      expect(vitestRuns(f)).toEqual([]);
      expect(f.entries.has(tmp)).toBe(false);
    });

    it('rosso solo nel branch: la junction sta FUORI dal worktree, la base è il merge-base, tutto ripulito nell\'ordine giusto, niente prune', async () => {
      const { f, res } = await run({ branchRed: true, onBase: 'green' });
      expect(res.classified?.onlyBranch.map(x => x.name)).toEqual(['aggregato']);
      expect(f.calls).toContain(`git worktree add --detach ${norm(wt)} abc1234567`);
      expect(f.symlinks).toHaveLength(1);
      expect(f.symlinks[0].path).toBe(junction);
      expect(f.symlinks[0].path.startsWith(`${wt}${P.sep}`)).toBe(false);
      expect(cleanupOrder(f)).toEqual(['rmdir <tmpdir>/cdelegato-999-x1/node_modules', `git worktree remove --force ${norm(wt)}`, 'rm <tmpdir>/cdelegato-999-x1']);
      expect(f.calls.some(c => c.includes('prune'))).toBe(false);
      expect(f.calls).toContain('link');
    });

    it('il diff tocca un generatore: i dati si RIGENERANO nella copia della base (cwd = worktree) e link/copy non vengono mai chiamati', async () => {
      const { f, res } = await run({ branchRed: true, onBase: 'green', diffStdout: 'M\tscripts/generate-pf2e-data.mjs\n' });
      expect(res.classified?.onlyBranch).toHaveLength(1);
      const gens = f.runs.filter(r => r.args.length === 1 && r.cwd === wt);
      expect(gens.map(r => r.args[0])).toEqual(['scripts/generate-pf2e-data.mjs', 'scripts/generate-creature-index.mjs']);
      expect(f.calls.filter(c => c === 'link' || c === 'copy')).toEqual([]);
    });

    it('stesso rosso con lo stesso errore sulla base = preesistente; con un errore diverso = changed', async () => {
      expect((await run({ branchRed: true, onBase: 'same' })).res.classified?.alsoBase).toHaveLength(1);
      const other = (await run({ branchRed: true, onBase: 'other' })).res.classified;
      expect(other?.changed).toHaveLength(1);
      expect(other?.alsoBase).toEqual([]);
    });

    it('i dati generati non si agganciano (EBUSY su link e copia): errore di confronto, ma la pulizia avviene comunque nell\'ordine giusto', async () => {
      const { f, res } = await run({ branchRed: true, onBase: 'green', linkFails: true });
      expect(res.classified).toBeNull();
      expect(res.errors.join('\n')).toMatch(/confronto con la base impossibile/);
      const order = cleanupOrder(f);
      expect(order[0]).toMatch(/^rmdir .*node_modules$/);
      expect(order.findIndex(c => c.includes('worktree remove'))).toBeGreaterThan(0);
      expect(order[order.length - 1]).toMatch(/^rm <tmpdir>/);
    });

    it('junction che non si lascia togliere a fine esecuzione: errore con le istruzioni, nessun git worktree remove né rm ricorsivo', async () => {
      const { f, res } = await run({ branchRed: true, onBase: 'green', junctionStuck: true });
      expect(res.errors.join('\n')).toMatch(/pulizia della copia temporanea NON completata/);
      expect(res.errors.join('\n')).toMatch(/cmd \/c rmdir/);
      expect(forbidden(f)).toEqual([]);
    });

    it('exit non zero senza test rossi sul branch: errore (mai verde)', async () => {
      const { res } = await run({ unhandled: true });
      expect(res.errors.join('\n')).toMatch(/audit: vitest/);
    });

    it('git status cambia durante il giro (audit che riscrivono docs/audit): avviso con il file', async () => {
      const { res } = await run({ statusChanges: true });
      expect(res.warnings.join('\n')).toMatch(/hanno modificato il tuo worktree.*archetype-testmatrix\.md/);
    });

    it('SIGINT mentre vitest lavora: ferma il figlio, ripulisce nell\'ordine giusto UNA volta sola ed esce con 130', async () => {
      const { f } = await run({ signalOnFirstVitest: true }, true);
      expect(f.exits[0]).toBe(130);
      expect(f.calls.indexOf('killChild')).toBeGreaterThanOrEqual(0);
      expect(f.written.join('')).toMatch(/interrotto \(SIGINT\).*copia temporanea rimossa/);
      // nessuna base creata → niente junction né worktree: solo la cartella, rimossa una volta (il finally non ripete)
      expect(cleanupOrder(f)).toEqual(['rm <tmpdir>/cdelegato-999-x1']);
      expect(f.handlers.size).toBe(0);
    });
  });
});
