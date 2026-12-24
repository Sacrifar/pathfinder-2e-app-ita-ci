import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { describeSpeedEffect, formatTypedSpeed } from './speedLabel';

// B532: le righe di effetto che danno una Velocità (pannello situazionale, card dell'effetto) scrivevano il valore
// grezzo in piedi senza unità («Velocità Volo 30») e, nella card EN, in ordine innaturale («Speed fly: 30 ft»).

const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;
const tEn = (k: string) => (en as Record<string, string>)[k] ?? k;

describe('describeSpeedEffect (righe di effetto con una Velocità)', () => {
    it('volo 30: in italiano «9 m», in inglese «30 ft», con l\'etichetta del tipo davanti', () => {
        expect(describeSpeedEffect('fly', 30, tIt, 'it')).toBe('Volo 9 m');
        expect(describeSpeedEffect('fly', 30, tEn, 'en')).toBe('Fly 30 ft');
    });
    it('prefisso della riga («Velocità») e suffisso: il pannello scrive «Velocità Volo 9 m»', () => {
        expect(describeSpeedEffect('fly', 30, tIt, 'it', { prefix: tIt('situational.kind.speed') })).toBe('Velocità Volo 9 m');
        expect(describeSpeedEffect('fly', 30, tEn, 'en', { prefix: tEn('situational.kind.speed') })).toBe('Speed Fly 30 ft');
    });
    it('valore mancante: solo il tipo, senza unità inventata', () => {
        expect(describeSpeedEffect('fly', undefined, tIt, 'it', { prefix: 'Velocità' })).toBe('Velocità Volo');
    });
    it('stessa resa del formatter delle velocità della testata', () => {
        expect(describeSpeedEffect('swim', 25, tIt, 'it')).toBe(formatTypedSpeed('swim', 25, tIt, 'it'));
        expect(describeSpeedEffect('land', 5, tIt, 'it')).toBe('Terra 1,5 m');
    });
});
