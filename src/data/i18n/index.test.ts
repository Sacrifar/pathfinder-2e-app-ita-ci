import { describe, it, expect } from 'vitest';

// Processo a parte (`npm run test:isolated`, vitest.isolated.config.ts): il test verifica lo stato INIZIALE del modulo (mappe vuote,
// poi riempite sul posto), che in un worker condiviso (isolate:false) e' gia' riempito da src/testSetup.ts prima di ogni file.
// Prima ripartiva con vi.resetModules() (ricaricando un'altra copia dei JSON nel worker, M5 memoria); ora il processo e' fresco di suo.
describe('lazy Italian content translations', () => {
    it('starts empty, then fills in place after loading (idempotent)', async () => {
        const { areContentTranslationsLoaded, contentTranslationFiles, loadContentTranslations } = await import('./index');
        expect(areContentTranslationsLoaded()).toBe(false);
        expect(Object.keys(contentTranslationFiles.feat.names).length).toBe(0);
        const p = loadContentTranslations();
        expect(loadContentTranslations()).toBe(p);
        await p;
        expect(areContentTranslationsLoaded()).toBe(true);
        expect(Object.keys(contentTranslationFiles.feat.names).length).toBeGreaterThan(100);
        expect(Object.keys(contentTranslationFiles.spell.descriptions).length).toBeGreaterThan(100);
        // equipment-combat.it.json (armi/armature/scudi) è fuso nella categoria equipment
        expect(contentTranslationFiles.equipment.descriptions['SzUynRs4HVtnpnel']).toContain('ripetitrice ad aria');
    }, 60_000);
});
