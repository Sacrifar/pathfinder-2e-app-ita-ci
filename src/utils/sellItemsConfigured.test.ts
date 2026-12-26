import { describe, expect, it } from 'vitest';
import { getArmor, getGear, getShields, getWeapons } from '../data/pf2e-loader';
import { ARMOR_PROPERTY_RUNES } from '../data/armorRunes';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import type { Character, EquippedItem } from '../types';
import { applySale, cpToCoins, getItemUnitPriceGp, isItemInUse, quoteSale, splitProceeds } from './sellItems';
import { addDefenseItemToCharacter, buyGearForCharacter, buyWeaponForCharacter } from './sheetCharacterActions';

const entry = (id: string, name: string, extra: Partial<EquippedItem> = {}): EquippedItem => ({ id, instanceId: `i-${name}-${Math.random()}`, name, bulk: 0, ...extra });

const makeCharacter = (equipment: EquippedItem[], extra: Partial<Character> = {}) => ({
    equipment,
    currency: { pp: 0, gp: 0, sp: 0, cp: 0 },
    armorClass: { acBonus: 0, itemBonus: 0, dexCap: 99 },
    ...extra,
}) as unknown as Character;

const purseCp = (c: Character['currency']) => c.pp * 1000 + c.gp * 100 + c.sp * 10 + c.cp;

describe('compra e rivendi sul listino completo', () => {
    function verifica(nome: string, prezzo: number, compra: (pg: Character) => Character | null) {
        const rame = Math.round(prezzo * 100);
        const pg = compra(makeCharacter([], { currency: cpToCoins(rame) }))!;
        expect(purseCp(pg.currency), nome).toBe(0);
        const key = pg.equipment[0].instanceId!;
        for (const mode of ['half', 'full'] as const) {
            const venduto = applySale(pg, [{ key, quantity: 1, mode }]);
            expect.soft(purseCp(venduto.currency), nome + ' ' + mode).toBe(mode === 'half' ? Math.floor(rame / 2) : rame);
            expect.soft(venduto.equipment, nome).toHaveLength(rame ? 0 : 1);
        }
    }

    it(`armi (${getWeapons().length}) e voci con rune acquistabili da Equipaggiamento`, () => {
        for (const w of getWeapons()) verifica(w.name, w.priceGp, pg => buyWeaponForCharacter(pg, w));
        for (const g of getGear().filter(g => g.baseRunes)) verifica(g.name, g.priceGp, pg => buyGearForCharacter(pg, g));
    });

    it(`armature (${getArmor().length}) e scudi (${getShields().length})`, () => {
        for (const d of [...getArmor(), ...getShields()]) verifica(d.name, d.priceGp, pg => addDefenseItemToCharacter(pg, d, true));
    });

    it('Fasciature dei Colpi Possenti, combinazioni di GM Core p. 290 e runa di proprietà aggiunta', () => {
        const wraps = getGear().find(g => g.name === 'Handwraps of Mighty Blows')!;
        const item = buyGearForCharacter(makeCharacter([], { currency: cpToCoins(3500) }), wraps)!.equipment[0];
        for (const [potencyRune, strikingRune, price] of [
            [1, undefined, 35], [1, 'striking', 100], [2, 'striking', 1000],
            [2, 'greaterStriking', 2000], [3, 'greaterStriking', 10000], [3, 'majorStriking', 40000],
        ] as const) {
            const runes = { potencyRune, strikingRune };
            expect.soft(getItemUnitPriceGp({ ...item, runes })).toBe(price);
            expect.soft(getItemUnitPriceGp({ ...item, runes: { ...runes, propertyRunes: ['flaming'] } })).toBe(price + PROPERTY_RUNES.flaming.price);
        }
    });

    it('il potenziamento delle rune fondamentali incorporate vale solo la differenza di prezzo', () => {
        const weapon = getWeapons().find(w => w.name === 'Blood Red Bludgeon')!;
        const armor = getArmor().find(a => a.name === 'Tulgey Wood Breastplate (Greater)')!;
        const shield = getShields().find(s => s.name === 'Dragon Shield')!;
        expect.soft(getItemUnitPriceGp(entry(weapon.id, weapon.name, { runes: { potencyRune: 2, strikingRune: 'greaterStriking' } })))
            .toBe(weapon.priceGp + (935 - 35) + (1065 - 65));
        expect.soft(getItemUnitPriceGp(entry(armor.id, armor.name, { runes: { potencyRune: 3, resilientRune: 2 } })))
            .toBe(armor.priceGp + (20560 - 1060) + (3440 - 340));
        expect.soft(getItemUnitPriceGp(entry(shield.id, shield.name, { runes: { reinforcingRune: 4 } })))
            .toBe(shield.priceGp + (2500 - 900));
    });
});

describe('configured weapons, armor and shields sell for half their total Price', () => {
    const armorData = () => getArmor().find(a => a.priceGp > 0 && a.category !== 'unarmored')!;

    it('weapon: base + potency + striking + property rune + material, halved', () => {
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const propertyId = Object.keys(PROPERTY_RUNES)[0];
        const item = entry(longsword.id, 'Longsword', {
            runes: { potencyRune: 2, strikingRune: 'greaterStriking', propertyRunes: [propertyId] },
            customization: { material: 'silver' } as EquippedItem['customization'],
        });
        // silver saved without a grade = low grade, 1 Bulk: 44 gp instead of the base Price (GM Core)
        const full = 44 + 935 + 1065 + PROPERTY_RUNES[propertyId].price;
        expect(getItemUnitPriceGp(item)).toBeCloseTo(full, 5);
        const quote = quoteSale(makeCharacter([item]), [{ key: item.instanceId!, quantity: 1 }]);
        expect(quote.lines[0].mode).toBe('half');
        expect(quote.lines[0].unitFullMills).toBe(Math.round(full * 100000));
        expect(quote.totalCp).toBe(Math.floor(full * 100 / 2));
    });

    it('Large weapon doubles the base Price', () => {
        const longsword = getWeapons().find(w => w.name === 'Longsword')!;
        const item = entry(longsword.id, 'Longsword', { customization: { isLarge: true } as EquippedItem['customization'] });
        expect(getItemUnitPriceGp(item)).toBeCloseTo(longsword.priceGp * 2, 5);
    });

    it('armor: base + potency + resilient + property rune + material, halved', () => {
        const armor = armorData();
        const propertyId = Object.keys(ARMOR_PROPERTY_RUNES)[0];
        const item = entry(armor.id, armor.name, {
            runes: { potencyRune: 1, resilientRune: 2, propertyRunes: [propertyId] } as EquippedItem['runes'],
            customization: { material: 'mithral' } as EquippedItem['customization'],
        });
        // standard-grade dawnsilver armor: 1,600 gp + 160 per carried Bulk (GM Core)
        const full = 1600 + 160 * (armor.bulk >= 1 ? armor.bulk + 1 : 1) + 160 + 3440 + ARMOR_PROPERTY_RUNES[propertyId].price;
        expect(getItemUnitPriceGp(item)).toBeCloseTo(full, 5);
        const quote = quoteSale(makeCharacter([item]), [{ key: item.instanceId!, quantity: 1 }]);
        expect(quote.totalCp).toBe(Math.floor(full * 100 / 2));
        expect(quote.coins).toEqual(cpToCoins(quote.totalCp));
    });

    it('shield: base + reinforcing rune + material', () => {
        const shield = getShields().find(s => s.priceGp > 0)!;
        const item = entry(shield.id, shield.name, {
            runes: { reinforcingRune: 2 } as EquippedItem['runes'],
            customization: { material: 'silver' } as EquippedItem['customization'],
        });
        // low-grade silver: 30 gp buckler, 34 gp shield (GM Core), plus the 300 gp rune; a dearer base keeps its own Price
        const silver = /buckler/i.test(shield.name) ? 30 : 34;
        expect(getItemUnitPriceGp(item)).toBeCloseTo((shield.priceGp < silver ? silver : shield.priceGp + silver) + 300, 5);
    });

    it('an unconfigured copy of the same item is worth only its base Price', () => {
        const armor = armorData();
        const plain = entry(armor.id, armor.name);
        const runed = entry(armor.id, armor.name, { runes: { potencyRune: 1 } as EquippedItem['runes'] });
        expect(getItemUnitPriceGp(plain)).toBeCloseTo(armor.priceGp, 5);
        expect(getItemUnitPriceGp(runed)).toBeCloseTo(armor.priceGp + 160, 5);
    });
});

describe('selling a specific instance', () => {
    it('sells the runed copy by instanceId, keeps the plain copy, and clears the slot only for the worn one', () => {
        const armor = getArmor().find(a => a.priceGp > 0)!;
        const runed = entry(armor.id, armor.name, { runes: { potencyRune: 1 } as EquippedItem['runes'] });
        const plain = entry(armor.id, armor.name);
        const wornRuned = makeCharacter([plain, runed], { equippedArmor: armor.id, equippedArmorInstanceId: runed.instanceId });
        const sold = applySale(wornRuned, [{ key: runed.instanceId!, quantity: 1 }]);
        expect(sold.equipment).toEqual([plain]);
        expect(sold.equippedArmor).toBeUndefined();
        expect(sold.equippedArmorInstanceId).toBeUndefined();
        // The runed copy is worth 160 gp more than the plain one: half of its total Price is credited
        expect(purseCp(sold.currency)).toBe(Math.floor((armor.priceGp + 160) * 100 / 2));

        const wornPlain = makeCharacter([plain, runed], { equippedArmor: armor.id, equippedArmorInstanceId: plain.instanceId });
        const keep = applySale(wornPlain, [{ key: runed.instanceId!, quantity: 1 }]);
        expect(keep.equippedArmor).toBe(armor.id);
        expect(keep.equippedArmorInstanceId).toBe(plain.instanceId);
    });

    it('clears the shield slot (instance and state) when the carried shield copy is sold', () => {
        const shield = getShields().find(s => s.priceGp > 0)!;
        const carried = entry(shield.id, shield.name);
        const spare = entry(shield.id, shield.name);
        const character = makeCharacter([carried, spare], {
            equippedShield: shield.id, equippedShieldInstanceId: carried.instanceId, shieldState: { currentHp: 3, raised: true },
        });
        const spareSold = applySale(character, [{ key: spare.instanceId!, quantity: 1 }]);
        expect(spareSold.equippedShieldInstanceId).toBe(carried.instanceId);
        expect(spareSold.shieldState).toBeDefined();
        const carriedSold = applySale(character, [{ key: carried.instanceId!, quantity: 1 }]);
        expect(carriedSold.equippedShield).toBeUndefined();
        expect(carriedSold.equippedShieldInstanceId).toBeUndefined();
        expect(carriedSold.shieldState).toBeUndefined();
        expect(carriedSold.equipment).toEqual([spare]);
    });

    it('treats a legacy equipped armor (no instance id) as the first entry with that id', () => {
        const armor = getArmor().find(a => a.priceGp > 0)!;
        const first = { id: armor.id, name: armor.name, bulk: 0 } as EquippedItem;
        const second = { id: armor.id, name: armor.name, bulk: 0, runes: { potencyRune: 1 } } as EquippedItem;
        const character = makeCharacter([first, second], { equippedArmor: armor.id });
        expect(isItemInUse(character, first)).toBe(true);
        expect(isItemInUse(character, second)).toBe(false);
    });
});

describe('splitProceeds', () => {
    it('divides evenly with the remainder staying with the seller, losing no copper', () => {
        expect(splitProceeds(1000, 3)).toEqual({ recipientCp: [250, 250, 250], sellerCp: 250 });
        expect(splitProceeds(1003, 3)).toEqual({ recipientCp: [250, 250, 250], sellerCp: 253 });
        expect(splitProceeds(2, 4)).toEqual({ recipientCp: [0, 0, 0, 0], sellerCp: 2 });
    });

    it('with no recipients everything stays with the seller; invalid input is clamped', () => {
        expect(splitProceeds(77, 0)).toEqual({ recipientCp: [], sellerCp: 77 });
        expect(splitProceeds(-5, 2)).toEqual({ recipientCp: [0, 0], sellerCp: 0 });
        const { recipientCp, sellerCp } = splitProceeds(12345, 6);
        expect(recipientCp.reduce((a, b) => a + b, 0) + sellerCp).toBe(12345);
    });
});
