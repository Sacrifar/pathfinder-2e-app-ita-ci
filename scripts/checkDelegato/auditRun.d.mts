import type { AuditFailure } from '../check-delegato-lib.mjs';

/** Dipendenze di sistema iniettabili (fs, git sincrono, spawn asincrono, cartella temporanea, pid): nei test sono finte. */
export interface AuditDeps {
  path: { join(...p: string[]): string; resolve(...p: string[]): string; dirname(p: string): string };
  proc: {
    once(sig: string, fn: (sig: string) => void): void;
    removeListener(sig: string, fn: (sig: string) => void): void;
    exit(code: number): void;
    write(text: string): void;
    killChild(): void;
  };
  fs: {
    lstat(p: string): unknown;
    rmdir(p: string): void;
    rm(p: string, opts?: { recursive?: boolean; force?: boolean }): void;
    exists(p: string): boolean;
    mkdir(p: string, opts?: { recursive?: boolean }): void;
    mkdtemp(prefix: string): string;
    readdir(p: string, opts?: { withFileTypes?: boolean }): any[];
    readFile(p: string, enc?: string): string | Uint8Array;
    link(from: string, to: string): void;
    copy(from: string, to: string): void;
    symlink(target: string, path: string, type?: string): void;
  };
  git(args: string[], cwd: string): { status: number | null; stdout?: string; stderr?: string };
  run(cmd: string, args: string[], cwd: string, env?: Record<string, string>): Promise<{ status: number; stdout: string; stderr: string }>;
  tmpdir(): string;
  platform: string;
  pid: number;
  isPidAlive(pid: number): boolean;
  node: string;
}

export interface CleanupResult { ok: boolean; leftover?: string; notes: string[]; help?: string }

export interface AuditCheckResult {
  files: string[];
  total: number;
  failed: AuditFailure[];
  classified: { onlyBranch: AuditFailure[]; alsoBase: AuditFailure[]; changed: AuditFailure[]; newFile: AuditFailure[] } | null;
  errors: string[];
  warnings: string[];
}

export function makeRealDeps(): AuditDeps;
export function locateNodeModules(root: string, deps: AuditDeps): string;
export function findUtilsAuditTests(root: string, deps?: AuditDeps): string[];
export function safeCleanup(args: { root: string; tmp: string }, deps: AuditDeps): CleanupResult;
export function sweepStale(args: { root: string }, deps: AuditDeps): { cleaned: string[]; leftovers: { tmp: string; help?: string }[] };
export function runVitestJson(
  args: { root: string; cwd: string; kind: 'audit' | 'default'; files: string[]; tmp: string; env?: Record<string, string> },
  deps: AuditDeps,
): Promise<{ error: string } | { error?: undefined; files: string[]; total: number; success: boolean; failed: AuditFailure[] }>;
export function runAuditCheck(
  args: { root: string; base: string; only?: string[]; log?: (m: string) => void; installSignals?: boolean },
  deps?: AuditDeps,
): Promise<AuditCheckResult>;
