// Lotto 2F (K9-04): la scheda stampata scrive la taglia della scheda viva, non «Medio» quando il giocatore non l'ha scelta.
import { describe, expect, it } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { ancestries } from '../data';
import { buildPrintPage1 } from './printSheet';

const of = (ancestry: string, extra: Partial<Character> = {}): Character =>
    ({ ...createEmptyCharacter(), ancestryId: ancestries.find(a => a.name === ancestry)!.id, ...extra });
const size = (c: Character, language: 'it' | 'en') => buildPrintPage1(c, language).header.size;

describe('taglia nella stampa', () => {
    it.each([
        ['Goblin', 'Piccolo', 'Small'],
        ['Minotaur', 'Grande', 'Large'],
        ['Human', 'Medio', 'Medium'],
    ])('%s senza taglia scelta', (ancestry, it_, en) => {
        expect(size(of(ancestry), 'it')).toBe(it_);
        expect(size(of(ancestry), 'en')).toBe(en);
    });

    it('la taglia scelta dal giocatore vince', () => {
        expect(size(of('Automaton', { ancestrySize: 'small' }), 'it')).toBe('Piccolo');
    });
});
