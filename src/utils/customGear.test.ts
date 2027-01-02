import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { ancestries, getSpells } from '../data';
import { getArmor, getShields, getWeapons } from '../data/pf2e-loader';
import { recalculateCharacter } from './characterRecalculator';
import { calculateACWithABP, calculateWeaponAttack, calculateWeaponDamage } from './pf2e-math';
import { equipArmorFromInventory, equipShieldFromInventory } from './defenseEquip';
import { emptyCustomPack, resetCustomPackCache, exportCustomPackJson, importCustomPackJson } from './customPack';
import {
    emptyCustomGear, getCustomArmors, getCustomShields, getCustomWeapons, resetCustomGearCache, sanitizeCustomArmor,
    sanitizeCustomShield, sanitizeCustomWeapon, setCustomGear, upsertCustomGear,
} from './customGear';
import { buildScrollFormValues, createCustomEquippedItem, emptyCustomItemForm } from './customItems';
import { getArmorPenalties } from './armorPenalties';
import { generateInstanceId } from './equipmentInstance';

const store = new Map<string, string>();

function fighter(): Character {
    const c = createEmptyCharacter();
    c.classId = getClassIdByName('Fighter')!;
    c.level = 5;
    c.ancestryId = ancestries.find(a => a.name === 'Human')?.id ?? '';
    c.abilityBoosts = { ancestry: ['str', 'dex'], background: ['str', 'con'], class: 'str', free: ['dex', 'con', 'wis', 'cha'], levelUp: {} };
    return c;
}

const armorDef = sanitizeCustomArmor({
    id: 'custom:test-plate', name: 'Test Plate', category: 'heavy', acBonus: 6, dexCap: 0, checkPenalty: -3, speedPenalty: -10, strength: 18,
    level: 3, priceGp: 100, bulk: 3, traits: ['Magical'], description: 'Home made',
    effects: [{ kind: 'bonus', target: 'save', save: 'will', bonusType: 'item', value: 1 }],
})!;
const shieldDef = sanitizeCustomShield({ id: 'custom:test-buckler', name: 'Test Buckler', acBonus: 1, hardness: 5, hp: 20, speedPenalty: 0, bulk: 0.1, level: 1 })!;
const weaponDef = sanitizeCustomWeapon({
    id: 'custom:test-blade', name: 'Test Blade', category: 'martial', group: 'sword', diceNumber: 2, die: 10, damageType: 'fire', hands: 1,
    range: null, level: 2, priceGp: 50, bulk: 1, traits: ['finesse'], description: '',
})!;
const rangedDef = sanitizeCustomWeapon({ id: 'custom:test-bow', name: 'Test Bow', category: 'simple', group: 'bow', diceNumber: 1, die: 6, damageType: 'piercing', hands: 1, range: 60, reload: '0', bulk: 1 })!;

beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
    resetCustomGearCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); resetCustomGearCache(); });

describe('custom weapons / armor / shields', () => {
    it('lo scudo in mano mantiene la penalità intera con qualsiasi Forza', async () => {
        const { getHeldShieldSpeedPenalty } = await import('./inventorArmor');
        upsertCustomGear('shields', { ...shieldDef, speedPenalty: -10 });
        for (const str of [8, 10, 18]) {
            const c = createEmptyCharacter();
            expect(getHeldShieldSpeedPenalty({ ...c, abilityScores: { ...c.abilityScores, str }, equippedShield: shieldDef.id })).toBe(-10);
        }
    });
    it('armature personali e importate distinguono soglia assente e +0', () => {
        for (const strength of [undefined, null, '', 0]) {
            const item = sanitizeCustomArmor({ ...armorDef, strength })!;
            expect(item.strength).toBe(strength === 0 ? 0 : null);
            upsertCustomGear('armors', item);
            const json = exportCustomPackJson();
            setCustomGear(emptyCustomGear());
            importCustomPackJson(json);
            const loaded = getArmor().find(a => a.id === item.id)!;
            expect(loaded.strength).toBe(item.strength);
            expect(getArmorPenalties(-1, loaded)).toMatchObject(strength === 0
                ? { checkPenalty: -3, speedPenalty: -10 }
                : { checkPenalty: 0, speedPenalty: -5 });
        }
    });
    it('sanitizes definitions (penalties always <= 0, invalid ids rejected)', () => {
        expect(sanitizeCustomArmor({ id: 'custom:x', name: 'X', checkPenalty: 3, speedPenalty: 5 })).toMatchObject({ checkPenalty: -3, speedPenalty: -5, dexCap: 99 });
        expect(sanitizeCustomWeapon({ id: 'nope', name: 'X' })).toBeNull();
        expect(sanitizeCustomWeapon({ id: 'custom:x', name: 'X', die: 7 })!.die).toBe(6);
    });

    it('shows custom items in getWeapons/getArmor/getShields and refreshes on change', () => {
        expect(getArmor().some(a => a.id === armorDef.id)).toBe(false);
        upsertCustomGear('armors', armorDef);
        upsertCustomGear('shields', shieldDef);
        upsertCustomGear('weapons', weaponDef);
        const a = getArmor().find(x => x.id === armorDef.id)!;
        // The old pack stored 18 in a modifier field. Keep the definition at the supported maximum.
        expect(a).toMatchObject({ category: 'heavy', acBonus: 6, dexCap: 0, checkPenalty: -3, speedPenalty: -10, strength: 7, level: 3 });
        expect(getShields().find(x => x.id === shieldDef.id)).toMatchObject({ hardness: 5, hp: 20, maxHp: 20 });
        expect(getWeapons().find(x => x.id === weaponDef.id)).toMatchObject({ damage: '2d10', damageType: 'fire', category: 'martial', range: null, reload: '-' });
        expect(getWeapons().find(x => x.id === rangedDef.id)).toBeUndefined();
        setCustomGear(emptyCustomGear());
        expect(getArmor().some(x => x.id === armorDef.id)).toBe(false);
    });

    it('a worn custom armor changes AC, Dex cap and carries its effects', () => {
        upsertCustomGear('armors', armorDef);
        const base = recalculateCharacter(fighter());
        const armor = getArmor().find(x => x.id === armorDef.id)!;
        const withItem = { ...base, equipment: [{ id: armor.id, name: armor.name, bulk: armor.bulk, instanceId: generateInstanceId() }] };
        const worn = recalculateCharacter(equipArmorFromInventory(withItem as Character, armor));
        expect(worn.armorClass.dexCap).toBe(0);
        // Dex cap 0: raising Dex does not raise AC while the armor is worn
        const dexy = { ...worn, abilityScores: { ...worn.abilityScores, dex: worn.abilityScores.dex + 4 } } as Character;
        expect(calculateACWithABP(dexy)).toBe(calculateACWithABP(worn));
        expect(calculateACWithABP(worn)).toBeGreaterThan(calculateACWithABP(base));
        // Item bonus to Will from the armor's effects only while worn
        expect((worn.buffs ?? []).filter(b => b.source?.startsWith('customPack:')).length).toBeGreaterThan(0);
        const removed = recalculateCharacter({ ...worn, equippedArmor: undefined });
        expect((removed.buffs ?? []).filter(b => b.source?.startsWith('customPack:'))).toHaveLength(0);
    });

    it('a raised custom shield and a wielded custom weapon feed the sheet', () => {
        upsertCustomGear('shields', shieldDef);
        upsertCustomGear('weapons', weaponDef);
        const shield = getShields().find(x => x.id === shieldDef.id)!;
        const weapon = getWeapons().find(x => x.id === weaponDef.id)!;
        const c = recalculateCharacter({
            ...fighter(),
            equipment: [{ id: shield.id, name: shield.name, bulk: shield.bulk }, { id: weapon.id, name: weapon.name, bulk: weapon.bulk, wielded: { hands: 1 } }],
        } as Character);
        const equipped = equipShieldFromInventory(c, shield);
        expect(equipped.equippedShield).toBe(shield.id);
        expect(calculateWeaponDamage(c, weapon, false)).toMatch(/^2d10/);
        const [attack] = calculateWeaponAttack(c, weapon);
        // martial weapon: Fighter is trained or better, level 5 => proficiency counts
        expect(attack).toBeGreaterThanOrEqual(5 + 2);
    });

    it('exports and re-imports with the Custom Pack file', () => {
        upsertCustomGear('armors', armorDef);
        upsertCustomGear('weapons', weaponDef);
        const json = exportCustomPackJson();
        setCustomGear(emptyCustomGear());
        expect(getCustomArmors()).toHaveLength(0);
        const result = importCustomPackJson(json);
        expect(result.ok).toBe(true);
        expect(result.added).toBe(2);
        expect(getCustomArmors()[0].name).toBe('Test Plate');
        expect(getCustomWeapons()[0].name).toBe('Test Blade');
        expect(getCustomShields()).toHaveLength(0);
        void emptyCustomPack;
    });
});

describe('custom scroll', () => {
    it('composes name, traits, level, price and description from a spell and rank', () => {
        const spell = getSpells().find(sp => sp.name === 'Fireball')!;
        const values = buildScrollFormValues(spell, 5);
        expect(values.name).toBe('Scroll of Fireball');
        expect(values.traits.split(', ')).toEqual(expect.arrayContaining(['consumable', 'magical', 'scroll']));
        expect(values.level).toBe(9);
        expect(values.priceGp).toBe(150);
        expect(values.description).toContain('rank 5');
        expect(values.category).toBe('consumable');
        const item = createCustomEquippedItem(values);
        expect(item.custom?.traits).toContain('scroll');
        expect(item.bulk).toBeCloseTo(0.1);
        // never below the spell's own rank
        expect(buildScrollFormValues(spell, 1).level).toBe(5);
    });
});

describe('custom inventory item effects', () => {
    it('applies the effects of a custom item only while it is worn', () => {
        const item = createCustomEquippedItem({
            ...emptyCustomItemForm(), name: 'Ring of Vigor',
            effects: [{ kind: 'bonus', target: 'ac', bonusType: 'item', value: 1 }, { kind: 'temp-hp', value: 7 }],
        });
        expect(item.custom?.effects).toHaveLength(2);
        const carried = recalculateCharacter({ ...fighter(), equipment: [item] } as Character);
        const worn = recalculateCharacter({ ...fighter(), equipment: [{ ...item, worn: true }] } as Character);
        expect((carried.buffs ?? []).filter(b => b.source?.startsWith('customPack:'))).toHaveLength(0);
        expect((worn.buffs ?? []).filter(b => b.source?.startsWith('customPack:')).length).toBeGreaterThan(0);
    });
});
