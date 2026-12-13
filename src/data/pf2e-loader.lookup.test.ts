import { describe, it, expect } from 'vitest';
import { getFeats, getSpells, getFeatById, getSpellById } from './pf2e-loader';

describe('pf2e-loader lookup indexes', () => {
    it('getFeatById resolves slug and Foundry rawId to the same feat', () => {
        const bySlug = getFeatById('double-slice');
        expect(bySlug).toBeDefined();
        expect(bySlug?.id).toBe('double-slice');
        expect(bySlug?.rawId).toBeTruthy();
        expect(getFeatById(bySlug!.rawId)).toBe(bySlug);
        expect(getFeatById('onde0SxLoxLBTnvm')).toBeDefined();
    });

    it('matches Array.find semantics and returns undefined for unknown/empty ids', () => {
        for (const f of getFeats().slice(0, 50)) {
            expect(getFeatById(f.id)).toBe(getFeats().find(x => x.id === f.id || x.rawId === f.id));
        }
        expect(getFeatById('no-such-feat')).toBeUndefined();
        expect(getFeatById(undefined)).toBeUndefined();
    });

    it('getSpellById finds a known spell', () => {
        const s = getSpells()[0];
        expect(getSpellById(s.id)).toBe(s);
        expect(getSpellById('no-such-spell')).toBeUndefined();
    });
});
