/**
 * Regole `*-dc` (CD difensive) dopo la rimozione della sezione dalla scheda (utente 2026-11-22: le CD le vede il GM):
 * restano l'errata dei Golden Greaves e i filtri che tengono le voci `*-dc` fuori dal pannello situazionale.
 */
import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types';
import { classes } from '../data';
import { fixKnownRuleTypos } from '../data/errataSystem';
import { getGear } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { DEFENSE_DC_SELECTORS } from './recalcModifiers';
import { collectSituationalEffects, groupsForPanel, isDefenseDCOnlyEffect, listOptionalRollModifiers } from './situationalEffects';

const fighter = classes.find(c => c.name === 'Fighter')!;
const base = (extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: fighter.id, level: 10, ...extra } as Character);
const gear = (name: string): EquippedItem => {
    const g = getGear().find(x => x.name === name);
    if (!g) throw new Error(`gear not found: ${name}`);
    return { id: g.id, name: g.name, bulk: 0, worn: true, invested: true };
};
const panelGroups = (c: Character) => groupsForPanel(collectSituationalEffects(recalculateCharacter(c)).groups);
const usesDC = (selectors: string[] | undefined) => (selectors ?? []).some(s => DEFENSE_DC_SELECTORS.includes(s));

describe('errata Golden Greaves', () => {
    it('toglie l\'interruttore sempre attivo e tiene solo i predicati movimento forzato / prono', () => {
        const rules = [
            { key: 'RollOption', option: 'golden-greaves', toggleable: true },
            { key: 'FlatModifier', selector: 'fortitude-dc', value: 1, predicate: [{ or: ['golden-greaves', 'action:shove', 'forced-movement'] }] },
            { key: 'FlatModifier', selector: 'reflex-dc', value: 1, predicate: [{ or: ['golden-greaves', 'inflicts:prone'] }] },
        ];
        const fixed = fixKnownRuleTypos(rules)!;
        expect(fixed).toHaveLength(2);
        expect(JSON.stringify(fixed)).not.toContain('golden-greaves');
        expect(JSON.stringify(fixed[0].predicate)).toContain('forced-movement');
        expect(fixed[1].predicate).toEqual(['inflicts:prone']);
    });

    it('con i Golden Greaves indossati nessun interruttore «golden-greaves» e nessuna spunta *-dc nel pannello', () => {
        const c = base({ equipment: [gear('Golden Greaves')] });
        const full = recalculateCharacter(c);
        expect(panelGroups(c).some(g => g.toggle.includes('golden-greaves'))).toBe(false);
        expect(listOptionalRollModifiers(full).some(m => usesDC(m.selectors))).toBe(false);
    });
});

describe('pannello situazionale: niente righe inerti *-dc', () => {
    it('Root Boots indossati e investiti: nessun interruttore «Grip Ground» né riga *-dc', () => {
        const c = base({ equipment: [gear('Root Boots')] });
        const groups = panelGroups(c);
        expect(groups.some(g => /grip/i.test(g.toggle))).toBe(false);
        expect(groups.flatMap(g => g.effects).some(e => usesDC(e.selectors))).toBe(false);
        expect(groups.flatMap(g => g.effects).some(e => /grip ground/i.test(e.source.name))).toBe(false);
    });

    it('un gruppo con sole regole *-dc sparisce, uno con altre regole resta (senza le righe *-dc)', () => {
        const dcOnly = { id: 'a', kind: 'modifier', source: { kind: 'equipment', name: 'X' }, selectors: ['fortitude-dc'], needsRoll: false } as never;
        const other = { id: 'b', kind: 'modifier', source: { kind: 'equipment', name: 'X' }, selectors: ['fortitude'], needsRoll: false } as never;
        expect(isDefenseDCOnlyEffect(dcOnly)).toBe(true);
        expect(isDefenseDCOnlyEffect(other)).toBe(false);
        const out = groupsForPanel([
            { toggle: 'only', on: true, linked: false, effects: [dcOnly] },
            { toggle: 'mixed', on: true, linked: false, effects: [dcOnly, other] },
        ]);
        expect(out.map(g => g.toggle)).toEqual(['mixed']);
        expect(out[0].effects).toHaveLength(1);
    });
});
