import { describe, it, expect } from 'vitest';
import feats from './feats.it.json';
import actions from './actions.it.json';
import equipment from './equipment.it.json';

/**
 * Flurry of Blows = «Raffica di Colpi» (glossario: «Flurry of X» = «Raffica di X»). Il QA g2 ha visto nel dettaglio di Colpi Stordenti
 * (Stunning Fist, `8bMmGBO6gsMfWZk3`) lo stesso privilegio chiamato anche «Pioggia di Colpi»: un solo termine in tutte le descrizioni.
 */
describe('Flurry of Blows: un solo nome italiano', () => {
    it('nessuna descrizione dice «Pioggia di Colpi»', () => {
        for (const [file, data] of [['feats', feats], ['actions', actions], ['equipment', equipment]] as const) {
            const hits = Object.entries((data as { descriptions?: Record<string, string> }).descriptions ?? {}).filter(([, v]) => v.includes('Pioggia di Colpi')).map(([k]) => k);
            expect(hits, file).toEqual([]);
        }
    });
    it('Colpi Stordenti nomina la Raffica di Colpi', () => {
        expect((feats as { descriptions: Record<string, string> }).descriptions['8bMmGBO6gsMfWZk3']).toMatch(/^<p>Il potere concentrato della tua Raffica di Colpi /);
    });
});
