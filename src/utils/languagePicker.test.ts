import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import { LANGUAGE_REGISTRY } from '../data/languages';
import { availableLanguages } from './characterChoices';
import { applyLanguageSlot, buildLanguagePickerRows, filterLanguagePickerRows, normalizeLanguageSearch } from './languagePicker';

const rows = (language: string, patch: Partial<Parameters<typeof buildLanguagePickerRows>[0]> = {}) =>
    buildLanguagePickerRows({ fixed: ['Common'], takenElsewhere: [], current: '', language, ...patch });
const all = { search: '', rarity: 'all' as const, hideKnown: false };

describe('language picker rows', () => {
    it.each(['en', 'it'])('lists every language in alphabetical order of the %s name', language => {
        const labels = rows(language).map(r => r.label);
        const collator = new Intl.Collator(language, { sensitivity: 'base' });
        expect(labels).toEqual([...labels].sort(collator.compare));
        expect(labels).toHaveLength(LANGUAGE_REGISTRY.length);
    });

    it('uses Italian names in Italian (stored value stays the English name) and sorts "Lingua d\'Ombra" under L', () => {
        const it = rows('it');
        const shadow = it.find(r => r.value === 'Shadowtongue')!;
        expect(shadow.label).toBe("Lingua d'Ombra");
        expect(it.findIndex(r => r.label === "Lingua d'Ombra")).toBeGreaterThan(it.findIndex(r => r.label === 'Kholo'));
        expect(it.findIndex(r => r.label === "Lingua d'Ombra")).toBeLessThan(it.findIndex(r => r.label === 'Mwangi'));
    });

    it('offers exactly the stored values the old dropdown offered', () => {
        expect(rows('en', { fixed: [] }).map(r => r.value).sort()).toEqual(availableLanguages([]).sort());
    });

    it('marks fixed and other-slot languages instead of making them pickable', () => {
        const list = rows('en', { fixed: ['Common'], takenElsewhere: ['draconic'], current: 'Elven' });
        expect(list.find(r => r.value === 'Common')?.state).toBe('fixed');
        expect(list.find(r => r.value === 'Draconic')?.state).toBe('taken');
        expect(list.find(r => r.value === 'Elven')?.state).toBe('free');
        const hidden = filterLanguagePickerRows(list, { ...all, hideKnown: true }).map(r => r.value);
        expect(hidden).not.toContain('Common');
        expect(hidden).not.toContain('Draconic');
        expect(hidden).toContain('Elven');
        // switched off: still listed, but with a non-free state
        expect(filterLanguagePickerRows(list, all).filter(r => r.state !== 'free').map(r => r.value).sort()).toEqual(['Common', 'Draconic']);
    });

    it('keeps a current value that is not in the registry (imported custom language)', () => {
        const list = rows('it', { current: 'Klingon' });
        expect(list.find(r => r.value === 'Klingon')).toMatchObject({ state: 'free', rarity: 'other' });
    });
});

describe('language picker filters', () => {
    it('searches Italian and English names, accent- and case-insensitively', () => {
        const list = rows('it');
        expect(filterLanguagePickerRows(list, { ...all, search: 'OSIRIANO' }).map(r => r.value)).toEqual(['Osiriani', 'Ancient Osiriani']); // Osiriano, Osiriano Antico
        expect(filterLanguagePickerRows(list, { ...all, search: 'ctonio' }).map(r => r.value)).toEqual(['Chthonian']);
        expect(filterLanguagePickerRows(list, { ...all, search: 'chthon' }).map(r => r.value)).toEqual(['Chthonian']);
        expect(filterLanguagePickerRows(list, { ...all, search: 'zzzz' })).toEqual([]);
        expect(normalizeLanguageSearch(' Àé ')).toBe('ae');
    });

    it('filters by rarity', () => {
        const list = rows('en');
        const rare = filterLanguagePickerRows(list, { ...all, rarity: 'rare' });
        expect(rare.length).toBeGreaterThan(10);
        expect(rare.every(r => r.rarity === 'rare')).toBe(true);
        expect(filterLanguagePickerRows(list, { ...all, rarity: 'secret' }).map(r => r.value)).toEqual(['Wildsong']);
        expect(filterLanguagePickerRows(list, { ...all, rarity: 'common' }).map(r => r.value)).toContain('Draconic');
    });
});

describe('language slot save', () => {
    const choices = { fixedLanguages: ['Common'], chosenLanguages: ['Draconic', 'Elven'], totalSlots: 3 };
    const character = { ...createEmptyCharacter(), chosenLanguages: ['Draconic', 'Elven'] };

    it('puts the picked English name in its slot and keeps the others unchanged', () => {
        expect(applyLanguageSlot(character, choices, 2, 'Iruxi')).toEqual(['Draconic', 'Elven', 'Iruxi']);
        expect(applyLanguageSlot(character, choices, 0, 'Dwarven')).toEqual(['Dwarven', 'Elven']);
    });

    it('empties a slot and keeps choices beyond the active slots', () => {
        expect(applyLanguageSlot(character, choices, 1, '')).toEqual(['∅2', 'Draconic']); // the second slot stays empty (chosenLanguages.ts)
        const shrunk = { fixedLanguages: ['Common'], chosenLanguages: ['Draconic'], totalSlots: 1 };
        const many = { ...createEmptyCharacter(), chosenLanguages: ['Draconic', 'Elven', 'Iruxi'] };
        expect(applyLanguageSlot(many, shrunk, 0, 'Dwarven')).toEqual(['Dwarven', 'Elven', 'Iruxi']);
    });
});
