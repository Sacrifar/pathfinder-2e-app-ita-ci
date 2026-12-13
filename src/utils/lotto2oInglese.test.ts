import { afterAll, describe, expect, it } from 'vitest';
import { cleanAndParseDescription, parseDamageAnnotation } from './pf2eAnnotationParser';
import { PROPERTY_RUNES } from '../data/weaponRunes';
import { stripHtml } from '../data/pf2e-loader';
import { reloadSummonTexts, setSummonTextBatches, summonTextIt } from './summonTexts';
import { getAllArcaneSchools, getArcaneSchoolDescription } from './wizardArcaneSchool';

/** Le due strade di una descrizione: la carta (loader, `stripHtml`) e il dettaglio (parser). */
const strade: Array<[string, (html: string, language: 'en' | 'it') => string]> = [
    ['carta (loader)', (html, language) => stripHtml(html, language === 'it')],
    ['descrizione (parser)', (html, language) => cleanAndParseDescription(html, language)],
];

describe.each(strade)('T27, danno persistente: %s', (_nome, rendi) => {
    it('in inglese si scrive «persistent <tipo>», senza virgola, nei due ordini dei dati', () => {
        expect(rendi('<p>It takes @Damage[1d6[persistent,fire]] damage.</p>', 'en')).toBe('It takes 1d6 persistent fire damage.');
        expect(rendi('<p>It takes @Damage[1d6[acid,persistent]] damage.</p>', 'en')).toBe('It takes 1d6 persistent acid damage.');
        expect(rendi('<p>It takes @Damage[2[persistent, untyped]] damage.</p>', 'en')).toBe('It takes 2 persistent untyped damage.');
        expect(rendi('<p>It takes @Damage[1d4[persistent]] damage.</p>', 'en')).toBe('It takes 1d4 persistent damage.');
    });

    it('vale anche in un\'annotazione con più danni', () => {
        expect(rendi('<p>It takes @Damage[5d6[acid],2d6[persistent,acid]|options:area-damage] damage.</p>', 'en'))
            .toBe('It takes 5d6 acid + 2d6 persistent acid damage.');
    });

    it('più tipi senza persistente restano come prima', () => {
        expect(rendi('<p>@Damage[4d8[fire,slashing]]</p>', 'en')).toBe('4d8 fire, slashing');
    });

    it('il formato italiano non cambia', () => {
        expect(rendi('<p>Subisce @Damage[1d6[persistent,fire]] danni.</p>', 'it')).toBe('Subisce 1d6 danni persistenti da fuoco.');
        expect(rendi('<p>Subisce @Damage[1d6[acid,persistent]].</p>', 'it')).toBe('Subisce 1d6 danni persistenti da acido.');
        expect(rendi('<p>Subisce @Damage[2d6[persistent,mental]] danni persistenti mentali.</p>', 'it')).toBe('Subisce 2d6 danni persistenti mentali.');
    });
});

describe('T27, formula senza testo attorno', () => {
    it('il parser dell\'annotazione dà l\'ordine «persistent <tipo>»', () => {
        expect(parseDamageAnnotation('1d6[persistent,bleed]', 'en')).toBe('1d6 persistent bleed');
    });
});

describe('T27, testi scritti a mano delle rune', () => {
    it('Demolishing dice «persistent force», senza annotazione grezza', () => {
        expect(PROPERTY_RUNES.demolishing.description).toContain('you deal an extra 1d6 persistent force damage.');
        expect(PROPERTY_RUNES.demolishing.description).not.toMatch(/\[|persistent,/);
    });
});

describe('T27, testi delle creature: la chiave della traduzione è il testo inglese reso', () => {
    afterAll(() => reloadSummonTexts());

    it('la chiave dei lotti e le creature già salvate con la virgola trovano lo stesso testo italiano', () => {
        setSummonTextBatches([{ lotto: 1, entries: [{ name: 'Seed Spores', creatures: ['Sporeback Frog'], en: 'It takes 1d6 persistent, poison damage.', it: 'Subisce danni.' }] }]);
        expect(summonTextIt('It takes 1d6 persistent poison damage.')).toBe('Subisce danni.');
        expect(summonTextIt('It takes 1d6 persistent, poison damage.')).toBe('Subisce danni.');
    });

    it('anche con l\'ordine inverso dei dati («poison, persistent», Olobigonde)', () => {
        setSummonTextBatches([{ lotto: 1, entries: [{ name: 'Decomposing Toxin', creatures: ['Olobigonde'], en: 'It takes 1d6 poison, persistent damage.', it: 'Subisce veleno.' }] }]);
        expect(summonTextIt('It takes 1d6 persistent poison damage.')).toBe('Subisce veleno.');
        expect(summonTextIt('It takes 1d6 poison, persistent damage.')).toBe('Subisce veleno.');
    });
});

describe('T04, descrizioni delle scuole arcane', () => {
    it('nessuna mostra un riferimento @UUID non risolto', () => {
        const schools = getAllArcaneSchools();
        expect(schools.length).toBeGreaterThan(5);
        expect(schools.filter(school => /@\w+\[/.test(getArcaneSchoolDescription(school.id, 'en'))).map(school => school.name)).toEqual([]);
    });

    it('il riferimento senza etichetta diventa il nome della voce', () => {
        const umt = getAllArcaneSchools().find(school => school.name === 'School of Unified Magical Theory')!;
        expect(getArcaneSchoolDescription(umt.id, 'en')).toContain('instead of using Drain Bonded Item only once per day');
        expect(getArcaneSchoolDescription(umt.id, 'en')).toContain('initial: Hand of the Apprentice; advanced: Interdisciplinary Incantation');
    });
});
