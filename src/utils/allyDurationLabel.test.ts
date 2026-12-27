import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { allyDurationLabel } from './allyDurationLabel';

const tEn = (k: string) => (en as Record<string, string>)[k] ?? k;
const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;

describe('allyDurationLabel (10 round = 1 minuto)', () => {
    it('inglese: 1 → «1 round», 9 → «9 rounds», 10 → «1 minute», 100 → «10 minutes»', () => {
        expect(allyDurationLabel(tEn, 'situational.offerDuration', 1)).toBe('Duration: 1 round');
        expect(allyDurationLabel(tEn, 'situational.offerDuration', 9)).toBe('Duration: 9 rounds');
        expect(allyDurationLabel(tEn, 'situational.offerDuration', 10)).toBe('Duration: 1 minute');
        expect(allyDurationLabel(tEn, 'situational.offerDuration', 100)).toBe('Duration: 10 minutes');
    });

    it('italiano: 1 → «1 round», 10 → «1 minuto», 100 → «10 minuti»', () => {
        expect(allyDurationLabel(tIt, 'situational.offerDuration', 1, 'it')).toBe('Durata: 1 round');
        expect(allyDurationLabel(tIt, 'situational.offerDuration', 10, 'it')).toBe('Durata: 1 minuto');
        expect(allyDurationLabel(tIt, 'situational.offerDuration', 100, 'it')).toBe('Durata: 10 minuti');
    });

    it('«rimasti»: 5 round restano round, 60 round → minuti', () => {
        expect(allyDurationLabel(tEn, 'situational.offerRoundsLeft', 5)).toBe('5 rounds left');
        expect(allyDurationLabel(tEn, 'situational.offerRoundsLeft', 60)).toBe('6 minutes left');
        expect(allyDurationLabel(tIt, 'situational.offerRoundsLeft', 10, 'it')).toBe('1 minuto rimasto');
        expect(allyDurationLabel(tIt, 'situational.offerRoundsLeft', 60, 'it')).toBe('6 minuti rimasti');
    });

    it('non multiplo di 10: un decimale, virgola in italiano', () => {
        expect(allyDurationLabel(tEn, 'situational.offerRoundsLeft', 63)).toBe('6.3 minutes left');
        expect(allyDurationLabel(tIt, 'situational.offerRoundsLeft', 63, 'it')).toBe('6,3 minuti rimasti');
    });
});
