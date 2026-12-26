import { describe, it, expect } from 'vitest';
import { ancestries, heritages } from './index';

/** Italian coverage of the 8.7.0 Feybound ancestries and heritages (unofficial translation, see docs/GLOSSARIO-IT.md). */
describe('8.7.0 Feybound translations', () => {
    it.each(['Faun', 'Gremlin', 'Nymph'])('the %s ancestry has an Italian description', name => {
        const a = ancestries.find(x => x.name === name);
        expect(a, name).toBeDefined();
        expect(a!.descriptionIt?.length ?? 0).toBeGreaterThan(40);
    });

    it('every Faun, Gremlin, Nymph and Fadrim heritage has an Italian name and description', () => {
        const feybound = heritages.filter(h => ['faun', 'gremlin', 'nymph'].includes(h.ancestrySlug ?? '') || h.name === 'Fadrim');
        expect(feybound.length).toBeGreaterThanOrEqual(20);
        for (const h of feybound) {
            expect(h.nameIt, h.name).toBeTruthy();
            expect(h.descriptionIt?.length ?? 0, h.name).toBeGreaterThan(40);
        }
    });

    it('the new Sprite heritages follow the "Spiritello <nome>" scheme and have a description', () => {
        const names: Record<string, string> = {
            'Draxie Sprite': 'Spiritello Draxie', 'Kaztili Sprite': 'Spiritello Kaztili', 'Kirakor Sprite': 'Spiritello Kirakor',
            'Melixie Sprite': 'Spiritello Melixie', 'Murxie Sprite': 'Spiritello Murxie', 'Nyktera Sprite': 'Spiritello Nyktera',
        };
        for (const [en, it] of Object.entries(names)) {
            const h = heritages.find(x => x.name === en);
            expect(h, en).toBeDefined();
            expect(h!.nameIt, en).toBe(it);
            expect(h!.descriptionIt?.length ?? 0, en).toBeGreaterThan(40);
        }
        expect(heritages.find(h => h.name === 'Firefly Sprite')?.nameIt).toBe('Spiritello Lucciola');
    });

    it('uses "Truffatore" for the Trickster muse wherever it is translated', async () => {
        const { loadContentTranslations } = await import('./i18n');
        await loadContentTranslations();
        const { getFeats } = await import('./pf2e-loader');
        const { getContentNameIt } = await import('./translations');
        const names = getFeats().filter(f => f.name === 'Faceless Trickster' || f.name === 'Trickster Fadrim' || f.name === 'Auf Fadrim');
        expect(names.map(f => getContentNameIt('feat', f.name)).sort()).toEqual(['Fadrim Auf', 'Fadrim Truffatore', 'Truffatore Senza Volto']);
    });
});
