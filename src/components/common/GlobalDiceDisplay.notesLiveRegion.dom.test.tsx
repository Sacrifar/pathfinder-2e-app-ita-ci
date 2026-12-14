// @vitest-environment happy-dom
/**
 * U-24 (QA2-09): la regione aria-live delle note d'esito esiste gia' PRIMA del tiro (montata con la finestra dei dadi), altrimenti la prima nota,
 * inserita in una regione appena nata, non viene annunciata. Deve essere lo STESSO elemento a finestra aperta senza tiro, durante il tiro, a tiro fermo
 * con la nota e al tiro successivo.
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

let api: ReturnType<typeof useDiceRoller>;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const retreating: OptionalRollModifier = {
    id: scopedModifierId('k', 'retreating'), name: 'Retreating Finisher', bonus: 0, bonusType: 'untyped', selectors: ['attack'], conditions: ['finisher'],
    source: 'Retreating Finisher', sourceIt: 'Finalizzatore in Ritirata',
    outcomeNotes: [{ outcomes: ['failure'], text: 'You Step as a free action', textIt: 'Fai un Passo come azione gratuita' }],
};
const rapier = (): WeaponRollData => ({
    weaponId: 'rapier', scopeKey: 'k', weaponName: 'Rapier', damage: '1d6+4', damageType: 'piercing', attackBonus: 10, isTwoHanded: false, isAgile: false, isRanged: false, optionalModifiers: [retreating],
});
const region = () => container.querySelector('.save-outcome-notes') as HTMLElement | null;
const attack = async () => { await act(async () => { (container.querySelector('button.attack-btn') as HTMLButtonElement).click(); }); };

beforeEach(async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.45); // d20 = 10, totale 20
    clearArmedModifiers();
    localStorage.setItem('pf2e-language', 'en');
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

describe('regione aria-live delle note d\'esito nella finestra dei dadi', () => {
    it('esiste gia\' a finestra aperta e senza tiri (vuota, aria-live polite) e resta lo stesso elemento fino alla nota e al tiro dopo', async () => {
        await act(async () => { api.openDiceBoxWithWeapon(rapier()); });
        const before = region();
        expect(before, 'regione montata prima di ogni tiro').not.toBeNull();
        expect(before!.getAttribute('aria-live')).toBe('polite');
        expect(before!.children).toHaveLength(0);
        expect(api.rolls).toHaveLength(0);

        await act(async () => { await new Promise(r => setTimeout(r, 500)); }); // il 3D fallisce: il risultato e' subito visibile
        await act(async () => { setArmedModifier(retreating, true); });
        await attack();
        expect(region()).toBe(before); // stesso elemento a tiro fatto
        expect(before!.textContent).toContain('You Step as a free action'); // la nota e' DENTRO la regione gia' esistente
        expect(container.querySelectorAll('.save-outcome-notes')).toHaveLength(1);

        await attack(); // tiro successivo senza spunta armata (consumata): la regione resta, le note del tiro vecchio spariscono
        expect(region()).toBe(before);
        expect(container.querySelectorAll('.save-outcome-notes')).toHaveLength(1);
        expect(before!.textContent).toBe(''); // la nota del tiro vecchio non resta nella regione
    });

    // The notes of the weapon itself (a rune: Ashen, a Confused save on every hit) need no tick and no AC: each one says its outcome
    it('le note dell\'arma si vedono anche senza CA, con scritto l\'esito', async () => {
        await act(async () => {
            api.openDiceBoxWithWeapon({ ...rapier(), optionalModifiers: [], outcomeNotes: [{ outcomes: ['success', 'criticalSuccess'], text: 'DC 25 Will save or Confused', textIt: 'TS CD 25 o Confuso', source: 'Ashen' }] });
        });
        await act(async () => { await new Promise(r => setTimeout(r, 500)); });
        await attack();
        expect(region()!.textContent).toContain('On a success / On a critical success: DC 25 Will save or Confused');
    });

    it('un attacco senza note (spunta non armata) lascia la stessa regione vuota', async () => {
        await act(async () => { api.openDiceBoxWithWeapon(rapier()); });
        const before = region();
        await act(async () => { await new Promise(r => setTimeout(r, 500)); });
        await attack(); // spunta non armata: nessuna nota
        expect(region()).toBe(before);
        expect(before!.children).toHaveLength(0);
    });
});
