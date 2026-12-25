/**
 * Lotto K2 (D2): i FlatModifier dei talenti nel ricalcolo passano da `getActiveRules` come le altre fonti: al valore arrivano le `selections` del talento,
 * al predicato le `entryChoiceOptions` della sua voce. (Con `feat.rules` letto direttamente il valore da scelta restava non risolto e il predicato non vedeva la scelta.)
 * Le regole attive si passano a mano (secondo argomento di processFeatFlatModifiers): niente vi.mock, la suite gira con isolate: false.
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import type { ActiveRule } from './activeRules';
import { processFeatFlatModifiers } from './recalcModifiers';

describe('D2: talenti e getActiveRules', () => {
    const feat = () => getFeats().find(f => f.name === 'Chemical Trail')!;
    const build = (rule: Record<string, unknown>, extra: Partial<ActiveRule> = {}) => {
        const source = { kind: 'feat' as const, id: feat().id, name: feat().name, slug: 'chemical-trail', level: 1 };
        const active: ActiveRule[] = [{ rule: { key: 'FlatModifier', selector: 'survival', type: 'circumstance', ...rule }, source, selections: {}, ...extra }];
        return processFeatFlatModifiers({ ...createEmptyCharacter(), level: 5 } as Character, active).buffs.filter(b => b.id.startsWith(`feat:${feat().id}:`));
    };

    it('il valore da scelta usa le selections del talento; senza scelta nessun bonus (mai il testo grezzo)', () => {
        const value = '{item|flags.system.rulesSelections.crystalHealing}';
        expect(build({ value }, { selections: { crystalHealing: '2' } }).map(b => b.bonus)).toEqual([2]);
        expect(build({ value })).toEqual([]);
    });

    it('il predicato vede le scelte della voce (entryChoiceOptions)', () => {
        const rule = { value: 1, predicate: ['pick-option:claw'] };
        expect(build(rule, { entryChoiceOptions: { 'pick-option': 'claw' } }).map(b => b.bonus)).toEqual([1]);
        expect(build(rule, { entryChoiceOptions: { 'pick-option': 'jaws' } })).toEqual([]);
        expect(build(rule)).toEqual([]);
    });

    it('una regola derivata da un\'aura non è letta dal ramo dei talenti (la legge il ramo delle aure)', () => {
        const buffs = build({ value: 1 }, { fromAura: 'Some Aura Effect' });
        expect(buffs.length).toBe(1);
        expect(buffs.every(b => b.id.endsWith(':aura'))).toBe(true);
    });
});
