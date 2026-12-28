import { describe, it, expect } from 'vitest';
import {
  analyzeRun, failedFilesFrom, parseTestFilesLine, parseSeeds, withHeapOption, formatSeedLine, stripAnsi,
} from '../../scripts/test-shuffle-lib.mjs';

const GREEN = [
  ' ✓ src/a.test.ts (3 tests) 12ms',
  ' ✓ src/b.test.tsx (5 tests) 40ms',
  '',
  ' Test Files  2 passed (2)',
  '      Tests  8 passed (8)',
  '   Duration  1.2s',
].join('\n');

describe('test:shuffle: analyzeRun', () => {
  it('tutto verde con file attesi: ok', () => {
    const r = analyzeRun(GREEN, 0, 2);
    expect(r).toMatchObject({ ok: true, problems: [], passedFiles: 2, totalFiles: 2, failedFiles: [] });
  });

  it('colori ANSI nell\'output non cambiano l\'esito', () => {
    const colored = GREEN
      .replace(' Test Files  2 passed (2)', '\u001b[2m Test Files \u001b[22m \u001b[1m\u001b[32m2 passed\u001b[39m\u001b[22m\u001b[90m (2)\u001b[39m')
      .replace(' ✓ src/a.test.ts', '\u001b[32m ✓\u001b[39m src/a.test.ts');
    expect(stripAnsi('\u001b[32mok\u001b[39m')).toBe('ok');
    expect(analyzeRun(colored, 0, 2)).toMatchObject({ ok: true, passedFiles: 2, totalFiles: 2 });
  });

  it('file e test rossi: non ok, elenca i file rossi senza duplicati', () => {
    const out = [
      ' ✓ src/a.test.ts (3 tests) 12ms',
      ' ❯ src/b.test.tsx (5 tests | 2 failed) 40ms',
      ' FAIL  src/b.test.tsx > pannello > mostra il bottone',
      ' FAIL  src/c.test.ts [ src/c.test.ts ]',
      '',
      ' Test Files  2 failed | 1 passed (3)',
      '      Tests  2 failed | 8 passed (10)',
    ].join('\n');
    const r = analyzeRun(out, 1, 3);
    expect(r.ok).toBe(false);
    expect(r.failedFiles).toEqual(['src/b.test.tsx', 'src/c.test.ts']);
    expect(r.passedFiles).toBe(1);
    expect(r.problems).toEqual(expect.arrayContaining(['2 file rossi', '2 test rossi']));
  });

  it('«Worker exited unexpectedly» con exit code 0: non ok (vitest lo lascia passare)', () => {
    const out = ['Error: Worker exited unexpectedly', GREEN].join('\n');
    const r = analyzeRun(out, 0, 2);
    expect(r.ok).toBe(false);
    expect(r.problems).toContain('crash: Worker exited unexpectedly');
  });

  it('OOM (heap out of memory) con exit code 0: non ok', () => {
    const out = ' ✓ src/a.test.ts (3 tests) 12ms\nFATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory\n';
    const r = analyzeRun(out, 0, 2);
    expect(r.ok).toBe(false);
    expect(r.problems).toContain('crash: JavaScript heap out of memory');
    expect(r.problems.some(p => p.includes('Test Files'))).toBe(true); // nessun riepilogo
  });

  it('meno file eseguiti degli attesi: non ok', () => {
    const r = analyzeRun(GREEN, 0, 765);
    expect(r.ok).toBe(false);
    expect(r.problems).toContain('file eseguiti 2 < attesi 765');
  });

  it('senza conteggio atteso (null) il controllo sui file mancanti e\' saltato', () => {
    expect(analyzeRun(GREEN, 0, null).ok).toBe(true);
  });

  it('exit code diverso da 0 anche con output verde: non ok; processo interrotto (null) segnalato', () => {
    expect(analyzeRun(GREEN, 1, 2).ok).toBe(false);
    expect(analyzeRun(GREEN, null, 2).problems.join()).toContain('interrotto');
  });
});

describe('test:shuffle: parser', () => {
  it('parseTestFilesLine legge failed/passed/skipped/total', () => {
    expect(parseTestFilesLine(' Test Files  2 failed | 763 passed | 1 skipped (766)')).toEqual({ failed: 2, passed: 763, skipped: 1, total: 766 });
    expect(parseTestFilesLine('niente')).toBeNull();
  });

  it('failedFilesFrom ignora i file verdi', () => {
    expect(failedFilesFrom(' ✓ src/a.test.ts (3 tests)\n ❯ src/x.test.ts (1 test | 1 failed)')).toEqual(['src/x.test.ts']);
  });

  it('parseSeeds: default 1,42,1234; lista; errori', () => {
    expect(parseSeeds(undefined)).toEqual([1, 42, 1234]);
    expect(parseSeeds('7, 99')).toEqual([7, 99]);
    expect(() => parseSeeds('a,3')).toThrow();
    expect(() => parseSeeds('')).toThrow();
  });

  it('withHeapOption aggiunge alle NODE_OPTIONS esistenti e sostituisce un heap gia\' presente', () => {
    expect(withHeapOption(undefined, 12288)).toBe('--max-old-space-size=12288');
    expect(withHeapOption('--no-warnings', 12288)).toBe('--no-warnings --max-old-space-size=12288');
    expect(withHeapOption('--max-old-space-size=4096 --no-warnings', 2048)).toBe('--no-warnings --max-old-space-size=2048');
  });

  it('formatSeedLine: riga verde corta, riga rossa con problemi e primi file rossi', () => {
    const ok = analyzeRun(GREEN, 0, 2);
    expect(formatSeedLine(1, ok, 12.4)).toBe('seme 1: OK  file 2/2 in 12 s');
    const bad = { ok: false, problems: ['3 file rossi'], passedFiles: 0, totalFiles: 8, failedFiles: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] };
    const line = formatSeedLine(42, bad, 5);
    expect(line).toContain('ROSSO');
    expect(line).toContain('rossi: a, b, c, d, e (+2)');
  });
});
