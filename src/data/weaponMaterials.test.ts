import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ALL_MATERIALS, CANONICAL_MATERIALS } from './weaponMaterials';

describe('canonical material catalog', () => {
    it.each([
        ['dawnsilver', 'dawnsilver-chunk', 'Chunk'], ['duskwood', 'duskwood-branch', 'Branch'],
        ['peachwood', 'peachwood-branch', 'Branch'], ['keepStone', 'keep-stone-chunk', 'Chunk'],
        ['siccatite', 'siccatite-chunk', 'Chunk'], ['sisterstone', 'sisterstone-chunk', 'Chunk'],
        ['sovereignSteel', 'sovereign-steel-chunk', 'Chunk'], ['throneglass', 'materials/throneglass-shard', 'Shard'],
    ])('%s retains its bundled material identity, rarity and traits', (key, file, form) => {
        // Read the source for provenance checks; runtime game data still goes through the loader/barrel.
        const source = JSON.parse(readFileSync(new URL(`./pf2e/equipment/${file}.json`, import.meta.url), 'utf8'));
        expect(ALL_MATERIALS[key]).toMatchObject({
            id: key, name: source.name.replace(` ${form}`, ''),
            rarity: source.system.traits.rarity, traits: source.system.traits.value,
        });
        // This import priority adds identities, not new automatic material effects.
        expect(CANONICAL_MATERIALS[key].effects).toBeUndefined();
    });

    it('CR14: duskwood is «Legno Crepuscolare» in Italian and stays Duskwood in English (id unchanged)', () => {
        const duskwood = ALL_MATERIALS.duskwood;
        expect(duskwood.id).toBe('duskwood');
        expect(duskwood.name).toBe('Duskwood');
        expect(duskwood.nameIt).toBe('Legno Crepuscolare');
        // the select label (ArmorOptionsModal): language === 'it' && nameIt ? nameIt : name
        const label = (language: 'it' | 'en') => (language === 'it' && duskwood.nameIt ? duskwood.nameIt : duskwood.name);
        expect(label('it')).toBe('Legno Crepuscolare');
        expect(label('en')).toBe('Duskwood');
    });

    it('fix-materiali-it: la voce legacy darkwood (nome pre-Remaster di duskwood) è «Legno Crepuscolare» in italiano, mai «Legno Scuro»; in inglese resta Darkwood', () => {
        const darkwood = ALL_MATERIALS.darkwood;
        expect(darkwood.id).toBe('darkwood');
        expect(darkwood.name).toBe('Darkwood');
        expect(darkwood.nameIt).toBe(ALL_MATERIALS.duskwood.nameIt);
        expect(darkwood.nameIt).toBe('Legno Crepuscolare');
        expect(darkwood.descriptionIt).toContain('legno crepuscolare');
        expect(darkwood.descriptionIt).not.toMatch(/legno scuro/i);
    });

    it('CR14: Italian i18n JSON values never contain «duskwood» (only English keys do)', () => {
        // collects the string VALUES (keys are English by design) of a nested JSON
        const stringValues = (node: unknown): string[] =>
            typeof node === 'string' ? [node] : node && typeof node === 'object' ? Object.values(node).flatMap(stringValues) : [];
        for (const file of ['equipment', 'equipment-combat', 'feats', 'spells', 'actions', 'conditions', 'backgrounds']) {
            const json: unknown = JSON.parse(readFileSync(new URL(`./i18n/${file}.it.json`, import.meta.url), 'utf8'));
            // the English check label inside an @Check[...|name:...] annotation is not display text of the material
            const values = stringValues(json).map(v => v.replace(/@Check\[[^\]]*\]/g, ''));
            expect(values.filter(v => /duskwood/i.test(v)).length, file).toBe(0);
        }
        const equipment = JSON.parse(readFileSync(new URL('./i18n/equipment.it.json', import.meta.url), 'utf8')) as { names: Record<string, string> };
        expect(equipment.names['Duskwood Branch']).toBe('Ramo di Legno Crepuscolare');
    });

    it('retains legacy material keys for stored characters', () => {
        for (const key of ['mithral', 'darkwood', 'siccatiteHot', 'siccatiteCold']) {
            expect(ALL_MATERIALS[key].id).toBe(key);
        }
    });
});
