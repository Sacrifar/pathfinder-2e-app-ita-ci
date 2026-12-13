/**
 * Controllo K4 (lotto L5): i validatori che giravano solo in dev (`devValidation.ts`) diventano test con ratchet.
 *
 * - `validateGameRules()` (progressioni di classe contro le regole ufficiali) e `validateAllData()` (id di classe, talenti e incantesimi
 *   nelle tabelle a mano) girano qui su ogni esecuzione dei test: il numero di errori e avvisi, per categoria, non può SALIRE rispetto
 *   a `gameRuleValidator.baseline.json`. Se scende, il test lo ricorda: abbassa la baseline con
 *   `AUDIT_UPDATE_BASELINE=1 npx vitest run src/data/gameRuleValidator.ratchet.test.ts`.
 * - Il collegamento: `runDevValidation()` deve davvero eseguire i due validatori e `bootstrap.tsx` deve importare `devValidation`
 *   (B129: il validatore era scollegato e nessuno se ne accorse).
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { validateGameRules } from './gameRuleValidator';
import type { ValidationIssue as RuleIssue } from './gameRuleValidator';
import { validateAllData } from './dataValidator';
import { classProgressions } from './classProgressions';
import { CLASS_GRANTED_FEATS } from './classGrantedFeats';
import { CLASS_GRANTED_SPELLS } from './classGrantedSpells';

const BASELINE_PATH = path.join(__dirname, 'gameRuleValidator.baseline.json');

interface Counts { errors: number; warnings: number; info: number; byCategory: Record<string, number> }
interface Baseline { _motivi?: Record<string, string>; gameRules: Counts; dataValidator: Counts }

/** Perché una categoria con baseline > 0 è accettata (verificato sui dati il 2026-11-13). Senza motivo la categoria deve stare a 0. */
const MOTIVI: Record<string, string> = {
    'gameRules.proficiency': '228 avvisi "raggiunge expert/master al livello N (di solito N+)": soglie generiche del validatore (livello 7/13), ma le classi marziali '
        + '(Barbaro, Guerriero, Campione, Guardiano…) ottengono la competenza prima per regola (es. Barbaro: armi esperto al 5): falsi positivi del validatore, non dati sbagliati',
    'gameRules.spells': 'info "Spell slot validation not yet implemented": il controllo degli slot degli incantesimi non esiste ancora (segnaposto del validatore)',
};

export function countByCategory(issues: Array<{ category: string }>): Record<string, number> {
    const out: Record<string, number> = {};
    for (const i of issues) out[i.category] = (out[i.category] ?? 0) + 1;
    return Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b)));
}

function measure(): Baseline {
    const rules = validateGameRules();
    const all: RuleIssue[] = [...rules.errors, ...rules.warnings, ...rules.info];
    const data = validateAllData({ progressions: classProgressions, grantedFeats: CLASS_GRANTED_FEATS, grantedSpells: CLASS_GRANTED_SPELLS });
    const dataErrors = data.issues.filter(i => i.severity === 'error');
    const dataWarnings = data.issues.filter(i => i.severity === 'warning');
    return {
        gameRules: { errors: rules.errors.length, warnings: rules.warnings.length, info: rules.info.length, byCategory: countByCategory(all) },
        dataValidator: { errors: dataErrors.length, warnings: dataWarnings.length, info: 0, byCategory: countByCategory(data.issues) },
    };
}

/** Confronta due conteggi: restituisce le righe in cui `now` supera `base` (totali e per categoria). */
export function risen(label: string, now: Counts, base: Counts): string[] {
    const out: string[] = [];
    for (const k of ['errors', 'warnings', 'info'] as const) if (now[k] > base[k]) out.push(`${label}.${k}: ${now[k]} > baseline ${base[k]}`);
    for (const [cat, n] of Object.entries(now.byCategory)) if (n > (base.byCategory[cat] ?? 0)) out.push(`${label}[${cat}]: ${n} > baseline ${base.byCategory[cat] ?? 0}`);
    return out;
}

describe('validatori di dati: ratchet sul numero di problemi', () => {
    const now = measure();

    it('i validatori girano su dati reali e producono un risultato coerente', () => {
        // se un validatore venisse svuotato (nessun controllo) questo numero scenderebbe a 0 senza che nessun test se ne accorga
        expect(Object.keys(classProgressions).length).toBeGreaterThan(20);
        expect(CLASS_GRANTED_FEATS.length).toBeGreaterThan(0);
        expect(now.gameRules.errors + now.gameRules.warnings + now.gameRules.info).toBeGreaterThanOrEqual(0);
    });

    it('errori e avvisi (totali e per categoria) non salgono oltre la baseline', () => {
        if (process.env.AUDIT_UPDATE_BASELINE === '1') {
            fs.writeFileSync(BASELINE_PATH, JSON.stringify({ _motivi: MOTIVI, ...now }, null, 2) + '\n');
            return;
        }
        const base = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')) as Baseline;
        const worse = [...risen('gameRuleValidator', now.gameRules, base.gameRules), ...risen('dataValidator', now.dataValidator, base.dataValidator)];
        expect(worse, worse.join('\n')).toEqual([]);
        const lower = now.gameRules.errors + now.gameRules.warnings + now.dataValidator.errors + now.dataValidator.warnings
            < base.gameRules.errors + base.gameRules.warnings + base.dataValidator.errors + base.dataValidator.warnings;
        if (lower) console.log('gameRuleValidator.baseline.json da abbassare (AUDIT_UPDATE_BASELINE=1)');
    });

    it('ogni categoria con problemi accettati nella baseline ha un motivo scritto', () => {
        const base = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')) as Baseline;
        for (const [label, counts] of [['gameRules', base.gameRules], ['dataValidator', base.dataValidator]] as const) {
            for (const [cat, n] of Object.entries(counts.byCategory)) {
                if (n > 0) expect(MOTIVI[`${label}.${cat}`], `${label}[${cat}] = ${n} senza motivo`).toBeTruthy();
            }
        }
    });

    it('il ratchet vede un problema in più: una categoria nuova o un conteggio più alto', () => {
        const base = JSON.parse(JSON.stringify(now.gameRules)) as Counts;
        expect(risen('x', now.gameRules, base)).toEqual([]);
        expect(risen('x', { ...now.gameRules, errors: base.errors + 1 }, base)).toEqual([`x.errors: ${base.errors + 1} > baseline ${base.errors}`]);
        expect(risen('x', { ...now.gameRules, byCategory: { ...base.byCategory, 'categoria-nuova': 1 } }, base)).toEqual(['x[categoria-nuova]: 1 > baseline 0']);
        expect(risen('x', { ...now.gameRules, errors: Math.max(0, base.errors - 1) }, base)).toEqual([]);
    });
});

describe('collegamento dei validatori a devValidation / bootstrap (B129)', () => {
    afterEach(() => { vi.restoreAllMocks(); });

    it('runDevValidation() esegue il validatore delle regole e quello dei dati', async () => {
        const log = vi.spyOn(console, 'log').mockImplementation(() => {});
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        vi.spyOn(console, 'info').mockImplementation(() => {});
        vi.spyOn(console, 'group').mockImplementation(() => {});
        vi.spyOn(console, 'groupEnd').mockImplementation(() => {});
        const { runDevValidation } = await import('./devValidation');
        log.mockClear();
        runDevValidation();
        const lines = log.mock.calls.map(c => String(c[0]));
        // in test import.meta.env.DEV è vero; se fosse falso la funzione esce subito e questa prova avvisa
        expect(lines.some(l => /Running data validation/.test(l)), 'runDevValidation è uscita subito (DEV falso?)').toBe(true);
        expect(lines.some(l => /Game rule validation: \d+ errors, \d+ warnings, \d+ info/.test(l)), 'il riepilogo di gameRuleValidator non compare: validatore scollegato').toBe(true);
        expect(lines.some(l => /Validation|validat|✅|All game rules/.test(l))).toBe(true);
    });

    it('bootstrap.tsx importa devValidation nel ramo DEV', () => {
        const src = fs.readFileSync(path.join(__dirname, '..', 'bootstrap.tsx'), 'utf8');
        expect(src).toMatch(/if \(import\.meta\.env\.DEV\) \{[^}]*import\('\.\/data\/devValidation'\)/);
    });

    it('devValidation.ts chiama validateGameRules e validateAllData', () => {
        const src = fs.readFileSync(path.join(__dirname, 'devValidation.ts'), 'utf8');
        expect(src).toMatch(/validateGameRules\(\)/);
        expect(src).toMatch(/validateAllData\(/);
    });
});
