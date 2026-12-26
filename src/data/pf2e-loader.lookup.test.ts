import { describe, it, expect, vi } from 'vitest';
import * as store from './gameDataStore';
import { getEffectiveFeats } from '../utils/featSlotUsage';
import { getFeats, getSpells, getFeatById, getSpellById } from './pf2e-loader';

describe('pf2e-loader lookup indexes', () => {
    it('rebuilds the effective view on the same plan when the loaded catalog changes', () => {
        const data = store.getGameData('test');
        const plan = { level: 2, feats: ['double-slice', 'onde0SxLoxLBTnvm'].map(featId =>
            ({ featId, level: 1, source: 'class' as const, slotType: 'class' as const })) };
        expect(getEffectiveFeats(plan)).toHaveLength(1);
        const path = Object.keys(data.feats).find(p => p.endsWith('/double-slice.json'))!;
        const raw = data.feats[path].default as { system: object };
        const changed = { ...raw, system: { ...raw.system, maxTakable: 3 } };
        const mock = vi.spyOn(store, 'getGameData').mockReturnValue({ ...data, feats: { [path]: { default: changed } } });
        try {
            expect(getEffectiveFeats(plan)).toHaveLength(2);
        } finally {
            mock.mockRestore();
            getFeats();
        }
        expect(getEffectiveFeats(plan)).toHaveLength(1);
    });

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
