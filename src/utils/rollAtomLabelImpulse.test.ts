import { describe, it, expect } from 'vitest';
import { formatRollAtoms } from './rollAtomLabel';
import { it as itDict } from '../i18n/it';
import { en as enDict } from '../i18n/en';
import { localizeSourceName } from '../utils/sourceNameLabel';

const ctx = (d: Record<string, string>, language: string) => ({ t: (k: string) => d[k] ?? k, language });

describe('atomi della giunzione impulso del Fuoco', () => {
    const atoms = ['action:cost', 'item:trait:impulse', 'junction:fire:impulse', 'damage:type:fire'];
    it('in italiano restano solo le condizioni significative, senza nomi grezzi inglesi', () => {
        const text = formatRollAtoms(atoms, { ...ctx(itDict as Record<string, string>, 'it'), entityName: (k, s) => (k === 'trait' && s === 'impulse' ? 'Impulso' : undefined) });
        expect(text).toBe('Effetto con tratto: Impulso, Danno di tipo: Fuoco');
        expect(text).not.toContain('Costo in azioni');
        expect(text).not.toContain('Giunzione impulso');
    });
    it('in inglese restano solo le condizioni significative', () => {
        const text = formatRollAtoms(atoms, ctx(enDict as Record<string, string>, 'en'));
        expect(text).toContain('Damage type: Fire');
        expect(text).not.toContain('Action cost');
        expect(text).not.toContain('junction');
    });
    it('il nome della sorgente "Fire Gate" e\' localizzato in italiano e invariato in inglese', () => {
        expect(localizeSourceName('Fire Gate', 'it')).toBe('Portale del Fuoco');
        expect(localizeSourceName('Water Gate', 'it')).toBe('Portale dell\'Acqua');
        expect(localizeSourceName('Fire Gate', 'en')).toBe('Fire Gate');
    });
});
