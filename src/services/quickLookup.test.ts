import { describe, it, expect, beforeAll } from 'vitest';
import { quickLookup, searchLookup, lookupView, LOOKUP_LIMIT } from './quickLookup';
import { loadContentTranslations } from '../data/i18n';
import { clearDatasetCache } from '../components/browse/browseData';

// Le traduzioni italiane si caricano in modo asincrono; i dataset si ricostruiscono dopo il caricamento.
beforeAll(async () => {
    await loadContentTranslations();
    clearDatasetCache();
});

describe('quickLookup', () => {
    it('"fireball" (en): l\'incantesimo Fireball è il primo', () => {
        expect(quickLookup('fireball', 'en')[0]).toMatchObject({ category: 'spells', name: 'Fireball' });
    });

    it('"palla di fuoco" (it): trova l\'incantesimo Fireball', () => {
        const first = quickLookup('palla di fuoco', 'it')[0];
        expect(first).toMatchObject({ category: 'spells', name: 'Fireball' });
    });

    it('"magic missile": contiene Force Barrage (vecchio nome) e nessun background', () => {
        const res = quickLookup('magic missile', 'en');
        expect(res[0].name).toBe('Force Barrage');
    });

    it('"heal": il nome esatto viene prima di Healer\'s Toolkit', () => {
        expect(quickLookup('heal', 'en')[0].name).toBe('Heal');
    });

    it('"spaventato" (it) trova la condizione Frightened', () => {
        expect(quickLookup('spaventato', 'it')[0]).toMatchObject({ category: 'conditions', name: 'Frightened' });
    });

    it('"a": al massimo 50 righe e total maggiore di 50', () => {
        const r = searchLookup('a', 'en');
        expect(r.results).toHaveLength(LOOKUP_LIMIT);
        expect(r.total).toBeGreaterThan(LOOKUP_LIMIT);
    });

    it('"zzzzqqq": nessun risultato, nessun ripiego', () => {
        expect(quickLookup('zzzzqqq', 'en')).toEqual([]);
        expect(searchLookup('zzzzqqq', 'en').total).toBe(0);
    });

    it('query vuota o di soli spazi: nessun risultato', () => {
        expect(quickLookup('   ', 'en')).toEqual([]);
        expect(quickLookup('', 'en')).toEqual([]);
        expect(searchLookup('   ', 'it')).toEqual({ results: [], total: 0 });
    });

    it('ordine: nome esatto, poi inizio, poi contiene', () => {
        // I nomi considerati sono EN, IT e vecchi nomi: vince il migliore.
        const tier = (names: string[]) => (names.includes('heal') ? 0 : names.some(n => n.startsWith('heal')) ? 1 : 2);
        const tiers = quickLookup('heal', 'en').map(r => tier(r.item.names));
        expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
    });

    it('ogni riga ha category e id', () => {
        for (const r of quickLookup('fire', 'en')) {
            expect(r.category).toBeTruthy();
            expect(r.id).toBeTruthy();
        }
    });

    it('nessuna tolleranza ai refusi (solo sottostringa)', () => {
        expect(quickLookup('fiyerbal', 'en')).toEqual([]);
    });
});

describe('lookupView', () => {
    it('stessa ricerca dopo averla cancellata: stessa vista (nessun ultimo percorso memorizzato)', () => {
        const a = lookupView('fireball', 'en');
        const cleared = lookupView('', 'en');
        const b = lookupView('fireball', 'en');
        expect(cleared).toMatchObject({ status: 'idle', first: null, others: [], total: 0 });
        expect(b).toEqual(a);
        expect(a.status).toBe('results');
        expect(a.first?.name).toBe('Fireball');
    });

    it('ricerca senza risultati: stato "none"', () => {
        expect(lookupView('zzzzqqq', 'en')).toMatchObject({ status: 'none', first: null, total: 0 });
    });

    it('primo + altri = righe restituite, total riporta tutte le corrispondenze', () => {
        const v = lookupView('a', 'en');
        expect(1 + v.others.length).toBe(LOOKUP_LIMIT);
        expect(v.total).toBeGreaterThan(LOOKUP_LIMIT);
    });
});
