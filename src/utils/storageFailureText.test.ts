import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { describeFailedCustomKeys, FAILED_KEY_CATEGORIES, failedKeyCategories } from './storageFailureText';
import { GM_MONSTERS_KEY } from './gmMonsterStorage';
import { GM_MONSTER_TOMBSTONES_KEY } from './gmMonsterSync';
import { GM_ITEM_LIBRARY_KEY } from './gmItemLibrary';
import { GM_ITEM_LIBRARY_TOMBSTONES_KEY } from './gmItemLibrarySync';
import { GM_ENCOUNTER_LIBRARY_KEY } from './gmEncounterLibrary';
import { GM_ENCOUNTER_TOMBSTONES_KEY } from './gmEncounterLibrarySync';
import { OUTBOX } from '../services/gmSession';
import { PENDING_DELETES_KEY, PENDING_SAVES_KEY } from './characterStorage';
import { CUSTOM_GEAR_STORAGE_KEY } from './customGear';
import { CUSTOM_PACK_STORAGE_KEY } from './customPack';
import { CUSTOM_PETS_STORAGE_KEY } from './customPets';

const tEn = (k: string) => en[k] ?? k;
const tIt = (k: string) => itDict[k] ?? k;

describe('testo dell\'avviso di memoria piena per le chiavi fallite', () => {
    it('nomina il bestiario GM e i salvataggi cloud dei personaggi (it)', () => {
        const text = describeFailedCustomKeys([GM_MONSTERS_KEY, 'pf2e-pending-saves'], tIt);
        expect(text).toContain('bestiario');
        expect(text).toContain('salvataggi cloud dei personaggi');
        expect(text).not.toContain('compagni');
        expect(text).not.toContain('{');
    });

    it('nomina il bestiario GM e i salvataggi cloud dei personaggi (en)', () => {
        const text = describeFailedCustomKeys([GM_MONSTERS_KEY, 'pf2e-pending-saves'], tEn);
        expect(text).toContain('GM bestiary');
        expect(text).toContain('characters\' cloud saves');
        expect(text).not.toContain('companions');
        expect(text).not.toContain('{');
    });

    it('chiave sconosciuta: testo generico, senza categorie inventate', () => {
        expect(describeFailedCustomKeys(['lib'], tIt)).toBe(itDict['storageError.customUnsaved']);
        expect(describeFailedCustomKeys(['lib'], tEn)).toBe(en['storageError.customUnsaved']);
        expect(describeFailedCustomKeys([], tEn)).toBe(en['storageError.customUnsaved']);
    });

    it('chiave nota + sconosciuta: nomina la nota e aggiunge «altri dati»', () => {
        const text = describeFailedCustomKeys(['pf2e-custom-gear', 'lib'], tEn);
        expect(text).toContain('custom items');
        expect(text).toContain(en['storageError.cat.other']);
    });

    it('i nomi delle chiavi nel modulo coincidono con le costanti dei moduli di storage', () => {
        const expected: Record<string, string> = {
            [CUSTOM_GEAR_STORAGE_KEY]: 'customGear',
            [CUSTOM_PACK_STORAGE_KEY]: 'customPack',
            [CUSTOM_PETS_STORAGE_KEY]: 'customPets',
            [GM_MONSTERS_KEY]: 'gmMonsters',
            [GM_MONSTER_TOMBSTONES_KEY]: 'gmMonsters',
            [GM_ITEM_LIBRARY_KEY]: 'gmItems',
            [GM_ITEM_LIBRARY_TOMBSTONES_KEY]: 'gmItems',
            [GM_ENCOUNTER_LIBRARY_KEY]: 'gmEncounters',
            [GM_ENCOUNTER_TOMBSTONES_KEY]: 'gmEncounters',
            [PENDING_SAVES_KEY]: 'characterSaves',
            [PENDING_DELETES_KEY]: 'characterDeletes',
            [OUTBOX]: 'sessionRolls',
        };
        for (const [key, category] of Object.entries(expected)) {
            expect(failedKeyCategories([key]).categories, `${key} -> ${category}`).toEqual([category]);
        }
    });

    it('ogni categoria ha il nome in en e in it; categorie senza duplicati', () => {
        for (const category of new Set(Object.values(FAILED_KEY_CATEGORIES))) {
            expect(en[`storageError.cat.${category}`], category).toBeTruthy();
            expect(itDict[`storageError.cat.${category}`], category).toBeTruthy();
        }
        expect(failedKeyCategories([GM_MONSTERS_KEY, GM_MONSTER_TOMBSTONES_KEY]).categories).toEqual(['gmMonsters']);
    });
});
