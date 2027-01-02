import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getSpells } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { applyClassSelection, applyClassSpecializationSelection } from './characterSelections';
import {
    _resetCharacterStorageForTests, CHARACTERS_STORAGE_KEY, getCharacter, getSuccessfulSaveCount,
    refreshCharacters, sameCharacterContent,
} from './characterStorage';
import { openStoredSheet, prepareCharacterUpdate } from './characterUpdate';
import { refreshCustomLibraries, resetCustomPackCache } from './customPack';
import { resetCustomGearCache } from './customGear';
import { resetCustomPetsCache } from './customPets';
import { prepareStoredCharacter } from './prepareStoredCharacter';

const dir = join(process.cwd(), 'scripts/qa/fixtures');
const libraries = 'C-pack-custom-localstorage.json';
const read = (file: string) => JSON.parse(readFileSync(join(dir, file), 'utf8'));

function reset() {
    _resetCharacterStorageForTests();
    resetCustomPackCache();
    resetCustomGearCache();
    resetCustomPetsCache();
}
// Prima si toglie lo storage finto: resetCustomPackCache() avvisa subito chi ascolta, che altrimenti rileggerebbe da li' le librerie della
// fixture e le lascerebbe ai file dopo (`custom:test-classe` in `classProgressions`: gameRuleValidator.ratchet rosso).
afterEach(() => { vi.unstubAllGlobals(); reset(); });

const reopen = (c: Character) => prepareStoredCharacter(JSON.parse(JSON.stringify(c)));
const chooseClass = (c: Character, name: string) => prepareCharacterUpdate(applyClassSelection(c, getClassIdByName(name)!));

it('prendi e annulla la classe dopo la riapertura restituisce lo stesso blocco del Bardo', () => {
    const bard = reopen(chooseClass(createEmptyCharacter(), 'Bard'));
    const restored = chooseClass(chooseClass(bard, 'Wizard'), 'Bard');
    expect(restored.spellcasting).toBeDefined();
    expect(JSON.parse(JSON.stringify(restored.spellcasting))).toEqual(JSON.parse(JSON.stringify(bard.spellcasting)));
});

it('tolta e ripresa la Dedizione del Furiasangue il blocco coincide con quello riaperto', () => {
    const barbarian = chooseClass({ ...createEmptyCharacter(), level: 2 }, 'Barbarian');
    const instinct = (c: Character, id: string) => prepareCharacterUpdate(applyClassSpecializationSelection(c, id));
    const bloodrager = reopen(instinct(barbarian, 'instinct_bloodrager'));
    const other = instinct(bloodrager, 'instinct_animal');
    expect(other.spellcasting?.archetypeCasting).toBeUndefined();
    const restored = instinct(other, 'instinct_bloodrager');
    expect(restored.spellcasting?.archetypeCasting).toBe('Bloodrager Archetype');
    expect(JSON.parse(JSON.stringify(restored.spellcasting))).toEqual(JSON.parse(JSON.stringify(bloodrager.spellcasting)));
});

it('ricalcolo e riapertura conservano gli incantesimi distintivi e intensificati salvati', () => {
    const bard = chooseClass({ ...createEmptyCharacter(), level: 5 }, 'Bard');
    const signature = getSpells().find(s => s.name === 'Soothe')!.id;
    const spellId = getSpells().find(s => s.name === 'Fear')!.id;
    const saved = { signatureSpells: [signature], heightenedSpells: [{ spellId, heightenedLevel: 3 }] };
    const c = prepareCharacterUpdate({ ...bard, spellcasting: {
        ...bard.spellcasting!, knownSpells: [signature, spellId], ...saved,
    } });
    expect(c.spellcasting).toMatchObject(saved);
    expect(reopen(c).spellcasting).toMatchObject(saved);
});

it('tutte le fixture QA, anche senza id di copia, sono stabili alla riapertura e al nuovo avviso', () => {
    const disk = new Map<string, string>(Object.entries(read(libraries)));
    vi.stubGlobal('localStorage', {
        getItem: (key: string) => disk.get(key) ?? null,
        setItem: (key: string, value: string) => disk.set(key, value),
        removeItem: (key: string) => disk.delete(key),
    });
    reset();
    const open = (id: string) => {
        refreshCharacters();
        refreshCustomLibraries();
        return openStoredSheet(getCharacter(id)!);
    };
    for (const file of readdirSync(dir).filter(name => name.endsWith('.json') && name !== libraries)) {
        const data: Character | Character[] = read(file);
        for (const pg of [data].flat()) {
            for (const old of [false, true]) {
                if (old) {
                    for (const item of pg.equipment ?? []) delete item.instanceId;
                    delete pg.equippedArmorInstanceId;
                    delete pg.equippedShieldInstanceId;
                }
                const label = file + (old ? ' senza id' : '');
                disk.set(CHARACTERS_STORAGE_KEY, JSON.stringify([pg]));
                refreshCharacters();
                // Storage extracts bundled definitions before the page receives the character.
                const original = getCharacter(pg.id)!;
                const before = getSuccessfulSaveCount();
                const opened = open(pg.id);
                const writes = getSuccessfulSaveCount();
                expect(writes - before, label).toBeLessThanOrEqual(1);
                expect(getCharacter(pg.id)?.updatedAt, label).toBe(pg.updatedAt);
                expect(sameCharacterContent(opened, getCharacter(pg.id)!), label).toBe(true);
                // Reopen from disk, handle a separate notice, then compare to the untouched remote original.
                for (const next of [open(pg.id), open(pg.id), prepareStoredCharacter(original)]) {
                    expect(sameCharacterContent(opened, next), label).toBe(true);
                }
                expect(getSuccessfulSaveCount(), label).toBe(writes);
            }
        }
    }
}, 180000);
