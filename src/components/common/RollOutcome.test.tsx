import { renderToStaticMarkup } from 'react-dom/server';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { RollOutcome } from './RollOutcome';
import type { DiceRoll } from '../../types/dice';

const attackRoll = (dcLabel: 'dc' | 'ac'): DiceRoll => ({
    id: 'r1', formula: '1d20+10', label: 'Attack', total: 25, modifier: 10, isCritSuccess: false, isCritFailure: false, timestamp: 0,
    rolls: [{ sides: 20, count: 1, results: [15] }],
    degreeRoll: { rules: [], dcLabel },
} as unknown as DiceRoll);

const render = (roll: DiceRoll) => renderToStaticMarkup(<LanguageProvider><RollOutcome roll={roll} /></LanguageProvider>);

describe('RollOutcome (campo CD / CA)', () => {
    beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined }); });
    afterEach(() => { vi.unstubAllGlobals(); });

    it('un attacco con arma chiede la CA (AC), una prova di abilità la CD (DC); il campo parte vuoto e senza esito', () => {
        const ac = render(attackRoll('ac'));
        expect(ac).toContain('aria-label="AC"');
        expect(ac).not.toContain('aria-label="DC"');
        expect(ac).not.toContain('save-outcome-result');
        expect(render(attackRoll('dc'))).toContain('aria-label="DC"');
    });
    it('un tiro senza saveRoll né degreeRoll non mostra nulla', () => {
        expect(render({ ...attackRoll('ac'), degreeRoll: undefined })).toBe('');
    });
});
