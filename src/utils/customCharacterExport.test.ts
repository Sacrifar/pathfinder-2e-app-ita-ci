import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types/character';
import type { CustomMaterial } from '../types/customMaterials';
import type { CustomSpell } from '../types/customSpells';
import {
    absorbBundledCustomDefinitions, emptyCustomPack, findMissingCustomReferences, getCustomPack, resetCustomPackCache, setCustomPack,
    withUsedCustomDefinitions,
} from './customPack';
import { emptyCustomGear, getCustomArmors, getCustomShields, getCustomWeapons, resetCustomGearCache, sanitizeCustomArmor, sanitizeCustomShield, sanitizeCustomWeapon, setCustomGear } from './customGear';

const MAT: CustomMaterial = {
    id: 'custom:test-alloy', name: 'Test-Alloy', description: 'Pale metal.', traits: [], level: 8, rarity: 'rare',
    grades: { standard: { minLevel: 8, priceGp: 100, pricePerBulkGp: 10, hardness: 5, hp: 30, weapon: { effects: [], activations: [] } } },
};
const SPELL: CustomSpell = {
    id: 'custom:ember-burst', name: 'Ember Burst', action: '2', level: 2, lists: ['arcane'], traits: ['fire'], range: '30 feet', target: '', area: '',
    duration: '', save: '', description: 'Boom.',
};
const OTHER_SPELL: CustomSpell = { ...SPELL, id: 'custom:unused-spell', name: 'Unused' };
const weapon = sanitizeCustomWeapon({ id: 'custom:test-blade', name: 'Test Blade', category: 'martial', group: 'sword', diceNumber: 2, die: 10, damageType: 'fire', hands: 1, range: null })!;
const armor = sanitizeCustomArmor({ id: 'custom:test-plate', name: 'Test Plate', category: 'heavy', acBonus: 6, dexCap: 0, checkPenalty: -3, speedPenalty: -10, strength: 18 })!;
const shield = sanitizeCustomShield({ id: 'custom:test-buckler', name: 'Test Buckler', acBonus: 1, hardness: 5, hp: 20, bulk: 0.1 })!;

function stubStorage() {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear() });
    resetCustomPackCache();
    resetCustomGearCache();
}
beforeEach(stubStorage);
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); resetCustomGearCache(); });

function owner(): Character {
    const c = createEmptyCharacter() as Character;
    c.equipment = [
        { id: weapon.id, name: weapon.name, bulk: 1, customization: { material: MAT.id, materialGrade: 'standard' } },
        { id: armor.id, name: armor.name, bulk: 3 },
        { id: shield.id, name: shield.name, bulk: 0.1 },
    ] as Character['equipment'];
    (c as unknown as { spellcasting: unknown }).spellcasting = { knownSpells: [SPELL.id], spellSlots: {} };
    return c;
}

function fillLibrary() {
    setCustomPack({ ...emptyCustomPack(), materials: [MAT], spells: [SPELL, OTHER_SPELL] });
    setCustomGear({ ...emptyCustomGear(), weapons: [weapon], armors: [armor], shields: [shield] });
}

describe('character export / import with custom gear, materials and spells', () => {
    it('bundles the weapons, armor, shield, material and spell the character references, and only those', () => {
        fillLibrary();
        const bundle = withUsedCustomDefinitions(owner()).customPack!;
        expect(bundle.weapons?.map(d => d.id)).toEqual([weapon.id]);
        expect(bundle.armors?.map(d => d.id)).toEqual([armor.id]);
        expect(bundle.shields?.map(d => d.id)).toEqual([shield.id]);
        expect(bundle.materials?.map(d => d.id)).toEqual([MAT.id]);
        expect(bundle.spells?.map(d => d.id)).toEqual([SPELL.id]);
    });

    it('round trip: a library without the content gets it all back, and importing twice does not duplicate', () => {
        fillLibrary();
        const json = JSON.stringify(withUsedCustomDefinitions(owner()));
        // another device: empty library
        stubStorage();
        expect(getCustomWeapons()).toHaveLength(0);
        const first = absorbBundledCustomDefinitions(JSON.parse(json)) as unknown as Character;
        expect(getCustomWeapons().map(d => d.id)).toEqual([weapon.id]);
        expect(getCustomArmors().map(d => d.id)).toEqual([armor.id]);
        expect(getCustomShields().map(d => d.id)).toEqual([shield.id]);
        expect(getCustomPack().materials?.map(d => d.id)).toEqual([MAT.id]);
        expect(getCustomPack().spells?.map(d => d.id)).toEqual([SPELL.id]);
        expect(findMissingCustomReferences(first)).toEqual([]);

        absorbBundledCustomDefinitions(JSON.parse(json));
        expect(getCustomWeapons()).toHaveLength(1);
        expect(getCustomPack().materials).toHaveLength(1);
        expect(getCustomPack().spells).toHaveLength(1);
    });

    it('a spell reached only through a bundled custom item (granted spell) is bundled too', () => {
        fillLibrary();
        const c = createEmptyCharacter() as Character;
        c.equipment = [{ id: 'custom-123', name: 'Wand', bulk: 0, custom: { description: '', level: 1, priceGp: 0, category: 'equipment', rarity: 'common', traits: [], modifiers: [], grantedSpells: [{ spellId: SPELL.id, frequency: 'constant' }] } }] as unknown as Character['equipment'];
        expect(withUsedCustomDefinitions(c).customPack?.spells?.map(d => d.id)).toEqual([SPELL.id]);
    });

    it('warns about references the library does not hold (file without the bundle)', () => {
        fillLibrary();
        const stripped = JSON.parse(JSON.stringify(owner()));
        stubStorage();
        expect(findMissingCustomReferences(stripped)).toEqual([armor.id, weapon.id, shield.id, MAT.id, SPELL.id].sort());
        expect(findMissingCustomReferences(createEmptyCharacter())).toEqual([]);
    });
});
