import { describe, it, expect } from 'vitest';
import { createEmptyCharacter } from '../types/character';
import { gainPanache, hasPanache, getPanacheStatus } from './swashbucklerPanache';
import { getActionDisplayName, getBravadoOrFeatName } from './swashbucklerDisplay';

describe('Panache con classId Foundry', () => {
    it('riconosce lo Spadaccino dal _id Foundry (maiuscole incluse)', () => {
        const c = { ...createEmptyCharacter(), classId: 'uJ5aCzlw34GGdWjp' };
        const withPanache = { ...c, ...gainPanache(c, 'feint') };
        expect(hasPanache(withPanache)).toBe(true);
        expect(getPanacheStatus(withPanache).source).toBe('feint');
    });

    it('non dà Panache ad altre classi', () => {
        const c = { ...createEmptyCharacter(), classId: 'LO9STvskJemPkiAI' };
        expect(hasPanache({ ...c, ...gainPanache(c, 'feint') })).toBe(false);
    });
});

describe('nomi azioni Bravado', () => {
    it('localizza gli slug', () => {
        expect(getActionDisplayName('create-a-diversion', 'it')).toBe('Creare un Diversivo');
        expect(getActionDisplayName('feint', 'it')).toBe('Fintare');
        expect(getActionDisplayName('tumble-through', 'en')).toBe('Tumble Through');
        expect(getBravadoOrFeatName('bon-mot', 'en')).toBe('Bon Mot');
    });
});
