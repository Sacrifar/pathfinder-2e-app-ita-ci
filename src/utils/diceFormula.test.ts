import { describe, it, expect } from 'vitest';
import { deadlyCriticalDice } from './diceFormula';
import { weaponCriticalDamage } from './weaponCriticalDamage';

describe('weaponCriticalDamage con fattore 3', () => {
    it('letale: i dadi del tratto restano fuori dalla moltiplicazione; il titolo dice ×3', () => {
        const r = weaponCriticalDamage({ formula: '1d8+4', criticalDice: '+1d10' }, 3);
        // si tira la formula normale: il ×3 è sul totale
        expect(r.rollFormula).toBe('1d8+4+1d10');
        expect(r.plan).toMatchObject({ factor: 3, undoubledDice: 1 });
        expect(r.title).toBe('(1d8+4)×3 + 1d10');
    });
    it('fatale d12: d12 al posto dei dadi, ×3 sul totale e un d12 dopo', () => {
        const r = weaponCriticalDamage({ formula: '1d8+4', fatalDie: 12 }, 3);
        expect(r.rollFormula).toBe('1d12+4+1d12');
        expect(r.title).toBe('(1d12+4)×3 + 1d12');
    });
    it('extra «solo su critico» non moltiplicati; senza fattore resta ×2', () => {
        expect(weaponCriticalDamage({ formula: '1d8+4', criticalExtra: '+1d6' }, 3).rollFormula).toBe('1d8+4+1d6');
        expect(weaponCriticalDamage({ formula: '1d8+4', criticalDice: '+1d10' }).rollFormula).toBe('1d8+4+1d10');
        expect(weaponCriticalDamage({ formula: '1d8+4' }).title).toBe('(1d8+4)×2');
    });
});

describe('deadlyCriticalDice', () => {
    it('adds one deadly die, two with greater striking, three with major striking', () => {
        expect(deadlyCriticalDice(['deadly-d10'], '1d6+3')).toBe('+1d10');
        expect(deadlyCriticalDice(['deadly-d10'], '2d6+3')).toBe('+1d10');
        expect(deadlyCriticalDice(['deadly-d12'], '3d6+3')).toBe('+2d12');
        expect(deadlyCriticalDice(['deadly-d8'], '4d6')).toBe('+3d8');
        expect(deadlyCriticalDice(['agile'], '1d6')).toBe('');
    });
});
