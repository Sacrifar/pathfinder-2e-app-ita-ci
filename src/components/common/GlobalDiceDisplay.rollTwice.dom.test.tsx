// @vitest-environment happy-dom
/**
 * «Tira due volte» nella finestra dei dadi di un'arma (percorso reale: pannello, pulsanti d'attacco, hook): Perfected Form (minimo del d20, una
 * fortuna) con una spunta sul 1° attacco, poi il 2° attacco conserva il minimo; fortuna e sfortuna che si annullano lo dicono nell'etichetta.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { WeaponRollData } from '../../types/dice';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { clearArmedModifiers, setArmedModifier } from '../../utils/optionalRollStore';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

// La libreria 3D non parte in happy-dom: il tiro tiene il valore pre-tirato (Math.random fissato)
vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

const tick = (rollTwice: 'higher' | 'lower', id = `t-${rollTwice}`): OptionalRollModifier => ({
    id, name: `Fortune ${rollTwice}`, bonus: 0, bonusType: 'untyped', selectors: ['attack'], conditions: [], source: `Fortune ${rollTwice}`, rollTwice,
    degreeNote: `roll twice ${rollTwice}`,
});
const weapon = (mods: OptionalRollModifier[]): WeaponRollData => ({
    weaponId: 'w1', weaponName: 'Sword', damage: '1d8+3', damageType: 'slashing', attackBonus: 5, isTwoHanded: false, isAgile: false, attackMinD20: 10, optionalModifiers: mods,
});
const attackButton = (n: 1 | 2 | 3) => Array.from(container.querySelectorAll('button')).find(b => (b.getAttribute('title') ?? '').startsWith(n === 1 ? 'Attack (1d20' : `Attack ${n} (MAP`)) as HTMLButtonElement;
const last = () => api.rolls[api.rolls.length - 1];

beforeEach(async () => {
    localStorage.setItem('pf2e-language', 'en');
    vi.spyOn(Math, 'random').mockReturnValue(0); // ogni d20 esce 1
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

const open = async (mods: OptionalRollModifier[]) => { await act(async () => { api.openDiceBoxWithWeapon(weapon(mods)); }); };
const click = async (n: 1 | 2 | 3) => { await act(async () => { attackButton(n).click(); }); };

describe('finestra dei dadi dell\'arma: Perfected Form e «tira due volte»', () => {
    it('senza spunte il minimo di Perfected Form porta il d20 (1) a 10', async () => {
        await open([]);
        await click(1);
        expect(last().formula).toBe('1d20+5');
        expect(last().rolls[0].results).toEqual([10]);
        expect(last().total).toBe(15);
    });
    it('spunta «migliore» sul 1° attacco: due d20 e niente minimo; il 2° attacco conserva Perfected Form', async () => {
        const t = tick('higher');
        await open([t]);
        await act(async () => { setArmedModifier(t, true); });
        await click(1);
        expect(last().formula).toBe('2d20+5');
        expect(last().rollTwice).toBe('higher');
        expect(last().rolls[0].results).toEqual([1]); // una fortuna sola: il minimo non si somma
        expect(last().weaponData?.attackMinD20).toBe(10); // i dati dell'arma restano interi nel tiro salvato
        await click(2);
        expect(last().formula).toBe('1d20+0'); // +5 con il MAP -5 della seconda azione
        expect(last().rolls[0].results).toEqual([10]); // il minimo c'è di nuovo
    });
    it('sfortuna spuntata con Perfected Form: si annullano (tiro normale, niente minimo, etichetta lo dice); il 2° attacco ha di nuovo il minimo', async () => {
        const t = tick('lower');
        await open([t]);
        await act(async () => { setArmedModifier(t, true); });
        await click(1);
        expect(last().formula).toBe('1d20+5');
        expect(last().rollTwice).toBeUndefined();
        expect(last().rolls[0].results).toEqual([1]);
        expect(last().label).toMatch(/fortune and misfortune cancel out/);
        expect(last().weaponData?.attackMinD20).toBe(10);
        await click(2);
        expect(last().rolls[0].results).toEqual([10]);
        expect(last().label).not.toMatch(/cancel out/);
    });
    it('un effetto acceso che dà la sfortuna da solo (degreeStatics con rollTwice, come Ill Omen «Critical Failure»): due d20 senza spunte e senza minimo; con una fortuna armata si annullano', async () => {
        const statics = [{ label: 'Ill Omen', adjustments: {}, rollTwice: 'lower' as const }];
        // Perfected Form (una fortuna) + la sfortuna dell'effetto: si annullano, tiro normale senza minimo
        await act(async () => { api.openDiceBoxWithWeapon({ ...weapon([]), degreeStatics: statics }); });
        await click(1);
        expect(last().formula).toBe('1d20+5');
        expect(last().rolls[0].results).toEqual([1]);
        expect(last().label).toMatch(/fortune and misfortune cancel out/);
        // senza Perfected Form: la sfortuna dell'effetto raddoppia il tiro da sola
        await act(async () => { api.openDiceBoxWithWeapon({ ...weapon([]), attackMinD20: undefined, degreeStatics: statics }); });
        await click(1);
        expect(last().formula).toBe('2d20+5');
        expect(last().rollTwice).toBe('lower');
        expect(last().label).toMatch(/Ill Omen: roll twice, take the lower result/);
        // una fortuna armata: si annullano, tiro normale (la sfortuna è dell'effetto, la fortuna della spunta)
        const f = tick('higher');
        await act(async () => { api.openDiceBoxWithWeapon({ ...weapon([f]), attackMinD20: undefined, degreeStatics: statics }); });
        await act(async () => { setArmedModifier(f, true); });
        await click(1);
        expect(last().formula).toBe('1d20+5');
        expect(last().rollTwice).toBeUndefined();
        expect(last().rolls[0].results).toEqual([1]);
        expect(last().label).toMatch(/fortune and misfortune cancel out/);
    });
    it('fortuna e sfortuna spuntate insieme: tiro normale, l\'etichetta lo dice invece di «roll twice»', async () => {
        const a = tick('higher');
        const b = tick('lower');
        await open([a, b]);
        await act(async () => { setArmedModifier(a, true); setArmedModifier(b, true); });
        await click(1);
        expect(last().formula).toBe('1d20+5');
        expect(last().label.match(/cancel out/g)).toHaveLength(1);
        expect(last().rolls[0].results).toEqual([1]); // niente minimo neppure qui: tre effetti, due che si annullano
    });
});
