import { describe, expect, it } from 'vitest';
import {
    convertImperialInItalianText as c,
    fahrenheitToCelsius,
    formatItalianNumber,
    gallonsToLiters,
    inchesToCentimeters,
    ouncesToGrams,
    pintsToLiters,
    poundsToKilograms,
} from './imperialToMetricIt';
import { convertFeetInItalianText, convertMeasuresInFallbackText } from './formatDistance';
import { convertImperialInItalianText as convertImperialMjs } from '../../scripts/convert-feet-it-json.mjs';

describe('unità anglosassoni → metriche (decisione utente 2026-12-06)', () => {
    it('le proporzioni sono quelle del gioco: 12 pollici = 1 piede = 30 cm, 16 once = 1 libbra = 0,5 kg, 8 pinte = 1 gallone', () => {
        expect(inchesToCentimeters(12)).toBe(30);
        expect(poundsToKilograms(1)).toBe(0.5);
        expect(ouncesToGrams(16)).toBe(480); // 16 once = 1 libbra = 0,5 kg (1 oncia = 30 g, arrotondata)
        expect(gallonsToLiters(1)).toBe(8 * pintsToLiters(1));
        expect(gallonsToLiters(1)).toBe(poundsToKilograms(8));
        expect(fahrenheitToCelsius(70)).toBe(21);
        expect(fahrenheitToCelsius(60)).toBe(16);
        expect(fahrenheitToCelsius(90)).toBe(32);
    });

    it('formato italiano: virgola decimale, punto per le migliaia, niente zeri inutili', () => {
        expect(formatItalianNumber(2.5)).toBe('2,5');
        expect(formatItalianNumber(1.25)).toBe('1,25');
        expect(formatItalianNumber(1500)).toBe('1.500');
        expect(formatItalianNumber(4000)).toBe('4.000');
        expect(formatItalianNumber(30)).toBe('30');
        expect(formatItalianNumber(0.5)).toBe('0,5');
    });

    it.each([
        ['spesso 1 pollice', 'spesso 2,5 cm'],
        ['lungo da 2 a 8 pollici', 'lungo da 5 a 20 cm'],
        ['da tre a quattro pollici', 'da 7,5 a 10 cm'],
        ['spessa 1/2 pollice, mezzo pollice', 'spessa 1,25 cm, 1,25 cm'],
        ['alta 18 pollici', 'alta 45 cm'],
        ['grande quanto un pollice', 'grande quanto 2,5 cm'],
        ['un sigillo di circa 1 pollice quadrato', 'un sigillo di circa 6,25 cm²'],
        ['fino a 50 pollici', 'fino a 1,25 m'],
        ['reggere 3.000 libbre e 1 libbra di sabbia', 'reggere 1.500 kg e 0,5 kg di sabbia'],
        ['entro 50 libbre', 'entro 25 kg'],
        ['4 once di argilla', '120 g di argilla'],
        ['2 galloni d\'acqua e un gallone', '8 L d\'acqua e 4 L'],
        ['circa 1-1/2 galloni di sangue', 'circa 6 L di sangue'],
        ['richiede 1 pinta di olio, una pinta d\'acqua', 'richiede 0,5 L di olio, 0,5 L d\'acqua'],
        ['una iarda e 3 iarde', '0,9 m e 2,7 m'],
        ['rimane a 70° F (21° C) di giorno e 60° F (16° C) di notte', 'rimane a 21 °C di giorno e 16 °C di notte'],
        ['una temperatura di 90° Fahrenheit o superiore', 'una temperatura di 32 °C o superiore'],
        // B1: il segno meno non si perde («-200°F» = -129 °C) e il Celsius già presente non perde il suo
        ['scende a -200°F e a −40° F', 'scende a -129 °C e a -40 °C'],
        ['poi 23° F (-5° C) e 14°F', 'poi -5 °C e -10 °C'],
        // M1: «un quarto di» e «tre quarti di» pollice/gallone
        ['hanno un quarto di pollice di diametro', 'hanno 6 mm di diametro'],
        ['tre quarti di pollice e un quarto di gallone di sabbia', '18 mm e 1 L di sabbia'],
        // B1: gli elenchi si legano solo con «o / e / a / -»; una virgola da sola separa due cose diverse
        ['livello 5, 10 libbre di peso', 'livello 5, 5 kg di peso'],
        ['1, 2 o 3 libbre; da 5 a 10 libbre; 3-5 pollici', '0,5, 1 o 1,5 kg; da 2,5 a 5 kg; 7,5-12,5 cm'],
        ['Olio (1 pinta)', 'Olio (0,5 L)'],
    ])('italiano: %s', (input, expected) => expect(c(input)).toBe(expected));

    it.each([
        ['weighs 2 pounds and 5 lb', 'weighs 1 kg and 2,5 kg'],
        ['a 6-inch dagger of 12 inches', 'a 15 cm dagger of 30 cm'],
        ['holds 3 gallons, 1 quart, 2 pints', 'holds 12 L, 1 L, 1 L'],
        ['4 ounces and 8 oz', '120 g and 240 g'],
        ['1,000 pounds', '500 kg'],
        ['a 10-yard rope', 'a 9 m rope'],
    ])('inglese mostrato al suo posto (solo cifre): %s', (input, expected) => expect(c(input)).toBe(expected));

    it('non tocca i falsi amici: pollice verde, nome del talento, pinta al pub, once/pounds senza numero, dadi, ID, annotazioni', () => {
        const untouched = [
            'Più che un pollice verde; due pollici invece di uno',
            'Pugno da un Pollice e Pugno a Un Pollice',
            'farsi una pinta al pub',
            'once per day, la once',
            'the fury of the wind and waves pounds in your heart',
            '2d6 pounds e 1d4 once',
            'ID wPHZhgKzNw4VcCFt e 2jWVNdVlbJq84dfT',
            '@UUID[Compendium.pf2e.equipment-srd.Item.Oil (1 pint)]{Olio}',
            '[[/r 1d4#Additional 2 pounds]]',
            'una volta ogni 10 minuti, in 3 round',
            'Un acre fetore di letame',
        ];
        for (const s of untouched) expect(c(s)).toBe(s);
    });

    it('B1: nel testo inglese di ripiego «once» è l\'avverbio, non l\'oncia; «oncia» e «ounces» si convertono', () => {
        expect(convertMeasuresInFallbackText('You can use this once per day, or 1 once per day.')).toBe('You can use this once per day, or 1 once per day.');
        expect(convertMeasuresInFallbackText('Once, 2 once and 4 ounces of salt')).toBe('Once, 2 once and 120 g of salt');
        expect(convertFeetInItalianText('1 once per day', { english: true })).toBe('1 once per day');
        // nel testo italiano «4 once» resta un'unità di misura
        expect(convertFeetInItalianText('contiene 4 once di argilla')).toBe('contiene 120 g di argilla');
        expect(c('1 oncia', { english: true })).toBe('30 g');
    });

    it('convertFeetInItalianText le converte insieme a piedi e miglia (è il punto unico dei testi a schermo)', () => {
        expect(convertFeetInItalianText('un muro di 20 ft, spesso 1 pollice, che pesa 100 libbre, per 2 miglia')).toBe('un muro di 6 m, spesso 2,5 cm, che pesa 50 kg, per 3 km');
        expect(convertFeetInItalianText('una pozione da 2 galloni')).toBe('una pozione da 8 L');
        expect(convertFeetInItalianText(undefined)).toBeUndefined();
        expect(convertFeetInItalianText('nessuna misura qui')).toBe('nessuna misura qui');
    });

    it('convertMeasuresInFallbackText: descrizione inglese senza traduzione mostrata in italiano → misure metriche, annotazioni intatte', () => {
        const raw = '@UUID[Compendium.pf2e.equipment-srd.Item.Ladder (10-foot)]{Ladder} reaches 1,000 feet; a 20-foot burst; weighs 5 pounds, 6 inches; [[/r 1d4#Additional 5-foot bursts]]';
        expect(convertMeasuresInFallbackText(raw)).toBe(
            '@UUID[Compendium.pf2e.equipment-srd.Item.Ladder (10-foot)]{Ladder} reaches 300 m; a 6 m burst; weighs 2,5 kg, 15 cm; [[/r 1d4#Additional 5-foot bursts]]',
        );
        expect(convertMeasuresInFallbackText('@Template[type:emanation|distance:30]{30-foot emanation}')).toBe('@Template[type:emanation|distance:30]{9 m emanation}');
        expect(convertMeasuresInFallbackText('Nessuna misura, solo 2d6 danni.')).toBe('Nessuna misura, solo 2d6 danni.');
    });

    it('stesso risultato dello script che converte i file JSON (scripts/convert-feet-it-json.mjs)', () => {
        const corpus = [
            'spesso 1 pollice, lungo 7,5 m', 'da 2 a 8 pollici di lunghezza', 'lungo da tre a quattro pollici', 'spessa 1/2 pollice',
            'mezzo pollice e distante mezzo pollice', 'circa 1-1/2 galloni di sangue', 'fino a 3.000 libbre ed 8.000 libbre',
            'fino a 1 libbra di sabbia', 'contiene 4 once di argilla', '2 galloni d\'acqua e un gallone', 'una pinta d\'olio e farsi una pinta al pub',
            'più che un pollice verde, due pollici invece di uno', 'Pugno da un Pollice e Pugno a Un Pollice',
            'rimane a 70° F (21° C) di giorno e 60° F (16° C) di notte', 'una temperatura di 90° Fahrenheit o superiore',
            'una iarda o cinque piedi', 'fino a 50 pollici e 200 libbre', '1 pollice quadrato', 'entro 6 pollici e peso (entro 50 libbre)',
            '@UUID[Compendium.pf2e.equipment-srd.Item.Oil (1 pint)]{Olio} per 1 pinta', 'Olio (1 pinta)',
        ];
        for (const s of corpus) expect(c(s), s).toBe(convertImperialMjs(s));
    });
});
