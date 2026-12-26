import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import {
    createAnimalCompanion, createEidolon, createFamiliar, getAnimalCompanionById, getAnimalCompanionTemplates,
    getEidolonById, getEidolonTemplates,
} from '../data/pets';
import { calculateFamiliarStats, calculateCompanionStats, calculateEidolonStats, isAnimalCompanionPet, isEidolonPet, isFamiliarPet } from './petStats';
import { getSelectableCompanionTypes } from './animalCompanion';
import { countLimitedAbilities } from './leshyFamiliar';
import { exportCustomPackJson, importCustomPackJson, resetCustomPackCache } from './customPack';
import {
    exportCustomPetsSubset, getCustomPets, resetCustomPetsCache, sanitizeCustomPets, setCustomPets, emptyCustomPets,
    upsertCustomPet, removeCustomPet, makeCustomPetId, normalizeCustomPetDamageType,
} from './customPets';
import type { CustomAnimalCompanion, CustomEidolon, CustomFamiliar, CustomOtherCompanion } from '../types/customPets';

const master = (level: number): Character => ({ ...createEmptyCharacter(), level });

const wolfish: CustomAnimalCompanion = {
    id: 'custom:gufo-lunare', name: 'Moon Owl', nameIt: 'Gufo Lunare', description: 'An owl.', descriptionIt: 'Un gufo.', traits: ['animal'],
    hp: 8, size: 'small', canBeLarger: true, attributes: { str: 1, dex: 3, con: 1, int: -4, wis: 2, cha: 0 },
    attacks: [{ name: 'Talons', nameIt: 'Artigli', die: 'd6', damageType: 'slashing', traits: ['agile', 'finesse'] }],
    skill: 'stealth', senses: 'low-light vision, scent 30 ft',
    special: { name: 'Silent Wings', nameIt: 'Ali Silenziose', description: 'x', actionType: 'passive' },
    support: { name: 'Distract', nameIt: 'Distrai', description: 'y', descriptionIt: 'y it', actionType: 'action', actionCost: 1 },
    advanced: { name: 'Dive', description: 'z', actionType: 'action', actionCost: 2 },
    speed: { land: 20, fly: 60 },
};
const swarmy: CustomFamiliar = {
    id: 'custom:famiglio-ombra', name: 'Shade Familiar', nameIt: 'Famiglio d\'Ombra', description: 'A shade.', descriptionIt: 'Un\'ombra.', traits: [],
    requiredAbilities: ['fam-speech'],
    specials: [{ name: 'Shadowy', nameIt: 'Ombroso', description: 's', actionType: 'passive' }],
    awarded: [{ name: 'Slip Away', nameIt: 'Svanire', description: 'a', actionType: 'reaction' }],
};
const spirit: CustomEidolon = {
    id: 'custom:spirito-nebbia', name: 'Mist Spirit', nameIt: 'Spirito di Nebbia', description: 'Mist.', descriptionIt: 'Nebbia.', traits: [],
    tradition: 'primal', speed: { land: 30, fly: 30 }, canBeSmall: true, skills: ['Nature', 'Stealth'], senses: 'darkvision',
    initial: { name: 'Fog Form', description: 'i', actionType: 'passive' },
    symbiosis: { name: 'Fog Step', description: 's', actionType: 'action', actionCost: 1 },
    transcendence: { name: 'Fog Lord', description: 't', actionType: 'passive' },
    types: [
        { name: 'Bruiser', nameIt: 'Bruto', attributes: { str: 4, dex: 2, con: 3, int: 0, wis: 1, cha: 0 }, acBonus: 2, dexCap: 3 },
        { name: 'Skirmisher', nameIt: 'Schermidore', attributes: { str: 2, dex: 4, con: 3, int: 0, wis: 1, cha: 0 }, acBonus: 3, dexCap: 5 },
    ],
    attacks: [
        { name: 'Slam', die: 'd8', damageType: 'bludgeoning', traits: ['shove'] },
        { name: 'Wisp', die: 'd6', damageType: 'cold', traits: ['agile', 'finesse'] },
    ],
};
const other: CustomOtherCompanion = {
    id: 'custom:golem-pietra', name: 'Stone Golem', nameIt: 'Golem di Pietra', description: 'Rock.', descriptionIt: 'Roccia.', traits: ['construct'],
    minLevel: 4, hp: 10, size: 'large', attributes: { str: 4, dex: -1, con: 3, int: -5, wis: 1, cha: -3 },
    ranks: { fortitude: 'expert', reflex: 'untrained', will: 'trained', perception: 'trained', unarmored: 'expert', unarmed: 'master' },
    attacks: [{ name: 'Fist', die: 'd10', damageType: 'bludgeoning', traits: [] }], senses: 'darkvision', speed: { land: 20 },
};

beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(),
    });
    resetCustomPetsCache(); resetCustomPackCache();
});
afterEach(() => { vi.unstubAllGlobals(); resetCustomPetsCache(); resetCustomPackCache(); });

describe('custom pets: store', () => {
    it('sanitizes, persists and reloads', () => {
        setCustomPets({ ...emptyCustomPets(), animalCompanions: [wolfish], familiars: [swarmy], eidolons: [spirit], others: [other] });
        resetCustomPetsCache();
        const lib = getCustomPets();
        expect(lib.animalCompanions).toHaveLength(1);
        expect(lib.eidolons[0].types).toHaveLength(2);
        expect(lib.others[0].ranks.unarmed).toBe('master');
    });

    it('rejects invalid entries (no custom: id, no name, eidolon without types)', () => {
        const { library, rejected } = sanitizeCustomPets({
            animalCompanions: [{ ...wolfish, id: 'wolf' }, { ...wolfish, name: '' }],
            eidolons: [{ ...spirit, types: [] }],
        });
        expect(library.animalCompanions).toHaveLength(0);
        expect(library.eidolons).toHaveLength(0);
        expect(rejected).toBe(3);
    });

    it('upsert / remove / unique ids', () => {
        upsertCustomPet('animalCompanions', wolfish);
        expect(makeCustomPetId('Gufo Lunare')).toBe('custom:gufo-lunare-2');
        removeCustomPet('animalCompanions', wolfish.id);
        expect(getCustomPets().animalCompanions).toHaveLength(0);
    });

    it('exports and imports with the Custom Pack file', () => {
        setCustomPets({ ...emptyCustomPets(), animalCompanions: [wolfish], eidolons: [spirit], familiars: [swarmy], others: [other] });
        const json = exportCustomPackJson();
        expect(Object.keys(exportCustomPetsSubset())).toContain('others');
        setCustomPets(emptyCustomPets());
        const result = importCustomPackJson(json);
        expect(result.ok).toBe(true);
        expect(result.added).toBe(4);
        expect(getCustomPets().eidolons[0].name).toBe('Mist Spirit');
    });
});

describe('custom pets: animal companion', () => {
    it('appears in the pickers and is assignable with computed stats', () => {
        upsertCustomPet('animalCompanions', wolfish);
        expect(getAnimalCompanionTemplates().some(t => t.id === wolfish.id)).toBe(true);
        expect(getSelectableCompanionTypes().some(t => t.id === wolfish.id)).toBe(true);
        expect(getAnimalCompanionById(wolfish.id)?.nameIt).toBe('Gufo Lunare');

        const pet = createAnimalCompanion('Ulula', wolfish.id, 3);
        expect(isAnimalCompanionPet(pet)).toBe(true);
        if (!isAnimalCompanionPet(pet)) return;
        const stats = calculateCompanionStats(pet, master(3));
        expect(stats).not.toBeNull();
        // Young: HP = 8 + (6 + Con 1) * 3 = 29; AC = 10 + Dex 3 + trained (2 + level 3) = 18
        expect(stats?.hitPoints.max).toBe(29);
        expect(stats?.armorClass).toBe(18);
        // Perception Wis 2 + 5, Reflex Dex 3 + 5, Fortitude Con 1 + 5
        expect(stats?.perception.modifier).toBe(7);
        expect(stats?.saves.reflex.modifier).toBe(8);
        expect(stats?.saves.fortitude.modifier).toBe(6);
        // Finesse talons: Dex 3 + 5 = +8, 1d6 + Str 1
        expect(stats?.attacks[0].attackBonus).toBe(8);
        expect(stats?.attacks[0].damage).toBe('1d6+1');
        expect(stats?.speed.fly).toBe(60);
        expect(stats?.skills?.some(s => s.id === 'stealth')).toBe(true);
        const names = stats?.abilities.map(a => a.name) ?? [];
        expect(names).toEqual(expect.arrayContaining(['low-light vision', 'Silent Wings', 'Distract']));
        expect(names).not.toContain('Dive'); // advanced maneuver only once nimble / savage
    });

    it('is deleted from the lists once removed, stored pets keep working until then', () => {
        upsertCustomPet('animalCompanions', wolfish);
        const pet = createAnimalCompanion('Ulula', wolfish.id, 1);
        removeCustomPet('animalCompanions', wolfish.id);
        expect(isAnimalCompanionPet(pet) && calculateCompanionStats(pet, master(1))).toBeNull();
    });
});

describe('custom pets: other companion', () => {
    it('uses its fixed ranks and ignores stage progression', () => {
        upsertCustomPet('others', other);
        const template = getAnimalCompanionById(other.id);
        expect(template?.minLevel).toBe(4);
        expect(getSelectableCompanionTypes().some(t => t.id === other.id)).toBe(false);

        const pet = createAnimalCompanion('Rocco', other.id, 5);
        if (!isAnimalCompanionPet(pet)) throw new Error('not a companion');
        const stats = calculateCompanionStats(pet, master(5));
        // Level 5: expert = 4 + 5, trained = 2 + 5, master = 6 + 5, untrained = 0
        expect(stats?.armorClass).toBe(10 + -1 + 9);
        expect(stats?.saves.fortitude.modifier).toBe(3 + 9);
        expect(stats?.saves.reflex.modifier).toBe(-1); // untrained: no level bonus
        expect(stats?.saves.will.modifier).toBe(1 + 7);
        expect(stats?.perception.modifier).toBe(1 + 7);
        expect(stats?.attacks[0].attackBonus).toBe(4 + 11);
        expect(stats?.hitPoints.max).toBe(10 + (6 + 3) * 5);
        expect(stats?.size).toBe('large');
        expect(stats?.skills).toEqual([]);
    });
});

describe('custom pets: eidolon', () => {
    it('appears in the picker and computes both types by key attribute', () => {
        upsertCustomPet('eidolons', spirit);
        expect(getEidolonTemplates().some(t => t.id === spirit.id)).toBe(true);
        expect(getEidolonById(spirit.id)?.tradition).toBe('primal');

        const str = createEidolon('Nebbi', spirit.id, 1, 'str');
        const dex = createEidolon('Nebbi', spirit.id, 1, 'dex');
        if (!isEidolonPet(str) || !isEidolonPet(dex)) throw new Error('not an eidolon');
        const sheetMaster = master(1);
        const a = calculateEidolonStats(str, sheetMaster);
        const b = calculateEidolonStats(dex, sheetMaster);
        // Level 1 unarmored defense is trained: 2 + 1. Str type: 10 + min(Dex 2, cap 3) + 2 + 3 = 17
        expect(a?.armorClass).toBe(17);
        // Dex type: 10 + min(Dex 4, cap 5) + 3 + 3 = 20
        expect(b?.armorClass).toBe(20);
        expect(a?.attributes.str).toBe(4);
        expect(b?.attributes.dex).toBe(4);
        expect(a?.speed.fly).toBe(30);
        expect(a?.size).toBe('small');
        expect(calculateEidolonStats({ ...str, data: { ...str.data, size: 'medium' } }, sheetMaster)?.size).toBe('medium');
        expect(a?.attacks[0].name).toBe('Slam');
        // Abilities follow the level: initial only at level 1, all three from 17
        expect(a?.abilities.map(x => x.name)).toEqual(['Fog Form']);
        const high = calculateEidolonStats(str, master(17));
        expect(high?.abilities.map(x => x.name)).toEqual(['Fog Form', 'Fog Step', 'Fog Lord']);
    });

    it('a single type serves both key attributes', () => {
        const single: CustomEidolon = { ...spirit, id: 'custom:uno', types: [spirit.types[0]] };
        upsertCustomPet('eidolons', single);
        const dex = createEidolon('X', single.id, 1, 'dex');
        if (!isEidolonPet(dex)) throw new Error();
        expect(calculateEidolonStats(dex, master(1))?.armorClass).toBe(17);
    });
});

describe('custom pets: specific familiar', () => {
    it('brings required abilities, specials and awarded ones outside the daily limit', () => {
        upsertCustomPet('familiars', swarmy);
        const pet = createFamiliar('Ombra', [], swarmy.id);
        if (!isFamiliarPet(pet)) throw new Error('not a familiar');
        expect(pet.data.customFamiliarId).toBe(swarmy.id);
        expect(pet.data.selectedAbilities).toEqual(expect.arrayContaining(['fam-speech', 'fam-custom-famiglio-ombra-special-0', 'fam-custom-famiglio-ombra-awarded-0']));
        expect(pet.data.abilities.some(a => a.name === 'Slip Away')).toBe(true);
        // Only the required daily ability counts against the limit
        expect(countLimitedAbilities(pet.data.selectedAbilities)).toBe(1);
        // Familiar HP = 5 x master level (same logic as the official familiars)
        expect(calculateFamiliarStats(pet, master(4)).hp).toBe(20);
    });
});

describe('custom pets: bundle in the character export', () => {
    it('bundles only the custom pets the character uses and absorbs them on import', async () => {
        const { withUsedCustomDefinitions, absorbBundledCustomDefinitions } = await import('./customPack');
        upsertCustomPet('animalCompanions', wolfish);
        upsertCustomPet('familiars', swarmy);
        const owl = createAnimalCompanion('Gufo', wolfish.id, 1);
        const exported = withUsedCustomDefinitions({ ...master(5), pets: [owl] });
        expect(exported.customPack?.animalCompanions?.map(d => d.id)).toEqual([wolfish.id]);
        expect(exported.customPack?.familiars).toBeUndefined();
        removeCustomPet('animalCompanions', wolfish.id);
        expect(getCustomPets().animalCompanions).toHaveLength(0);
        absorbBundledCustomDefinitions(JSON.parse(JSON.stringify(exported)));
        expect(getCustomPets().animalCompanions.map(d => d.id)).toEqual([wolfish.id]);
    });
});

describe('custom pets: attack damage type', () => {
    it('Italian or mixed-case names normalize to the English key', () => {
        expect(normalizeCustomPetDamageType('perforante')).toBe('piercing');
        expect(normalizeCustomPetDamageType(' Elettricità ')).toBe('electricity');
        expect(normalizeCustomPetDamageType('Vitale')).toBe('vitality');
        // la tabella unica dei tipi di danno (data/damageTypes.ts): parola ufficiale e vecchi sinonimi
        expect(normalizeCustomPetDamageType('Freddo')).toBe('cold');
        expect(normalizeCustomPetDamageType('gelo')).toBe('cold');
        expect(normalizeCustomPetDamageType('Spirituale')).toBe('spirit');
        expect(normalizeCustomPetDamageType('vitalità')).toBe('vitality');
        expect(normalizeCustomPetDamageType('Fire')).toBe('fire');
        expect(normalizeCustomPetDamageType('')).toBe('bludgeoning');
    });

    it('is normalized when the definition is sanitized', () => {
        const { library: lib } = sanitizeCustomPets({ ...emptyCustomPets(), others: [{ ...other, attacks: [{ name: 'Morso', die: 'd6', damageType: 'Perforante', traits: [] }] }] });
        expect(lib.others[0].attacks[0].damageType).toBe('piercing');
    });
});
