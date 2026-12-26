export function stripAnsi(text: string): string;
export function failedFilesFrom(text: string): string[];
export function parseTestFilesLine(text: string): { failed: number; passed: number; skipped: number; total: number } | null;
export function parseTestsLine(text: string): { failed: number; passed: number; total: number } | null;
export function analyzeRun(
  rawOutput: string,
  exitCode: number | null,
  expectedFiles: number | null,
): { ok: boolean; problems: string[]; passedFiles: number; totalFiles: number; failedFiles: string[] };
export function parseSeeds(arg: string | undefined | null): number[];
export function withHeapOption(existing: string | undefined, heapMb: number): string;
export function formatSeedLine(
  seed: number,
  result: { ok: boolean; problems: string[]; passedFiles: number; totalFiles: number; failedFiles: string[] },
  seconds: number,
): string;
