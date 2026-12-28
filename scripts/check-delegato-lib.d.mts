export function normPath(p: string): string;
export function parsePorcelain(text: string): { path: string; deleted: boolean }[];
export function globToRegExp(glob: string): RegExp;
export function matchesAny(path: string, globs: string[]): boolean;
export function filesOutsideArea(files: string[], allow: string[]): string[];
export function isProbeName(path: string): boolean;
export function findResidues(
  path: string,
  content: string,
  opts?: { isNew?: boolean; addedLines?: string[] | null },
): string[];
export function addedLinesFromDiff(diff: string): string[];
export function extractI18nKeys(source: string): string[];
export function i18nKeyDiff(
  enSource: string,
  itSource: string,
): { onlyEn: string[]; onlyIt: string[]; dupEn: string[]; dupIt: string[] };
export function findAppearanceIssues(
  path: string,
  addedLines: string[],
): { errors: string[]; warnings: string[] };
export function touchesAppearance(path: string, addedLines: string[]): boolean;
export function isReportPath(path: string): boolean;
export function extractCssMeasuresSection(content: string): string | null;
export function cssMeasuresCheck(
  changedPaths: string[],
  readReport: (path: string) => string | null | undefined,
): { needed: boolean; ok: boolean; cssFiles: string[]; problems: string[] };
export function deliverySectionsCheck(
  changedPaths: string[],
  readReport: (path: string) => string | null | undefined,
): { needed: boolean; ok: boolean; codeFiles: string[]; problems: string[] };
export function truncateLines(text: string, max?: number): string[];
export function extractIsolatedTests(configText: string): string[];
export function splitIsolatedTests(tests: string[], isolatedList: string[]): { main: string[]; isolated: string[] };
export function separateConfigTests(tests: string[]): { rest: string[]; cert: string[]; emulator: string[] };
export function verdictLine(failedChecks: number, notRun: { cert: number; emulator: number }): string;
export interface LintMessage { file: string; line: number; rule: string; message: string; severity: number }
export function parseEslintJson(
  text: string,
  root: string,
): { error: string } | { error?: undefined; errors: LintMessage[]; warnings: LintMessage[] };
export function newLintWarnings(now: LintMessage[], before: LintMessage[]): LintMessage[];
export function testsForChangedFiles(paths: string[], listDir: (dir: string) => string[]): string[];
export const FILE_LEVEL: string;
export interface AuditFailure { file: string; name: string; message?: string; detail?: string }
export function relativeToRoot(absPath: string, root: string): string;
export function parseVitestJson(
  text: string,
  root: string,
): { error: string } | { error?: undefined; files: string[]; total: number; success: boolean; failed: AuditFailure[] };
export function normalizeFailureDetail(messages: string[], root: string): string;
export function parseRenames(nameStatus: string): Map<string, string>;
export function touchesGeneratedDataInputs(paths: string[]): boolean;
export function failureKey(f: { file: string; name: string }): string;
export function auditConfigFor(file: string): 'audit' | 'default';
export function classifyAuditFailures(
  failed: AuditFailure[],
  base: { failed?: AuditFailure[]; missingFiles?: string[] },
): { onlyBranch: AuditFailure[]; alsoBase: AuditFailure[]; changed: AuditFailure[]; newFile: AuditFailure[] };
export function formatFailureLines(list: AuditFailure[], max?: number): string[];
