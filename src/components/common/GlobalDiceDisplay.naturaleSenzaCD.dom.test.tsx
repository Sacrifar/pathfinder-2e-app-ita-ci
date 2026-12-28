// @vitest-environment happy-dom
/**
 * B465: senza CD/CA digitata non esiste un grado di successo: il 20 e l'1 naturali mostrano «NATURALE 20!/1!» senza «SUCCESSO/FALLIMENTO CRITICO».
 * Con il grado noto (outcomeDegree) il banner resta quello del grado.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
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

beforeEach(async () => {
    localStorage.setItem('pf2e-language', 'it');
    clearArmedModifiers();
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

const d20 = (die: number, extra: Record<string, unknown> = {}) => ({
    id: `r${die}`, formula: '1d20+5', label: 'Prova', total: die + 5, rolls: [{ count: 1, sides: 20, results: [die], total: die }], modifier: 5,
    isCritSuccess: die === 20, isCritFailure: die === 1, timestamp: 1, landed: true, ...extra,
});

describe('finestra dei dadi: 20 / 1 naturale senza CD', () => {
    it('1 naturale senza CD: «NATURALE 1!» e nessun «FALLIMENTO CRITICO»', async () => {
        await act(async () => { api.addRoll(d20(1)); });
        const banner = container.querySelector('.dice-nat1-banner');
        expect(banner?.textContent).toContain('NATURALE 1!');
        expect(banner?.textContent).not.toContain('CRITICO');
    });
    it('20 naturale senza CD: simmetrico, «NATURALE 20!» senza «SUCCESSO CRITICO»', async () => {
        await act(async () => { api.addRoll(d20(20)); });
        const banner = container.querySelector('.dice-nat20-banner');
        expect(banner?.textContent).toContain('NATURALE 20!');
        expect(banner?.textContent).not.toContain('CRITICO');
    });
    it('19 con soglia allargata (Keen Flair) senza CD: «19 NATURALE!» senza «CRITICO»', async () => {
        await act(async () => { api.addRoll(d20(19, { isCritSuccess: true })); });
        const banner = container.querySelector('.dice-nat20-banner');
        expect(banner?.textContent).toContain('19 NATURALE!');
        expect(banner?.textContent).not.toContain('CRITICO');
    });
    it('1 naturale con un dado in più (1d20+1d4): stessa regola dei flag, neutro senza CD', async () => {
        await act(async () => {
            api.addRoll(d20(1, { formula: '1d20+1d4', rolls: [{ count: 1, sides: 20, results: [1], total: 1 }, { count: 1, sides: 4, results: [2], total: 2 }] }));
        });
        const banner = container.querySelector('.dice-nat1-banner');
        expect(banner?.textContent).toContain('NATURALE 1!');
        expect(banner?.textContent).not.toContain('CRITICO');
    });
    it('flusso vero: attacco col d20 a 1, senza CA solo «NATURALE 1!»; con la CA digitata «FALLIMENTO CRITICO» e outcomeDegree 0; svuotata, di nuovo neutro', async () => {
        vi.spyOn(Math, 'random').mockReturnValue(0); // d20 = 1
        await act(async () => {
            api.openDiceBoxWithWeapon({ weaponId: 'w1', scopeKey: 'k', weaponName: 'Rapier', damage: '1d6+4', damageType: 'piercing', attackBonus: 10, isTwoHanded: false, isAgile: false, isRanged: false, optionalModifiers: [] });
        });
        await act(async () => { await new Promise(r => setTimeout(r, 500)); }); // la libreria 3D non carica: il tiro mostra subito il valore
        await act(async () => { (container.querySelector('button.attack-btn') as HTMLButtonElement).click(); });
        const last = () => api.rolls[api.rolls.length - 1];
        expect(container.querySelector('.dice-nat1-banner')?.textContent).toContain('NATURALE 1!');
        expect(container.querySelector('.dice-nat1-banner')?.textContent).not.toContain('CRITICO');
        expect(last().outcomeDegree).toBeUndefined();
        const input = container.querySelector('.save-outcome input') as HTMLInputElement;
        const type = async (v: string) => act(async () => {
            Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, v);
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        await type('30'); // totale 11 contro CA 30: fallimento critico
        expect(last().outcomeDegree).toBe(0);
        expect(container.querySelector('.dice-nat1-banner')?.textContent).toContain('FALLIMENTO CRITICO');
        await type('');
        expect(last().outcomeDegree).toBeUndefined();
        expect(container.querySelector('.dice-nat1-banner')?.textContent).not.toContain('CRITICO');
    });
});
