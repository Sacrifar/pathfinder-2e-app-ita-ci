import { describe, it, expect } from 'vitest';
import { INVESTIGATOR_METHODOLOGIES, getMethodologyDescription } from './investigatorMethodology';

describe('Metodologie Investigator', () => {
    it('ogni metodologia ha una descrizione italiana distinta dall\'inglese', () => {
        for (const m of Object.values(INVESTIGATOR_METHODOLOGIES)) {
            expect(m.descriptionIt, m.id).toBeTruthy();
            expect(getMethodologyDescription(m, 'it')).not.toBe(m.description);
            expect(getMethodologyDescription(m, 'en')).toBe(m.description);
        }
    });
});
