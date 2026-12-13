import { describe, it, expect } from 'vitest';
import {
    LANGUAGE_REGISTRY, canonicalLanguageName, getLanguageInfo, languageLabel, languageNamesByRarity, languageSlug,
} from './languages';
import { availableLanguages, setChosenLanguage, LANGUAGE_NAMES_IT } from '../utils/characterChoices';
import { computeLanguages, dedupeLanguages } from '../utils/ancestryBackgroundEffects';

type Raw = { system?: { languages?: { value?: string[] }; additionalLanguages?: { value?: string[] }; rules?: Array<{ path?: string; value?: { slug?: string } }> } };
const ancestryFiles = import.meta.glob('./pf2e/{ancestries,heritages,backgrounds,feats}/**/*.json', { eager: true, import: 'default' }) as Record<string, Raw>;

describe('language registry', () => {
    it('has unique slugs and an Italian name for every language', () => {
        const slugs = LANGUAGE_REGISTRY.map(l => l.slug);
        expect(new Set(slugs).size).toBe(slugs.length);
        for (const l of LANGUAGE_REGISTRY) expect(l.nameIt.trim().length, l.slug).toBeGreaterThan(0);
    });

    it('covers every language used by the bundled ancestry / heritage / background / feat data', () => {
        const used = new Set<string>();
        for (const raw of Object.values(ancestryFiles)) {
            const s = raw?.system;
            for (const l of [...(s?.languages?.value ?? []), ...(s?.additionalLanguages?.value ?? [])]) used.add(l);
            for (const r of s?.rules ?? []) if (r.path === 'system.build.languages.granted' && r.value?.slug) used.add(r.value.slug);
        }
        expect(used.size).toBeGreaterThan(20);
        expect([...used].filter(l => !getLanguageInfo(l))).toEqual([]);
    });

    it('lists Iruxi and the other regional/rare languages that used to be missing', () => {
        for (const slug of ['iruxi', 'hallit', 'vanara', 'tripkee', 'kibwani', 'ancient-osiriani', 'elder-thing', 'wildsong']) {
            expect(getLanguageInfo(slug), slug).toBeDefined();
        }
        expect(getLanguageInfo('iruxi')).toMatchObject({ name: 'Iruxi', rarity: 'uncommon', nameIt: 'Iruxi' });
        expect(languageNamesByRarity('common')).toHaveLength(11);
        expect(languageNamesByRarity('secret')).toEqual(['Wildsong']);
    });

    it('normalises slug, name and case spellings to the same stored name', () => {
        expect(canonicalLanguageName('ancient-osiriani')).toBe('Ancient Osiriani');
        expect(canonicalLanguageName('Ancient Osiriani')).toBe('Ancient Osiriani');
        expect(canonicalLanguageName('IRUXI')).toBe('Iruxi');
        expect(canonicalLanguageName('homebrew')).toBe('Homebrew');
        expect(languageSlug(' Elder Thing ')).toBe('elder-thing');
        expect(dedupeLanguages(['elder-thing', 'Elder Thing', 'iruxi'])).toEqual(['Elder Thing', 'Iruxi']);
    });

    it('labels in both languages, tagging rare/secret ones only when asked', () => {
        expect(languageLabel('Iruxi', 'it')).toBe('Iruxi');
        expect(languageLabel('Draconic', 'it')).toBe('Draconico');
        expect(languageLabel('Ancient Osiriani', 'it', true)).toBe('Osiriano Antico (rara)');
        expect(languageLabel('Wildsong', 'en', true)).toBe('Wildsong (secret)');
        expect(languageLabel('Iruxi', 'en', true)).toBe('Iruxi');
        expect(languageLabel('Unknown Tongue', 'it')).toBe('Unknown Tongue');
        expect(LANGUAGE_NAMES_IT['Shadowtongue']).toBe("Lingua d'Ombra");
    });
});

describe('language choices', () => {
    it('offers every language that is not already known, keeping the slot own value', () => {
        const all = availableLanguages([]);
        expect(all).toContain('Iruxi');
        expect(all).toContain('Elder Thing');
        expect(all.indexOf('Common')).toBeLessThan(all.indexOf('Iruxi'));
        const some = availableLanguages(['Common', 'iruxi', 'elder-thing']);
        expect(some).not.toContain('Iruxi');
        expect(some).not.toContain('Elder Thing');
        expect(availableLanguages(['Iruxi'], 'iruxi')).toContain('Iruxi');
    });

    it('does not store the same language twice under different spellings', () => {
        expect(setChosenLanguage(['Elder Thing'], 1, 'elder-thing')).toEqual(['Elder Thing']);
    });

    it('a chosen Iruxi fills a free slot and is not counted twice when the ancestry already grants it', () => {
        const base = { ancestryLanguages: ['common'], heritageGranted: [], featGranted: [], intMod: 2 };
        const picked = computeLanguages({ ...base, chosenLanguages: ['Iruxi', 'Elder Thing'] });
        expect(picked.languages).toEqual(['Common', 'Iruxi', 'Elder Thing']);
        expect(picked.unassignedSlots).toBe(0);
        const granted = computeLanguages({ ...base, ancestryLanguages: ['common', 'iruxi'], chosenLanguages: ['Iruxi'] });
        expect(granted.chosenLanguages).toEqual([]);
        expect(granted.unassignedSlots).toBe(2);
    });
});
