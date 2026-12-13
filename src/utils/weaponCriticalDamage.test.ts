import { afterEach, describe, expect, it } from 'vitest';
import { deadlyCriticalDice } from './diceFormula';
import { applyArmedToFormula, clearArmedModifiers, previewArmedToFormula, scopedModifierId, setArmedModifier } from './optionalRollStore';
import type { OptionalRollModifier } from './situationalEffects';
import { weaponCriticalDamage } from './weaponCriticalDamage';

const anthem: OptionalRollModifier = {
    id: scopedModifierId('sword', 'courageous-anthem'), name: 'Courageous Anthem', bonus: 1, bonusType: 'status',
    selectors: ['damage'], conditions: [], source: 'Courageous Anthem',
};

describe('weaponCriticalDamage: tiro e title del critico dalla stessa costruzione', () => {
    afterEach(() => clearArmedModifiers());

    it('arma letale d10 con Inno +1: il raddoppio copre 1d8+4+1 (nel titolo «1d8+5»), il d10 resta fuori e title e tiro coincidono', () => {
        const criticalDice = deadlyCriticalDice(['deadly-d10'], '1d8+4');
        expect(criticalDice).toBe('+1d10');
        setArmedModifier(anthem, true);
        const preview = previewArmedToFormula('damage', '1d8+4', [], 'sword', true);
        const { rollFormula, title } = weaponCriticalDamage({ formula: preview.formula, criticalExtra: preview.criticalExtra, criticalDice });
        // QA n264: a title adds up its flat numbers; the formula thrown keeps every term
        expect(title).toBe('(1d8+5)×2 + 1d10');
        expect(rollFormula).toBe('1d8+4+1+1d10');
        // il tiro vero (che consuma la spunta) costruisce la stessa formula
        const real = applyArmedToFormula('damage', '1d8+4', [], 'sword', true);
        expect(weaponCriticalDamage({ formula: real.formula, criticalExtra: real.criticalExtra, criticalDice }).rollFormula).toBe(rollFormula);
    });

    it('senza spunte né letale: solo il raddoppio', () => {
        const r = weaponCriticalDamage({ formula: '2d6+3' });
        expect(r).toMatchObject({ rollFormula: '2d6+3', title: '(2d6+3)×2' });
        expect(r.plan).toMatchObject({ factor: 2, undoubledDice: 0, undoubledFlat: 0 });
    });

    it('extra del critico (non raddoppiati) e dadi letali si sommano fuori dalle parentesi, nell\'ordine del tiro', () => {
        const { rollFormula, title } = weaponCriticalDamage({ formula: '1d8+4', criticalExtra: '+1d6+2', criticalDice: '+1d10' });
        expect(rollFormula).toBe('1d8+4+1d6+2+1d10');
        // (si tira la formula normale e il totale del corpo si raddoppia; gli extra, in coda, restano come sono)
        expect(title).toBe('(1d8+4)×2 + 1d6+2 + 1d10');
        expect(weaponCriticalDamage({ formula: '1d8', criticalExtra: '-1' }).title).toBe('(1d8)×2 - 1');
    });
});
