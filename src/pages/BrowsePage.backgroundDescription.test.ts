/** QA n257 (basso 9): il background di Sfoglia porta il testo con capoversi ed elenchi, in entrambe le lingue. */
import { describe, expect, it } from 'vitest';
import { getBackgrounds } from '../data/backgrounds';
import { loadContentTranslations } from '../data/i18n';
import { ancestries, classes } from '../data';
import { browseHtml } from './browseHtml';
import { parseDescriptionBlocks } from '../utils/richDescription';

describe('stirpi e classi: descrizione a blocchi', () => {
    it('stirpe: l\'inglese ha l\'HTML originale, l\'italiano a più capoversi si divide', () => {
        const dwarf = ancestries.find(a => a.name === 'Dwarf')!;
        expect(parseDescriptionBlocks(browseHtml(dwarf, 'en'), 'en').length).toBeGreaterThan(1);
        const azarketi = ancestries.find(a => a.name === 'Azarketi')!;
        expect(parseDescriptionBlocks(browseHtml(azarketi, 'it'), 'it').length).toBeGreaterThan(1);
    });

    it('classe: l\'inglese si divide in più blocchi', () => {
        const fighter = classes.find(c => c.name === 'Fighter')!;
        const blocks = parseDescriptionBlocks(browseHtml(fighter, 'en'), 'en');
        expect(blocks.length).toBeGreaterThan(1);
    });
});

describe('background: descrizione a blocchi', () => {
    it('l\'HTML originale arriva fino alla voce e si divide in più blocchi', async () => {
        await loadContentTranslations();
        const acrobat = getBackgrounds().find(b => b.name === 'Acrobat')!;
        for (const [language, html] of [['en', acrobat.rawDescription], ['it', acrobat.rawDescriptionIt]] as const) {
            expect(html, language).toContain('<p');
            expect(parseDescriptionBlocks(html!, language).length, language).toBeGreaterThan(1);
        }
    });
});
