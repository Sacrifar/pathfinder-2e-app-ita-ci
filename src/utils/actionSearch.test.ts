import { describe, it, expect } from 'vitest';
import { actionMatchesSearch, getActionDisplayName, normalizeActionSearch } from './actionSearch';

const exhale = {
    name: 'Exhale Poison',
    description: 'Un cono di veleno.',
    traits: ['Poison'],
};
const interdiction = { name: "Protector's Interdiction", description: 'Reazione.', traits: [] };

describe('ricerca nel pannello Azioni (QA giro H, riga 19)', () => {
    it('in italiano il nome mostrato è la traduzione; in inglese l\'originale', () => {
        expect(getActionDisplayName({ ...exhale, nameIt: 'Esalare Veleno' }, 'it')).toBe('Esalare Veleno');
        expect(getActionDisplayName({ ...exhale, nameIt: 'Esalare Veleno' }, 'en')).toBe('Exhale Poison');
    });

    it('«Esala» trova «Esalare Veleno» in italiano (prima: nessun risultato)', () => {
        expect(actionMatchesSearch(exhale, 'Esala', 'it')).toBe(true);
        expect(actionMatchesSearch(exhale, 'veleno', 'it')).toBe(true);
        expect(actionMatchesSearch(interdiction, 'Interdizione', 'it')).toBe(true);
    });

    it('il nome inglese si trova ancora, in entrambe le lingue', () => {
        expect(actionMatchesSearch(exhale, 'Exhale', 'it')).toBe(true);
        expect(actionMatchesSearch(exhale, 'exhale', 'en')).toBe(true);
        expect(actionMatchesSearch(interdiction, 'Interdi', 'it')).toBe(true);
    });

    it('senza accenti e senza distinguere le maiuscole', () => {
        expect(normalizeActionSearch('Perché')).toBe('perche');
        expect(actionMatchesSearch({ name: 'Quick Alchemy', nameIt: 'Alchimia Rapida', description: '', traits: [] }, 'ALCHIMIA', 'it')).toBe(true);
        // il testo cercato con l'accento trova il nome senza accento e viceversa
        expect(actionMatchesSearch({ name: 'Zzz', nameIt: 'Perché', description: '', traits: [] }, 'perche', 'it')).toBe(true);
        expect(actionMatchesSearch({ name: 'Zzz', nameIt: 'Perche', description: '', traits: [] }, 'perché', 'it')).toBe(true);
    });

    it('cerca ancora in descrizione e tratti; ricerca vuota: tutto; testo assente: niente', () => {
        expect(actionMatchesSearch(exhale, 'cono', 'it')).toBe(true);
        expect(actionMatchesSearch(exhale, 'poison', 'it')).toBe(true);
        expect(actionMatchesSearch(exhale, '   ', 'it')).toBe(true);
        expect(actionMatchesSearch(exhale, 'zzzz', 'it')).toBe(false);
    });
});
