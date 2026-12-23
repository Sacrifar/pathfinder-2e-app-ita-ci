/**
 * Revisione del giro E: sulle carte dei Colpi (e quindi nella stampa, che legge `traitBadges`) i tratti con una distanza in piedi (thrown-N, volley-N) dicono
 * la distanza con l'unità della lingua: «Da lancio 3 m» / «Thrown 10 ft», «Parabola 9 m» / «Volley 30 ft» (stessa funzione della riga del pannello situazionale).
 */
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter, type Character } from '../types';
import { getWeapons } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { recalculateCharacter } from './characterRecalculator';
import { getEquippedStrikeItems, getStrikeLine } from './strikeData';

const build = (name: string): Character => {
    const w = getWeapons().find(x => x.name === name)!;
    return recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 3,
        equipment: [{ id: w.id, instanceId: 'w-1', name: w.name, bulk: 1, quantity: 1, wielded: { hands: 1 as const } }],
    } as unknown as Character);
};
const labels = (c: Character, language: 'it' | 'en') => {
    const item = getEquippedStrikeItems(c, getWeapons()).find(i => !i.isFist && !i.isGranted)!;
    return getStrikeLine(c, item, { language, t: (k: string) => k }).traitBadges.map(b => b.label);
};

describe('tratti con distanza sulle carte dei Colpi', () => {
    it('Pugnale (thrown-10): «Da lancio 3 m» in italiano, «Thrown 10 ft» in inglese', () => {
        const c = build('Dagger');
        expect(labels(c, 'it')).toContain('Da lancio 3 m');
        expect(labels(c, 'it').some(l => /Da lancio 10$/.test(l))).toBe(false);
        expect(labels(c, 'en')).toContain('Thrown 10 ft');
    });
    it('Archibugio (scatter-10): «Dispersione 3 m» in italiano, «Scatter 10 ft» in inglese', () => {
        const c = build('Blunderbuss');
        expect(labels(c, 'it')).toContain('Dispersione 3 m');
        expect(labels(c, 'it').some(l => /Dispersione 10$/.test(l))).toBe(false);
        expect(labels(c, 'en')).toContain('Scatter 10 ft');
    });
    it('Arco Lungo (volley-30): «Parabola 9 m» in italiano, «Volley 30 ft» in inglese', () => {
        const c = build('Longbow');
        expect(labels(c, 'it')).toContain('Parabola 9 m');
        expect(labels(c, 'en')).toContain('Volley 30 ft');
    });
});
