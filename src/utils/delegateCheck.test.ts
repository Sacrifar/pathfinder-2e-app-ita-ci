import { describe, it, expect } from 'vitest';
import {
  parsePorcelain, matchesAny, filesOutsideArea, findResidues, isProbeName,
  extractI18nKeys, i18nKeyDiff, findAppearanceIssues, touchesAppearance, addedLinesFromDiff, truncateLines,
  cssMeasuresCheck, extractCssMeasuresSection, isReportPath, deliverySectionsCheck,
  FILE_LEVEL, parseVitestJson, failureKey, auditConfigFor, classifyAuditFailures, formatFailureLines,
  normalizeFailureDetail, parseRenames, touchesGeneratedDataInputs, relativeToRoot, testsForChangedFiles, extractIsolatedTests, splitIsolatedTests,
  separateConfigTests, verdictLine, parseEslintJson, newLintWarnings,
} from '../../scripts/check-delegato-lib.mjs';

describe('check-delegato: parsePorcelain', () => {
  it('legge modificati, non tracciati, rinomine e cancellati', () => {
    const r = parsePorcelain(' M src/a.ts\n?? docs/x.md\nR  old.ts -> src/new.ts\n D src/gone.ts\n');
    expect(r.map(x => x.path)).toEqual(['src/a.ts', 'docs/x.md', 'src/new.ts', 'src/gone.ts']);
    expect(r[3].deleted).toBe(true);
    expect(r[0].deleted).toBe(false);
  });
});

describe('check-delegato: glob', () => {
  it('** e * si comportano come attesi', () => {
    expect(matchesAny('src/utils/a.ts', ['src/**'])).toBe(true);
    expect(matchesAny('src/utils/a.ts', ['src/*.ts'])).toBe(false);
    expect(matchesAny('src/a.ts', ['src/*.ts'])).toBe(true);
    expect(matchesAny('src/utils/deep/a.ts', ['src/**/*.ts'])).toBe(true);
    expect(matchesAny('src/a.ts', ['src/**/*.ts'])).toBe(true);
    expect(matchesAny('docs/report-fix/x.md', ['docs/report-fix/'])).toBe(true);
  });
  it('elenca i file fuori area', () => {
    expect(filesOutsideArea(['src/a.ts', 'docs/b.md'], ['src/**'])).toEqual(['docs/b.md']);
  });
});

describe('check-delegato: residui', () => {
  it('trova skip, only e debugger', () => {
    const r = findResidues('src/a.test.ts', "it.skip('x')\ndescribe.only('y')\n  debugger;\n");
    expect(r).toHaveLength(3);
    expect(findResidues('src/a.ts', "const s = 'it.skip(x)'; const re = /it\\.only/;")).toHaveLength(0);
  });
  it('console.log solo in file non di test e solo se aggiunto', () => {
    expect(findResidues('src/a.ts', 'console.log(1)', { addedLines: ['console.log(1)'] })).toHaveLength(1);
    expect(findResidues('src/a.ts', 'console.log(1)', { addedLines: [] })).toHaveLength(0);
    expect(findResidues('src/a.test.ts', 'console.log(1)', { isNew: true })).toHaveLength(0);
    expect(findResidues('src/b.ts', 'console.log(1)', { isNew: true })).toHaveLength(1);
  });
  it('riconosce i nomi da sonda solo per file nuovi', () => {
    expect(isProbeName('src/utils/zzProbe.test.ts')).toBe(true);
    expect(isProbeName('src/utils/tmpFoo.ts')).toBe(true);
    expect(isProbeName('src/utils/rogueSneak.ts')).toBe(false);
    expect(findResidues('src/zzx.test.ts', '', { isNew: true })).toHaveLength(1);
    expect(findResidues('src/zzx.test.ts', '', { isNew: false })).toHaveLength(0);
  });
  it('righe aggiunte da un diff', () => {
    expect(addedLinesFromDiff('+++ b/x\n+a\n b\n-c\n+d')).toEqual(['a', 'd']);
  });
});

describe('check-delegato: chiavi i18n', () => {
  it('estrae le chiavi e confronta', () => {
    const en = "export const en = {\n  'a.b': 'x',\n  \"c\": \"y\",\n  'only.en': 'z',\n};";
    const it2 = "export const it = {\n  'a.b': 'x',\n  'c': 'y',\n  'only.it': 'z',\n  'c': 'dup',\n};";
    expect(extractI18nKeys(en)).toEqual(['a.b', 'c', 'only.en']);
    const d = i18nKeyDiff(en, it2);
    expect(d.onlyEn).toEqual(['only.en']);
    expect(d.onlyIt).toEqual(['only.it']);
    expect(d.dupIt).toEqual(['c']);
    expect(d.dupEn).toEqual([]);
  });
});

describe('check-delegato: aspetto (CSS-MAPPA sez. 4)', () => {
  it('!important nuovo in un .css è errore, non in un .tsx', () => {
    expect(findAppearanceIssues('src/styles/a.css', ['  width: 1px !important;']).errors).toHaveLength(1);
    expect(findAppearanceIssues('src/a.tsx', ['x !important']).errors).toHaveLength(0);
  });
  it('style={{ nuovo in .tsx è avviso', () => {
    const r = findAppearanceIssues('src/a.tsx', ['<div style={{ width: w }}>']);
    expect(r.warnings).toHaveLength(1);
    expect(r.errors).toHaveLength(0);
    expect(findAppearanceIssues('src/a.css', ['style={{']).warnings).toHaveLength(0);
  });
  it('selettore nel file mobile sbagliato', () => {
    expect(findAppearanceIssues('src/styles/mobile-character-sheet.css', ['  .spell-browser .row {']).warnings).toHaveLength(1);
    expect(findAppearanceIssues('src/styles/mobile-character-sheet.css', ['  .tab-row {']).warnings).toHaveLength(0);
    expect(findAppearanceIssues('src/styles/mobile-item-browsers.css', ['  .mobile-sheet-host .x {']).warnings).toHaveLength(1);
    expect(findAppearanceIssues('src/styles/mobile-item-browsers.css', ['  .spell-browser .x {']).warnings).toHaveLength(0);
    expect(findAppearanceIssues('src/styles/desktop.css', ['  .spell-browser .x {']).warnings).toHaveLength(0);
  });
  it('@media con breakpoint non standard', () => {
    expect(findAppearanceIssues('src/styles/a.css', ['@media (max-width: 600px) {']).warnings).toHaveLength(1);
    expect(findAppearanceIssues('src/styles/a.css', ['@media (max-width: 767.98px) {']).warnings).toHaveLength(0);
    // 767 intero lascia scoperte le larghezze frazionarie fino a 768
    expect(findAppearanceIssues('src/styles/a.css', ['@media (max-width: 767px) {']).warnings).toHaveLength(1);
    expect(findAppearanceIssues('src/styles/a.css', ['@media (min-width: 768px) {']).warnings).toHaveLength(0);
    expect(findAppearanceIssues('src/styles/a.css', ['@media print {']).warnings).toHaveLength(0);
  });
  it('promemoria aspetto toccato', () => {
    expect(touchesAppearance('src/styles/a.css', ['x'])).toBe(true);
    expect(touchesAppearance('src/a.tsx', ['<div className="x">'])).toBe(true);
    expect(touchesAppearance('src/a.tsx', ['const a = 1'])).toBe(false);
    expect(touchesAppearance('src/a.ts', ['className="x"'])).toBe(false);
  });
});

describe('check-delegato: Misure CSS obbligatorie', () => {
  const good = '# Report\n\n## Misure CSS\n\nLette le regole di docs/CSS-MAPPA.md.\n| elemento | 1440 prima/dopo | 375 prima/dopo |\n|---|---|---|\n| .x | 100x20 / 100x20 | 80x20 / 80x20 |\n\n## Altro\n';
  const reports = (map: Record<string, string>) => (p: string) => map[p] ?? null;

  it('diff senza css: verde, nessuna richiesta', () => {
    const r = cssMeasuresCheck(['src/utils/a.ts', 'docs/report/x.md'], reports({ 'docs/report/x.md': '# Report' }));
    expect(r).toMatchObject({ needed: false, ok: true });
  });
  it('css + report senza sezione: rosso con spiegazione', () => {
    const r = cssMeasuresCheck(['src/styles/a.css', 'docs/report/x.md'], reports({ 'docs/report/x.md': '# Report\n\ntutto ok' }));
    expect(r.ok).toBe(false);
    expect(r.problems[0]).toContain('Misure CSS');
    expect(r.problems[0]).toContain('docs/DELEGA.md');
  });
  it('css + report con sezione completa: verde', () => {
    const r = cssMeasuresCheck(['src/styles/a.css', 'docs/report/x.md'], reports({ 'docs/report/x.md': good }));
    expect(r).toMatchObject({ needed: true, ok: true });
  });
  it('css senza nessun report nel diff: rosso', () => {
    const r = cssMeasuresCheck(['src/styles/a.css'], reports({}));
    expect(r.ok).toBe(false);
    expect(r.problems[0]).toContain('nessun report');
  });
  it('un report fuori da docs/report/ non vale', () => {
    const r = cssMeasuresCheck(['src/styles/a.css', 'docs/report-fix/x.md'], reports({ 'docs/report-fix/x.md': good }));
    expect(r.ok).toBe(false);
  });
  it('sezione vuota o senza le due larghezze o senza CSS-MAPPA: rosso e dice cosa manca', () => {
    const only1440 = '## Misure CSS\n\n1440: ok, CSS-MAPPA letta\n';
    const r = cssMeasuresCheck(['a.css', 'docs/report/x.md'], reports({ 'docs/report/x.md': only1440 }));
    expect(r.ok).toBe(false);
    expect(r.problems[0]).toContain('375');
    expect(r.problems[0]).not.toContain('1440 px,');
    const empty = cssMeasuresCheck(['a.css', 'docs/report/x.md'], reports({ 'docs/report/x.md': '## Misure CSS\n\n## Altro\n1440 375 CSS-MAPPA' }));
    expect(empty.ok).toBe(false);
  });
  it('le sotto-intestazioni restano dentro la sezione; il titolo può avere altro livello', () => {
    const text = '### Misure CSS\n#### Desktop\n1440 px: ok\n#### Mobile\n375 px: ok. Letto CSS-MAPPA.md\n### Fine\n';
    expect(cssMeasuresCheck(['a.css', 'docs/report/x.md'], reports({ 'docs/report/x.md': text })).ok).toBe(true);
  });
  it('estrae la sezione fino alla prossima intestazione di pari livello', () => {
    expect(extractCssMeasuresSection('# A\n## Misure CSS\nx\n## B\ny')).toBe('x');
    expect(extractCssMeasuresSection('# A\nniente')).toBeNull();
    expect(isReportPath('docs/report/a.md')).toBe(true);
    expect(isReportPath('docs/report/sub/a.md')).toBe(false);
  });
});

describe('check-delegato: sezioni di consegna (Checklist, test rossi, test:guardie)', () => {
  const rd = (m: Record<string, string>) => (p: string) => m[p] ?? null;
  const good = '# R\n## Comandi eseguiti\n- test:guardie: esito verde\n## Checklist\n1. sì\n## Test visti rossi prima del fix\nx.test.ts › y\n';
  it('nessun codice cambiato (solo docs o test): non richiesto', () => {
    expect(deliverySectionsCheck(['docs/a.md', 'src/utils/a.test.ts'], rd({})).needed).toBe(false);
  });
  it('codice senza report: rosso', () => {
    const r = deliverySectionsCheck(['src/utils/a.ts'], rd({}));
    expect(r.ok).toBe(false);
    expect(r.problems[0]).toContain('nessun report');
  });
  it('report senza Checklist e senza test:guardie: rosso, dice cosa manca', () => {
    const r = deliverySectionsCheck(['src/utils/a.ts', 'docs/report/x.md'], rd({ 'docs/report/x.md': '# R\n## Test visti rossi prima del fix\nx' }));
    expect(r.ok).toBe(false);
    expect(r.problems[0]).toContain('Checklist');
    expect(r.problems[0]).toContain('test:guardie');
  });
  it('report completo: verde', () => {
    expect(deliverySectionsCheck(['src/utils/a.ts', 'docs/report/x.md'], rd({ 'docs/report/x.md': good }))).toMatchObject({ needed: true, ok: true });
  });
});

describe('check-delegato: truncateLines', () => {
  it('tronca oltre il massimo', () => {
    const t = truncateLines(Array.from({ length: 5 }, (_, i) => `r${i}`).join('\n'), 2);
    expect(t).toEqual(['r0', 'r1', '… altre 3 righe']);
  });
});

describe('check-delegato --audit: lettura del JSON di vitest', () => {
  const ROOT = 'C:\\Repo\\wt';
  const json = (testResults: unknown[]) => JSON.stringify({ testResults });
  it('percorsi assoluti Windows → relativi con barre normali; conta i test e i rossi (nome completo)', () => {
    const r = parseVitestJson(json([
      { name: 'C:/Repo/wt/src/audit/a.audit.test.ts', status: 'failed', assertionResults: [
        { fullName: 'A > ok', status: 'passed', failureMessages: [] },
        { fullName: 'A > rotto', status: 'failed', failureMessages: ['AssertionError: atteso 1\n  at x'] },
      ] },
      { name: 'c:\\repo\\WT\\src\\utils\\b.audit.test.ts', status: 'passed', assertionResults: [{ fullName: 'B', status: 'passed' }] },
    ]), ROOT);
    if (r.error !== undefined) throw new Error(r.error);
    expect(r.files).toEqual(['src/audit/a.audit.test.ts', 'src/utils/b.audit.test.ts']);
    expect(r.total).toBe(3);
    expect(r.failed).toEqual([{ file: 'src/audit/a.audit.test.ts', name: 'A > rotto', message: 'AssertionError: atteso 1', detail: 'AssertionError: atteso 1' }]);
    expect(r.success).toBe(true);
  });
  it('un file che non parte (errore di import) conta come un rosso «(file)»; JSON illeggibile → error', () => {
    const r = parseVitestJson(json([{ name: 'C:/Repo/wt/src/audit/x.audit.test.ts', status: 'failed', message: 'Cannot find module ./y', assertionResults: [] }]), ROOT);
    if (r.error !== undefined) throw new Error(r.error);
    expect(r.failed).toEqual([{ file: 'src/audit/x.audit.test.ts', name: FILE_LEVEL, message: 'Cannot find module ./y', detail: 'Cannot find module ./y' }]);
    expect(parseVitestJson(JSON.stringify({ success: false, testResults: [] }), ROOT)).toMatchObject({ success: false, failed: [] });
    expect(parseVitestJson('non json', ROOT).error).toMatch(/illeggibile/);
    expect(parseVitestJson('{}', ROOT).error).toMatch(/testResults/);
  });
  it('configurazione per file: src/audit → config audit, il resto → config normale', () => {
    expect(auditConfigFor('src/audit/a.audit.test.ts')).toBe('audit');
    expect(auditConfigFor('src/utils/a.audit.test.ts')).toBe('default');
  });
});

describe('check-delegato --audit: rosso nel branch o già sulla base', () => {
  const f = (file: string, name: string) => ({ file, name });
  const A = 'src/audit/a.audit.test.ts';
  it('rosso sul branch e verde sulla base = tuo (onlyBranch); rosso anche sulla base = preesistente (alsoBase)', () => {
    const r = classifyAuditFailures([f(A, 'T1'), f(A, 'T2')], { failed: [f(A, 'T2')], missingFiles: [] });
    expect(r.onlyBranch.map(x => x.name)).toEqual(['T1']);
    expect(r.alsoBase.map(x => x.name)).toEqual(['T2']);
    expect(r.newFile).toEqual([]);
  });
  it('lo stesso nome in un altro file non conta come preesistente', () => {
    const r = classifyAuditFailures([f(A, 'T1'), f('src/utils/b.audit.test.ts', 'T1')], { failed: [f('src/utils/b.audit.test.ts', 'T1')], missingFiles: [] });
    expect(r.onlyBranch.map(x => x.file)).toEqual([A]);
    expect(r.alsoBase.map(x => x.file)).toEqual(['src/utils/b.audit.test.ts']);
  });
  it('file inesistente sulla base = newFile (tuo)', () => {
    const r = classifyAuditFailures([f('src/audit/nuovo.audit.test.ts', 'N')], { failed: [], missingFiles: ['src/audit/nuovo.audit.test.ts'] });
    expect(r.newFile.map(x => x.name)).toEqual(['N']);
  });
  it('un file che sulla base non parte NON maschera i rossi del branch nello stesso file: restano tuoi (onlyBranch)', () => {
    const r = classifyAuditFailures([f(A, 'T9')], { failed: [{ file: A, name: FILE_LEVEL, detail: 'Cannot find module ./y' }], missingFiles: [] });
    expect(r.onlyBranch.map(x => x.name)).toEqual(['T9']);
    expect(r.alsoBase).toEqual([]);
  });
  it('stesso test rosso ma con un errore diverso (audit con un solo test aggregato che ora elenca un caso nuovo) = changed, non preesistente', () => {
    const branch = [{ file: A, name: 'nessun caso nuovo fuori da KNOWN', detail: "AssertionError: expected [ 'vecchio', 'nuovo' ] to deeply equal []" }];
    const onBase = [{ file: A, name: 'nessun caso nuovo fuori da KNOWN', detail: "AssertionError: expected [ 'vecchio' ] to deeply equal []" }];
    const r = classifyAuditFailures(branch, { failed: onBase, missingFiles: [] });
    expect(r.changed.map(x => x.name)).toEqual(['nessun caso nuovo fuori da KNOWN']);
    expect(r.alsoBase).toEqual([]);
    // stesso errore → preesistente
    expect(classifyAuditFailures(onBase, { failed: onBase, missingFiles: [] }).alsoBase).toHaveLength(1);
  });
  it('normalizeFailureDetail: toglie colori, stack e radice del worktree, così branch e base si confrontano', () => {
    const inBranch = normalizeFailureDetail(['\u001b[31mAssertionError: x in C:/Repo/wt/src/a.ts\u001b[39m\n    at C:/Repo/wt/src/a.ts:3:1\n    at file:///C:/Repo/wt/node_modules/y.js:1:1'], 'C:\\Repo\\wt');
    const onBase = normalizeFailureDetail(['AssertionError: x in C:\\Users\\u\\Temp\\cdelegato-1-ab\\base\\src\\a.ts\n    at somewhere'], 'C:/Users/u/Temp/cdelegato-1-ab/base');
    expect(inBranch).toBe('AssertionError: x in <root>/src/a.ts');
    expect(onBase).toBe('AssertionError: x in <root>\\src\\a.ts');
  });
  it('parseRenames: git diff -M --name-status → mappa nuovo → vecchio; solo le rinomine', () => {
    const m = parseRenames('M\tsrc/a.ts\nR100\tsrc/audit/old.audit.test.ts\tsrc/audit/new.audit.test.ts\nA\tsrc/b.ts\n');
    expect([...m.entries()]).toEqual([['src/audit/new.audit.test.ts', 'src/audit/old.audit.test.ts']]);
  });
  it('touchesGeneratedDataInputs: generatori, custom-items, src/data/*.json e src/data/pf2e fanno rigenerare; il codice no', () => {
    expect(touchesGeneratedDataInputs(['scripts/generate-pf2e-data.mjs'])).toBe(true);
    expect(touchesGeneratedDataInputs(['src/data/custom-items/equipment/x.json'])).toBe(true);
    expect(touchesGeneratedDataInputs(['src/data/effect-library.json'])).toBe(true);
    expect(touchesGeneratedDataInputs(['src/data/pf2e/feats/x.json'])).toBe(true);
    expect(touchesGeneratedDataInputs(['src/utils/a.ts', 'src/data/i18n/feats.it.json', 'docs/x.md'])).toBe(false);
  });
  it('relativeToRoot: un percorso fuori dalla radice resta assoluto (non viene tagliato); maiuscole e barre della radice sono indifferenti', () => {
    expect(relativeToRoot('D:/altro/src/a.ts', 'C:\\Repo\\wt')).toBe('D:/altro/src/a.ts');
    expect(relativeToRoot('C:/Repo/wtx/src/a.ts', 'C:\\Repo\\wt')).toBe('C:/Repo/wtx/src/a.ts');
    expect(relativeToRoot('c:/repo/WT/src/a.ts', 'C:\\Repo\\wt\\')).toBe('src/a.ts');
  });
  it('formatFailureLines: file › test — messaggio, con taglio oltre il massimo', () => {
    const lines = formatFailureLines([{ file: A, name: 'T', message: 'boom' }, f(A, 'U'), f(A, 'V')], 2);
    expect(lines).toEqual([`  ${A} › T — boom`, `  ${A} › U`, '  … altri 1']);
    expect(failureKey(f(A, 'T'))).toBe(`${A}::T`);
  });
});

describe('check-delegato: avvisi lint nuovi', () => {
  const root = 'C:\\repo';
  const out = (...messages: object[]) => JSON.stringify([{ filePath: 'C:\\repo\\src\\a.ts', messages }]);
  const any = (line: number) => ({ ruleId: '@typescript-eslint/no-explicit-any', severity: 1, message: 'Unexpected any.', line });
  const read = (text: string) => {
    const r = parseEslintJson(text, root);
    if (r.error !== undefined) throw new Error(r.error);
    return r;
  };

  it('separa errori e avvisi, con percorsi relativi anche dopo righe estranee', () => {
    const r = read(`npm notice\n${out(any(3), { ruleId: 'no-undef', severity: 2, message: 'x', line: 9 })}`);
    expect(r.warnings).toEqual([{ file: 'src/a.ts', line: 3, rule: '@typescript-eslint/no-explicit-any', message: 'Unexpected any.', severity: 1 }]);
    expect(r.errors.map(e => e.line)).toEqual([9]);
  });
  it('un avviso spostato non è nuovo, uno in più dello stesso tipo sì', () => {
    const before = read(out(any(3))).warnings;
    expect(newLintWarnings(read(out(any(30))).warnings, before)).toEqual([]);
    expect(newLintWarnings(read(out(any(3), any(12))).warnings, before).map(w => w.line)).toEqual([12]);
    expect(newLintWarnings(before, [])).toEqual(before);
  });
  it('un’uscita illeggibile è un errore, non un verde', () => {
    expect(parseEslintJson('Oops! Something went wrong', root).error).toBeTruthy();
    expect(parseEslintJson('', root).error).toBeTruthy();
  });
});

describe('check-delegato: testsForChangedFiles', () => {
  const dirs: Record<string, string[]> = {
    'src/utils': ['foo.ts', 'foo.test.ts', 'foo.audit.test.ts', 'foobar.test.ts', 'bar.ts'],
    'src/components': ['A.tsx', 'A.test.tsx'],
  };
  const ls = (d: string) => dirs[d] ?? [];
  it('trova i test vicini, senza falsi omonimi', () => {
    expect(testsForChangedFiles(['src/utils/foo.ts'], ls)).toEqual(['src/utils/foo.audit.test.ts', 'src/utils/foo.test.ts']);
    expect(testsForChangedFiles(['src/components/A.tsx'], ls)).toEqual(['src/components/A.test.tsx']);
  });
  it('gli script di check:delegato portano ai loro test in src/utils', () => {
    expect(testsForChangedFiles(['scripts/check-delegato.mjs'], ls)).toEqual(['src/utils/auditRun.test.ts', 'src/utils/delegateCheck.test.ts']);
    expect(testsForChangedFiles(['scripts/checkDelegato/auditRun.mjs'], ls)).toEqual(['src/utils/auditRun.test.ts', 'src/utils/delegateCheck.test.ts']);
    expect(testsForChangedFiles(['scripts/altro.mjs'], ls)).toEqual([]);
  });
  it('separa i test isolati dal config principale', () => {
    const cfg = "include: ['src/services/a.test.ts', 'src/hooks/b.test.tsx'], setupFiles: ['./src/x.ts']";
    expect(extractIsolatedTests(cfg)).toEqual(['src/services/a.test.ts', 'src/hooks/b.test.tsx']);
    expect(splitIsolatedTests(['src/services/a.test.ts', 'src/utils/c.test.ts'], extractIsolatedTests(cfg)))
      .toEqual({ main: ['src/utils/c.test.ts'], isolated: ['src/services/a.test.ts'] });
  });
  it('mette da parte le prove del banco e dell’emulatore, che il config principale salterebbe in silenzio', () => {
    const tests = ['src/a.test.ts', 'src/certificazione/strati/offerta.cert.test.ts', 'src/certificazione/atteso.test.ts', 'src/services/mazzo.emulator.test.ts'];
    expect(separateConfigTests(tests)).toEqual({
      rest: ['src/a.test.ts', 'src/certificazione/atteso.test.ts'],
      cert: ['src/certificazione/strati/offerta.cert.test.ts'],
      emulator: ['src/services/mazzo.emulator.test.ts'],
    });
  });
  it('la riga finale dice quante prove del banco e dell’emulatore non sono state lanciate, verde o rosso che sia', () => {
    expect(verdictLine(0, { cert: 0, emulator: 0 })).toBe('ESITO: VERDE');
    expect(verdictLine(0, { cert: 1, emulator: 0 })).toBe('ESITO: VERDE, NON lanciate: 1 del banco');
    expect(verdictLine(0, { cert: 0, emulator: 2 })).toBe('ESITO: VERDE, NON lanciate: 2 dell’emulatore');
    expect(verdictLine(0, { cert: 3, emulator: 1 })).toBe('ESITO: VERDE, NON lanciate: 3 del banco e 1 dell’emulatore');
    expect(verdictLine(2, { cert: 0, emulator: 0 })).toBe('ESITO: ROSSO (2 controlli falliti)');
    expect(verdictLine(2, { cert: 1, emulator: 0 })).toBe('ESITO: ROSSO (2 controlli falliti), NON lanciate: 1 del banco');
  });
  it('un test cambiato conta da sé; ignora audit, dati e non-src', () => {
    expect(testsForChangedFiles(['src/utils/bar.test.ts', 'src/audit/x.ts', 'src/data/pf2e/a.ts', 'scripts/x.mjs', 'src/utils/bar.ts'], ls)).toEqual(['src/utils/bar.test.ts']);
  });
});
