// @vitest-environment happy-dom
/**
 * Finestra dei dadi: il tipo di danno nell'etichetta del tiro (titolo e storico dei tiri recenti) è un'icona (DamageFormula) con title = parola e la
 * parola nel testo, nascosta alla vista (FL-D2); il testo del tiro salvato (label) resta con la parola (log, chat GM, testo copiato).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { WeaponRollData } from '../../types/dice';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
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
const weapon = (): WeaponRollData => ({
    weaponId: 'w1', weaponName: 'Sword', damage: '1d8+3', damageType: 'slashing', attackBonus: 5, isTwoHanded: false, isAgile: false, optionalModifiers: [],
});

const mount = async (lang: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', lang);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    clearArmedModifiers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay /></DiceRollerProvider></LanguageProvider>); });
};
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('finestra dei dadi: criterio positivo', () => {
    it('un tiro libero (Ricarica del mostro, nome con parola di tipo, nessun dato di danno) resta testo; il nome fuori dalle parentesi non diventa icona', async () => {
        await mount('en');
        await act(async () => { api.rollDice('1d6', 'fire Breath fire - Recharge'); });
        await act(async () => { api.rollDice('2d6', 'cold iron Sword - Damage'); });
        expect(container.querySelectorAll('.dice-roll-label .damage-type-icon')).toHaveLength(0);
        expect(container.querySelectorAll('.history-label .damage-type-icon')).toHaveLength(0);
        expect(container.querySelector('.dice-roll-label')?.textContent).toContain('cold iron Sword');
    });
});

describe('finestra dei dadi: tiro di danno di un mostro GM (marcato damage: true)', () => {
    it('«Jaws - Tira danno (tagliente)» marcato: icona dal tipo tra parentesi, nome «Jaws» e il resto restano testo; la stessa etichetta senza il campo resta testo (Ricarica / vecchi tiri)', async () => {
        await mount('it');
        const base = { formula: '2d6', label: 'Soffio di fuoco - Tira danno (tagliente)', total: 7, rolls: [{ count: 2, sides: 6, results: [3, 4], total: 7 }], modifier: 0, isCritSuccess: false, isCritFailure: false, timestamp: 1, landed: true };
        await act(async () => { api.addRoll({ ...base, id: 'm1', damage: true }); });
        const icons = container.querySelectorAll('.dice-roll-label .damage-type-icon');
        expect(icons).toHaveLength(1); // solo «(tagliente)»: «fuoco» nel nome resta testo
        expect(icons[0].getAttribute('title')).toBe('tagliente');
        expect(container.querySelector('.dice-roll-label')?.textContent).toContain('Soffio di fuoco');
        await act(async () => { api.addRoll({ ...base, id: 'm2', timestamp: 2, label: 'Soffio di fuoco - Ricarica (tagliente)' }); });
        expect(container.querySelectorAll('.dice-roll-label .damage-type-icon')).toHaveLength(0);
    });
});

describe.each([['en', 'slashing'], ['it', 'tagliente']] as const)('finestra dei dadi, lingua %s', (lang, word) => {
    it(`tiro dei danni: etichetta e storico mostrano l'icona (${word}); il label salvato resta testo`, async () => {
        await mount(lang);
        await act(async () => { api.openDiceBoxWithWeapon(weapon()); });
        // il pulsante dei danni normali: il suo title porta la formula «1d8+3» ed è il primo (il critico ha la formula doppia)
        const damageBtn = Array.from(container.querySelectorAll('button')).find(b => (b.getAttribute('title') ?? '').includes('1d8+3') && !(b.getAttribute('title') ?? '').includes('2d8')) as HTMLButtonElement;
        expect(damageBtn, 'pulsante danni').toBeTruthy();
        await act(async () => { damageBtn.click(); });
        await act(async () => { damageBtn.click(); }); // due tiri: lo storico elenca i recenti
        const last = api.rolls[api.rolls.length - 1];
        expect(last.label).toContain(word); // il testo del tiro (log, chat, copia) resta con la parola
        const inLabel = container.querySelector('.dice-roll-label .damage-type-icon');
        expect(inLabel, 'icona nell\'etichetta del tiro').toBeTruthy();
        expect(inLabel!.getAttribute('title')).toBe(word);
        // FL-D2: la parola è nel testo dell'etichetta (nascosta alla vista accanto all'icona, che diventa decorativa): chi legge il testo non vede «()»
        expect(inLabel!.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
        expect(inLabel!.textContent).toBe(word);
        expect(container.querySelector('.dice-roll-label')?.textContent).not.toContain('()');
        expect(container.querySelector('.history-label .damage-type-icon'), 'icona nello storico').toBeTruthy();
        expect(container.querySelector('.history-label')?.textContent).toContain(`(${word})`);
    });
});
