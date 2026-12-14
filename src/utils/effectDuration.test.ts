import { describe, expect, it } from 'vitest';
import { en } from '../i18n/en';
import { it as itDict } from '../i18n/it';
import { formatEffectDuration } from './effectDuration';

const tEn = (k: string) => en[k] ?? k;
const tIt = (k: string) => (itDict as Record<string, string>)[k] ?? k;

describe('formatEffectDuration (B534)', () => {
    it('rounds, singular and plural, in both languages', () => {
        expect(formatEffectDuration('5 rounds', tEn)).toBe('5 rounds');
        expect(formatEffectDuration('1 rounds', tEn)).toBe('1 round');
        expect(formatEffectDuration('5 rounds', tIt)).toBe('5 round');
    });

    it('minutes, hours, days (Italian plural) and encounter', () => {
        expect(formatEffectDuration('10 minutes', tIt)).toBe('10 minuti');
        expect(formatEffectDuration('1 hours', tIt)).toBe('1 ora');
        expect(formatEffectDuration('8 hours', tIt)).toBe('8 ore');
        expect(formatEffectDuration('1 days', tEn)).toBe('1 day');
        expect(formatEffectDuration('1 encounter', tIt)).toBe("Fino alla fine dell'incontro");
    });

    it('value 0 in rounds = fine del turno; -1 = encounter; sustained; 5 round resta numerico', () => {
        expect(formatEffectDuration('0 rounds', tEn)).toBe('Until the end of the turn');
        expect(formatEffectDuration('0 rounds', tIt)).toBe('Fino alla fine del turno');
        expect(formatEffectDuration('-1 encounter', tIt)).toBe("Fino alla fine dell'incontro");
        expect(formatEffectDuration('0 turn-start', tIt)).toBe("Fino all'inizio del prossimo turno");
        expect(formatEffectDuration('0 turn-start', tEn)).toBe('Until the start of your next turn');
        expect(formatEffectDuration('-1 rounds', tEn)).toBe('Until the end of the encounter');
        expect(formatEffectDuration('1 sustained', tIt)).toBe('Sostenuta');
        expect(formatEffectDuration('1 sustained', tEn)).toBe('Sustained');
        expect(formatEffectDuration('5 rounds', tIt)).toBe('5 round');
        expect(formatEffectDuration('5 rounds', tEn)).toBe('5 rounds');
    });

    it('absent -> undefined; unknown text comes back unchanged', () => {
        expect(formatEffectDuration(undefined, tEn)).toBeUndefined();
        expect(formatEffectDuration('', tEn)).toBeUndefined();
        expect(formatEffectDuration('until next turn', tEn)).toBe('until next turn');
        expect(formatEffectDuration('3 fortnights', tEn)).toBe('3 fortnights');
    });
});
