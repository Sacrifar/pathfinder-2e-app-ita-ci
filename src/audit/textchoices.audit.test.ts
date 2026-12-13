/**
 * Scelte nel testo senza ChoiceSet (lotto F1 + controllo K6 / lotto L6 di docs/audit/ANALISI-BUCHI-AUDIT-2.md).
 *
 * Un talento la cui descrizione chiede una scelta ("you gain one … feat", "selecting a different … each time") ma che non ha
 * ChoiceSet/GrantItem e non è gestito da un nostro sistema (`parseFeatChoices`, `INNATE_SPELL_SOURCES`, `DEVOTION_SPELL_SOURCES`,
 * `FEAT_SUPPLEMENT_RULES`) è un buco: il personaggio non può registrare la scelta.
 *
 * - Report: `$AUDIT_OUT/text-choices.json` (come prima), con tutte le voci segnalate non in whitelist.
 * - Ratchet (L6): le voci di priorità ALTA (pattern `gain-feat` e `different-each-time`, v. HIGH_PATTERNS) o sono risolte o stanno in
 *   `docs/audit/overrides/textchoices.json` con `status` e `reason`. Una voce alta nuova senza whitelist rende il test rosso, e lo
 *   rende anche una voce di whitelist che non corrisponde più a un talento segnalato (slug sbagliato, talento ormai gestito).
 *   Formato: `{"<slug>": {"status": "gestita|al-tavolo|falso-positivo|bug-latente", "reason": "...", "system"?: "..."}}`.
 *   Le voci `bug-latente` restano elencate nel report (`latentBugs`): sono bug candidati, non vanno lasciate a tacere.
 * - Le priorità media e bassa restano solo nel report (molti falsi positivi).
 *
 * Lancio: `npm run audit:effects` o `npx vitest run src/audit/textchoices.audit.test.ts --config vitest.audit.config.ts`.
 */
import { describe, it, expect, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { getFeats } from '../data/pf2e-loader';
import { parseFeatChoices } from '../utils/featChoiceParsing';
import { INNATE_SPELL_SOURCES_READONLY } from '../data/innateSpellSources';
import { DEVOTION_SPELL_SOURCES } from '../data/devotionSpellSources';
import { FEAT_SUPPLEMENT_RULES } from '../data/featSupplementRules';
import { cleanDescription, isTextChoiceGap } from './auditLib';

const OUT = process.env.AUDIT_OUT ?? 'audit-out';
const OVERRIDES_PATH = 'docs/audit/overrides/textchoices.json';

/** Pattern di `auditLib` che valgono priorità alta: scelta di un talento/elemento che il personaggio deve poter registrare. */
export const HIGH_PATTERNS: readonly string[] = ['gain-feat', 'different-each-time'];
export const OVERRIDE_STATUSES = ['gestita', 'al-tavolo', 'falso-positivo', 'bug-latente'] as const;
export type OverrideStatus = typeof OVERRIDE_STATUSES[number];
export interface TextChoiceOverride { status?: string; reason?: string; system?: string }

export interface FeatLike { id: string; rawId?: string; name: string; category?: string; level?: number; rawDescription?: string; description?: string; rules?: unknown }
export interface Flagged { slug: string; name: string; category?: string; level?: number; pattern: string; excerpt: string; whitelisted: boolean }

const isHandled = (f: FeatLike): boolean => {
    try { if (parseFeatChoices(f as Parameters<typeof parseFeatChoices>[0]).length > 0) return true; } catch { /* ignore */ }
    const keys = [f.id, f.rawId].filter(Boolean) as string[];
    return keys.some(k => k in INNATE_SPELL_SOURCES_READONLY || k in DEVOTION_SPELL_SOURCES || k in FEAT_SUPPLEMENT_RULES);
};

/** Tutti i talenti con una scelta nel testo e nessun sistema che la registra (whitelist inclusa, marcata). */
export function flagTextChoices(feats: readonly FeatLike[], overrides: Record<string, TextChoiceOverride>, handled: (f: FeatLike) => boolean = isHandled): Flagged[] {
    const rows: Flagged[] = [];
    for (const f of feats) {
        const text = f.rawDescription || f.description || '';
        const pattern = isTextChoiceGap({ description: text, rules: f.rules, handled: handled(f) });
        if (!pattern) continue;
        const clean = cleanDescription(text);
        const m = clean.match(/.{0,60}\b(?:you gain (?:one|a|an|a single|two)|choose|select|pick|or another skill|a different)\b.{0,100}/i);
        rows.push({ slug: f.id, name: f.name, category: f.category, level: f.level, pattern, excerpt: m ? m[0] : clean.slice(0, 160), whitelisted: f.id in overrides });
    }
    return rows;
}

/** Problemi del ratchet: voci alte senza whitelist, voci di whitelist non valide o non più segnalate. */
export function ratchetProblems(feats: readonly FeatLike[], flagged: readonly Flagged[], overrides: Record<string, TextChoiceOverride>): string[] {
    const problems: string[] = [];
    for (const r of flagged) {
        if (HIGH_PATTERNS.includes(r.pattern) && !r.whitelisted) {
            problems.push(`${r.name} (${r.slug}): priorità alta (${r.pattern}) senza ChoiceSet né sistema, e non in whitelist: "${r.excerpt}"`);
        }
    }
    const flaggedSlugs = new Set(flagged.map(r => r.slug));
    const slugs = new Set(feats.map(f => f.id));
    for (const [slug, o] of Object.entries(overrides)) {
        if (!slugs.has(slug)) problems.push(`whitelist: "${slug}" non è lo slug di nessun talento (typo? lo slug tiene gli apostrofi)`);
        else if (!flaggedSlugs.has(slug)) problems.push(`whitelist: "${slug}" non è più segnalato dall'audit (ora gestito o descrizione cambiata): toglilo dalla whitelist`);
        if (!o.reason?.trim()) problems.push(`whitelist: "${slug}" senza reason`);
        if (!OVERRIDE_STATUSES.includes(o.status as OverrideStatus)) problems.push(`whitelist: "${slug}" ha status "${o.status}" (ammessi: ${OVERRIDE_STATUSES.join(', ')})`);
        if (o.status === 'gestita' && !o.system?.trim()) problems.push(`whitelist: "${slug}" è "gestita" ma non dice da quale sistema (campo system)`);
    }
    return problems;
}

function readOverrides(): Record<string, TextChoiceOverride> {
    return JSON.parse(fs.readFileSync(OVERRIDES_PATH, 'utf8')) as Record<string, TextChoiceOverride>;
}

describe('text choices without ChoiceSet', () => {
    for (const m of ['log', 'warn', 'error']) vi.spyOn(console, m as 'log').mockImplementation(() => {});

    const overrides = readOverrides();
    const feats = getFeats() as unknown as FeatLike[];
    const flagged = flagTextChoices(feats, overrides);

    it('report', () => {
        const rows = flagged.filter(r => !r.whitelisted)
            .sort((a, b) => String(a.category).localeCompare(String(b.category)) || (a.level ?? 0) - (b.level ?? 0) || a.name.localeCompare(b.name));
        const latentBugs = Object.entries(overrides).filter(([, o]) => o.status === 'bug-latente').map(([slug, o]) => ({ slug, reason: o.reason }));
        fs.writeFileSync(path.join(OUT, 'text-choices.json'), JSON.stringify({
            total: feats.length, whitelisted: flagged.length - rows.length, flagged: rows.length, latentBugs, rows,
        }, null, 1));
    });

    it('ratchet: ogni voce di priorità alta è risolta o in whitelist motivata', () => {
        expect(ratchetProblems(feats, flagged, overrides)).toEqual([]);
    });

    it('prova del rilevatore: un talento con "you gain one … feat" senza ChoiceSet rende il ratchet rosso', () => {
        const fake: FeatLike = { id: 'zz-fake-feat', name: 'Zz Fake Feat', category: 'class', level: 1, rawDescription: '<p>You gain one 1st-level fighter feat of your choice.</p>', rules: [] };
        const fakeFlagged = flagTextChoices([fake], {}, () => false);
        expect(fakeFlagged.map(r => r.pattern)).toEqual(['gain-feat']);
        expect(ratchetProblems([fake], fakeFlagged, {})).toHaveLength(1);
        // ...e torna verde con una voce di whitelist motivata, o se il talento ha un ChoiceSet
        const ok = { 'zz-fake-feat': { status: 'al-tavolo', reason: 'prova' } };
        expect(ratchetProblems([fake], flagTextChoices([fake], ok, () => false), ok)).toEqual([]);
        expect(flagTextChoices([{ ...fake, rules: [{ key: 'ChoiceSet' }] }], {}, () => false)).toEqual([]);
        // whitelist con slug sbagliato o senza motivo: rosso
        expect(ratchetProblems([fake], [], { 'zz-fake-feat-typo': { status: 'al-tavolo', reason: 'x' } }).length).toBeGreaterThan(0);
        expect(ratchetProblems([fake], fakeFlagged, { 'zz-fake-feat': { status: 'al-tavolo' } }).length).toBeGreaterThan(0);
    });
});
