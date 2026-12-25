import { describe, expect, it } from 'vitest';
import { getArmor, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import type { Character, EquippedItem } from '../types';
import { applySale, completePendingSale, cpToCoins, getDefaultSellMode, getItemUnitPriceGp, hasUnlistedMaterialPrice, isItemInUse, isSellable, quoteSale } from './sellItems';

const gear = (name: string) => {
    const g = getGear().find(x => x.name === name);
    if (!g) throw new Error(`gear ${name} not found`);
    return g;
};
const entry = (id: string, name: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id, instanceId: `i-${name}-${Math.random()}`, name, bulk: 0, ...extra });
const gearEntry = (name: string, extra: Partial<EquippedItem> = {}) => entry(gear(name).id, name, extra);

const makeCharacter = (equipment: EquippedItem[], extra: Partial<Character> = {}) => ({
    equipment,
    currency: { pp: 0, gp: 0, sp: 0, cp: 0 },
    armorClass: { acBonus: 0, itemBonus: 0, dexCap: 99 },
    ...extra,
}) as unknown as Character;

describe('cpToCoins', () => {
    it('converts to the highest denominations without losing copper', () => {
        expect(cpToCoins(1234)).toEqual({ pp: 1, gp: 2, sp: 3, cp: 4 });
        expect(cpToCoins(0)).toEqual({ pp: 0, gp: 0, sp: 0, cp: 0 });
        expect(cpToCoins(999)).toEqual({ pp: 0, gp: 9, sp: 9, cp: 9 });
    });
});

describe('unit prices', () => {
    it('uses the game Price of plain gear and weapons', () => {
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        expect(getItemUnitPriceGp(entry(longsword.id, 'Longsword'))).toBeCloseTo(longsword.priceGp);
        expect(getItemUnitPriceGp(gearEntry('Backpack'))).toBeCloseTo(gear('Backpack').priceGp);
    });

    it('adds fundamental and property runes and material to weapons', () => {
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const runed = entry(longsword.id, 'Longsword', {
            runes: { potencyRune: 1, strikingRune: 'striking' },
            customization: { material: 'silver' } as EquippedItem['customization'],
        });
        // +1 potency 35 gp, striking 65 gp, base price, silver price
        expect(getItemUnitPriceGp(runed)).toBeGreaterThan(longsword.priceGp + 100);
        expect(getItemUnitPriceGp(runed)).toBeCloseTo(longsword.priceGp + 35 + 65 + (getItemUnitPriceGp({ ...runed, runes: undefined }) - longsword.priceGp), 5);
    });

    it('adds the armor potency/resilient runes and the shield reinforcing rune', () => {
        const armor = getArmor().find(a => a.priceGp > 0)!;
        const withRunes = entry(armor.id, armor.name, { runes: { potencyRune: 1, resilientRune: 1 } as EquippedItem['runes'] });
        expect(getItemUnitPriceGp(withRunes)).toBeCloseTo(armor.priceGp + 160 + 340);
        const shield = getShields().find(s => s.priceGp > 0)!;
        const reinforced = entry(shield.id, shield.name, { runes: { reinforcingRune: 1 } as EquippedItem['runes'] });
        expect(getItemUnitPriceGp(reinforced)).toBeCloseTo(shield.priceGp + 75);
    });

    it('prices ammunition and lot consumables per single piece', () => {
        expect(getItemUnitPriceGp(gearEntry('Arrows'))).toBeCloseTo(gear('Arrows').priceGp / 10);
        expect(getItemUnitPriceGp(gearEntry('Chalk'))).toBeCloseTo(gear('Chalk').priceGp / 10);
    });

    it('uses the homebrew Price of custom items', () => {
        const custom = entry('custom-1', 'Homebrew', { custom: { priceGp: 12, category: 'equipment' } as EquippedItem['custom'] });
        expect(getItemUnitPriceGp(custom)).toBe(12);
        expect(getDefaultSellMode(custom)).toBe('half');
        expect(getDefaultSellMode({ ...custom, custom: { priceGp: 12, category: 'treasure' } as EquippedItem['custom'] })).toBe('full');
    });

    it('un materiale senza prezzo indicato (price 0 segnaposto) non vale 0 in silenzio: l\'oggetto lo dichiara, un materiale col prezzo o nessun materiale no', () => {
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const withMaterial = (material: string) => entry(longsword.id, 'Longsword', { customization: { material } as EquippedItem['customization'] });
        // il prezzo resta quello dell'arma base (il materiale non aggiunge nulla), ma l'oggetto segnala che è incompleto
        expect(getItemUnitPriceGp(withMaterial('sovereignSteel'))).toBeCloseTo(longsword.priceGp);
        expect(hasUnlistedMaterialPrice(withMaterial('sovereignSteel'))).toBe(true);
        expect(hasUnlistedMaterialPrice(withMaterial('peachwood'))).toBe(true);
        expect(hasUnlistedMaterialPrice(withMaterial('silver'))).toBe(false);
        expect(hasUnlistedMaterialPrice(withMaterial('none'))).toBe(false);
        expect(hasUnlistedMaterialPrice(entry(longsword.id, 'Longsword'))).toBe(false);
        expect(hasUnlistedMaterialPrice(gearEntry('Backpack'))).toBe(false);
    });

    it('has no value for unknown ids and free items', () => {
        expect(isSellable(entry('does-not-exist', 'Nothing'))).toBe(false);
    });
});

describe('quoteSale', () => {
    it('pays half the Price for ordinary items', () => {
        const backpack = gearEntry('Backpack');
        const character = makeCharacter([backpack]);
        const quote = quoteSale(character, [{ key: backpack.instanceId!, quantity: 1 }]);
        expect(quote.lines[0].mode).toBe('half');
        expect(quote.totalCp).toBe(Math.floor(gear('Backpack').priceGp * 100 / 2));
    });

    it('pays the full Price for gems and art objects', () => {
        const agate = gearEntry('Agate');
        expect(gear('Agate').category).toBe('treasure');
        const character = makeCharacter([agate]);
        const quote = quoteSale(character, [{ key: agate.instanceId!, quantity: 1 }]);
        expect(quote.lines[0].mode).toBe('full');
        expect(quote.totalCp).toBe(Math.round(gear('Agate').priceGp * 100));
    });

    it('honours an explicit full-price override (trade goods, raw materials)', () => {
        const backpack = gearEntry('Backpack');
        const character = makeCharacter([backpack]);
        const half = quoteSale(character, [{ key: backpack.instanceId!, quantity: 1 }]);
        const full = quoteSale(character, [{ key: backpack.instanceId!, quantity: 1, mode: 'full' }]);
        expect(full.totalCp).toBe(Math.floor(gear('Backpack').priceGp * 100));
        expect(full.totalCp).toBeGreaterThan(half.totalCp);
    });

    it('multiplies by the quantity, clamped to the stack', () => {
        const agate = gearEntry('Agate', { quantity: 3 });
        const character = makeCharacter([agate]);
        expect(quoteSale(character, [{ key: agate.instanceId!, quantity: 2 }]).totalCp).toBe(Math.round(gear('Agate').priceGp * 100) * 2);
        expect(quoteSale(character, [{ key: agate.instanceId!, quantity: 99 }]).lines[0].quantity).toBe(3);
        expect(quoteSale(character, [{ key: agate.instanceId!, quantity: 0 }]).lines).toHaveLength(0);
    });

    it('keeps fractions of a copper piece across the whole sale and rounds the total down', () => {
        // Arrows: 1 sp per 10 -> 1 cp each -> half is 0.5 cp
        const arrows = gearEntry('Arrows', { quantity: 10 });
        const character = makeCharacter([arrows]);
        expect(quoteSale(character, [{ key: arrows.instanceId!, quantity: 1 }]).totalCp).toBe(0);
        expect(quoteSale(character, [{ key: arrows.instanceId!, quantity: 1 }]).droppedMills).toBe(500);
        expect(quoteSale(character, [{ key: arrows.instanceId!, quantity: 10 }]).totalCp).toBe(5);
        expect(quoteSale(character, [{ key: arrows.instanceId!, quantity: 7 }]).droppedMills).toBe(500);
    });

    it('skips unknown, unsellable and repeated lines', () => {
        const backpack = gearEntry('Backpack');
        const ghost = entry('does-not-exist', 'Ghost');
        const character = makeCharacter([backpack, ghost]);
        const quote = quoteSale(character, [
            { key: ghost.instanceId!, quantity: 1 },
            { key: 'missing', quantity: 1 },
            { key: backpack.instanceId!, quantity: 1 },
            { key: backpack.instanceId!, quantity: 1 },
        ]);
        expect(quote.lines).toHaveLength(1);
    });
});

describe('applySale', () => {
    it('removes the sold quantity, keeps the rest and adds optimally converted coins to the purse', () => {
        const agate = gearEntry('Agate', { quantity: 4 });
        const other = gearEntry('Backpack');
        const character = makeCharacter([agate, other], { currency: { pp: 0, gp: 1, sp: 9, cp: 8 } });
        const result = applySale(character, [{ key: agate.instanceId!, quantity: 3 }]);
        const earnedCp = Math.round(gear('Agate').priceGp * 100) * 3;
        expect(result.equipment.find(e => e.id === agate.id)!.quantity).toBe(1);
        expect(result.equipment).toHaveLength(2);
        const total = (c: Character['currency']) => c.pp * 1000 + c.gp * 100 + c.sp * 10 + c.cp;
        expect(total(result.currency)).toBe(total(character.currency) + earnedCp);
        expect(character.equipment).toHaveLength(2); // input untouched
        expect(character.equipment[0].quantity).toBe(4);
    });

    it('removes the entry when the whole stack is sold', () => {
        const agate = gearEntry('Agate');
        const result = applySale(makeCharacter([agate]), [{ key: agate.instanceId!, quantity: 1 }]);
        expect(result.equipment).toHaveLength(0);
    });

    it('common fund: credits only the seller payout (clamped to the proceeds) while the items still leave', () => {
        const agate = gearEntry('Agate', { quantity: 4 });
        const character = makeCharacter([agate], { currency: { pp: 0, gp: 0, sp: 0, cp: 0 } });
        const total = quoteSale(character, [{ key: agate.instanceId!, quantity: 4 }]).totalCp;
        const purseCp = (c: Character['currency']) => c.pp * 1000 + c.gp * 100 + c.sp * 10 + c.cp;
        const complete = (sellerCp: number) => completePendingSale({ ...character, pendingSale: {
            saleId: 'sale-0001', code: 'TAVOLO01', fromUid: 'seller', fromName: 'Valeros', shares: [],
            lines: [{ key: agate.instanceId!, label: agate.name, quantity: 4 }], totalCp: total, sellerCp,
        } });
        const partial = complete(77);
        expect(partial.equipment).toHaveLength(0);
        expect(purseCp(partial.currency)).toBe(77);
        expect(partial.currency).toEqual(cpToCoins(77));
        const clamped = complete(total + 5000);
        expect(purseCp(clamped.currency)).toBe(total);
        expect(purseCp(complete(0).currency)).toBe(0);
    });

    it('returns the same character when nothing can be sold', () => {
        const character = makeCharacter([entry('does-not-exist', 'Ghost')]);
        expect(applySale(character, [])).toBe(character);
        expect(applySale(character, [{ key: 'nope', quantity: 1 }])).toBe(character);
    });

    it('unequips a worn armor and a carried shield that are sold', () => {
        const armorData = getArmor().find(a => a.priceGp > 0)!;
        const shieldData = getShields().find(s => s.priceGp > 0)!;
        const armor = entry(armorData.id, armorData.name);
        const shield = entry(shieldData.id, shieldData.name);
        const character = makeCharacter([armor, shield], {
            equippedArmor: armorData.id, equippedArmorInstanceId: armor.instanceId,
            equippedShield: shieldData.id, equippedShieldInstanceId: shield.instanceId,
            shieldState: { currentHp: 5, raised: false },
        });
        expect(isItemInUse(character, armor)).toBe(true);
        const result = applySale(character, [{ key: armor.instanceId!, quantity: 1 }, { key: shield.instanceId!, quantity: 1 }]);
        expect(result.equipment).toHaveLength(0);
        expect(result.equippedArmor).toBeUndefined();
        expect(result.equippedShield).toBeUndefined();
        expect(result.shieldState).toBeUndefined();
        expect(result.armorClass).toMatchObject({ acBonus: 0, dexCap: 99 });
    });

    it('keeps another copy of the same armor equipped when a different copy is sold', () => {
        const armorData = getArmor().find(a => a.priceGp > 0)!;
        const worn = entry(armorData.id, armorData.name);
        const spare = entry(armorData.id, armorData.name);
        const character = makeCharacter([worn, spare], { equippedArmor: armorData.id, equippedArmorInstanceId: worn.instanceId });
        const result = applySale(character, [{ key: spare.instanceId!, quantity: 1 }]);
        expect(result.equippedArmor).toBe(armorData.id);
        expect(result.equipment).toEqual([worn]);
    });

    it('sets free the items stowed in a sold container', () => {
        const backpack = gearEntry('Backpack', { isContainer: true });
        const rope = gearEntry('Chalk', { containerId: backpack.instanceId });
        const result = applySale(makeCharacter([backpack, rope]), [{ key: backpack.instanceId!, quantity: 1 }]);
        expect(result.equipment).toHaveLength(1);
        expect(result.equipment[0].containerId).toBeUndefined();
    });
});
