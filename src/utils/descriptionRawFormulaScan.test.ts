import { beforeAll, describe, expect, it } from 'vitest';
import { cleanDescriptionForDisplay, getActions, getFeats, getSpells } from '../data/pf2e-loader';
import { contentTranslationFiles, loadContentTranslations, type ContentCategory } from '../data/i18n';

/**
 * Whole-dataset scan: no visible description (spells, feats, actions; EN + IT) may keep raw Foundry
 * formula syntax (`ceil(`, `floor(`, `max(`, `ternary(`, `@item.`, `@actor.`) after cleanDescriptionForDisplay.
 * EN comes from the loaders; IT straight from the bulk translation files (independent of loader caches).
 */
const RAW_FORMULA = /\b(?:ceil|floor|max|min|ternary|resolve|gte|gt|lte|lt)\s*\(|@item\.|@actor\./;

interface Described {
    name: string;
    description: string;
    rawDescription?: string;
}

function offendersIn(label: string, text: string): string[] {
    const match = RAW_FORMULA.exec(text);
    return match ? [`${label}: …${text.slice(Math.max(0, match.index - 40), match.index + 60)}…`] : [];
}

function scanEnglish(entities: Described[]) {
    return entities.flatMap(entity => offendersIn(`${entity.name} [en]`, cleanDescriptionForDisplay(entity.rawDescription || entity.description, 'en')));
}

function scanItalian(category: ContentCategory) {
    return Object.entries(contentTranslationFiles[category].descriptions)
        .flatMap(([id, html]) => offendersIn(`${category} ${id} [it]`, cleanDescriptionForDisplay(html, 'it')));
}

describe('no raw formulas in visible descriptions', () => {
    beforeAll(async () => { await loadContentTranslations(); });

    it('spells (EN)', () => { expect(scanEnglish(getSpells() as unknown as Described[])).toEqual([]); });
    it('feats (EN)', () => { expect(scanEnglish(getFeats() as unknown as Described[])).toEqual([]); });
    it('actions (EN)', () => { expect(scanEnglish(getActions() as unknown as Described[])).toEqual([]); });
    it('spells (IT)', () => { expect(scanItalian('spell')).toEqual([]); });
    it('feats (IT)', () => { expect(scanItalian('feat')).toEqual([]); });
    it('actions (IT)', () => { expect(scanItalian('action')).toEqual([]); });
    it('the Italian translation files are actually loaded', () => {
        expect(Object.keys(contentTranslationFiles.feat.descriptions).length).toBeGreaterThan(1000);
        expect(Object.keys(contentTranslationFiles.spell.descriptions).length).toBeGreaterThan(500);
    });
});
