/** featIdMatches / characterHasFeatId: confronto canonico nei due sensi (slug e Foundry `_id` in qualunque combinazione). */
import { describe, it, expect } from 'vitest';
import { getFeats, getFeatById } from '../data/pf2e-loader';
import { featIdMatches, characterHasFeatId } from './featIdMatch';

const WRESTLER_SLUG = 'wrestler-dedication';
const WRESTLER_RAW = '5npovgLMUlvtot2J';

describe('featIdMatches: slug e _id in ogni combinazione', () => {
    it('dato (slug) + voluto (_id) e viceversa', () => {
        expect(featIdMatches(WRESTLER_SLUG, WRESTLER_RAW)).toBe(true); // salvato slug, voluto _id (gia' funzionava)
        expect(featIdMatches(WRESTLER_RAW, WRESTLER_SLUG)).toBe(true); // salvato _id, voluto slug (prima: false)
        expect(featIdMatches(WRESTLER_RAW, WRESTLER_RAW)).toBe(true);
        expect(featIdMatches(WRESTLER_SLUG, WRESTLER_SLUG)).toBe(true);
    });
    it('talenti diversi non combaciano, in nessuna combinazione', () => {
        const other = getFeatById('insect-shape')!;
        expect(other.rawId).toBeTruthy();
        for (const a of [WRESTLER_SLUG, WRESTLER_RAW]) for (const b of [other.id, other.rawId!]) {
            expect(featIdMatches(a, b)).toBe(false);
            expect(featIdMatches(b, a)).toBe(false);
        }
    });
    it('talento sconosciuto (custom, id non nei dati): confronto letterale', () => {
        expect(featIdMatches('custom:my-feat', 'custom:my-feat')).toBe(true);
        expect(featIdMatches('custom:my-feat', 'custom:other')).toBe(false);
        // uno solo dei due nei dati: nessun accoppiamento spurio
        expect(featIdMatches('custom:my-feat', WRESTLER_SLUG)).toBe(false);
        expect(featIdMatches(WRESTLER_RAW, 'custom:my-feat')).toBe(false);
        expect(featIdMatches('', WRESTLER_SLUG)).toBe(false);
        expect(featIdMatches('', '')).toBe(true);
    });
    it('ogni talento dei dati con le due forme: slug <-> _id combaciano e sono coerenti con getFeatById', () => {
        let checked = 0;
        for (const f of getFeats()) {
            if (!f.rawId || f.rawId === f.id || getFeatById(f.id) !== f) continue; // slug duplicato: vince il primo, saltato
            expect(featIdMatches(f.rawId, f.id)).toBe(true);
            expect(featIdMatches(f.id, f.rawId)).toBe(true);
            checked++;
        }
        expect(checked).toBeGreaterThan(1000);
    });
    it('prestazioni: 200000 confronti su ids dei dati in meno di 2 s (getFeatById e\' una Map)', () => {
        const ids = getFeats().slice(0, 500).flatMap(f => [f.id, f.rawId ?? f.id]);
        const t0 = performance.now();
        let hits = 0;
        for (let i = 0; i < 200_000; i++) if (featIdMatches(ids[i % ids.length], ids[(i * 7 + 1) % ids.length])) hits++;
        expect(performance.now() - t0).toBeLessThan(2000);
        expect(hits).toBeGreaterThan(0);
    });
});

describe('characterHasFeatId: voluto slug con featId salvato come _id (e viceversa)', () => {
    const has = (featId: string, wanted: string) => characterHasFeatId({ feats: [{ featId, level: 1, source: 'class' }] }, wanted);
    it('Insect Shape: salvato _id + voluto slug, salvato slug + voluto _id', () => {
        const feat = getFeatById('insect-shape')!;
        expect(has(feat.rawId!, 'insect-shape')).toBe(true);
        expect(has('insect-shape', feat.rawId!)).toBe(true);
        expect(has(feat.rawId!, 'elemental-shape')).toBe(false);
    });
    it('Favored Terrain (rangerSimpleFeats usa featIdMatches con lo slug)', () => {
        const feat = getFeatById('favored-terrain')!;
        expect(featIdMatches(feat.rawId!, 'favored-terrain')).toBe(true);
    });
});
