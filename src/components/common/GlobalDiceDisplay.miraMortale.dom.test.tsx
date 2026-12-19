// @vitest-environment happy-dom
/**
 * Mira Mortale (spunta condivisa attacco + danno di un'arma) nel percorso reale della finestra dei dadi: i clic veri sul pulsante Attacco (non `beginStrike`
 * chiamato a mano), il title del pulsante contro il tiro che parte, la casella della spunta, la finestra chiusa e riaperta.
 * Tabella degli stati e degli eventi: utils/optionalRollStore.sharedStrike.test.ts. Math.random a 0.45: d20 = 10.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { WeaponRollData } from '../../types/dice';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { clearArmedModifiers, getArmedModifiers, scopedModifierId, setArmedModifier } from '../../utils/optionalRollStore';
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

const aim: OptionalRollModifier = {
    id: scopedModifierId('k', 'strike-deadly-aim'), name: 'Deadly Aim', source: 'Deadly Aim', sourceIt: 'Mira Mortale', conditions: [], bonus: 4, bonusType: 'circumstance',
    selectors: ['ranged-attack', 'damage'], bonusBySelector: { 'ranged-attack': -2 }, sharedAcross: ['ranged-attack', 'damage'],
};
const bow = (optionalModifiers: OptionalRollModifier[] = [aim]): WeaponRollData => ({
    weaponId: 'bow', scopeKey: 'k', weaponName: 'Shortbow', damage: '1d6', damageType: 'piercing', attackBonus: 10, isTwoHanded: false, isAgile: false, isRanged: true, optionalModifiers,
});
const attackButton = () => container.querySelector('button.attack-btn') as HTMLButtonElement; // the first: no multiple attack penalty
const damageButton = () => Array.from(container.querySelectorAll('button')).find(b => b.classList.contains('damage-btn') && !b.classList.contains('crit-btn'))!;
const checkbox = () => container.querySelector('.optional-tick input[type="checkbox"]') as HTMLInputElement;
const last = () => api.rolls[api.rolls.length - 1];
const titleModifier = () => /1d20([+-]\d+)/.exec(attackButton().title)![1];
const open = async (w: WeaponRollData) => { await act(async () => { api.openDiceBoxWithWeapon(w); }); };
const mount = async () => {
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};
const clickAttack = async () => { await act(async () => { attackButton().click(); }); };
const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };

beforeEach(() => { vi.spyOn(Math, 'random').mockReturnValue(0.45); clearArmedModifiers(); });
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('Mira Mortale: due clic sul pulsante Attacco (title e tiro dicono lo stesso numero)', () => {
    it('primo Attacco −2 (title e tiro), il secondo Attacco apre un nuovo Colpo: niente −2 ne\' nel title ne\' nel tiro', async () => {
        await mount();
        await open(bow());
        await act(async () => { setArmedModifier(aim, true); });
        expect(titleModifier()).toBe('+8');
        await clickAttack();
        expect(last().formula).toBe('1d20+8');
        // the Strike is half done (the damage is still to come): the checkbox stays on, the title of the next Attack already says it is a new Strike
        expect(checkbox().checked).toBe(true);
        expect(titleModifier()).toBe('+10');
        await clickAttack();
        expect(last().formula).toBe('1d20+10');
        expect(checkbox().checked).toBe(false);
    });

    it('(a) solo il Danno e poi Attacco: title +10 e tiro +10 (prima il title mostrava −2 e il tiro no)', async () => {
        await mount();
        await open(bow());
        await act(async () => { setArmedModifier(aim, true); });
        await click(damageButton());
        expect(last().formula).toBe('1d6+4');
        // damage first: the tick can give nothing more to an attack roll, the checkbox goes off at once
        expect(checkbox().checked).toBe(false);
        expect(getArmedModifiers()).toHaveLength(0);
        expect(titleModifier()).toBe('+10');
        await clickAttack();
        expect(last().formula).toBe('1d20+10');
    });

    it('(b) nella stessa finestra un secondo Colpo: la spunta tolta e rimessa si riapre, il secondo Attacco ha di nuovo −2 (title e tiro)', async () => {
        await mount();
        await open(bow());
        await act(async () => { setArmedModifier(aim, true); });
        await clickAttack();
        expect(last().formula).toBe('1d20+8');
        await click(checkbox()); // off
        expect(checkbox().checked).toBe(false);
        await click(checkbox()); // on again: a new Strike with Deadly Aim
        expect(checkbox().checked).toBe(true);
        expect(titleModifier()).toBe('+8');
        await clickAttack();
        expect(last().formula).toBe('1d20+8');
        await click(damageButton());
        expect(last().formula).toBe('1d6+4');
        expect(getArmedModifiers()).toHaveLength(0);
    });

    it('finestra CHIUSA dal controllo (handleClose) e riaperta: un Colpo a meta\' e\' spesa, uno non iniziato resta armato', async () => {
        await mount();
        await open(bow());
        await act(async () => { setArmedModifier(aim, true); });
        await clickAttack();
        expect(getArmedModifiers().some(m => m.id === aim.id)).toBe(true);
        await click(container.querySelector('.dice-box-close') as HTMLElement); // the real close: finishCastModifiers
        expect(container.querySelector('.dice-box-close')).toBeNull();
        expect(getArmedModifiers().some(m => m.id === aim.id)).toBe(false); // half used: spent
        await open(bow());
        expect(titleModifier()).toBe('+10');
        // armed and NOT started: closing keeps it (nothing was rolled), the reopened window still offers it
        await act(async () => { setArmedModifier(aim, true); });
        await click(container.querySelector('.dice-box-close') as HTMLElement);
        await open(bow());
        expect(getArmedModifiers().some(m => m.id === aim.id)).toBe(true);
        expect(checkbox().checked).toBe(true);
        expect(titleModifier()).toBe('+8');
    });

    it('finestra chiusa e riaperta con un Colpo a meta\': la spunta e\' spesa; senza Colpo iniziato resta armata', async () => {
        await mount();
        await open(bow());
        await act(async () => { setArmedModifier(aim, true); });
        await clickAttack();
        await open(bow()); // the window opens again (same weapon): the half-used tick is spent
        expect(getArmedModifiers()).toHaveLength(0);
        expect(titleModifier()).toBe('+10');
        await act(async () => { setArmedModifier(aim, true); });
        await open(bow()); // reopened with the tick armed and not started: it stays
        expect(getArmedModifiers().some(m => m.id === aim.id)).toBe(true);
        expect(titleModifier()).toBe('+8');
    });
});
