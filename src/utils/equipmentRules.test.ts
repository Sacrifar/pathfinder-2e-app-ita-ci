import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { AbilityName, Character, EquippedItem } from '../types';
import { classes } from '../data';
import { getArmor, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { applyApexItem, getApexExtraModifier, getBulkLimitAddends, getItemDexCap, getItemLanguageSlots } from './equipmentRules';
import { calculateSavingThrow, getACItemBonus } from './pf2e-math';
import { calculateConditionPenalties } from './conditionModifiers';
import { getAC } from './sheetStats';
import { getOptionalRollModifiers } from './situationalEffects';
import { mapEquipmentSelector } from './recalcModifiers';
import { toggleItemInvestment } from '../components/desktop/InvestToggleLogic';

const fighter = classes.find(c => c.name === 'Fighter')!;
const base = (extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), classId: fighter.id, level: 17, ...extra } as Character);

const gearNamed = (name: string) => {
    const g = getGear().find(x => x.name === name);
    if (!g) throw new Error(`gear not found: ${name}`);
    return g;
};
const worn = (name: string): EquippedItem => {
    const g = gearNamed(name);
    return { id: g.id, name: g.name, bulk: 0, worn: true, invested: true };
};
const scores = (over: Partial<Record<AbilityName, number>> = {}): Record<AbilityName, number> =>
    ({ str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10, ...over });
const noPenalties = calculateConditionPenalties([]);

describe('item bonuses: only the highest item bonus counts (8.1)', () => {
    const armor = getArmor().find(a => a.name === 'Leather Armor') ?? getArmor()[0];
    const withArmor = (runes: Record<string, number>, gear: EquippedItem[] = [], extra: Partial<Character> = {}) =>
        base({
            equippedArmor: armor.id,
            equipment: [{ id: armor.id, name: armor.name, bulk: 0, worn: true, runes } as EquippedItem, ...gear],
            ...extra,
        });
    const fort = (c: Character) => calculateSavingThrow(c, 'fortitude');

    it('resilient +1 and Heartstone +2 give +2 to Fortitude, not +3', () => {
        const plain = recalculateCharacter(withArmor({}));
        const resilient = recalculateCharacter(withArmor({ resilientRune: 1 }));
        const both = recalculateCharacter(withArmor({ resilientRune: 1 }, [worn('Heartstone')]));
        const heart = recalculateCharacter(withArmor({}, [worn('Heartstone')]));
        expect(fort(resilient)).toBe(fort(plain) + 1);
        expect(fort(heart)).toBe(fort(plain) + 2);
        expect(fort(both)).toBe(fort(plain) + 2);
    });

    it('a higher resilient rune beats a lower item buff', () => {
        const plain = recalculateCharacter(withArmor({}));
        const rune3 = recalculateCharacter(withArmor({ resilientRune: 3 }, [worn('Heartstone')]));
        expect(fort(rune3)).toBe(fort(plain) + 3);
    });

    it('armor potency vs item AC buffs: only the highest item bonus counts', () => {
        const ch = withArmor({ potencyRune: 1 });
        const potencyOnly = getAC(ch, noPenalties);
        const buff = (bonus: number, type: string) => ({ id: `ac-${type}-${bonus}`, name: 'x', type, selector: 'ac', bonus });
        const plus2 = { ...ch, buffs: [buff(2, 'item')] } as unknown as Character;
        const plus1 = { ...ch, buffs: [buff(1, 'item')] } as unknown as Character;
        const circ = { ...ch, buffs: [buff(1, 'circumstance'), buff(2, 'item')] } as unknown as Character;
        expect(getACItemBonus(ch)).toBe(1);
        expect(getAC(plus2, noPenalties)).toBe(potencyOnly + 1); // +2 item replaces +1 potency
        expect(getAC(plus1, noPenalties)).toBe(potencyOnly);     // equal item bonuses do not stack
        expect(getAC(circ, noPenalties)).toBe(potencyOnly + 2);  // circumstance stacks with item
    });
});

describe('apex items (8.2)', () => {
    it('raises the attribute to max(score + 2, 18)', () => {
        const ch = base({ equipment: [worn('Belt of Giant Strength')] });
        expect(applyApexItem(scores({ str: 10 }), ch).scores.str).toBe(18);
        expect(applyApexItem(scores({ str: 16 }), ch).scores.str).toBe(18);
        expect(applyApexItem(scores({ str: 18 }), ch).scores.str).toBe(20);
        expect(applyApexItem(scores({ str: 20 }), ch).scores.str).toBe(22);
    });

    it('only the first invested apex item counts (Treasure Vault), not the biggest gain', () => {
        const ch = base({ equipment: [worn('Belt of Giant Strength'), worn('Crown of Intellect')] });
        const r = applyApexItem(scores({ str: 16, int: 10 }), ch);
        // The belt came first: Str 16 -> 18 even if Int 10 -> 18 would gain more
        expect(r.scores.str).toBe(18);
        expect(r.scores.int).toBe(10);
        expect(r.apexItem?.ability).toBe('str');
        const rev = applyApexItem(scores({ str: 16, int: 10 }), base({ equipment: [worn('Crown of Intellect'), worn('Belt of Giant Strength')] }));
        expect(rev.scores.int).toBe(18);
        expect(rev.scores.str).toBe(16);
    });

    it('B500: vale l\'ordine di investitura (investedAt), non quello di acquisto; senza investedAt vale l\'array', () => {
        // Comprati Cintura poi Corona; investo prima la Corona, poi la Cintura → resta la Corona
        const belt = worn('Belt of Giant Strength');
        const crown = worn('Crown of Intellect');
        const ch = base({ equipment: [{ ...belt, investedAt: 2 }, { ...crown, investedAt: 1 }] });
        const r = applyApexItem(scores({ str: 16, int: 10 }), ch);
        expect(r.apexItem?.ability).toBe('int');
        expect(r.scores.str).toBe(16);
        // Dati vecchi (nessuno ha investedAt): primo dell'array; un oggetto con investedAt viene dopo quelli senza
        expect(applyApexItem(scores({ str: 16, int: 10 }), base({ equipment: [belt, crown] })).apexItem?.ability).toBe('str');
        expect(applyApexItem(scores({ str: 16, int: 10 }), base({ equipment: [{ ...crown, investedAt: 1 }, belt] })).apexItem?.ability).toBe('str');
    });

    it('B500: la spunta «Investito» assegna e toglie l\'ordine (toggleItemInvestment)', () => {
        const key = (i: EquippedItem) => i.instanceId ?? i.id;
        const belt = { ...worn('Belt of Giant Strength'), instanceId: 'b', invested: false };
        const crown = { ...worn('Crown of Intellect'), instanceId: 'c', invested: false };
        let ch = base({ equipment: [belt, crown] });
        for (const item of [crown, belt]) {
            const res = toggleItemInvestment(ch, key(item));
            if (res.status !== 'toggled') throw new Error('toggle failed');
            ch = res.character;
        }
        const byId = (id: string) => ch.equipment.find(e => e.instanceId === id)!;
        expect(byId('c').investedAt).toBe(1);
        expect(byId('b').investedAt).toBe(2);
        expect(ch.abilityScores.int).toBeGreaterThanOrEqual(18);
        // Tolgo la Corona: investedAt sparisce e vale la Cintura
        const off = toggleItemInvestment(ch, 'c');
        if (off.status !== 'toggled') throw new Error('toggle failed');
        expect(off.character.equipment.find(e => e.instanceId === 'c')!.investedAt).toBeUndefined();
        expect(applyApexItem(scores({ str: 16, int: 10 }), off.character).apexItem?.ability).toBe('str');
    });

    it('an uninvested apex item does nothing', () => {
        const ch = base({ equipment: [{ ...worn('Belt of Giant Strength'), invested: false }] });
        const r = applyApexItem(scores({ str: 12 }), ch);
        expect(r.scores.str).toBe(12);
        expect(r.apexItem).toBeUndefined();
    });

    it('recalculateCharacter applies the apex item to the sheet', () => {
        const withBelt = recalculateCharacter(base({ equipment: [worn('Belt of Giant Strength')] }));
        const without = recalculateCharacter(base({ equipment: [{ ...worn('Belt of Giant Strength'), invested: false }] }));
        expect(withBelt.abilityScores.str).toBe(Math.max(without.abilityScores.str + 2, 18));
        expect(withBelt.abilityScores.str).toBeGreaterThanOrEqual(18);
    });
});

// L-K16-4 / 4c / 4d: the six «Heroic» artifacts (Pathfinder #212). Their full text (system.description.gm, removed by
// pf2e-json-slim: read the raw JSON) says: «choose one attribute modifier [...] when you invest the artifact, you
// either increase that attribute modifier by 2 or increase it to +5, whichever would give you a higher value».
// That is the standard apex (+1 or to +4, `system.apex.attribute`) plus the item's own
// `ActiveEffectLike add system.abilities.{item|system.apex.attribute}.mod +1`: score = max(score + 4, 20).
describe('Heroic apex artifacts: +2 or to +5 (L-K16-4c)', () => {
    const weaponNamed = (name: string) => {
        const w = getWeapons().find(x => x.name === name);
        if (!w) throw new Error(`weapon not found: ${name}`);
        return w;
    };
    const armorNamed = (name: string) => {
        const a = getArmor().find(x => x.name === name);
        if (!a) throw new Error(`armor not found: ${name}`);
        return a;
    };
    const wornWeapon = (name: string, over: Partial<EquippedItem> = {}): EquippedItem => {
        const w = weaponNamed(name);
        return { id: w.id, name: w.name, bulk: 0, wielded: { hands: w.hands as 1 | 2 }, invested: true, ...over } as EquippedItem;
    };
    const wornArmor = (name: string, over: Partial<EquippedItem> = {}): EquippedItem => {
        const a = armorNamed(name);
        return { id: a.id, name: a.name, bulk: 0, worn: true, invested: true, ...over } as EquippedItem;
    };

    it('the Heroic form is read from the item rule, not from a name list', () => {
        const extra = (rules?: Array<Record<string, unknown>>) => getApexExtraModifier(rules);
        expect(extra(weaponNamed('Soulcutter (Heroic)').rules)).toBe(1);
        expect(extra(armorNamed("Slithermaw's Bane (Heroic)").rules)).toBe(1);
        expect(extra(gearNamed('Anima Robe (Heroic)').rules)).toBe(1);
        expect(extra(gearNamed('Belt of Giant Strength').rules)).toBe(0);
        expect(extra(undefined)).toBe(0);
    });

    it('Soulcutter (Heroic) invested: Str +4 (18) goes to +6 (22)', () => {
        const r = applyApexItem(scores({ str: 18 }), base({ equipment: [wornWeapon('Soulcutter (Heroic)')] }));
        expect(r.scores.str).toBe(22);
        expect(r.apexItem?.ability).toBe('str');
    });

    it('Soulcutter (Heroic): Str +2 (14) and Str +0 (10) go to +5 (20)', () => {
        const ch = base({ equipment: [wornWeapon('Soulcutter (Heroic)')] });
        expect(applyApexItem(scores({ str: 14 }), ch).scores.str).toBe(20);
        expect(applyApexItem(scores({ str: 10 }), ch).scores.str).toBe(20);
        expect(applyApexItem(scores({ str: 16 }), ch).scores.str).toBe(20); // +3 -> +5
        expect(applyApexItem(scores({ str: 20 }), ch).scores.str).toBe(24); // +5 -> +7
    });

    it('Soulcutter (Heroic) not invested: scores unchanged', () => {
        const ch = base({ equipment: [wornWeapon('Soulcutter (Heroic)', { invested: false })] });
        const r = applyApexItem(scores({ str: 14 }), ch);
        expect(r.scores.str).toBe(14);
        expect(r.apexItem).toBeUndefined();
    });

    it('each of the six Heroic items raises its own attribute to +5', () => {
        const cases: Array<[EquippedItem, AbilityName]> = [
            [wornWeapon('Fiendbreaker (Heroic)'), 'wis'],
            [wornWeapon('Wintershot (Heroic)'), 'dex'],
            [wornWeapon('Soulcutter (Heroic)'), 'str'],
            [wornArmor("Slithermaw's Bane (Heroic)"), 'con'],
            [worn('Anima Robe (Heroic)'), 'cha'],
            [worn('Guiding Star Orb (Heroic)'), 'int'],
        ];
        for (const [item, ability] of cases) {
            const r = applyApexItem(scores(), base({ equipment: [item] }));
            expect(r.scores[ability], ability).toBe(20);
            expect(r.apexItem?.ability).toBe(ability);
        }
    });

    it('two apex items: only the first invested counts (Belt first, then Heroic)', () => {
        const ch = base({ equipment: [worn('Belt of Giant Strength'), wornWeapon('Soulcutter (Heroic)')] });
        expect(applyApexItem(scores({ str: 18 }), ch).scores.str).toBe(20); // Belt only
        const rev = base({ equipment: [wornWeapon('Soulcutter (Heroic)'), worn('Belt of Giant Strength')] });
        expect(applyApexItem(scores({ str: 18 }), rev).scores.str).toBe(22); // Heroic first
    });

    it('two apex items on different attributes: one raise only, the first invested', () => {
        const ch = base({ equipment: [wornWeapon('Soulcutter (Heroic)'), worn('Crown of Intellect')] });
        const r = applyApexItem(scores({ str: 18, int: 10 }), ch);
        expect(r.scores.str).toBe(22);
        expect(r.scores.int).toBe(10);
    });

    it('recalculateCharacter applies it once (apex + the item rule, not a third time)', () => {
        const without = recalculateCharacter(base({ equipment: [wornWeapon('Soulcutter (Heroic)', { invested: false })] }));
        const withItem = recalculateCharacter(base({ equipment: [wornWeapon('Soulcutter (Heroic)')] }));
        expect(withItem.abilityScores.str).toBe(Math.max(without.abilityScores.str + 4, 20));
        const armorOff = recalculateCharacter(base({ equipment: [wornArmor("Slithermaw's Bane (Heroic)", { invested: false })] }));
        const armorOn = recalculateCharacter(base({ equipment: [wornArmor("Slithermaw's Bane (Heroic)")] }));
        expect(armorOn.abilityScores.con).toBe(Math.max(armorOff.abilityScores.con + 4, 20));
    });

    it('4d: the chosen attribute (apexChoice) replaces the default one: Fiendbreaker with Cha raises Cha, not Wis', () => {
        const ch = base({ equipment: [wornWeapon('Fiendbreaker (Heroic)', { apexChoice: 'cha' })] });
        const r = applyApexItem(scores(), ch);
        expect(r.scores.cha).toBe(20);
        expect(r.scores.wis).toBe(10);
        expect(r.apexItem?.ability).toBe('cha');
        // no choice -> the item's own attribute
        const dflt = applyApexItem(scores(), base({ equipment: [wornWeapon('Fiendbreaker (Heroic)')] }));
        expect(dflt.scores.wis).toBe(20);
        expect(dflt.scores.cha).toBe(10);
    });

    it('4d: through recalculateCharacter the choice raises the chosen attribute', () => {
        const off = recalculateCharacter(base({ equipment: [wornWeapon('Fiendbreaker (Heroic)', { invested: false, apexChoice: 'cha' })] }));
        const on = recalculateCharacter(base({ equipment: [wornWeapon('Fiendbreaker (Heroic)', { apexChoice: 'cha' })] }));
        expect(on.abilityScores.cha).toBe(Math.max(off.abilityScores.cha + 4, 20));
        expect(on.abilityScores.wis).toBe(off.abilityScores.wis);
    });
});

describe('item roll selectors (8.3)', () => {
    it('Crown of Intellect is an optional roll modifier on skill checks (Recall Knowledge only)', () => {
        const ch = recalculateCharacter(base({ equipment: [worn('Crown of Intellect')] }));
        const mods = getOptionalRollModifiers(ch, 'skill-arcana');
        const crown = mods.find(m => m.name === 'Crown of Intellect');
        expect(crown?.bonus).toBe(3);
        expect(crown?.conditions).toContain('action:recall-knowledge');
        // not always-on: no flat buff was created for it
        expect((ch.buffs || []).some(b => b.selector === 'skill-check')).toBe(false);
    });

    it('is absent when the crown is not invested', () => {
        const ch = recalculateCharacter(base({ equipment: [{ ...worn('Crown of Intellect'), invested: false, worn: false }] }));
        expect(getOptionalRollModifiers(ch, 'skill-arcana').some(m => m.name === 'Crown of Intellect')).toBe(false);
    });
});

describe('spell attack / spell DC selectors (8.3)', () => {
    it('maps spell-attack(-roll) and spell-dc', () => {
        expect(mapEquipmentSelector('spell-attack')).toBe('spell-attack');
        expect(mapEquipmentSelector('spell-attack-roll')).toBe('spell-attack');
        expect(mapEquipmentSelector('spell-dc')).toBe('spell-dc');
    });

    it('Deck of Destiny is an optional roll modifier on spell attacks (divination), not an always-on buff', () => {
        const ch = recalculateCharacter(base({ equipment: [worn('The Deck of Destiny')] }));
        const mod = getOptionalRollModifiers(ch, 'spell-attack').find(m => m.name.includes('Deck of Destiny'));
        expect(mod?.bonus).toBe(4);
        expect((ch.buffs || []).some(b => b.selector === 'spell-attack' || b.selector === 'spell-dc')).toBe(false);
    });
});

describe('item rule elements (8.5)', () => {
    it('Bands of Force cap Dex', () => {
        expect(getItemDexCap(base({ equipment: [worn('Bands of Force')] }))).toBe(5);
        expect(getItemDexCap(base())).toBeUndefined();
        expect(getItemDexCap(base({ equipment: [{ ...worn('Bands of Force'), invested: false, worn: false }] }))).toBeUndefined();
    });

    it('Choker of Elocution adds language slots', () => {
        expect(getItemLanguageSlots(base({ equipment: [worn('Choker of Elocution')] }))).toBe(1);
        expect(getItemLanguageSlots(base({ equipment: [worn('Choker of Elocution (Greater)')] }))).toBe(3);
        expect(getItemLanguageSlots(base())).toBe(0);
        const slots = (c: Character) => (c.unassignedLanguageSlots ?? 0) + (c.languages?.length ?? 0);
        const none = recalculateCharacter(base());
        const choker = recalculateCharacter(base({ equipment: [worn('Choker of Elocution')] }));
        expect(slots(choker)).toBe(slots(none) + 1);
    });

    it('Lifting Belt adds one to the encumbered and maximum Bulk limits', () => {
        expect(getBulkLimitAddends(base({ equipment: [worn('Lifting Belt')] }))).toEqual({ encumberedAfter: 1, max: 1 });
        expect(getBulkLimitAddends(base())).toEqual({ encumberedAfter: 0, max: 0 });
    });

    it('a raised reinforced shield is not broken in getAC (uses the overridden max HP)', () => {
        const shield = getShields().find(s => s.name === 'Steel Shield') ?? getShields()[0];
        const entry = { id: shield.id, name: shield.name, bulk: 1, worn: true, customization: { maxHPOverride: 100 } } as unknown as EquippedItem;
        const mk = (hp: number, raised = true) =>
            base({ equippedShield: shield.id, equipment: [entry], shieldState: { raised, currentHp: hp } } as Partial<Character>);
        const lowered = getAC(mk(60, false), noPenalties);
        // 60 > 50 (half of the overridden 100): intact, the bonus applies
        expect(getAC(mk(60), noPenalties)).toBe(lowered + (shield.acBonus || 2));
        // 40 <= 50: broken against the overridden max HP (against the base max HP it would look intact)
        expect(getAC(mk(40), noPenalties)).toBe(lowered);
    });
});

describe('equipped armor / shield rules (8.6)', () => {
    const armorNamed = (n: string) => getArmor().find(a => a.name === n)!;
    const shieldNamed = (n: string) => getShields().find(s => s.name === n)!;
    const res = (c: Character, type: string) => (c.resistances || []).find(r => r.type.toLowerCase() === type);

    it("Hero's Plate gives mental resistance 5 only while worn", () => {
        const plate = armorNamed("Hero's Plate");
        const on = recalculateCharacter(base({ equippedArmor: plate.id, equipment: [{ id: plate.id, name: plate.name, bulk: 4, worn: true }] }));
        expect(res(on, 'mental')?.value).toBe(5);
        const off = recalculateCharacter(base({ equippedArmor: '', equipment: [{ id: plate.id, name: plate.name, bulk: 4 }] }));
        expect(res(off, 'mental')).toBeUndefined();
    });

    it('Broadleaf Shield gives resistance 3 (6 raised) once a type is picked', () => {
        const sh = shieldNamed('Broadleaf Shield');
        const mk = (ruleChoices: Record<string, string> | undefined, raised: boolean) =>
            recalculateCharacter(base({
                equippedShield: sh.id,
                equipment: [{ id: sh.id, name: sh.name, bulk: 1, worn: true, ruleChoices } as EquippedItem],
                shieldState: { raised, currentHp: sh.maxHp },
            } as Partial<Character>));
        const fromShield = (c: Character) => (c.resistances || []).filter(r => r.origin === 'derived' && /broadleaf/i.test(JSON.stringify(r.source)));
        expect(fromShield(mk(undefined, false))).toHaveLength(0);
        expect(res(mk({ broadleafShieldResistance: 'fire' }, false), 'fire')?.value).toBe(3);
        expect(res(mk({ broadleafShieldResistance: 'fire' }, true), 'fire')?.value).toBe(6);
        expect(res(mk({ broadleafShieldResistance: 'cold' }, false), 'fire')).toBeUndefined();
    });
});
