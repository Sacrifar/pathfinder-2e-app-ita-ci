import { describe, it, expect } from 'vitest';
import { normalizeLoreName } from './ancestryBackgroundEffects';
import { loreDisplayName } from '../components/desktop/levelSections';
import { languageLabel } from '../data/languages';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';

describe('normalizeLoreName', () => {
    it('turns the Italian "Lore del X" form into "X Lore"', () => {
        expect(normalizeLoreName('Lore del Gelato QA')).toBe('Gelato QA Lore');
        // QA n265: a known Italian subject is saved as the English Lore, the same row as «Warfare Lore»
        expect(normalizeLoreName('Lore della Guerra')).toBe('Warfare Lore');
    });
    it('handles the English forms and a bare subject', () => {
        expect(normalizeLoreName('Lore of the Sea')).toBe('Sea Lore');
        expect(normalizeLoreName('warfare')).toBe('Warfare Lore');
        expect(normalizeLoreName('Warfare Lore')).toBe('Warfare Lore');
        expect(normalizeLoreName('')).toBe('');
    });
});

describe('loreDisplayName', () => {
    it('never repeats the Lore suffix and never shows a raw lowercase name', () => {
        expect(loreDisplayName('Lore del Gelato QA', 'en')).toBe('Gelato QA Lore');
        expect(loreDisplayName('warfare', 'en')).toBe('Warfare Lore');
        expect(loreDisplayName('Lore del Gelato QA', 'it')).toBe('Conoscenza (Gelato QA)');
        expect(loreDisplayName('warfare', 'it')).toBe('Conoscenza (Guerra)');
    });
});

describe('TopBar languages block', () => {
    it('is labelled "Lingue" in Italian and "Languages" in English', () => {
        expect(itDict['stats.languages']).toBe('Lingue');
        expect(enDict['stats.languages']).toBe('Languages');
    });
    it('shows each language by its localized name', () => {
        expect(languageLabel('Common', 'it')).not.toBe('');
        expect(languageLabel('Common', 'en')).toBe('Common');
        expect(['Common', 'Elven'].map(l => languageLabel(l, 'it')).join(', ')).toBe(`${languageLabel('Common', 'it')}, ${languageLabel('Elven', 'it')}`);
    });
});
