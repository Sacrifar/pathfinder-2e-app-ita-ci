import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../types';
import type { Character } from '../types';
import { getFeats } from '../data/pf2e-loader';
import { getSpellFlatDamageModifiers } from './spellFlatDamage';
import { applyArmedToFormula, clearArmedModifiers, setArmedModifier } from './optionalRollStore';

/* QA con login (fg), anomalia 4: il +3 del Giuramento dell'Uccisore su Imposizione delle Mani è danno SPIRITUALE (description: «an additional 1 spirit
 * damage … 3 at 14th level»), non vitalità. La formula tirata resta «7d6+3» (il totale lo include, il parser dei dadi taglia dal primo tipo), ma l'etichetta
 * del tiro, che il giocatore e il GM leggono, dice di che tipo è il +3. */
const oath14 = () => {
    const oath = getFeats().find(f => f.id === 'oath-of-the-slayer')!;
    return { ...createEmptyCharacter(), level: 14, feats: [{ featId: oath.id, level: 2, source: 'class', slotType: 'class', choices: [] }] } as unknown as Character;
};
const layOnHands = { name: 'Lay on Hands', traits: ['champion', 'focus'], damage: '7d6 vitality' };

beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }); });
afterEach(() => { clearArmedModifiers(); vi.unstubAllGlobals(); });

describe('Oath of the Slayer su Imposizione delle Mani: il tipo del +3', () => {
    it('la spunta porta il tipo spirit della regola', () => {
        const [tick] = getSpellFlatDamageModifiers(oath14(), layOnHands, 7);
        expect(tick).toMatchObject({ bonus: 3, damageType: 'spirit' });
    });

    it('incantesimo di vitalità: il +3 spirituale resta FUORI dalla formula e dal totale, è un valore a parte con il suo tipo; l\'etichetta lo nomina', () => {
        const [tick] = getSpellFlatDamageModifiers(oath14(), layOnHands, 7);
        setArmedModifier(tick, true);
        const armed = applyArmedToFormula('spell-damage', '7d6', [], undefined, false, undefined, true, 'vitality');
        expect(armed.formula).toBe('7d6');
        expect(armed.typedExtras).toEqual([{ damageType: 'spirit', value: 3 }]);
        expect(armed.labelSuffix).toBe(' (+3 spirit Oath of the Slayer)');
    });

    it('stesso tipo dell\'incantesimo (o tipo dell\'incantesimo ignoto): il bonus resta nella formula, come sempre', () => {
        const [tick] = getSpellFlatDamageModifiers(oath14(), layOnHands, 7);
        setArmedModifier(tick, true);
        const same = applyArmedToFormula('spell-damage', '7d6', [], undefined, false, undefined, true, 'spirit');
        expect(same.formula).toBe('7d6+3');
        expect(same.typedExtras).toEqual([]);
        setArmedModifier(tick, true);
        expect(applyArmedToFormula('spell-damage', '7d6', [], undefined, false).formula).toBe('7d6+3');
    });

    it('la spunta si consuma comunque (una volta sola)', () => {
        const [tick] = getSpellFlatDamageModifiers(oath14(), layOnHands, 7);
        setArmedModifier(tick, true);
        applyArmedToFormula('spell-damage', '7d6', [], undefined, false, undefined, true, 'vitality');
        expect(applyArmedToFormula('spell-damage', '7d6', [], undefined, false, undefined, true, 'vitality')).toMatchObject({ formula: '7d6', typedExtras: [], labelSuffix: '' });
    });

    it('Burn It! su un incantesimo di fuoco: stesso tipo, resta nella formula (regressione)', () => {
        const burn = getFeats().find(f => f.name === 'Burn It!')!;
        const c = { ...createEmptyCharacter(), level: 5, feats: [{ featId: burn.id, level: 1, source: 'ancestry', slotType: 'ancestry', choices: [] }] } as unknown as Character;
        const [tick] = getSpellFlatDamageModifiers(c, { name: 'Fireball', traits: ['fire'], damage: '6d6 fire' }, 3);
        setArmedModifier(tick, true);
        const armed = applyArmedToFormula('spell-damage', '6d6', [], undefined, false, undefined, true, 'fire');
        expect(armed.formula).toMatch(/^6d6\+\d+$/);
        expect(armed.typedExtras).toEqual([]);
    });

    it('in italiano il tipo è «spirituale» (l\'etichetta lo mostra poi come icona)', () => {
        vi.stubGlobal('localStorage', { getItem: (k: string) => (k === 'pf2e-language' ? 'it' : null), setItem: () => undefined, removeItem: () => undefined });
        const [tick] = getSpellFlatDamageModifiers(oath14(), layOnHands, 7);
        setArmedModifier(tick, true);
        const { labelSuffix } = applyArmedToFormula('spell-damage', '7d6', [], undefined, false);
        expect(labelSuffix).toMatch(/^ \(\+3 spirituale /);
    });

    it('un bonus senza tipo (Sorcerous Potency e simili) non cambia etichetta', () => {
        setArmedModifier({ id: 'x', name: 'Test Bonus', bonus: 2, bonusType: 'status', selectors: ['spell-damage'], conditions: [], source: 'Test Bonus' }, true);
        expect(applyArmedToFormula('spell-damage', '2d6', [], undefined, false).labelSuffix).toBe(' (+2 Test Bonus)');
    });
});
