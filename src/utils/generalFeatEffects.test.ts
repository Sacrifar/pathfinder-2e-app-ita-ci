import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character, CharacterFeat, EquippedItem } from '../types';
import { classes } from '../data';
import { getFeats, getGear, getHeritages } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { getBulkLimitAddends } from './equipmentRules';
import { getRecoveryCheckDC } from './generalFeatEffects';
import { applyLongRestHP } from './longRest';
import { applyLongRestToConditions } from './conditionModifiers';

const fighter = classes.find(c => c.name === 'Fighter')!;
const feat = (name: string, level = 1, bySlug = false): CharacterFeat => {
    const f = getFeats().find(x => x.name === name)!;
    return { featId: bySlug ? f.id : (f.rawId || f.id), level, source: 'general' };
};
const build = (extra: Partial<Character>): Character =>
    recalculateCharacter({ ...createEmptyCharacter(), classId: fighter.id, level: 11, ...extra } as Character);

describe('general feat stats', () => {
    it('defaults: dying 4, investiture 10, recovery DC 10 + dying', () => {
        const ch = build({});
        expect(ch.generalStats).toMatchObject({ dyingMax: 4, investitureMax: 10, restHealingMultiplier: 1, negativeHealing: false });
        expect(getRecoveryCheckDC(ch, 2)).toBe(12);
    });

    it('Diehard raises the dying limit to 5 (Foundry id and slug)', () => {
        expect(build({ feats: [feat('Diehard')] }).generalStats?.dyingMax).toBe(5);
        expect(build({ feats: [feat('Diehard', 1, true)] }).generalStats?.dyingMax).toBe(5);
    });

    it('feats above the character level are ignored', () => {
        expect(build({ level: 1, feats: [feat('Incredible Investiture', 11)] }).generalStats?.investitureMax).toBe(10);
    });

    it('Toughness lowers the recovery check DC by 1', () => {
        const ch = build({ feats: [feat('Toughness')] });
        expect(getRecoveryCheckDC(ch, 2)).toBe(11);
    });

    it('Fast Recovery doubles resting healing and drained -2 on a night rest', () => {
        const ch = build({ feats: [feat('Fast Recovery')] });
        expect(ch.generalStats?.restHealingMultiplier).toBe(2);
        expect(applyLongRestHP(0, 100, 10, 1, 2)).toBe(2);
        expect(applyLongRestToConditions([{ id: 'drained', value: 2 }], 2)).toEqual([]);
        expect(applyLongRestToConditions([{ id: 'drained', value: 2 }])).toEqual([{ id: 'drained', value: 1 }]);
    });

    it('Incredible Investiture 12; Thaumaturge Investiture is 12 at Charisma +0 (formula resolves)', () => {
        expect(build({ feats: [feat('Incredible Investiture', 11)] }).generalStats?.investitureMax).toBe(12);
        expect(build({ feats: [feat("Thaumaturge's Investiture", 10)] }).generalStats?.investitureMax).toBe(12);
    });

    it('Hefty Hauler adds +2 to both Bulk limits and keeps the Lifting Belt', () => {
        const belt = getGear().find(g => g.name === 'Lifting Belt')!;
        const beltItem: EquippedItem = { id: belt.id, name: belt.name, bulk: 0, worn: true, invested: true };
        const ch = build({ feats: [feat('Hefty Hauler')], equipment: [beltItem] });
        expect(getBulkLimitAddends(ch)).toEqual({ encumberedAfter: 3, max: 3 });
        expect(getBulkLimitAddends(build({ feats: [feat('Hefty Hauler', 5)], level: 1 }))).toEqual({ encumberedAfter: 0, max: 0 });
    });

    it('Revenant background sets negativeHealing', () => {
        const bg = getBackgroundId('Revenant');
        expect(build({ backgroundId: bg }).generalStats?.negativeHealing).toBe(true);
        expect(build({}).generalStats?.negativeHealing).toBe(false);
    });
});

import { getBackgrounds } from '../data/pf2e-loader';
function getBackgroundId(name: string): string { return getBackgrounds().find(b => b.name === name)!.id; }

describe('recovery check DC (downgrade / subtract over base 10)', () => {
    const dc = (extra: Partial<Character>) => getRecoveryCheckDC(build(extra), 2);
    it('baseline 12 at dying 2; Toughness subtracts 1', () => {
        expect(dc({})).toBe(12);
        expect(dc({ feats: [feat('Toughness')] })).toBe(11);
    });
    it("Mountain's Stoutness downgrades to 9 + dying, 6 + dying with Toughness (before: unchanged 12 / 11)", () => {
        expect(dc({ feats: [feat("Mountain's Stoutness", 9)] })).toBe(11);
        expect(dc({ feats: [feat("Mountain's Stoutness", 9), feat('Toughness')] })).toBe(8);
    });
    it('Defy Death downgrades to 9 + dying, 8 + dying with Toughness', () => {
        expect(dc({ feats: [feat('Defy Death', 5)] })).toBe(11);
        expect(dc({ feats: [feat('Defy Death', 5), feat('Toughness')] })).toBe(10);
    });
    it('subtract applies before downgrade: Defy Death + Toughness at dying 1 is 9, never raised', () => {
        expect(getRecoveryCheckDC(build({ feats: [feat('Defy Death', 5), feat('Toughness')] }), 1)).toBe(9);
    });
    it("Nine Lives (Catfolk): the dying value isn't added, at any dying value (the rule subtracts the dying badge)", () => {
        const h = getHeritages().find(x => x.name === 'Nine Lives Catfolk')!;
        const ch = build({ heritageId: h.id });
        for (const d of [1, 2, 3, 4]) expect(getRecoveryCheckDC(ch, d)).toBe(10);
        // stacks with Toughness (-1) and does not change a character without the heritage
        expect(getRecoveryCheckDC(build({ heritageId: h.id, feats: [feat('Toughness')] }), 3)).toBe(9);
        expect(getRecoveryCheckDC(build({}), 3)).toBe(13);
    });
    it('Nine Lives subtracts the dying value BEFORE the Defy Death downgrade (Foundry order): Catfolk + Adopted Ancestry (Orc) + Defy Death at dying 2 is 10, not 9', () => {
        const h = getHeritages().find(x => x.name === 'Nine Lives Catfolk')!;
        const adopted = { ...feat('Adopted Ancestry'), choices: ['orc'] };
        const ch = build({ heritageId: h.id, feats: [adopted, feat('Defy Death', 5)] });
        for (const d of [1, 2, 3, 4]) expect(getRecoveryCheckDC(ch, d)).toBe(10);
        // with Toughness (8 + dying cap) the downgrade does bite at dying 1: (10 - 1 - 1) = 8 -> min(8, 8) = 8, + 1
        expect(getRecoveryCheckDC(build({ heritageId: h.id, feats: [adopted, feat('Defy Death', 5), feat('Toughness')] }), 1)).toBe(9);
        // without Nine Lives Defy Death still reads 9 + dying
        expect(getRecoveryCheckDC(build({ feats: [adopted, feat('Defy Death', 5)] }), 2)).toBe(11);
    });
});
