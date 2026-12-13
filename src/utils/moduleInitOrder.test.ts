import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';

/**
 * Regression: the production build crashed at start-up with "Cannot access 'Z' before initialization" because a module-level
 * constant of pf2eAnnotationParser (REPEAT_MARKER) was declared after the function that uses it while the loader initialised
 * (circular import parser -> translations -> loader -> parser). Importing the parser FIRST, with fresh module state, reproduces
 * that evaluation order: no top-level use of a not-yet-initialised binding may throw.
 */
describe('module initialisation order (TDZ)', { timeout: 120000 }, () => {
    afterEach(() => { vi.resetModules(); });

    it('imports the annotation parser first, then the loader, without ReferenceError', async () => {
        vi.resetModules();
        const parser = await import('./pf2eAnnotationParser');
        const loader = await import('../data/pf2e-loader');
        expect(parser.cleanInlineCommands('for [[/r 1d4 #rounds]] rounds.', 'en')).toBe('for 1d4 rounds.');
        expect(loader.getFeats().length).toBeGreaterThan(100);
    });

    it('imports the loader first, then the parser, without ReferenceError', async () => {
        vi.resetModules();
        const loader = await import('../data/pf2e-loader');
        const parser = await import('./pf2eAnnotationParser');
        expect(loader.getSpells().length).toBeGreaterThan(100);
        expect(parser.cleanInlineCommands('[[/r 2d6 #damage]] damage', 'en')).toBe('2d6 damage');
    });

    it('imports the rich description module first without ReferenceError', async () => {
        vi.resetModules();
        const rich = await import('./richDescription');
        expect(rich.parseDescriptionBlocks('<p>One.</p>', 'en')).toEqual([{ type: 'paragraph', text: 'One.' }]);
    });
});

/**
 * vite.config.ts manualChunks puts classFeatures / classProgressions / classSpecializations / classResourceTemplates in the
 * "class-data" chunk, and classSpecializations cleans descriptions (pf2e-loader -> parser) while its module initialises.
 * If the parser, the embed resolver or the rich-description module imported anything from "class-data" (or the loader),
 * the two chunks would form a cycle and the production build would run that cleaning before the parser's own constants
 * exist ("Cannot access 'x' before initialization", blank page). Vitest cannot reproduce chunk cycles, so check the imports.
 */
describe('no import from the class-data chunk or the loader in the description pipeline', () => {
    const FORBIDDEN = /classFeatures|classProgressions|classSpecializations|classResourceTemplates|pf2e-loader/;
    it.each(['pf2eAnnotationParser.ts', 'embedResolver.ts', 'richDescription.ts', 'foundryFormulaText.ts'])('%s', (file) => {
        const source = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8');
        const imports = [...source.matchAll(/^import\s(?!type\b)[^;]*?from\s+'([^']+)'/gm)].map(match => match[1]);
        expect(imports.filter(path => FORBIDDEN.test(path))).toEqual([]);
    });
});
