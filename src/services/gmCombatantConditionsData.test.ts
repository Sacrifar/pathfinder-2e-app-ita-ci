import { describe, expect, it } from 'vitest';
import { getConditions } from '../data/pf2e-loader';
import { getConditionSlug } from '../utils/conditionModifiers';
import { VALUED_CONDITIONS } from './gmCombatantConditions';

// La tabella delle condizioni con valore di gmCombatantConditions.ts è scritta a mano (il servizio resta leggero): qui la si confronta con i dati.
describe('condizioni con valore dei nostri dati (F6 L4)', () => {
    it('la tabella coincide con `isValued` dei dati', () => {
        const fromData = getConditions().filter(c => c.isValued).map(c => getConditionSlug(c.id)).sort();
        expect([...VALUED_CONDITIONS].sort()).toEqual(fromData);
    });
    it('il valore di una condizione concessa si legge dal testo: Sovraccarico → Maldestro 1', () => {
        const bySlug = new Map(getConditions().map(c => [getConditionSlug(c.id), c]));
        expect(bySlug.get('encumbered')?.grants).toEqual(['clumsy']);
        expect(bySlug.get('encumbered')?.grantValues).toEqual({ clumsy: 1 });
        expect(bySlug.get('prone')?.grantValues).toEqual({});
        expect(bySlug.get('unconscious')?.grantValues).toEqual({});
    });
    it('Frightened ha valore e Prone no', () => {
        const bySlug = new Map(getConditions().map(c => [getConditionSlug(c.id), c]));
        expect(bySlug.get('frightened')?.isValued).toBe(true);
        expect(bySlug.get('prone')?.isValued).toBe(false);
        expect(bySlug.get('prone')?.grants).toContain('off-guard');
    });
});
