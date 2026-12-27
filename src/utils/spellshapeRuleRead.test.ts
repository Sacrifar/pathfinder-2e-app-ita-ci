/**
 * Lotto F2: le `ItemAlteration` dei plasmaggi (`traits` e `area-size` con predicato `spellshape:<slug>`) sono lette da spellshapeEffects.ts (la tabella SPELLSHAPE_EFFECTS):
 * il rilevatore K16 chiede a `spellshapeRuleRead` e la tabella e' verificata sui dati reali; a valle, l'area e i tratti sul lancio (spellshapeEffects.test.ts, SpellsPanel.spellshapeEffects.dom.test).
 * Il plasmaggio senza voce in tabella (Melodious Spell) resta non coperto.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyAreaRule, SPELLSHAPE_EFFECTS, spellshapeRuleRead } from './spellshapeEffects';
import { RULE_DETECTORS } from '../audit/ruleCoverage';

type Rule = Record<string, unknown>;
const rulesOf = (file: string): Rule[] => {
    const walk = (dir: string): string | undefined => {
        for (const e of readdirSync(dir, { withFileTypes: true })) {
            const p = join(dir, e.name);
            if (e.isDirectory()) { const f = walk(p); if (f) return f; } else if (e.name === `${file}.json`) return p;
        }
        return undefined;
    };
    const path = walk(join('src', 'data', 'pf2e', 'feats'));
    if (!path) throw new Error(`feat file ${file} not found`);
    return (JSON.parse(readFileSync(path, 'utf8')) as { system: { rules: Rule[] } }).system.rules;
};
const occ = (item: string, rule: Rule) => ({ key: 'ItemAlteration', item, category: 'feats', rule }) as never;

describe('plasmaggi: ItemAlteration lette dalla tabella', () => {
    it.each(Object.entries(SPELLSHAPE_EFFECTS).filter(([, d]) => d.traits).map(([slug]) => slug))('%s: il tratto dei dati e\' quello della tabella e il rilevatore lo conta coperto', slug => {
        const rules = rulesOf(slug).filter(r => r.key === 'ItemAlteration' && r.property === 'traits');
        expect(rules.length).toBeGreaterThan(0);
        for (const r of rules) {
            expect(spellshapeRuleRead(r)).toBe(true);
            expect(RULE_DETECTORS.ItemAlteration(occ(slug, r))).toBeNull();
        }
    });

    it.each(['widen-spell', 'spiritual-expansion-spell'])('%s: le due regole d\'area (+5, +10) corrispondono ad applyAreaRule(widen)', slug => {
        const rules = rulesOf(slug).filter(r => r.property === 'area-size');
        expect(rules.map(r => r.value).sort()).toEqual([10, 5]);
        for (const r of rules) expect(RULE_DETECTORS.ItemAlteration(occ(slug, r))).toBeNull();
        // Le stesse aritmetiche dei dati: esplosione ≥10 e cono/linea ≤15 +5, cono/linea piu' lunghi +10, mai con una durata
        expect(applyAreaRule('widen', '20-foot burst', null, true)).toBe('25-foot burst');
        expect(applyAreaRule('widen', '15-foot cone', null, true)).toBe('20-foot cone');
        expect(applyAreaRule('widen', '30-foot line', null, true)).toBe('40-foot line');
        expect(applyAreaRule('widen', '20-foot burst', '1 minute', true)).toBe('20-foot burst');
    });

    it('Melodious Spell (lotto H3): il suo tratto `["subtle"]` (un array) e\' letto; la sua `description` e un\'altra proprieta\' restano non coperte', () => {
        const melodious = rulesOf('melodious-spell').filter(r => r.key === 'ItemAlteration');
        expect(melodious.length).toBeGreaterThan(0);
        for (const r of melodious) expect(spellshapeRuleRead(r), String(r.property)).toBe(r.property === 'traits');
        expect(spellshapeRuleRead({ key: 'ItemAlteration', itemType: 'spell', mode: 'add', property: 'frequency-max', value: 1, predicate: ['spellshape:widen-spell'] })).toBe(false);
    });
});
