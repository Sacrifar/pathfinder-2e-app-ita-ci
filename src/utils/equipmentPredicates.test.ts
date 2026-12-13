import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { classes, getGear } from '../data';
import { buildSheetFacts, evaluateSheetPredicate } from './activeRules';
import { getRuleSelectors, mapEquipmentSelector, processEquipmentBonuses } from './recalcModifiers';
import { getOptionalRollModifiers } from './situationalEffects';
import { applyArmedModifiers, applyArmedToFormula, clearArmedModifiers, setArmedModifier, sumArmedModifiers, filterOptionalModifiers } from './optionalRollStore';

type Rule = { key?: string; predicate?: unknown; selector?: unknown; value?: unknown };
const base = (): Character => ({ ...createEmptyCharacter(), classId: classes[0].id, level: 20 } as Character);
const wear = (g: { id: string; name: string }): Character =>
    ({ ...base(), equipment: [{ id: g.id, name: g.name, bulk: 0, worn: true, invested: true }] } as Character);
const predicatedRules = (g: { rules?: unknown }) =>
    ((g.rules || []) as Rule[]).filter(r => r.key === 'FlatModifier' && r.predicate !== undefined && typeof r.value === 'number');

beforeEach(() => { vi.spyOn(console, 'log').mockImplementation(() => {}); });
afterEach(() => { clearArmedModifiers(); vi.restoreAllMocks(); });

describe('item predicates (audit 8.4)', () => {
    it('no predicated equipment FlatModifier is an always-on buff unless its predicate passes', () => {
        let predicated = 0;
        const wrong: string[] = [];
        for (const g of getGear()) {
            const rules = predicatedRules(g);
            if (!rules.length) continue;
            // facts of the character wearing the item: its RollOption rules count (Triangular Teeth, Burnished Plating)
            const facts = buildSheetFacts(wear(g));
            const buffs = (processEquipmentBonuses(wear(g)).buffs || []).filter(b => b.source === `equipment:${g.name}`);
            const unpredicated = ((g.rules || []) as Rule[]).filter(r => r.key === 'FlatModifier' && r.predicate === undefined);
            const mapped = (r: Rule) => getRuleSelectors(r.selector).map(s => mapEquipmentSelector(s.toLowerCase())).filter(Boolean);
            for (const r of rules) {
                predicated++;
                if (evaluateSheetPredicate(r.predicate, facts) === 'pass') continue;
                // a buff on that selector is fine only when an unpredicated rule (or a passing one) explains it
                for (const sel of mapped(r)) {
                    const explained = unpredicated.some(u => mapped(u).includes(sel))
                        || rules.some(x => x !== r && evaluateSheetPredicate(x.predicate, facts) === 'pass' && mapped(x).includes(sel));
                    if (!explained && buffs.some(b => b.selector === sel && b.bonus === r.value)) wrong.push(`${g.name}:${sel}`);
                }
            }
        }
        expect(predicated).toBeGreaterThan(400);
        expect(wrong).toEqual([]);
    });

    it('situational AC / attack / damage item bonuses become optional modifiers, not buffs', () => {
        const found: Record<string, string> = {};
        const facts = buildSheetFacts(base());
        for (const g of getGear()) {
            for (const r of predicatedRules(g)) {
                if (evaluateSheetPredicate(r.predicate, facts) !== 'conditional') continue;
                for (const s of getRuleSelectors(r.selector)) {
                    const m = mapEquipmentSelector(s.toLowerCase());
                    if ((m === 'ac' || m === 'attack' || m === 'ranged-attack' || m === 'damage') && !found[m]
                        && !((g.rules || []) as Rule[]).some(u => u.key === 'FlatModifier' && u.predicate === undefined && getRuleSelectors(u.selector).some(x => mapEquipmentSelector(x.toLowerCase()) === m))) found[m] = g.id;
                }
            }
        }
        expect(found.ac).toBeTruthy();
        expect(found.attack).toBeTruthy();
        for (const [sel, id] of Object.entries(found)) {
            const g = getGear().find(x => x.id === id)!;
            const ch = processEquipmentBonuses(wear(g));
            expect(ch.buffs.filter(b => b.source === `equipment:${g.name}` && b.selector === sel), `${g.name} ${sel}`).toEqual([]);
            expect(getOptionalRollModifiers(wear(g), sel).some(m => m.source === g.name), `${g.name} ${sel} optional`).toBe(true);
        }
    });
});

describe('optionalRollStore attack/damage/AC consumption', () => {
    const mod = (id: string, bonus: number, selectors: string[]) =>
        ({ id, name: id, bonus, bonusType: 'circumstance', selectors, conditions: [], source: id });

    it('an armed attack modifier is added to the attack roll once, ranged also takes plain attack ones', () => {
        setArmedModifier(mod('a', 1, ['attack']), true);
        expect(applyArmedModifiers('ranged-attack', 5)).toMatchObject({ modifier: 6 });
        // Since L-K16-3a the result also lists the modifiers the roll used (`used`): none left after the first roll consumed it
        expect(applyArmedModifiers('ranged-attack', 5)).toEqual({ modifier: 5, labelSuffix: '', used: [] });
    });

    it('melee attacks do not consume ranged-only modifiers', () => {
        setArmedModifier(mod('r', 2, ['ranged-attack']), true);
        expect(applyArmedModifiers('attack', 5).modifier).toBe(5);
        expect(applyArmedModifiers('ranged-attack', 5).modifier).toBe(7);
    });

    it('damage modifiers are appended to the formula and consumed', () => {
        setArmedModifier(mod('d', 2, ['damage']), true);
        setArmedModifier(mod('p', -1, ['damage']), true);
        expect(applyArmedToFormula('damage', '1d8+3').formula).toBe('1d8+3+1');
        expect(applyArmedToFormula('damage', '1d8+3').formula).toBe('1d8+3');
    });

    it('AC modifiers are summed without being consumed; other selectors do not leak', () => {
        setArmedModifier(mod('c', 1, ['ac']), true);
        setArmedModifier(mod('w', 2, ['damage']), true);
        expect(sumArmedModifiers('ac')).toBe(1);
        expect(sumArmedModifiers('ac')).toBe(1);
        expect(applyArmedModifiers('attack', 0).modifier).toBe(0);
    });

    it('filterOptionalModifiers keeps only modifiers for the roll selectors', () => {
        const mods = [mod('a', 1, ['attack']), mod('d', 1, ['damage']), mod('s', 1, ['skill-athletics'])];
        expect(filterOptionalModifiers(mods, ['ranged-attack', 'damage']).map(m => m.id)).toEqual(['a', 'd']);
    });
});

describe('equipment selector mapping (audit 8.3)', () => {
    it('maps bare Lore slugs, skill checks and lore checks; defensive DCs have their own selector, other DCs stay unmapped', () => {
        expect(mapEquipmentSelector('mercantile')).toBe('skill-mercantile-lore');
        expect(mapEquipmentSelector('lore-mercantile')).toBe('skill-mercantile-lore');
        expect(mapEquipmentSelector('lore-skill-check')).toBe('lore-skill-check');
        expect(mapEquipmentSelector('skill-check')).toBe('skill-check');
        // Defensive DCs: own selector, never the save roll (the section is not shown any more, decision 2026-11-22)
        expect(mapEquipmentSelector('fortitude-dc')).toBe('fortitude-dc');
        expect(mapEquipmentSelector('inline-dc')).toBeNull();
    });

    it('Pactmasters Grace gives its +3 item bonus to Mercantile Lore', () => {
        const g = getGear().find(x => x.name === "Pactmaster's Grace");
        expect(g).toBeTruthy();
        const buffs = processEquipmentBonuses(wear(g!)).buffs.filter(b => b.source === `equipment:${g!.name}`);
        expect(buffs.some(b => b.selector === 'skill-mercantile-lore' && b.bonus === 3)).toBe(true);
    });
});
