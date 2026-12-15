import { describe, expect, it } from 'vitest';
import { it as itDict } from './it';

// B413: «splash» è «schizzo» in tutta l'interfaccia (mai «spargimento», che resta solo per «spargimento di sangue»).
describe('Alchimista: un solo termine italiano per splash (B413)', () => {
    it('nessuna stringa «alchemist.*» usa «spargimento»', () => {
        const d = itDict as Record<string, string>;
        const bad = Object.entries(d).filter(([k, v]) => k.startsWith('alchemist.') && /spargiment/i.test(v));
        expect(bad).toEqual([]);
    });
    it('i benefici del campo Lanciabombe parlano di schizzo', () => {
        const d = itDict as Record<string, string>;
        expect(d['alchemist.field.bomber.benefit']).toContain('tratto schizzo');
        expect(d['alchemist.field.bomber.benefit']).toContain('danni da schizzo');
        expect(d['alchemist.field.bomber.greaterFieldDiscoveryBenefit']).toContain('area di schizzo');
    });
});
