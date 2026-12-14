/**
 * Fix QA giro H, parte A (docs/report/qa-giro-h.md): il titolo del tiro del danno con dadi di un altro tipo (Draining Strike), l'incantesimo di bacchetta nella sezione giusta.
 */
import { describe, expect, it } from 'vitest';
import { withoutTypedDice } from './situationalEffects';

describe('Titolo del tiro del danno con dadi di un altro tipo (riga 23: «1d4 + 2+3d6 perforante (+3d6 spirituale)»)', () => {
    it('la formula del titolo ha i dadi del tipo dell\'arma, i dadi dell\'altro tipo stanno solo nella nota: nessun duplicato', () => {
        expect(withoutTypedDice('1d4+2+3d6', [{ damageType: 'spirit', dice: '3d6' }])).toBe('1d4+2');
        expect(withoutTypedDice('1d4+3d6+2', [{ damageType: 'spirit', dice: '3d6' }])).toBe('1d4+2');
        // due gruppi dello stesso numero di dadi: se ne toglie uno per voce
        expect(withoutTypedDice('1d6+1d6+1d6', [{ damageType: 'fire', dice: '1d6' }])).toBe('1d6+1d6');
        // niente da togliere o nessun dado di altro tipo: invariata
        expect(withoutTypedDice('1d8+3', undefined)).toBe('1d8+3');
        expect(withoutTypedDice('1d8+3', [])).toBe('1d8+3');
        expect(withoutTypedDice('1d8+3', [{ damageType: 'fire', dice: '2d6' }])).toBe('1d8+3');
    });
});
