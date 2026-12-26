import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { it as italian } from '../../i18n/it';
import { en } from '../../i18n/en';
import * as languageModule from '../../hooks/useLanguage';
import { loadContentTranslations } from '../../data/i18n';
import { FeatBrowser } from './FeatBrowser';

const context = vi.hoisted(() => ({ language: 'en' as 'en' | 'it' }));
// Spie sugli export di useLanguage invece di vi.mock + vi.resetModules(): con isolate:false il reset ricarica un'altra copia di
// tutto il dataset (e di React) nel worker, e ogni file lo paga in memoria e in richieste fetch (M4). La spia vale solo per questo
// file (ripristinata in afterAll) e funziona anche se FeatBrowser e' gia' in cache da un altro file.
const translate = (key: string) => (context.language === 'en' ? en : italian)[key] || key;
beforeAll(async () => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({ language: context.language, t: translate })) as never);
    vi.spyOn(languageModule, 'useLocalizedName').mockImplementation((() => (entity: { name: string; nameIt?: string }) => (context.language === 'it' ? entity.nameIt || entity.name : entity.name)) as never);
    vi.spyOn(languageModule, 'useLocalizedDescription').mockImplementation((() => (entity: { description?: string }) => entity.description ?? '') as never);
    vi.spyOn(languageModule, 'useLocalizedRawDescription').mockImplementation((() => (entity: { description?: string }) => entity.description ?? '') as never);
    await loadContentTranslations();
}, 120_000);
afterAll(() => { vi.restoreAllMocks(); });
afterEach(() => { context.language = 'en'; });

const render = () => renderToStaticMarkup(<FeatBrowser onClose={() => undefined} onSelect={() => undefined} />);
const decode = (s: string) => s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const rowNames = (markup: string) => [...markup.matchAll(/<span class="item-name">(?:<span[^>]*>[^<]*<\/span>)?([^<]+)<\/span>/g)].map(m => decode(m[1]));

describe('FeatBrowser sorts by the name shown', () => {
    it('Italian: "Nome A-Z" follows the Italian names (locale collation), not the English ones', () => {
        context.language = 'it';
        const names = rowNames(render());
        expect(names.length).toBeGreaterThan(50);
        const collator = new Intl.Collator('it');
        const sorted = [...names].sort(collator.compare);
        expect(names).toEqual(sorted);
    });
    it('English: sorted by the English names', () => {
        const names = rowNames(render());
        expect(names.length).toBeGreaterThan(50);
        expect(names).toEqual([...names].sort(new Intl.Collator('en').compare));
    });
});

describe('FeatBrowser category filters are localized', () => {
    // «Generico», come il tratto: è la parola della wiki e del glossario anche per la categoria («Talento generico», lotto 3b)
    it('Italian: Stirpe / Classe / Abilità / Generico instead of the English slugs', () => {
        context.language = 'it';
        const markup = render();
        const filters = markup.slice(markup.indexOf('category-filters'), markup.indexOf('level-filter'));
        for (const label of ['Stirpe', 'Classe', 'Abilità', 'Generico']) expect(filters).toContain(`>${label}<`);
        for (const slug of ['ancestry', 'class', 'skill', 'general']) expect(filters).not.toContain(`>${slug}<`);
    });
    it('English: Ancestry / Class / Skill / General', () => {
        const markup = render();
        const filters = markup.slice(markup.indexOf('category-filters'), markup.indexOf('level-filter'));
        for (const label of ['Ancestry', 'Class', 'Skill', 'General']) expect(filters).toContain(`>${label}<`);
    });
});
