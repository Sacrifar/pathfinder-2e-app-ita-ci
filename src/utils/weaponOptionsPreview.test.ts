import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, EquippedItem } from '../types/character';
import { getWeapons } from '../data/pf2e-loader';
import { calculateDamageBreakdown, formatDamageInline } from './damageBreakdown';
import { deriveRuleExtraDamage } from './strikeData';

const char = (): Character => ({ ...createEmptyCharacter(), level: 12, abilityScores: { str: 14, dex: 14, con: 10, int: 10, wis: 10, cha: 10 } });
const weapon = (name: string) => getWeapons().find(w => w.name === name)!;
const damageText = (c: Character, w: ReturnType<typeof weapon>, item: EquippedItem) => formatDamageInline(calculateDamageBreakdown(c, w, false, item, []), []);

describe('anteprima delle Opzioni arma: il danno della regola dell\'arma (QA giro F, riga 1)', () => {
    it("Hyldarf's Fang: il danno derivato dalle regole è 2d6 fuoco, una sola voce", () => {
        const w = weapon("Hyldarf's Fang");
        expect(deriveRuleExtraDamage(w.rules as Array<Record<string, unknown>>)).toEqual([{ id: 'rule-0', amount: '2d6', damageType: 'fire' }]);
    });

    it('Godsbreath Bow: 1d6 contundente (la regola dell\'oggetto, non 2d6)', () => {
        const w = weapon('Godsbreath Bow');
        expect(deriveRuleExtraDamage(w.rules as Array<Record<string, unknown>>)).toEqual([{ id: 'rule-0', amount: '1d6', damageType: 'bludgeoning' }]);
    });

    it('un\'arma senza regole di danno non ha voci', () => {
        expect(deriveRuleExtraDamage(weapon('Longsword').rules as Array<Record<string, unknown>>)).toBeUndefined();
        expect(deriveRuleExtraDamage(undefined)).toBeUndefined();
    });

    it("la bozza delle opzioni (customization) senza il campo della regola NON ha il +2d6; con il campo derivato sì, e una volta sola (niente raddoppio)", () => {
        const c = char();
        const w = weapon("Hyldarf's Fang");
        const draft = { id: w.id, name: w.name, bulk: 1, customization: {} } as unknown as EquippedItem;
        const without = damageText(c, w, draft);
        const withRule = damageText(c, w, { ...draft, ruleExtraDamage: deriveRuleExtraDamage(w.rules as Array<Record<string, unknown>>) });
        expect(without).not.toMatch(/2d6/);
        expect(withRule).toMatch(/2d6/);
        expect(withRule.match(/2d6/g)).toHaveLength(1);
        // stessa derivazione ripetuta (riapro e salvo piu' volte): stesso testo
        const again = damageText(c, w, { ...draft, ruleExtraDamage: deriveRuleExtraDamage(w.rules as Array<Record<string, unknown>>) });
        expect(again).toBe(withRule);
    });
});
