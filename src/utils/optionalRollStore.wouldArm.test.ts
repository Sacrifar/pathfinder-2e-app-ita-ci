/** Revisione della PR #748: l'anteprima di un Danno con le spunte che il tiro armerebbe mostra anche i bonus fissi di un altro tipo */
import { beforeEach, describe, expect, it } from 'vitest';
import type { OptionalRollModifier } from './situationalEffects';
import { clearArmedModifiers, previewArmedToFormula, scopedModifierId } from './optionalRollStore';

const flatFire: OptionalRollModifier = {
    id: scopedModifierId('k', 'flame'), name: 'Flame', bonus: 2, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Flame', damageType: 'fire', armOnAttack: true,
};

beforeEach(() => clearArmedModifiers());

describe('anteprima con le spunte che il tiro armerebbe', () => {
    it('un bonus fisso di un altro tipo resta un valore a sé, anche se non è ancora armato', () => {
        const preview = previewArmedToFormula('damage', '1d6+4', [], 'k', false, undefined, 'piercing', [flatFire]);
        expect(preview.formula).toBe('1d6+4');
        expect(preview.typedExtras).toEqual([{ damageType: 'fire', value: 2 }]);
    });
});
