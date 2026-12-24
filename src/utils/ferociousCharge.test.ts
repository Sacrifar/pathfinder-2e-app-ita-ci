/**
 * Carica Feroce (talento del Signore delle Bestie, 10°): i compagni con un Colpo di corna, testa o corno imparano l'attività. Prima il talento non
 * cambiava la carta del compagno: ora è una capacità (e da lì la spunta sul tiro, petStrikeOptions).
 */
import { describe, expect, it } from 'vitest';
import { createAnimalCompanion } from '../data/pets';
import { createEmptyCharacter, type Character } from '../types/character';
import { calculateCompanionStats, type AnimalCompanionPet } from './petStats';

const master = (level: number, featId?: string): Character => ({
    ...createEmptyCharacter(), level,
    feats: [['beastmaster-dedication', 2], ...(featId ? [[featId, 10]] : [])]
        .map(([id, at]) => ({ featId: id, level: at, source: 'class', slotType: 'class' })) as unknown as Character['feats'],
});
const has = (type: string, c: Character) => calculateCompanionStats(createAnimalCompanion('X', type, c.level) as AnimalCompanionPet, c)!
    .abilities.some(a => a.id === 'ac-ferocious-charge');

describe('Carica Feroce sulla carta del compagno', () => {
    it('arriva ai compagni con un Colpo di corno, con il talento salvato per slug o per _id, dal 10°', () => {
        for (const id of ['ferocious-charge', '1VLIJgnTUxNlf7T8']) expect(has('rhinoceros', master(10, id)), id).toBe(true);
        expect(has('rhinoceros', master(9, 'ferocious-charge'))).toBe(false);
        expect(has('rhinoceros', master(10))).toBe(false);
        expect(has('wolf', master(10, 'ferocious-charge'))).toBe(false);
    });
});
