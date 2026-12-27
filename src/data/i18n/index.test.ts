import { describe, it, expect, vi } from 'vitest';

// Processo a parte (`npm run test:isolated`, vitest.isolated.config.ts): il test verifica lo stato INIZIALE del modulo (mappe vuote,
// poi riempite sul posto), che in un worker condiviso (isolate:false) e' gia' riempito da src/testSetup.ts prima di ogni file.
// Prima ripartiva con vi.resetModules() (ricaricando un'altra copia dei JSON nel worker, M5 memoria); ora il processo e' fresco di suo.
// Il secondo caso usa vi.resetModules() apposta: qui costa solo a questo processo (l'ordine dei due conta, il primo vuole il modulo nuovo).
describe('lazy Italian content translations', () => {
    it('starts empty, then fills in place after loading (idempotent)', async () => {
        const { areContentTranslationsLoaded, contentTranslationFiles, loadContentTranslations, loadFeatNamesForBackgrounds } = await import('./index');
        expect(areContentTranslationsLoaded()).toBe(false);
        expect(Object.keys(contentTranslationFiles.feat.names).length).toBe(0);
        // EN with a saved custom background: names suffice and must not suppress the later switch to IT.
        await loadFeatNamesForBackgrounds();
        expect(contentTranslationFiles.feat.names.Toughness).toBe('Robustezza');
        expect(Object.keys(contentTranslationFiles.feat.descriptions)).toHaveLength(0);
        expect(areContentTranslationsLoaded()).toBe(false);
        const p = loadContentTranslations();
        expect(loadContentTranslations()).toBe(p);
        await p;
        expect(areContentTranslationsLoaded()).toBe(true);
        expect(Object.keys(contentTranslationFiles.feat.names).length).toBeGreaterThan(100);
        expect(Object.keys(contentTranslationFiles.spell.descriptions).length).toBeGreaterThan(100);
        // equipment-combat.it.json (armi/armature/scudi) è fuso nella categoria equipment
        expect(contentTranslationFiles.equipment.descriptions['SzUynRs4HVtnpnel']).toContain('ripetitrice ad aria');
    }, 60_000);

    // Con isolate:false la copia rivalutata del loader resta nel worker per i file dopo: se all'import (data/index.ts chiama
    // getBackgrounds() subito) non trovasse le traduzioni, la sua cache resterebbe solo inglese per tutti
    // (BrowsePage.backgroundDescription.test.ts rosso in CI dopo AllyOffersSection.test.tsx).
    it('a re-evaluated loader copy (vi.resetModules) builds its cache in Italian without reloading the translations', async () => {
        await (await import('./index')).loadContentTranslations();
        vi.resetModules();
        const { getBackgrounds } = await import('../pf2e-loader');
        const acrobat = getBackgrounds().find(b => b.name === 'Acrobat')!;
        expect(acrobat.nameIt).toBe('Acrobata');
        expect(acrobat.rawDescriptionIt).toContain('<p');
    }, 60_000);
});
