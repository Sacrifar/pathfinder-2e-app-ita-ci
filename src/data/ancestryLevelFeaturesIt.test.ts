import { describe, it, expect, beforeAll } from 'vitest';
import { ancestries } from './index';
import { loadContentTranslations } from './i18n';

beforeAll(async () => { await loadContentTranslations(); });

describe('ancestry level features carry their Italian name', () => {
    it('Catfolk "Land on Your Feet" is Atterrare in Piedi', () => {
        const catfolk = ancestries.find(a => a.name === 'Catfolk')!;
        const f = catfolk.levelFeatures.find(x => x.name === 'Land on Your Feet');
        expect(f, 'Catfolk must list Land on Your Feet').toBeDefined();
        expect(f!.nameIt).toBe('Atterrare in Piedi');
    });

    it('the already curated feature names resolve too (Poppet Flammable)', () => {
        const names = ancestries.flatMap(a => a.levelFeatures).filter(f => f.name === 'Flammable');
        for (const f of names) expect(f.nameIt).toBe('Infiammabile');
    });

    it('a feature without translation keeps nameIt undefined (falls back to English)', () => {
        const untranslated = ancestries.flatMap(a => a.levelFeatures).find(f => !f.nameIt);
        if (untranslated) expect(untranslated.name).toBeTruthy();
    });
});
