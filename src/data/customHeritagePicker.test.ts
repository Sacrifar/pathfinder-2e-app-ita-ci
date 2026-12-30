import { afterEach, describe, expect, it, vi } from 'vitest';
import { ancestries, getHeritagesForAncestry, getVersatileHeritages } from './index';
import { emptyCustomPack, resetCustomPackCache, setCustomPack } from '../utils/customPack';

const HERITAGE = { id: 'custom:test-retaggio', name: 'Test Retaggio', description: '', traits: [], effects: [], ancestry: '' };

function stubStorage(pack: unknown) {
    const store = new Map<string, string>([['pf2e-custom-pack', JSON.stringify(pack)]]);
    vi.stubGlobal('localStorage', {
        getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); },
        removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(),
    });
}

// Nessun vi.resetModules() (M5, memoria): con isolate:false ricaricherebbe un'altra copia di tutto il dataset nel worker.
// «Il pack e' gia' in memoria quando l'app parte» si riproduce con resetCustomPackCache(): riletto il localStorage finto, i dati
// vivi di data/index si aggiornano dalla stessa funzione che li riempie al caricamento. Alla fine si lascia un pack vuoto.
const loadPackFromStorage = (pack: unknown) => {
    stubStorage(pack);
    resetCustomPackCache();
};
afterEach(() => { vi.unstubAllGlobals(); resetCustomPackCache(); });

describe('heritage picker with custom heritages', () => {
    it('a versatile custom heritage present when the app loads is listed once', () => {
        loadPackFromStorage({ version: 1, feats: [], heritages: [HERITAGE], specials: [], backgrounds: [], ancestries: [], classes: [] });
        const human = ancestries.find(a => a.name === 'Human')!;
        const all = [...getHeritagesForAncestry(human.id), ...getVersatileHeritages()];
        expect(all.filter(h => h.id === HERITAGE.id)).toHaveLength(1);
        expect(new Set(all.map(h => h.id)).size).toBe(all.length);
    }, 90_000);

    it('a custom heritage deleted from the pack disappears from the picker data', () => {
        loadPackFromStorage({ version: 1, feats: [], heritages: [HERITAGE], specials: [], backgrounds: [], ancestries: [], classes: [] });
        expect(getVersatileHeritages().some(h => h.id === HERITAGE.id)).toBe(true);
        setCustomPack(emptyCustomPack());
        expect(getVersatileHeritages().some(h => h.id === HERITAGE.id)).toBe(false);
    }, 90_000);
});
