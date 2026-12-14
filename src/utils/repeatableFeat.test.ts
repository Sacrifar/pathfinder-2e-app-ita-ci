import { describe, expect, it } from 'vitest';
import { getFeatById, getFeats } from '../data/pf2e-loader';
import { isRepeatableFeat } from './repeatableFeat';

const repeatable = (slug: string) => isRepeatableFeat(getFeatById(slug)!);

describe('isRepeatableFeat sui dati veri', () => {
    // «Special You can take this feat only at 1st level» e le dedizioni «You can take this dedication even if…» non parlano di ripetizione
    it.each(['orc-sight', 'tough-skin', 'alabaster-eyes', 'twilight-talon-dedication', 'golden-legionnaire-dedication', 'trapsmith-dedication'])(
        '%s non e\' ripetibile', slug => expect(repeatable(slug)).toBe(false),
    );

    it.each(['additional-lore', 'assurance', 'multilingual'])('%s e\' ripetibile (maxTakable)', slug => expect(repeatable(slug)).toBe(true));

    // Il solo elenco dei talenti senza maxTakable che il testo dice di poter riprendere: un aggiornamento dei dati che lo cambia va guardato
    it('dal testo soltanto: i sei che lo dicono', () => {
        const textOnly = getFeats().filter(f => isRepeatableFeat(f) && !(f.maxTakable === null || (f.maxTakable ?? 1) > 1));
        expect(textOnly.map(f => f.id).sort()).toEqual([
            "animist's-power", 'arcane-shroud', 'holy-bloom', 'holy-flower', "listener's-boon", 'specialized-companion-ranger',
        ]);
    });
});
