import { describe, expect, it } from 'vitest';
import { it as itDict } from './it';

// B413 e lotto 3b: «splash» è «spargimento» in tutta l'interfaccia, come nella pagina dei tratti della wiki (mai «schizzo»).
describe('Alchimista: un solo termine italiano per splash (B413)', () => {
    it('nessuna stringa «alchemist.*» usa «schizzo»', () => {
        const d = itDict as Record<string, string>;
        const bad = Object.entries(d).filter(([k, v]) => k.startsWith('alchemist.') && /(?:tratto|dann[oi] da|area di|da) schizzo/i.test(v));
        expect(bad).toEqual([]);
    });
    it('i benefici del campo Lanciabombe parlano di spargimento', () => {
        const d = itDict as Record<string, string>;
        expect(d['alchemist.field.bomber.benefit']).toContain('tratto spargimento');
        expect(d['alchemist.field.bomber.benefit']).toContain('danni da spargimento');
        expect(d['alchemist.field.bomber.greaterFieldDiscoveryBenefit']).toContain('area di spargimento');
    });
});
