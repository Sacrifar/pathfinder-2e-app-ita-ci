// @vitest-environment happy-dom
/**
 * Revisione della PR #748: sul danno da fallimento (Stratagemma Certo, Finalizzatore Preciso, Finalizzatore Brutale) si infligge solo il
 * danno della capacità. Il dado dell'attivazione di quel Colpo non entra e non passa al Danno premuto dopo nella stessa finestra.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { WeaponRollData } from '../../types/dice';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { clearArmedModifiers, scopedModifierId, setArmedModifier } from '../../utils/optionalRollStore';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const activation: OptionalRollModifier = {
    id: scopedModifierId('k', 'activation'), name: 'Skysunder', bonus: 0, dice: '1d4', bonusType: 'untyped', selectors: ['damage'], conditions: [], source: 'Skysunder', armOnAttack: true,
};
const onMiss = (over: Partial<OptionalRollModifier>): OptionalRollModifier => ({
    id: scopedModifierId('k', 'miss'), name: 'Precise Finisher', bonus: 0, dice: '5d6', bonusType: 'precision', selectors: ['damage'], conditions: ['finisher', 'attack-failure'], source: 'Precise Finisher', ...over,
});
const rapier = (optionalModifiers: OptionalRollModifier[]): WeaponRollData => ({
    weaponId: 'rapier', scopeKey: 'k', weaponName: 'Rapier', damage: '1d6+4', damageType: 'piercing', attackBonus: 10, isTwoHanded: false, isAgile: false, isRanged: false, optionalModifiers,
});
const damageButton = () => Array.from(container.querySelectorAll('button')).find(b => b.textContent?.trim() === 'Damage')!;
const attackButton = () => container.querySelector('button.attack-btn') as HTMLButtonElement;
const last = () => api.rolls[api.rolls.length - 1];
const press = async (el: HTMLElement) => { await act(async () => { el.click(); }); };
const arm = async (m: OptionalRollModifier) => { await act(async () => { setArmedModifier(m, true); }); };
const typeAc = async (value: string) => {
    const input = container.querySelector('.save-outcome input') as HTMLInputElement;
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
};
const open = async (w: WeaponRollData) => {
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
    await act(async () => { api.openDiceBoxWithWeapon(w); });
    await act(async () => { await new Promise(r => setTimeout(r, 500)); });
};

beforeEach(() => { vi.spyOn(Math, 'random').mockReturnValue(0.45); clearArmedModifiers(); }); // d20 = 10: total 20
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('danno da fallimento e dado dell\'attivazione', () => {
    it('senza tiro per colpire: il dado non è nel danno da fallimento né nel Danno dopo', async () => {
        const miss = onMiss({ fullOnMiss: true });
        await open(rapier([activation, miss]));
        await arm(miss);
        await press(damageButton());
        expect(last().formula).toBe('5d6');
        await press(damageButton());
        expect(last().formula).toBe('1d6+4');
    });

    it('dopo un tiro per colpire che ha armato il dado: lo stesso', async () => {
        const miss = onMiss({ halfOnMiss: true });
        await open(rapier([activation, miss]));
        await press(attackButton());
        await typeAc('25'); // 20 against 25: a miss
        await arm(miss);
        await press(damageButton());
        expect(last().formula).toBe('5d6');
        await press(damageButton());
        expect(last().formula).toBe('1d6+4');
    });

    it('Finalizzatore Brutale su un fallimento noto: lo stesso', async () => {
        const brutal = onMiss({ id: scopedModifierId('k', 'brutal'), name: 'Brutal Finish', source: 'Brutal Finish', dice: '1d8', failureDice: true });
        await open(rapier([activation, brutal]));
        await press(attackButton());
        await typeAc('25');
        await arm(brutal);
        await press(damageButton());
        expect(last().formula).toBe('1d8');
        await press(damageButton());
        expect(last().formula).toBe('1d6+4');
    });
});

// Duchy Defender, Declare Judgment: «The next time the duchy defender damages this target»: anche il danno da fallimento è danno dell'arma
describe('attivazione che vale per qualunque danno (onAnyDamage)', () => {
    const judgment: OptionalRollModifier = { ...activation, id: scopedModifierId('k', 'judgment'), name: 'Duchy Defender', source: 'Duchy Defender', dice: '2d8', onAnyDamage: true };
    // Math.random 0.45: ogni d6 fa 3 (5d6 = 15), ogni d8 fa 4 (2d8 = 8)
    it.each([
        ['dimezzato (Stratagemma Certo)', { halfOnMiss: true }, 7 + 8],
        ['intero (Finalizzatore Preciso)', { fullOnMiss: true }, 15 + 8],
    ])('danno del fallimento %s: i 2d8 interi, una volta sola', async (_name, over, total) => {
        const miss = onMiss(over);
        await open(rapier([judgment, miss]));
        await arm(miss);
        await press(damageButton());
        expect(last().formula).toBe('5d6+2d8');
        expect(last().total).toBe(total);
        expect(last().label).toContain('+2d8');
        await press(damageButton());
        expect(last().formula).toBe('1d6+4');
    });

    it('Finalizzatore Brutale su un fallimento noto: i 2d8 col dado del fallimento', async () => {
        const brutal = onMiss({ id: scopedModifierId('k', 'brutal'), name: 'Brutal Finish', source: 'Brutal Finish', dice: '1d8', failureDice: true });
        await open(rapier([judgment, brutal]));
        await press(attackButton());
        await typeAc('25');
        await arm(brutal);
        await press(damageButton());
        expect(last().formula).toBe('1d8+2d8');
        await press(damageButton());
        expect(last().formula).toBe('1d6+4');
    });

    it('spunta tolta a mano: sul fallimento i 2d8 non entrano', async () => {
        const miss = onMiss({ halfOnMiss: true });
        await open(rapier([judgment, miss]));
        const box = Array.from(container.querySelectorAll('label.optional-tick')).find(l => l.textContent?.includes('2d8'))!.querySelector<HTMLInputElement>('input')!;
        await press(box);
        await press(box);
        await arm(miss);
        await press(damageButton());
        expect(last().formula).toBe('5d6');
    });
});
