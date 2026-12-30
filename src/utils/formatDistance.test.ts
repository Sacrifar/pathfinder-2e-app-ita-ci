import { describe, it, expect } from 'vitest';
import { feetToMeters, formatDistance, distanceUnit, distanceNumber, convertFeetInItalianText, metersToFeet, inputToFeet } from './formatDistance';

describe('formatDistance', () => {
    it('italiano: piedi → metri con virgola', () => {
        expect(formatDistance(5, 'it')).toBe('1,5 m');
        expect(formatDistance(10, 'it')).toBe('3 m');
        expect(formatDistance(15, 'it')).toBe('4,5 m');
        expect(formatDistance(30, 'it')).toBe('9 m');
        expect(formatDistance(60, 'it')).toBe('18 m');
        expect(formatDistance(120, 'it')).toBe('36 m');
    });
    it('inglese: resta in ft', () => {
        expect(formatDistance(30, 'en')).toBe('30 ft');
        expect(formatDistance(5, 'en')).toBe('5 ft');
    });
    it('numero e unità separati', () => {
        expect(distanceNumber(25, 'it')).toBe('7,5');
        expect(distanceNumber(25, 'en')).toBe('25');
        expect(distanceUnit('it')).toBe('m');
        expect(distanceUnit('en')).toBe('ft');
        expect(feetToMeters(35)).toBe(10.5);
    });
});

describe('campi di inserimento in metri (SR4c punto 3)', () => {
    it('m → ft arrotondato al multiplo di 5 ft più vicino', () => {
        expect(metersToFeet(9)).toBe(30);
        expect(metersToFeet(1.5)).toBe(5);
        expect(metersToFeet(4.5)).toBe(15);
        expect(metersToFeet(0)).toBe(0);
        expect(metersToFeet(-1.5)).toBe(-5);
        expect(metersToFeet(10)).toBe(35); // 33,3 ft → 35
    });
    it('italiano: «9» salva 30 ft, «1,5» e «1.5» salvano 5 ft; testo vuoto o non numerico → undefined', () => {
        expect(inputToFeet('9', 'it')).toBe(30);
        expect(inputToFeet('1,5', 'it')).toBe(5);
        expect(inputToFeet('1.5', 'it')).toBe(5);
        expect(inputToFeet('', 'it')).toBeUndefined();
        expect(inputToFeet('-', 'it')).toBeUndefined();
        expect(inputToFeet('abc', 'it')).toBeUndefined();
    });
    it('inglese: «30» salva 30 ft (nessuna conversione)', () => {
        expect(inputToFeet('30', 'en')).toBe(30);
        expect(inputToFeet('', 'en')).toBeUndefined();
    });
    it('andata e ritorno: un valore salvato in ft si mostra in metri e rientra uguale', () => {
        for (const ft of [5, 15, 30, 60, 120]) {
            expect(inputToFeet(distanceNumber(ft, 'it'), 'it')).toBe(ft);
        }
        expect(distanceNumber(30, 'it')).toBe('9');
    });
});

describe('convertFeetInItalianText', () => {
    it('converte "N ft", "N piedi", "N-foot"', () => {
        expect(convertFeetInItalianText('emanazione di 15 ft')).toBe('emanazione di 4,5 m');
        expect(convertFeetInItalianText('entro 30 piedi')).toBe('entro 9 m');
        expect(convertFeetInItalianText('cono di 30-foot')).toBe('cono di 9 m');
    });
    it('elenchi e intervalli convertono ogni numero e mantengono il punto finale', () => {
        expect(convertFeetInItalianText('(10 o 15 ft); Velocità: 25 ft.')).toBe('(3 o 4,5 m); Velocità: 7,5 m.');
        expect(convertFeetInItalianText('da 5 a 10 ft')).toBe('da 1,5 a 3 m');
        expect(convertFeetInItalianText('3 ft di altezza e i piedi nudi')).toBe('0,9 m di altezza e i piedi nudi');
    });
    it('elenchi con virgola: ogni numero viene convertito', () => {
        expect(convertFeetInItalianText('dimensione del fumo (10, 15 o 20 ft)')).toBe('dimensione del fumo (3, 4,5 o 6 m)');
        expect(convertFeetInItalianText('5, 10, 15 e 20 ft')).toBe('1,5, 3, 4,5 e 6 m');
    });
    it('forme doppie → solo metri', () => {
        expect(convertFeetInItalianText('entro 9 m (30 ft) da te')).toBe('entro 9 m da te');
        expect(convertFeetInItalianText('bersaglio entro 9 m / 30 ft (-2)')).toBe('bersaglio entro 9 m (-2)');
        expect(convertFeetInItalianText('entro 3 metri (10 ft) da te')).toBe('entro 3 metri da te');
    });
    it('miglia → chilometri (1 mile = 1,5 km), anche insieme ai piedi', () => {
        expect(convertFeetInItalianText('entro 1 mile')).toBe('entro 1,5 km');
        expect(convertFeetInItalianText('entro 5 miles e 30 ft')).toBe('entro 7,5 km e 9 m');
        expect(convertFeetInItalianText('lago a 1,000 miles')).toBe('lago a 1.500 km');
        expect(convertFeetInItalianText('nessuna distanza qui')).toBe('nessuna distanza qui');
    });
});
