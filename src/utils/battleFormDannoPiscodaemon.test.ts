/**
 * Artiglio di Daemon Form (Piscodaemon), Secrets of Magic: «claw, Damage 2d10+10 piercing plus 1d6 spirit and 1d6 persistent bleed».
 * I dati Foundry perdono il +10. Si prova cio' che il giocatore vede e tira: la riga del Colpo (`computeBattleFormView`) e la formula
 * del pulsante del danno (`getBattleFormDamageRollFormula`). Il sanguinamento a parte e' provato in `sanguinamentoPersistente.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import { getBattleForms } from '../data/battleForms';
import { createEmptyCharacter, type Character } from '../types/character';
import { getBattleFormDamageRollFormula } from './battleFormTab';
import { computeBattleFormView } from './battleFormView';

const wizard = (): Character => ({ ...createEmptyCharacter(), level: 11, hitPoints: { current: 60, max: 60, temporary: 0 } }) as Character;

function strike(slug: string, rank = 6) {
    const def = getBattleForms().find(f => f.name === 'Daemon Form (Piscodaemon)')!;
    return computeBattleFormView(wizard(), { formId: def.id, rank, source: 'spell' })!.strikes.find(s => s.slug === slug)!;
}

const rolled = (s: ReturnType<typeof strike>) => getBattleFormDamageRollFormula(s, new Set());

describe('Daemon Form (Piscodaemon)', () => {
    it('artiglio: 2d10+10 perforante piu\' 1d6 spirituale nel tiro del Colpo, anche a un rango piu\' alto', () => {
        for (const rank of [6, 8]) {
            const claw = strike('claw', rank);
            expect(claw.damage.formula).toBe('2d10+10');
            expect(rolled(claw)).toBe('2d10+10+1d6');
        }
    });

    // Daemon Form non ha «Heightened» (libro e dati): a un rango piu' alto i numeri restano quelli del 6°
    it('il tentacolo resta 2d6 senza bonus fisso (cosi\' anche il libro), con spirito e veleno nel tiro', () => {
        for (const rank of [6, 8]) {
            const tentacle = strike('tentacle', rank);
            expect(tentacle.damage.formula).toBe('2d6');
            expect(rolled(tentacle)).toBe('2d6+1d6+1d6');
        }
    });
});
