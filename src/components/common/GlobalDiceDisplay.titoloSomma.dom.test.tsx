// @vitest-environment happy-dom
/**
 * QA n264 W F2: con la spunta dello Zerk il titolo del tasto del danno diceva «1d4 + 6+2». I numeri fissi del titolo si sommano («1d4+8»);
 * il tiro non cambia.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { SpellRollData, WeaponRollData } from '../../types/dice';
import { sumFlatTerms } from '../../utils/diceFormula';
import { formatImpulseDamageTitle } from '../../utils/impulseDamageTitle';
import { clearArmedModifiers, scopedModifierId, setArmedModifier } from '../../utils/optionalRollStore';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { formatCriticalTitle } from '../../utils/weaponCriticalDamage';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';
import { spellDamageTitle, spellHealingTitle } from './GlobalDiceDisplay.rollPlans';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const zerk: OptionalRollModifier = { id: scopedModifierId('k', 'zerk'), name: 'Zerk', bonus: 2, bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Zerk' };
const fist: WeaponRollData = {
    weaponId: 'fist', scopeKey: 'k', weaponName: 'Fist', damage: '1d4 + 6', damageType: 'bludgeoning', attackBonus: 16, isTwoHanded: false, isAgile: true, isRanged: false,
    optionalModifiers: [zerk],
};
const button = (selector: string) => container.querySelector(selector) as HTMLButtonElement;
const damageButton = () => button('button.damage-btn:not(.crit-btn):not(.triple-btn)');

beforeEach(async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    clearArmedModifiers();
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('titolo dei tasti del danno con una spunta armata', () => {
    it('danno, critico e triplo sommano i numeri fissi', async () => {
        await act(async () => { api.openDiceBoxWithWeapon(fist); });
        await act(async () => { setArmedModifier(zerk, true); });
        expect(damageButton().title).toContain('1d4+8 ');
        expect(damageButton().title).not.toContain('6+2');
        expect(button('button.crit-btn:not(.triple-btn)').title).toContain('(1d4+8)×2');
        expect(button('button.triple-btn').title).toContain('(1d4+8)×3');
    });

    it('con una spunta di soli dadi i dadi vanno insieme e il numero fisso in fondo', async () => {
        const dice: OptionalRollModifier = { ...zerk, id: scopedModifierId('k', 'dice'), name: 'Dice', bonus: 0, dice: '2d6' };
        await act(async () => { api.openDiceBoxWithWeapon({ ...fist, optionalModifiers: [dice] }); });
        await act(async () => { setArmedModifier(dice, true); });
        expect(damageButton().title).toContain('1d4+2d6+6 ');
        expect(button('button.crit-btn:not(.triple-btn)').title).toContain('(1d4+2d6+6)×2');
    });

    it('il tiro resta quello di prima: stessa somma', async () => {
        await act(async () => { api.openDiceBoxWithWeapon(fist); });
        await act(async () => { setArmedModifier(zerk, true); });
        await act(async () => { damageButton().click(); });
        // ogni dado vale 1 (Math.random a 0): 1 + 6 + 2
        expect(api.rolls[api.rolls.length - 1].total).toBe(9);
    });

    it('senza spunta il titolo ha la stessa forma: «1d4+6»', async () => {
        await act(async () => { api.openDiceBoxWithWeapon(fist); });
        expect(damageButton().title).toContain('1d4+6 ');
        expect(button('button.crit-btn:not(.triple-btn)').title).toContain('(1d4+6)×2');
        expect(button('button.triple-btn').title).toContain('(1d4+6)×3');
    });
});

/** Gli altri titoli dello stesso tipo: incantesimi, impulsi e gli extra del critico */
describe('titolo di incantesimi e impulsi: i numeri fissi si sommano', () => {
    const tick = (selector: string, bonus: number): OptionalRollModifier => ({ id: scopedModifierId('s', selector), name: 'Bonus', bonus, bonusType: 'untyped', selectors: [selector], conditions: [], source: 'Bonus' });
    const spell = { spellId: 'x', spellName: 'x', rank: 1, scopeKey: 's', damage: '1d8+8 vitality', healing: '1d8+8' } as unknown as SpellRollData;

    it('danno, critico e cura di un incantesimo con una spunta fissa', () => {
        setArmedModifier(tick('spell-damage', 1), true);
        setArmedModifier(tick('spell-healing', 1), true);
        expect(spellDamageTitle(spell, spell.damage!, undefined, 'en')).toBe('1d8+9 vitality');
        expect(spellDamageTitle(spell, spell.damage!, 2, 'en')).toBe('(1d8+9 vitality)×2');
        expect(spellHealingTitle(spell, '1d8+8', 'en')).toBe('1d8+9');
    });

    it('danno di un impulso con una spunta fissa', () => {
        setArmedModifier(tick('impulse-damage', 2), true);
        const impulse = { damage: '2d6+3', scopeKey: 's', damageType: 'fire' };
        expect(formatImpulseDamageTitle(impulse, false, 'en')).toBe('2d6+5 fire');
        expect(formatImpulseDamageTitle(impulse, true, 'en')).toBe('(2d6+5 fire)×2');
    });

    it('nessun numero passa da un tipo di danno a un altro', () => {
        expect(sumFlatTerms('2d6+4+1 + 1d6 fire')).toBe('2d6+5 + 1d6 fire');
        expect(sumFlatTerms('1d8+8+1 vitality')).toBe('1d8+9 vitality');
        expect(sumFlatTerms('2d6 fire + 2 persistent fire')).toBe('2d6 fire + 2 persistent fire');
    });

    it('gli extra del critico, che non si raddoppiano', () => {
        expect(formatCriticalTitle('1d4 + 6+2', '+1d10+5+2')).toBe('(1d4+8)×2 + 1d10+7');
        expect(formatCriticalTitle('2d6 fire + 1d4 persistent fire', '-1')).toBe('(2d6 fire + 1d4 persistent fire)×2 - 1');
    });
});
