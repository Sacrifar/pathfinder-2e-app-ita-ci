import { describe, expect, it } from 'vitest';
import { formatTacticActions, type CommanderTactic } from './commanderTactics';

// QA n262: le carte delle tattiche del Comandante scrivevano «1 Azion» (radice + suffisso solo al plurale).
describe('formatTacticActions', () => {
    const tactic = (cost: string, actions?: number) => ({ cost, actions }) as unknown as CommanderTactic;

    it.each([
        [1, '1 Azione', '1 Action'],
        [2, '2 Azioni', '2 Actions'],
        [3, '3 Azioni', '3 Actions'],
    ])('%i: singolare e plurale in italiano e in inglese', (actions, it, en) => {
        expect(formatTacticActions(tactic(String(actions), actions), 'it')).toBe(it);
        expect(formatTacticActions(tactic(String(actions), actions), 'en')).toBe(en);
    });

    it('azione gratuita e reazione', () => {
        expect(formatTacticActions(tactic('free'), 'it')).toBe('Azione gratuita');
        expect(formatTacticActions(tactic('free'), 'en')).toBe('Free action');
        expect(formatTacticActions(tactic('reaction'), 'it')).toBe('Reazione');
        expect(formatTacticActions(tactic('reaction'), 'en')).toBe('Reaction');
    });
});
