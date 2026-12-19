/**
 * «Imbroglione Magico» (decisione dell'utente): il talento del Ladro Magical Trickster; Spell Trickster (l'archetipo) resta «Truffatore Magico», quindi la sua
 * Dedizione resta «Dedizione del Truffatore Magico». I due nomi non coincidono piu' (prima il talento del Ladro si chiamava come l'archetipo).
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { getContentNameIt } from '../translations';
import { loadContentTranslations } from './index';
import { ROGUE_RACKETS } from '../../utils/rogueRacket';
import { it as itDict } from '../../i18n/it';

beforeAll(async () => { await loadContentTranslations(); });

describe('Magical Trickster / Spell Trickster in italiano', () => {
    it('il talento del Ladro e\' «Imbroglione Magico»', () => {
        expect(getContentNameIt('feat', 'Magical Trickster')).toBe('Imbroglione Magico');
    });

    it('la Dedizione dell\'archetipo Spell Trickster resta «Dedizione del Truffatore Magico»', () => {
        expect(getContentNameIt('feat', 'Spell Trickster Dedication')).toBe('Dedizione del Truffatore Magico');
    });

    it('i due nomi sono diversi, e Imbroglione Opportuno (Opportune Trickster) e Truffatore Mistico (Eldritch Trickster) restano com\'erano', () => {
        expect(getContentNameIt('feat', 'Magical Trickster')).not.toBe(getContentNameIt('feat', 'Spell Trickster'));
        expect(getContentNameIt('feat', 'Opportune Trickster')).toBe('Imbroglione Opportuno');
    });

    it('le stringhe dell\'interfaccia che nominano il talento del Ladro dicono «Imbroglione Magico» (non «Truffatore Magico», non l\'inglese)', () => {
        expect(itDict['rogue.magicalTricksterAddSneakAttack']).toMatch(/^Imbroglione Magico - /);
        expect(itDict['rogue.eldritchArchetypeHint']).toContain('Imbroglione Magico');
        expect(itDict['rogue.eldritchArchetypeHint']).not.toContain('Magical Trickster');
        expect(itDict['rogue.eldritchArchetypeHint']).not.toContain('Truffatore Magico');
    });

    it('il racket Eldritch Trickster si chiama «Truffatore Mistico» (come nel glossario e in translations.ts), non «Bruco Etereo», in rogueRacket.ts e nell\'interfaccia', () => {
        expect(ROGUE_RACKETS.eldritch_trickster.nameIt).toBe('Truffatore Mistico');
        expect(getContentNameIt('feat', 'Eldritch Trickster')).toBe('Truffatore Mistico');
        expect(itDict['rogue.eldritchArchetype']).toBe('Archetipo del Truffatore Mistico');
        for (const racket of Object.values(ROGUE_RACKETS)) expect(racket.nameIt).not.toBe('Bruco Etereo');
    });

    it('il racket Eldritch Trickster dice «Imbroglione Magico» per il talento del Ladro che ha il prerequisito di livello ridotto', () => {
        const text = ROGUE_RACKETS.eldritch_trickster.descriptionIt ?? '';
        expect(text).toContain('Imbroglione Magico ha il suo prerequisito di livello ridotto a 2');
        expect(text).not.toContain('Truffatore Magico');
    });
});
