/**
 * Corpus delle formule dei dati (controllo K4 / lotto L5 di docs/audit/ANALISI-BUCHI-AUDIT-2.md).
 *
 * Scorre i JSON Foundry usati dall'app (talenti, privilegi, oggetti, azioni, incantesimi, effetti…) e raccoglie:
 *   - rule-value   i campi `value` / `diceNumber` / `bonus` delle regole (`system.rules`) che sono formule (stringhe con `@`, `ternary(`, `floor(`…);
 *   - damage-tag   i `@Damage[...]` delle descrizioni (quello che `extractDamageFromDescription` + `simplifyFoundryFormula` mostrano al giocatore);
 *   - spell-damage il `damage` degli incantesimi, innalzato a ogni rango da quello base al 10 con `getHeightenedSpellData`.
 * Le formule si valutano a livelli fissati (1, 3, 5, 8, 10, 12, 15, 20) con un personaggio di riferimento (tutte le caratteristiche 14).
 * Categorie di difetto (tutte hanno un ratchet in `formulas.baseline.json`: il conteggio non può salire, per categoria):
 *   - nan                il risultato contiene NaN / undefined / Infinity
 *   - unresolved         dopo la semplificazione restano funzioni o parentesi non risolte (`floor(`, `ternary(`, `(…)d6`)
 *   - average-unparsed   la formula semplificata non è del tipo `NdS ± F` (nessuna media calcolabile: es. un prodotto `5*4` non valutato)
 *   - negative-dice      un numero di dadi o un tiro piatto negativo che non è una penalità esplicita
 *   - level-decreasing   il danno medio SCENDE salendo di livello
 *   - heighten-decreasing il danno medio di un incantesimo scende salendo di rango
 *   - heighten-unparsed  il danno innalzato non è una formula leggibile (NdS+F tipo)
 *   - rule-not-finite    il valore di una regola non esce numero finito dall'evaluator
 *   - rule-negative      il valore di una regola esce negativo senza che la formula abbia un meno
 * Le formule che dipendono dal contesto (`@item.`, `@weapon.`, `@actor.system.<altro>`…) non sono valutabili con il solo personaggio:
 * si contano a parte come `context` (informativo, non è un difetto).
 *
 * Output JSON: `$AUDIT_OUT/formulas.json`. Lancio: `npx vitest run src/audit/formulas.audit.test.ts --config vitest.audit.config.ts`
 * (`AUDIT_UPDATE_BASELINE=1` davanti riscrive la baseline quando i conteggi scendono).
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types/character';
import { getSpells } from '../data/pf2e-loader';
import type { LoadedSpell } from '../data/pf2e-loader';
import { evaluateFormula, buildCharacterContext } from '../utils/formulaEvaluator';
import { extractDamageFromDescription, simplifyFoundryFormula } from '../utils/pf2e-math';
import { getHeightenedSpellData } from '../utils/spellHeightening';
import { cleanImpulseFormula } from '../utils/impulseRollModifiers';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const BASELINE_PATH = path.join(process.cwd(), 'src', 'audit', 'formulas.baseline.json');
const DATA_ROOT = path.join(process.cwd(), 'src', 'data', 'pf2e');
const DIRS = [
    'feats', 'class-features', 'ancestry-features', 'ancestries', 'heritages', 'backgrounds', 'classes', 'equipment', 'actions', 'conditions',
    'spells', 'spell-effects', 'feat-effects', 'equipment-effects', 'other-effects', 'campaign-effects',
];
export const LEVELS = [1, 3, 5, 8, 10, 12, 15, 20];

export type Category =
    | 'nan' | 'unresolved-ternary' | 'unresolved-max' | 'unresolved-rounding' | 'unresolved-arithmetic' | 'malformed-extraction'
    | 'average-unparsed' | 'negative-dice' | 'level-decreasing' | 'heighten-decreasing' | 'heighten-unparsed' | 'rule-not-finite' | 'rule-negative';

export interface Finding { category: Category; source: string; formula: string; detail: string; impulse?: boolean }

const balanced = (s: string): boolean => {
    let depth = 0;
    for (const ch of s) {
        if (ch === '(') depth++;
        else if (ch === ')' && --depth < 0) return false;
    }
    return depth === 0;
};

/** Come resta una formula non risolta dopo la semplificazione: dà il nome della categoria (ternary/max/arrotondamenti/aritmetica). */
export function unresolvedCategory(simplified: string): Category | null {
    const rest = simplified.replace(/\d+d\d+/g, '');
    if (!/[a-z]\(|\(|\)/i.test(rest)) return null;
    if (/ternary\(/i.test(rest)) return 'unresolved-ternary';
    if (/\b(max|min)\(/i.test(rest)) return 'unresolved-max';
    if (/\b(floor|ceil|round)\(/i.test(rest)) return 'unresolved-rounding';
    return 'unresolved-arithmetic';
}

/** Motivo per cui ogni categoria ha una baseline > 0 (verificato sui dati): senza motivo la categoria deve stare a 0. */
const WHY: Partial<Record<Category, string>> = {
    'heighten-unparsed': 'Purging Toxins ha il danno "@item.rank poison": dipende dal rango di lancio, non è una formula leggibile senza contesto (voluto, gestito altrove)',
};

// ── Analizzatori puri ───────────────────────────────────────────────────────────────────────────────

/** Media di una formula `NdS ± F ± NdS…` già semplificata; NaN se non è di quella forma. */
export function averageOf(formula: string): number {
    const f = formula.replace(/\s+/g, '');
    if (!f || !/^[+-]?(\d+(d\d+)?)([+-]\d+(d\d+)?)*$/.test(f)) return NaN;
    let total = 0;
    for (const m of f.matchAll(/([+-]?)(\d+)(?:d(\d+))?/g)) {
        const sign = m[1] === '-' ? -1 : 1;
        total += sign * (m[3] !== undefined ? Number(m[2]) * (Number(m[3]) + 1) / 2 : Number(m[2]));
    }
    return total;
}

/** Una formula con variabili non risolvibili col solo personaggio (oggetto, arma, flag, altre statistiche): non valutabile qui. */
export function isContextual(formula: string): boolean {
    for (const m of formula.matchAll(/@([\w.]+)/g)) {
        const v = m[1];
        const ok = /^actor\.level$/.test(v) || /^actor\.abilities\.(str|dex|con|int|wis|cha)\.(mod|value)$/.test(v)
            || /^actor\.system\.abilities\.(str|dex|con|int|wis|cha)\.(mod|value)$/.test(v);
        if (!ok) return true;
    }
    return false;
}

export const referenceCharacter = (level: number): Character => ({
    ...createEmptyCharacter(),
    level,
    abilityScores: { str: 14, dex: 14, con: 14, int: 14, wis: 14, cha: 14 },
});

/** Controlla una formula di danno (`@Damage`) a tutti i livelli di prova. */
export function analyzeDamageFormula(source: string, formula: string): Finding[] {
    const out: Finding[] = [];
    const avgs: number[] = [];
    // Parentesi sbilanciate già nella formula estratta: è l'estrazione (`(1[splash])[cold]` → "(1") o il dato (typo Foundry), non la semplificazione
    if (!balanced(formula)) return [{ category: 'malformed-extraction', source, formula, detail: 'parentesi sbilanciate prima della semplificazione' }];
    for (const level of LEVELS) {
        // Stesso percorso dell'app (ImpulsePanel): semplifica e poi toglie le parentesi esterne che racchiudono tutta la formula
        const simplified = cleanImpulseFormula(simplifyFoundryFormula(formula, referenceCharacter(level)));
        if (/NaN|undefined|Infinity/.test(simplified)) { out.push({ category: 'nan', source, formula, detail: `L${level}: ${simplified}` }); return out; }
        const unresolved = unresolvedCategory(simplified);
        if (unresolved) { out.push({ category: unresolved, source, formula, detail: `L${level}: ${simplified}` }); return out; }
        const negative = /(^|[+(])-\s*\d+d\d+/.test(simplified) || /(^|[^\dd])-\d+d\d/.test(simplified);
        if (negative) { out.push({ category: 'negative-dice', source, formula, detail: `L${level}: ${simplified}` }); return out; }
        // Una formula senza funzioni né NaN che però non è del tipo `NdS ± F` (es. un prodotto `5*4` rimasto): senza media il controllo
        // "scende col livello" salterebbe in silenzio (B326)
        const average = averageOf(simplified);
        if (Number.isNaN(average)) { out.push({ category: 'average-unparsed', source, formula, detail: `L${level}: ${simplified}` }); return out; }
        avgs.push(average);
    }
    if (avgs.every(a => Number.isFinite(a))) {
        for (let i = 1; i < avgs.length; i++) {
            if (avgs[i] < avgs[i - 1]) {
                out.push({ category: 'level-decreasing', source, formula, detail: `L${LEVELS[i - 1]} ${avgs[i - 1]} → L${LEVELS[i]} ${avgs[i]}` });
                break;
            }
        }
    }
    return out;
}

/** Controlla il valore di una regola: finito, e non negativo se la formula non ha un meno. */
export function analyzeRuleValue(source: string, formula: string, evaluate: (level: number) => number | string): Finding[] {
    for (const level of LEVELS) {
        const value = evaluate(level);
        if (typeof value !== 'number' || !Number.isFinite(value)) return [{ category: 'rule-not-finite', source, formula, detail: `L${level}: ${String(value)}` }];
        if (value < 0 && !formula.includes('-')) return [{ category: 'rule-negative', source, formula, detail: `L${level}: ${value}` }];
    }
    return [];
}

/** Controlla il danno di un incantesimo a ogni rango da `rank` a 10. */
export function analyzeSpellHeightening(spell: Pick<LoadedSpell, 'name' | 'rank' | 'damage' | 'heightening'>, heighten: (rank: number) => string | null): Finding[] {
    const out: Finding[] = [];
    const source = `spell:${spell.name}`;
    let previous: { rank: number; avg: number } | null = null;
    for (let rank = Math.max(1, spell.rank); rank <= 10; rank++) {
        const damage = heighten(rank);
        if (!damage) continue;
        if (/NaN|undefined|Infinity/.test(damage)) { out.push({ category: 'nan', source, formula: damage, detail: `rango ${rank}` }); return out; }
        const partials = damage.split(/\s+\+\s+/).map(p => p.trim().split(/\s+/)[0]);
        const avgs = partials.map(averageOf);
        if (avgs.some(a => !Number.isFinite(a))) { out.push({ category: 'heighten-unparsed', source, formula: damage, detail: `rango ${rank}` }); return out; }
        if (avgs.some(a => a < 0) || partials.some(p => /(^|[+(])-\d+d/.test(p))) { out.push({ category: 'negative-dice', source, formula: damage, detail: `rango ${rank}` }); return out; }
        const avg = avgs.reduce((a, b) => a + b, 0);
        if (previous && avg < previous.avg) { out.push({ category: 'heighten-decreasing', source, formula: damage, detail: `rango ${previous.rank} ${previous.avg} → rango ${rank} ${avg}` }); return out; }
        previous = { rank, avg };
    }
    return out;
}

// ── Raccolta del corpus ─────────────────────────────────────────────────────────────────────────────

interface RawItem { name?: string; system?: { rules?: Array<Record<string, unknown>>; description?: { value?: string }; traits?: { value?: string[] } } }
interface CorpusEntry { kind: 'rule-value' | 'damage-tag'; source: string; formula: string; impulse?: boolean }

function walk(dir: string, out: string[]): void {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) walk(p, out);
        else if (e.name.endsWith('.json') && !e.name.startsWith('_')) out.push(p);
    }
}

const isFormulaLike = (s: string): boolean => /@[\w.]+|\b(ternary|floor|ceil|max|min|round)\(/.test(s);

export function collectCorpus(): { entries: CorpusEntry[]; files: number } {
    const entries: CorpusEntry[] = [];
    let files = 0;
    for (const dir of DIRS) {
        const root = path.join(DATA_ROOT, dir);
        if (!fs.existsSync(root)) continue;
        const list: string[] = [];
        walk(root, list);
        for (const file of list) {
            let item: RawItem;
            try { item = JSON.parse(fs.readFileSync(file, 'utf8')) as RawItem; } catch { continue; }
            files++;
            const source = `${dir}/${item.name ?? path.basename(file, '.json')}`;
            for (const rule of item.system?.rules ?? []) {
                for (const field of ['value', 'diceNumber', 'bonus'] as const) {
                    const v = rule[field];
                    if (typeof v === 'string' && isFormulaLike(v)) entries.push({ kind: 'rule-value', source: `${source}#${String(rule.key)}.${field}`, formula: v });
                }
            }
            const description = item.system?.description?.value ?? '';
            if (description.includes('@Damage[')) {
                const impulse = (item.system?.traits?.value ?? []).includes('impulse');
                for (const f of extractDamageFromDescription(description) ?? []) entries.push({ kind: 'damage-tag', source, formula: f, impulse });
            }
        }
    }
    return { entries, files };
}

// ── Baseline ────────────────────────────────────────────────────────────────────────────────────────

type Baseline = Partial<Record<Category, number>>;
const readBaseline = (): Baseline => (fs.existsSync(BASELINE_PATH) ? (JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8')) as { findings: Baseline }).findings : {});

// ── Corpus reale ────────────────────────────────────────────────────────────────────────────────────

describe('corpus delle formule dei dati', () => {
    const findings: Finding[] = [];
    let corpusSize = { entries: 0, files: 0, ruleValue: 0, damageTag: 0, contextual: 0, spells: 0, spellsWithDamage: 0 };

    beforeAll(() => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        vi.spyOn(console, 'debug').mockImplementation(() => {});
        const { entries, files } = collectCorpus();
        const seen = new Set<string>();
        let contextual = 0, ruleValue = 0, damageTag = 0;
        for (const e of entries) {
            const key = `${e.kind}|${e.source}|${e.formula}`;
            if (seen.has(key)) continue;
            seen.add(key);
            if (isContextual(e.formula)) { contextual++; continue; }
            if (e.kind === 'damage-tag') {
                damageTag++;
                findings.push(...analyzeDamageFormula(e.source, e.formula).map(f => (e.impulse ? { ...f, impulse: true } : f)));
            } else {
                ruleValue++;
                findings.push(...analyzeRuleValue(e.source, e.formula, level => evaluateFormula(e.formula, buildCharacterContext(referenceCharacter(level)))));
            }
        }
        const spells = getSpells();
        let withDamage = 0;
        for (const spell of spells) {
            if (!spell.damage) continue;
            withDamage++;
            findings.push(...analyzeSpellHeightening(spell, rank => getHeightenedSpellData(spell, rank).damage));
        }
        corpusSize = { entries: entries.length, files, ruleValue, damageTag, contextual, spells: spells.length, spellsWithDamage: withDamage };
    });

    afterAll(() => { vi.restoreAllMocks(); });

    it('il corpus non è vuoto (talenti, privilegi, oggetti, incantesimi)', () => {
        expect(corpusSize.files).toBeGreaterThan(8000);
        expect(corpusSize.ruleValue).toBeGreaterThan(300);
        expect(corpusSize.damageTag).toBeGreaterThan(300);
        expect(corpusSize.spellsWithDamage).toBeGreaterThan(300);
    });

    it('ratchet: nessuna categoria di difetto sale oltre la baseline', () => {
        const counts: Baseline = {};
        for (const f of findings) counts[f.category] = (counts[f.category] ?? 0) + 1;
        fs.mkdirSync(OUT, { recursive: true });
        const impulseCount = findings.filter(f => f.impulse).length;
        fs.writeFileSync(path.join(OUT, 'formulas.json'), JSON.stringify({ corpus: corpusSize, counts, impulseCount, findings }, null, 2));
        if (process.env.AUDIT_UPDATE_BASELINE === '1') {
            const sorted = Object.fromEntries(Object.entries(counts).sort(([a], [b]) => a.localeCompare(b)));
            fs.writeFileSync(BASELINE_PATH, JSON.stringify({ findings: sorted }, null, 2) + '\n');
            return;
        }
        const baseline = readBaseline();
        const worse = (Object.keys(counts) as Category[]).filter(c => (counts[c] ?? 0) > (baseline[c] ?? 0))
            .map(c => `${c}: ${counts[c]} > baseline ${baseline[c] ?? 0}\n  ${findings.filter(f => f.category === c).slice(0, 8).map(f => `${f.source} «${f.formula}» ${f.detail}`).join('\n  ')}`);
        expect(worse, worse.join('\n')).toEqual([]);
        const better = (Object.keys(baseline) as Category[]).filter(c => (counts[c] ?? 0) < (baseline[c] ?? 0));
        if (better.length) console.log(`formulas.baseline.json da abbassare (AUDIT_UPDATE_BASELINE=1): ${better.join(', ')}`);
    });
});

// ── Casi fissi: l'analizzatore vede i difetti noti ──────────────────────────────────────────────────

describe('formule: casi fissi', () => {
    const at = (level: number) => referenceCharacter(level);

    it('B011: (-4+5)d6 vale 1d6 e (-4+3)d6 vale 0 dadi; il caso nasce da (@actor.level-12+5)d6 a livello 8', () => {
        expect(simplifyFoundryFormula('(-4+5)d6', at(10))).toBe('1d6');
        expect(simplifyFoundryFormula('(-4+3)d6', at(10))).toBe('0d6');
        expect(simplifyFoundryFormula('(@actor.level-12+5)d6', at(8))).toBe('1d6');
        expect(simplifyFoundryFormula('(@actor.level-12+5)d6', at(20))).toBe('13d6');
        // l'analizzatore lo tratta come formula valida e crescente
        expect(analyzeDamageFormula('prova', '(@actor.level-12+5)d6')).toEqual([]);
    });

    it('formule reali del corpus: ternary / floor / ceil / max si risolvono a tutti i livelli', () => {
        for (const f of ['(ceil(@actor.level/2))d4', '(floor((@actor.level -1)/2)+1)d6', '(ternary(gte(@actor.level,10),6,4))d6', '(floor(@actor.level / 2) - 3)d4', '(@actor.level)d6', 'max(2,@actor.level)']) {
            expect(analyzeDamageFormula('prova', f), f).toEqual([]);
        }
        expect(simplifyFoundryFormula('(floor(@actor.level / 2) - 3)d4', at(4))).toBe('0d4'); // livelli bassi: 0 dadi, mai negativi
        expect(simplifyFoundryFormula('(floor(@actor.level / 2) - 3)d4', at(20))).toBe('7d4');
    });

    it('l\'analizzatore segnala un NaN, una funzione non risolta e un danno che scende col livello', () => {
        expect(analyzeDamageFormula('x', '(@actor.level / NaN)d6').map(f => f.category)).toEqual(['nan']);
        expect(analyzeDamageFormula('x', '(foo(@actor.level))d6').map(f => f.category)).toEqual(['unresolved-arithmetic']);
        expect(analyzeDamageFormula('x', '(1').map(f => f.category)).toEqual(['malformed-extraction']);
        expect(analyzeDamageFormula('x', '(20 - @actor.level)d6').map(f => f.category)).toEqual(['level-decreasing']);
    });

    it('averageOf: dadi, piatti e segni', () => {
        expect(averageOf('2d6+3')).toBe(10);
        expect(averageOf('1d8-1')).toBe(3.5);
        expect(averageOf('4')).toBe(4);
        expect(averageOf('2d6 fire')).toBeNaN();
        expect(averageOf('')).toBeNaN();
    });

    it('rune/regola: un valore non numerico o negativo senza meno viene segnalato', () => {
        expect(analyzeRuleValue('r', '@actor.level', l => l)).toEqual([]);
        expect(analyzeRuleValue('r', '@actor.level', () => NaN).map(f => f.category)).toEqual(['rule-not-finite']);
        expect(analyzeRuleValue('r', '@actor.level', () => 'x').map(f => f.category)).toEqual(['rule-not-finite']);
        expect(analyzeRuleValue('r', '@actor.level', () => -2).map(f => f.category)).toEqual(['rule-negative']);
        expect(analyzeRuleValue('r', '-@actor.level', () => -2)).toEqual([]);
    });

    it('incantesimi: il danno innalzato non scende e un rango che lo abbassa viene segnalato', () => {
        const base = { name: 'Prova', rank: 1, damage: '2d6 fire', heightening: undefined } as Pick<LoadedSpell, 'name' | 'rank' | 'damage' | 'heightening'>;
        expect(analyzeSpellHeightening(base, r => `${r + 1}d6 fire`)).toEqual([]);
        expect(analyzeSpellHeightening(base, r => `${12 - r}d6 fire`).map(f => f.category)).toEqual(['heighten-decreasing']);
        expect(analyzeSpellHeightening(base, () => 'NaNd6 fire').map(f => f.category)).toEqual(['nan']);
        expect(analyzeSpellHeightening(base, () => 'molto fuoco').map(f => f.category)).toEqual(['heighten-unparsed']);
    });

    it('isContextual: solo level e caratteristiche sono valutabili col personaggio', () => {
        expect(isContextual('(@actor.level)d6')).toBe(false);
        expect(isContextual('@actor.abilities.str.mod + 2')).toBe(false);
        expect(isContextual('@weapon.system.damage.dice')).toBe(true);
        expect(isContextual('@actor.system.movement.speeds.land.value')).toBe(true);
        expect(isContextual('@item.level')).toBe(true);
    });

    // ── Bug trovati dal corpus (docs/report-fix/controlli-L5.md), corretti in docs/report-fix/fix-formule.md ──
    const shown = (formula: string, level: number) => cleanImpulseFormula(simplifyFoundryFormula(formula, at(level)));

    // N1: una sola passata sui ternary, quelli annidati restavano irrisolti
    it('N1: ternary annidati (Invoke the Elements, Bone Burst, Iron Repercussions…) si risolvono', () => {
        const f = '(ternary(gte(@actor.level,17),3,ternary(gte(@actor.level,13),2,1)))d6';
        expect(shown(f, 10)).toBe('1d6');
        expect(shown(f, 14)).toBe('2d6');
        expect(shown(f, 18)).toBe('3d6');
    });

    // N2: max() si valutava solo con due numeri letterali, prima dei floor/ceil e senza negativi
    it('N2: max(a, floor(...)) e max con un lato negativo si risolvono (Thunder Clap, Ringing Challenge, Life\'s Blood)', () => {
        expect(shown('(max(3,floor(@actor.level/2)))d6', 10)).toBe('5d6');
        expect(shown('(max(3,floor(@actor.level/2)))d6', 4)).toBe('3d6');
        expect(shown('(max(1,(floor((@actor.level - 2)/2))))d4', 1)).toBe('1d4');
    });

    // N3: un prodotto con un fattore tra parentesi restava "2*(2)"
    it('N3: 2*(@actor.abilities.str.mod) vale 4 con For 14 (Momentum Strike, Vivacious Conduit)', () => {
        expect(shown('(2*(@actor.abilities.str.mod))', 10)).toBe('4');
    });

    // N4: `(1[splash])[cold]` perdeva la parentesi di chiusura (31 formule di bombe/Cryomister)
    it('N4: @Damage[(1[splash])[cold]] si estrae come "1"', () => {
        expect(extractDamageFromDescription('<p>@Damage[(1[splash])[cold]] splash damage</p>')).toEqual(['1']);
    });

    // B326: un prodotto senza parentesi non si valutava (averageOf NaN) e l'audit non lo segnalava
    it('B326: 2*3 e 5d6+@actor.level*2 si valutano; una formula senza media viene segnalata', () => {
        expect(shown('2*3', 10)).toBe('6');
        expect(shown('@actor.level*2', 10)).toBe('20');
        expect(shown('(@actor.level)d6+@actor.level*2', 5)).toBe('5d6+10');
        expect(analyzeDamageFormula('x', '@actor.level*2')).toEqual([]);
        expect(analyzeDamageFormula('x', '1d6*2').map(f => f.category)).toEqual(['average-unparsed']);
    });

    it('WHY: ogni categoria con baseline > 0 deve avere un motivo scritto in questo file', () => {
        const baseline = readBaseline();
        for (const c of Object.keys(baseline) as Category[]) {
            if ((baseline[c] ?? 0) > 0) expect(WHY[c], `categoria ${c} con baseline ${baseline[c]} senza motivo`).toBeTruthy();
        }
    });
});
