import { describe, it, expect } from 'vitest';
import { getFeatById } from '../data/pf2e-loader';
import { INVESTIGATOR_METHODOLOGIES, getMethodologyDescription } from './investigatorMethodology';

describe('Metodologie Investigator', () => {
    it("Empirismo identifica That's Odd con lo stesso slug del talento concesso", () => {
        expect(INVESTIGATOR_METHODOLOGIES.empiricism.grantedFeats).toEqual([getFeatById('pIHjH1x0AVtiX5Tv')!.id]);
    });
    it('ogni metodologia ha una descrizione italiana distinta dall\'inglese', () => {
        for (const m of Object.values(INVESTIGATOR_METHODOLOGIES)) {
            expect(m.descriptionIt, m.id).toBeTruthy();
            expect(getMethodologyDescription(m, 'it')).not.toBe(m.description);
            expect(getMethodologyDescription(m, 'en')).toBe(m.description);
        }
    });
});
