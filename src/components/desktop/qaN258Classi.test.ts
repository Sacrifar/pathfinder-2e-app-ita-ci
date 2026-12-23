import { describe, expect, it } from 'vitest';
import { gainPanache } from '../../utils/swashbucklerPanache';
import { tickTurnEffects as endOfOwnTurn }from '../../utils/turnEffects';
import { createEmptyCharacter, type Character } from '../../types/character';
import { FOUNDRY_SPEC_DESCRIPTIONS_IT } from '../../data/classSpecializationDescriptionsIt';

/** QA n258: durata di Panache (Player Core 2) e testi delle menti coscienti. */
describe('Panache dopo una prova di spavalderia fallita', () => {
    const base = () => createEmptyCharacter() as Character;

    it('dura fino alla fine del turno successivo, non di quello in corso', () => {
        let c = { ...base(), ...gainPanache(base(), 'feint', 'end-of-next-turn') } as Character;
        c = endOfOwnTurn(c);
        expect(c.swashbucklerPanache?.hasPanache).toBe(true);
        c = endOfOwnTurn(c);
        expect(c.swashbucklerPanache?.hasPanache).toBe(false);
    });

    it('non accorcia il Panache ottenuto con un successo', () => {
        const ok = { ...base(), ...gainPanache(base(), 'feint') } as Character;
        const after = { ...ok, ...gainPanache(ok, 'flashy-dodge', 'end-of-turn') } as Character;
        expect(after.swashbucklerPanache?.turnsRemaining).toBeUndefined();
    });
});

describe('menti coscienti in italiano', () => {
    it('capoversi e «Superficiale» maiuscolo', () => {
        const testi = Object.entries(FOUNDRY_SPEC_DESCRIPTIONS_IT).filter(([k]) => k.startsWith('Psychic/The '));
        for (const [chiave, testo] of testi) {
            expect(testo, chiave).toContain('\n\nTrucchetti Psi Unici\nSuperficiale: ');
            expect(testo, chiave).toContain('\nProfondo: ');
        }
    });
});
