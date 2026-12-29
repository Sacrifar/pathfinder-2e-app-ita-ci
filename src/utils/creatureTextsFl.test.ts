import { beforeAll, describe, expect, it } from 'vitest';
import { actionTextIt } from './summonLocalization';
import { loadSummonTexts } from './summonTexts';

/* Fuori lista dei QA delle creature (docs/report/fix-fl-creature.md): condizioni sempre con la maiuscola nei testi tradotti
 * (docs/report/trad-evocati.md, regola 6), anche dove il testo inglese dei dati le alterna («Clumsy 2 … clumsy 2»). */
describe('fix-fl-creature: maiuscole delle condizioni nei testi delle creature', () => {
    beforeAll(async () => { await loadSummonTexts(); });

    it('Verme Bentonico, veleno: Maldestro 2 a tutti gli stadi', () => {
        const text = actionTextIt({
            name: 'Benthic Worm Venom',
            text: '(Poison) Saving Throw fortitude save DC 37 Maximum Duration 6 rounds Stage 1 3d6 poison damage and Clumsy 2 (1 round) Stage 2 4d6 poison damage and clumsy 2 (1 round) Stage 3 6d6 poison damage and clumsy 2 (1 round)',
        });
        expect(text).toContain('Stadio 2 4d6 danni da veleno e Maldestro 2 (1 round) Stadio 3 6d6 danni da veleno e Maldestro 2 (1 round)');
        expect(text).not.toMatch(/\bmaldestro\b/);
    });

    it('Kappa, Ciotola sulla Testa: «afferrato, Trattenuto o stordito» con le tre maiuscole', () => {
        const text = actionTextIt({
            name: 'Head Bowl',
            text: "The depression atop a kappa's head is filled with water. Spilling, evaporating, or otherwise removing all the water from the top of a kappa's head reduces all their Speeds to 5 feet until the basin is again filled with water. A kappa who becomes Prone must succeed at a reflex save DC 15 or spill their water, and a kappa who becomes Unconscious automatically spills their water. If a kappa is grappled, Restrained, or stunned, another creature can attempt to spill the water from their bowl by spending a single action, which has the attack and manipulate traits, to attempt an Athletics check against the kappa's Fortitude DC. On a success, the creature spills the kappa's water.",
        });
        expect(text).toContain('Se un kappa è Afferrato, Trattenuto o Stordito,');
    });

    it('Guerriero Coboldo (Monster Core), Attacco Furtivo: frase della famiglia con «di precisione»', () => {
        expect(actionTextIt({ name: 'Sneak Attack', text: 'The kobold warrior deals an extra 1d4 precision damage to off-guard creatures.' }))
            .toBe('La creatura infligge 1d4 danni extra di precisione alle creature Impreparate.');
    });
});
