import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character, type EquippedItem } from '../types';
import type { CustomMaterial } from '../types/customMaterials';
import { getArmor, getShields, getWeapons } from '../data/pf2e-loader';
import { getAllMaterials, getMaterialById } from '../data/weaponMaterials';
import { recalculateCharacter } from './characterRecalculator';
import { getAC, getEquippedShieldMaxHp } from './sheetStats';
import { equipShieldFromInventory } from './defenseEquip';
import { getEnhancedArmorName } from './armorName';
import { getEnhancedShieldName } from './shieldName';
import { getEnhancedWeaponName } from './weaponName';
import { getItemUnitPriceGp } from './sellItems';
import { getMaterialUpgradeCost } from './materialCost';
import { buildArmorOptionsItem } from './armorOptionsItem';
import { emptyCustomPack, exportCustomPackJson, importCustomPackJson, resetCustomPackCache, setCustomPack } from './customPack';
import {
    applyCustomMaterialBulk, applyShieldItemMaterialStats, getCustomMaterialDurability, getCustomMaterialPrice,
    sanitizeCustomMaterial, upsertCustomMaterial, getCustomMaterials, getCustomMaterialsInUse,
    getCustomMaterialEntryBlock, getCustomMaterialOfEntry, reconcileShieldCurrentHp, countRestorableCustomMaterialUses, materialActivationUsesLeft, materialActivationUsesSpent, spendCustomMaterialActivation, resetCustomMaterialActivation,
} from './customMaterials';
import { resetCustomItemSpellsOnRest } from './customItems';
import { getOptionalRollModifiers } from './situationalEffects';
import { calculateConditionPenalties } from './conditionModifiers';
import { migrateCharacter } from '../types/character';

const MAT: CustomMaterial = {
    id: 'custom:test-alloy', name: 'Test-Alloy', nameIt: 'Lega di Prova', description: 'Pale metal.', descriptionIt: 'Metallo pallido.',
    traits: ['precious'], level: 8, rarity: 'rare',
    grades: {
        low: {
            minLevel: 8, priceGp: 100, pricePerBulkGp: 10, hardness: 5, hp: 30, bt: 18,
            craftingRequirement: 'Be level 8', craftingRequirementIt: 'Essere di livello 8',
            armor: { effects: [{ kind: 'bonus', target: 'ac', bonusType: 'item', value: 1 }], activations: [] },
            weapon: { text: 'On a crit: save or slowed.', textIt: 'Sul critico: TS o rallentato.', effects: [], activations: [] },
        },
        high: {
            minLevel: 16, priceGp: 900, pricePerBulkGp: 90, hardness: 14, hp: 120,
            armor: { effects: [{ kind: 'bonus', target: 'ac', bonusType: 'item', value: 2 }], activations: [] },
            shield: { effects: [{ kind: 'bonus', target: 'ac', bonusType: 'circumstance', value: 1, condition: 'Raised' }], activations: [{ id: 'a1', name: 'Overload', actions: 'reaction', traits: [], frequency: { max: 1, per: 'day' }, description: 'Do it.' }] },
        },
    },
    bypasses: ['silver'], bulkReduction: 1,
};

const steelShield = getShields().find(s => s.name === 'Steel Shield')!;
const leather = getArmor().find(a => a.name === 'Leather Armor')!;
const sword = getWeapons().find(w => w.name === 'Longsword')!;

const shieldEntry = (customization: object = {}): EquippedItem => ({ id: steelShield.id, instanceId: 's1', name: steelShield.name, bulk: 1, customization: { material: 'custom:test-alloy', materialGrade: 'high', ...customization } });

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
    setCustomPack({ ...emptyCustomPack(), materials: [MAT] });
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('custom materials: store and selectors', () => {
    it('riequipaggiare lo scudo senza la definizione del materiale conserva i PF salvati', () => {
        setCustomPack(emptyCustomPack());
        const pg = { ...createEmptyCharacter(), equipment: [shieldEntry({ currentHP: 55 })] };
        expect(equipShieldFromInventory(pg, steelShield).shieldState?.currentHp).toBe(55);
    });
    it('sanitizes, keeps grades and requires at least one', () => {
        expect(sanitizeCustomMaterial({ id: 'custom:x', name: 'X', grades: {} })).toBeNull();
        expect(sanitizeCustomMaterial({ id: 'x', name: 'X', grades: { standard: { priceGp: 1 } } })).toBeNull();
        const ok = sanitizeCustomMaterial({ id: 'custom:x', name: 'X', grades: { standard: { priceGp: 5, minLevel: 3 } } });
        expect(ok?.grades.standard).toEqual({ minLevel: 3, priceGp: 5 });
    });

    it('appears next to the official materials in the selector, with Italian name', () => {
        const all = getAllMaterials();
        expect(all.some(m => m.id === 'silver')).toBe(true);
        const custom = all.find(m => m.id === 'custom:test-alloy')!;
        expect(custom.nameIt).toBe('Lega di Prova');
        expect(getMaterialById('custom:test-alloy')?.name).toBe('Test-Alloy');
    });

    it('prices per grade, with the per-Bulk part', () => {
        expect(getCustomMaterialPrice(MAT, 'low', 1)).toBe(110);
        expect(getCustomMaterialPrice(MAT, 'high', 0.1)).toBe(909);
        // standard missing -> lowest available grade
        expect(getCustomMaterialPrice(MAT, 'standard', 0)).toBe(100);
    });

    it('survives export / import of the pack', () => {
        const json = exportCustomPackJson();
        resetCustomPackCache();
        setCustomPack(emptyCustomPack());
        expect(getCustomMaterials()).toHaveLength(0);
        const r = importCustomPackJson(json);
        expect(r.ok).toBe(true);
        expect(getCustomMaterials()[0]).toMatchObject({ id: 'custom:test-alloy', nameIt: 'Lega di Prova', bulkReduction: 1 });
    });

    it('upsert keeps one entry per id', () => {
        upsertCustomMaterial({ ...MAT, name: 'Alloy 2' });
        expect(getCustomMaterials()).toHaveLength(1);
        expect(getCustomMaterials()[0].name).toBe('Alloy 2');
    });
});

describe('custom materials on the sheet', () => {
    it('a shield made of it uses the material Hardness / HP after recalculation', () => {
        const entry = shieldEntry();
        const c: Character = { ...createEmptyCharacter(), level: 8, equipment: [entry], equippedShield: steelShield.id, equippedShieldInstanceId: 's1' } as Character;
        const r = recalculateCharacter(c);
        expect(getEquippedShieldMaxHp(r)).toBe(120);
        expect(getCustomMaterialDurability('custom:test-alloy', 'high', 'shield')).toEqual({ hardness: 14, hp: 120, bt: 60 });
        expect(getCustomMaterialDurability('custom:test-alloy', 'high', 'armor')).toEqual({ hardness: 14, hp: 120, bt: 60 });
        expect(applyShieldItemMaterialStats({ hardness: steelShield.hardness, maxHp: steelShield.maxHp }, entry)).toEqual({ hardness: 14, maxHp: 120 });
        // explicit Broken Threshold of the low grade
        expect(getCustomMaterialDurability('custom:test-alloy', 'low', 'shield')?.bt).toBe(18);
    });

    it('equipping from the inventory restores HP against the material max HP', () => {
        const c: Character = { ...createEmptyCharacter(), level: 8, equipment: [shieldEntry({ currentHP: 500 })] } as Character;
        const next = equipShieldFromInventory(c, steelShield, 's1');
        expect(next.shieldState?.currentHp).toBe(120);
    });

    it('official shield keeps its own stats', () => {
        const plain: EquippedItem = { id: steelShield.id, instanceId: 's2', name: steelShield.name, bulk: 1 };
        expect(applyShieldItemMaterialStats({ hardness: steelShield.hardness, maxHp: steelShield.maxHp }, plain)).toEqual({ hardness: steelShield.hardness, maxHp: steelShield.maxHp });
    });

    it('charges the material price (grade + Bulk) in upgrades and in the item value', () => {
        expect(getMaterialUpgradeCost(undefined, 'custom:test-alloy', { newGrade: 'high', bulk: 1 })).toBe(990);
        expect(getMaterialUpgradeCost('custom:test-alloy', 'custom:test-alloy', { oldGrade: 'low', newGrade: 'high', bulk: 1 })).toBe(880);
        expect(getMaterialUpgradeCost('custom:test-alloy', 'custom:test-alloy', { oldGrade: 'low', newGrade: 'low', bulk: 1 })).toBe(0);
        expect(getItemUnitPriceGp(shieldEntry())).toBe(steelShield.priceGp + 990);
    });

    it('reduces Bulk of armor and weapons, never below light', () => {
        expect(applyCustomMaterialBulk('custom:test-alloy', 2)).toBe(1);
        expect(applyCustomMaterialBulk('custom:test-alloy', 1)).toBe(0.1);
        expect(applyCustomMaterialBulk('custom:test-alloy', 0.1)).toBe(0.1);
        expect(applyCustomMaterialBulk('silver', 2)).toBe(2);
        const saved: EquippedItem = { id: leather.id, name: leather.name, bulk: leather.bulk };
        const item = buildArmorOptionsItem(saved, leather, { potencyRune: 0, propertyRunes: [], material: 'custom:test-alloy', materialGrade: 'low' });
        expect(item.bulk).toBe(applyCustomMaterialBulk('custom:test-alloy', leather.bulk));
        expect(item.customization).toMatchObject({ material: 'custom:test-alloy', materialGrade: 'low' });
    });

    it('shows the Italian name on armor and weapons', () => {
        expect(getEnhancedArmorName(leather.name, null, { material: 'custom:test-alloy' }, { language: 'it' })).toContain('Lega di Prova');
        expect(getEnhancedWeaponName(sword.name, null, { material: 'custom:test-alloy', materialGrade: 'high' }, { language: 'it' })).toContain('Lega di Prova');
        expect(getEnhancedWeaponName(sword.name, null, { material: 'custom:test-alloy' }, { language: 'en' })).toContain('Test-Alloy');
    });

    it('its armor block applies only while the armor is worn, at the item grade', () => {
        const base = { ...createEmptyCharacter(), level: 8 } as Character;
        const armorEntry = (grade: string): EquippedItem => ({ id: leather.id, instanceId: 'a1', name: leather.name, bulk: 1, customization: { material: 'custom:test-alloy', materialGrade: grade } } as EquippedItem);
        const acBuffs = (c: Character) => (c.buffs ?? []).filter(b => b.source?.startsWith('customPack:') && b.selector === 'ac');
        const worn = recalculateCharacter({ ...base, equipment: [armorEntry('low')], equippedArmor: leather.id });
        const wornHigh = recalculateCharacter({ ...base, level: 16, equipment: [armorEntry('high')], equippedArmor: leather.id });
        const stowed = recalculateCharacter({ ...base, equipment: [armorEntry('low')] });
        expect(acBuffs(worn).map(b => b.bonus)).toEqual([1]);
        expect(acBuffs(wornHigh).map(b => b.bonus)).toEqual([2]);
        expect(acBuffs(stowed)).toHaveLength(0);
    });

    it('picks the block of the item kind: a shield block does not apply to armor, conditional effects stay optional', () => {
        const base = { ...createEmptyCharacter(), level: 16 } as Character;
        const armor: EquippedItem = { id: leather.id, instanceId: 'a1', name: leather.name, bulk: 1, customization: { material: 'custom:test-alloy', materialGrade: 'high' } } as EquippedItem;
        const inUse = getCustomMaterialsInUse({ equipment: [armor, shieldEntry()], equippedArmor: leather.id, equippedShield: steelShield.id });
        expect(inUse.map(u => u.kind).sort()).toEqual(['armor', 'shield']);
        expect(inUse.find(u => u.kind === 'shield')?.block.activations[0].name).toBe('Overload');
        const c = recalculateCharacter({ ...base, equipment: [armor, shieldEntry()], equippedArmor: leather.id, equippedShield: steelShield.id, equippedShieldInstanceId: 's1' } as Character);
        const buffs = (c.buffs ?? []).filter(b => b.source?.startsWith('customPack:') && b.selector === 'ac');
        const cond = buffs.filter(b => b.condition === 'Raised');
        expect(cond).toHaveLength(1);
        expect(buffs.filter(b => !b.condition).map(b => b.bonus)).toEqual([2]);
    });

    it('sheet values: armor resistance, AC bonus and conditional toggles reach the recalculated character, only while in use', () => {
        const eff: CustomMaterial = {
            id: 'custom:eff-alloy', name: 'Eff-Alloy', description: '', traits: [], level: 5, rarity: 'rare',
            grades: { standard: {
                minLevel: 5, priceGp: 50, hardness: 8, hp: 40,
                armor: { effects: [
                    { kind: 'resistance', damageType: 'fire', value: 5 },
                    { kind: 'bonus', target: 'ac', bonusType: 'item', value: 1 },
                    { kind: 'resistance', damageType: 'cold', value: 3, condition: 'while raging' },
                ], activations: [] },
                shield: { effects: [{ kind: 'bonus', target: 'ac', bonusType: 'circumstance', value: 1, condition: 'Raised' }], activations: [] },
                weapon: { effects: [{ kind: 'extra-damage', diceNumber: 1, die: 6, damageType: 'fire', condition: 'against undead' }], activations: [] },
            } },
        };
        setCustomPack({ ...emptyCustomPack(), materials: [eff] });
        const base = { ...createEmptyCharacter(), level: 8 } as Character;
        const armor = (): EquippedItem => ({ id: leather.id, instanceId: 'a1', name: leather.name, bulk: 1, customization: { material: 'custom:eff-alloy' } } as EquippedItem);
        const weapon = (wielded: boolean): EquippedItem => ({ id: sword.id, instanceId: 'w1', name: sword.name, bulk: 1, ...(wielded ? { wielded: { hands: 1 } } : {}), customization: { material: 'custom:eff-alloy' } } as EquippedItem);
        const plain = recalculateCharacter({ ...base, equipment: [{ id: leather.id, instanceId: 'a0', name: leather.name, bulk: 1 } as EquippedItem], equippedArmor: leather.id });
        const worn = recalculateCharacter({ ...base, equipment: [armor(), weapon(true)], equippedArmor: leather.id });
        const stowed = recalculateCharacter({ ...base, equipment: [armor(), weapon(false)] });
        // always-on resistance applies, the conditional one is flagged
        const fire = worn.resistances?.filter(r => r.type === 'Fire') ?? [];
        expect(fire.map(r => r.value)).toEqual([5]);
        expect(fire[0].conditional).toBeUndefined();
        expect(worn.resistances?.find(r => r.type === 'Cold')?.conditional).toBe(true);
        expect(stowed.resistances?.some(r => r.type === 'Fire')).toBeFalsy();
        // the AC bonus is on the sheet's AC total
        expect(getAC(worn, calculateConditionPenalties([])) - getAC(plain, calculateConditionPenalties([]))).toBe(1);
        // the weapon's conditional damage dice is an optional per-roll modifier, only while wielded
        expect(getOptionalRollModifiers(worn, 'damage').some(m => m.dice === '1d6' && m.conditions.includes('against undead'))).toBe(true);
        expect(getOptionalRollModifiers(stowed, 'damage').some(m => m.dice === '1d6')).toBe(false);
        // the shield block's conditional AC (Raised) is an optional modifier, not in the totals
        const shield: EquippedItem = { ...shieldEntry(), customization: { material: 'custom:eff-alloy' } };
        const withShield = recalculateCharacter({ ...base, equipment: [shield], equippedShield: steelShield.id, equippedShieldInstanceId: 's1' } as Character);
        expect(getOptionalRollModifiers(withShield, 'ac').some(m => m.bonus === 1 && m.conditions.includes('Raised'))).toBe(true);
        expect(getEquippedShieldMaxHp(withShield)).toBe(40);
    });

    it('sanitizes blocks and drops empty ones', () => {
        const s = sanitizeCustomMaterial({ id: 'custom:x', name: 'X', grades: { standard: { priceGp: 1, hp: 10, weapon: { effects: [], activations: [] }, shield: { text: 'hi', effects: [], activations: [{ name: 'A', actions: '2', description: 'd' }] } } } });
        expect(s?.grades.standard?.weapon).toBeUndefined();
        expect(s?.grades.standard?.shield?.activations[0]).toMatchObject({ name: 'A', actions: '2' });
        expect(s?.grades.standard?.hp).toBe(10);
    });
});

describe('custom material activations on the sheet', () => {
    const SH: CustomMaterial = {
        id: 'custom:act-alloy', name: 'Act-Alloy', description: '', traits: [], level: 5, rarity: 'rare',
        grades: { standard: {
            minLevel: 5, priceGp: 50, hardness: 8, hp: 40,
            shield: {
                text: 'Stasis text.', textIt: 'Testo di stasi.', effects: [], activations: [
                    { id: 'stasi', name: 'Stasi Difensiva', actions: 'reaction', traits: ['force'], frequency: { max: 1, per: 'day' }, description: 'Freeze.' },
                    { id: 'ore', name: 'Hourly', actions: '1', traits: [], frequency: { max: 2, per: 'hour' }, description: 'Hourly.' },
                    { id: 'libera', name: 'Passiva', actions: 'none', traits: [], description: 'No limit.' },
                ],
            },
        } },
    };
    const shieldItem = (extra: Partial<EquippedItem> = {}): EquippedItem => ({ id: steelShield.id, instanceId: 's1', name: steelShield.name, bulk: 1, customization: { material: 'custom:act-alloy' }, ...extra });
    const act = (id: string) => SH.grades.standard!.shield!.activations.find(a => a.id === id)!;
    beforeEach(() => { setCustomPack({ ...emptyCustomPack(), materials: [SH] }); });

    it('the entry block carries the IT / EN text and the activations, in use or not', () => {
        const info = getCustomMaterialEntryBlock(shieldItem(), 'shield')!;
        expect(info.block.text).toBe('Stasis text.');
        expect(info.block.textIt).toBe('Testo di stasi.');
        expect(info.block.activations.map(a => a.name)).toEqual(['Stasi Difensiva', 'Hourly', 'Passiva']);
        expect(getCustomMaterialEntryBlock(shieldItem(), 'armor')).toBeUndefined();
        expect(getCustomMaterialEntryBlock({ id: steelShield.id, name: 'x', bulk: 1 }, 'shield')).toBeUndefined();
        expect(getCustomMaterialsInUse({ equipment: [shieldItem()] })).toHaveLength(0);
        expect(getCustomMaterialsInUse({ equipment: [shieldItem()], equippedShield: steelShield.id })[0].block.activations).toHaveLength(3);
    });

    it('spends uses up to the frequency, resets one, and ignores activations without frequency', () => {
        let item = shieldItem();
        expect(materialActivationUsesLeft(item, act('stasi'))).toBe(1);
        item = spendCustomMaterialActivation(item, 'stasi');
        expect(materialActivationUsesLeft(item, act('stasi'))).toBe(0);
        expect(spendCustomMaterialActivation(item, 'stasi')).toBe(item);
        expect(materialActivationUsesSpent(item, 'stasi')).toBe(1);
        expect(spendCustomMaterialActivation(item, 'libera')).toBe(item);
        expect(spendCustomMaterialActivation(item, 'nope')).toBe(item);
        expect(materialActivationUsesLeft(item, act('libera'))).toBeUndefined();
        const back = resetCustomMaterialActivation(item, 'stasi', 7);
        expect(materialActivationUsesLeft(back, act('stasi'))).toBe(1);
        expect(back.customState?.lastReset).toBe(7);
    });

    it('the long rest gives back per-day and hourly uses (a night is longer than an hour) and drops uses of removed activations', () => {
        let item = spendCustomMaterialActivation(spendCustomMaterialActivation(shieldItem(), 'stasi'), 'ore');
        expect(countRestorableCustomMaterialUses([item])).toBe(2);
        item ={ ...item, customState: { ...item.customState!, uses: { ...item.customState!.uses, 'mat:ghost': 3 } } };
        const rested = resetCustomItemSpellsOnRest({ ...createEmptyCharacter(), equipment: [item] } as Character, 99).equipment[0];
        expect(materialActivationUsesLeft(rested, act('stasi'))).toBe(1);
        expect(materialActivationUsesLeft(rested, act('ore'))).toBe(2);
        expect(rested.customState?.uses['mat:ghost']).toBeUndefined();
        expect(rested.customState?.lastReset).toBe(99);
        // an item without material or custom data is untouched
        const plain: EquippedItem = { id: steelShield.id, name: 'x', bulk: 1 };
        expect(resetCustomItemSpellsOnRest({ ...createEmptyCharacter(), equipment: [plain] } as Character).equipment[0]).toBe(plain);
    });

    it('spent uses survive loading the character (migrateCharacter) on a material item, not on a plain one', () => {
        const spent = spendCustomMaterialActivation(shieldItem(), 'stasi');
        const migrated = migrateCharacter({ ...createEmptyCharacter(), equipment: [spent, { ...shieldItem({ instanceId: 's2', customization: undefined }), customState: { uses: { 'mat:stasi': 1 } } }] });
        expect(materialActivationUsesLeft(migrated.equipment[0], act('stasi'))).toBe(0);
        expect(migrated.equipment[1].customState).toBeUndefined();
    });
});

describe('custom materials: shield HP, name, card block, long rest summary', () => {
    it('reconcileShieldCurrentHp: a full shield stays full at the new maximum, a damaged one keeps its damage', () => {
        expect(reconcileShieldCurrentHp(20, 20, 44)).toBe(44);
        expect(reconcileShieldCurrentHp(25, 20, 44)).toBe(44);
        expect(reconcileShieldCurrentHp(undefined, 20, 44)).toBe(44);
        expect(reconcileShieldCurrentHp(12, 20, 44)).toBe(12);
        expect(reconcileShieldCurrentHp(12, 44, 20)).toBe(12);
        expect(reconcileShieldCurrentHp(30, 44, 20)).toBe(20);
        expect(reconcileShieldCurrentHp(-3, 20, 44)).toBe(0);
    });

    it('the shield name carries the material and its grade, in both languages', () => {
        expect(getEnhancedShieldName('Steel Shield', null, { material: 'custom:test-alloy', materialGrade: 'high' } as never)).toBe('Test-Alloy (High Grade) Steel Shield');
        expect(getEnhancedShieldName('Scudo di Acciaio', null, { material: 'custom:test-alloy', materialGrade: 'high' } as never, { language: 'it' })).toBe('Scudo di Acciaio (Lega di Prova di qualità alta)');
        expect(getEnhancedShieldName('Steel Shield', null, null)).toBe('Steel Shield');
    });

    it('getCustomMaterialOfEntry returns name + grade even when the grade has no block for the item kind', () => {
        // 'low' has armor / weapon blocks but no shield block
        const low = getCustomMaterialOfEntry(shieldEntry({ materialGrade: 'low' }));
        expect(low?.def.name).toBe('Test-Alloy');
        expect(low?.grade).toBe('low');
        expect(getCustomMaterialEntryBlock(shieldEntry({ materialGrade: 'low' }), 'shield')).toBeUndefined();
        expect(getCustomMaterialOfEntry({ id: steelShield.id, name: 'x', bulk: 1 })).toBeUndefined();
        expect(getCustomMaterialOfEntry(undefined)).toBeUndefined();
    });

    it('counts the spent material uses a long rest gives back (not the non-material ones)', () => {
        const withUses = (uses: Record<string, number>): EquippedItem => ({ ...shieldEntry(), customState: { uses } } as EquippedItem);
        expect(countRestorableCustomMaterialUses([shieldEntry()])).toBe(0);
        expect(countRestorableCustomMaterialUses(undefined)).toBe(0);
        // high grade of Test-Alloy: activation 'a1', 1 per day
        expect(countRestorableCustomMaterialUses([withUses({ 'mat:a1': 1 })])).toBe(1);
        // non-material uses are not counted
        expect(countRestorableCustomMaterialUses([withUses({ 'spell:x': 3 })])).toBe(0);
    });
});
