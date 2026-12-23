/**
 * QA n250 (KO riga 7 e fuori lista 1): il segno verde del PNG non deve spostare il contenuto della riga (niente bordo o padding in più:
 * ombra) e il tag del telefono deve battere il grigio di `.mobile-character-sheet small`. Il layout vero lo misura il QA nel browser;
 * qui si bloccano le due regole che hanno causato i difetti.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = (name: string) => readFileSync(new URL(`./${name}`, import.meta.url), 'utf8');
const ruleOf = (source: string, selector: string) => {
    const start = source.indexOf(selector);
    expect(start, `regola ${selector}`).toBeGreaterThanOrEqual(0);
    return source.slice(start, source.indexOf('}', start) + 1);
};

describe('PNG: il segno non occupa spazio', () => {
    it('tracciato del GM: ombra interna, nessun bordo', () => {
        const rule = ruleOf(css('gm-session.css'), '.gm-combatant-row.gm-combatant-npc:not(.gm-combatant-current)');
        expect(rule).toContain('box-shadow: inset');
        expect(rule).not.toMatch(/border/);
        expect(rule).not.toMatch(/padding/);
    });

    it('telefono: ombra esterna, né bordo né padding; il tag nomina il genitore e vince su `small`', () => {
        const source = css('mobile-character-sheet.css');
        const row = ruleOf(source, '.mobile-initiative-row.npc');
        expect(row).toContain('box-shadow');
        expect(row).not.toMatch(/border|padding/);
        const tag = ruleOf(source, '.mobile-character-sheet .mobile-initiative-npc-tag');
        expect(tag).toContain('#34d399');
    });
});
