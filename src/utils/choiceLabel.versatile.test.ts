/**
 * QA giro D (N3): nel select dei tratti dello Shield Augmentation il tratto versatile compariva come «Versatile s» (valore grezzo
 * con la lettera minuscola). Deve uscire come sulla carta dell'arma: «Versatile T» in italiano (la lettera del danno tradotto: contundente C, perforante P,
 * tagliente T), «Versatile S» in inglese.
 */
import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as italian } from '../i18n/it';
import { localizeChoiceValue } from './choiceLabel';
import { localizeTrait } from './traitLabel';

const dict = (language: 'en' | 'it') => (k: string) => ((language === 'it' ? italian : en) as Record<string, string>)[k] ?? k;

describe('N3: tratti versatili nelle scelte degli oggetti', () => {
    // Il testo italiano dell'oggetto scrive «versatile T»: in italiano la lettera è quella del danno tradotto (contundente C, perforante P, tagliente T)
    const IT_LETTER: Record<string, string> = { b: 'C', p: 'P', s: 'T' };
    for (const letter of ['b', 'p', 's']) {
        it(`versatile-${letter}: stessa resa del tratto sulla carta dell'arma, in italiano e in inglese`, () => {
            const slug = `versatile-${letter}`;
            expect(localizeChoiceValue(slug, 'it', dict('it'))).toBe(localizeTrait(slug, 'it', dict('it'), true));
            expect(localizeChoiceValue(slug, 'en', dict('en'))).toBe(localizeTrait(slug, 'en', dict('en'), true));
            expect(localizeChoiceValue(slug, 'it', dict('it'))).toBe(`Versatile ${IT_LETTER[letter]}`);
            expect(localizeChoiceValue(slug, 'en', dict('en'))).toBe(`Versatile ${letter.toUpperCase()}`);
        });
    }
    it('gli altri tratti dello Shield Augmentation non cambiano', () => {
        expect(localizeChoiceValue('trip', 'it', dict('it'))).toBe('Sbilanciare');
        expect(localizeChoiceValue('forceful', 'it', dict('it'))).toBe('Impeto');
        expect(localizeChoiceValue('trip', 'en', dict('en'))).toBe('Trip');
    });
});
