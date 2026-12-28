// @vitest-environment happy-dom
/**
 * «Tira due volte» sul percorso reale del hook dei dadi (rollDice → dadi 3D → totale): la formula lancia due d20, il tiro tiene il migliore / il
 * peggiore, i flag di critico seguono il dado tenuto e il totale aggiunge il modificatore una volta sola.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from './useDiceRoller';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
const Probe = () => { api = useDiceRoller(); return null; };

beforeEach(async () => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<DiceRollerProvider><Probe /></DiceRollerProvider>); });
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
});

const save = (rollTwice?: 'higher' | 'lower') => ({ save: 'will' as const, rules: [], ...(rollTwice ? { rollTwice } : {}) });
const roll = async (formula: string, options?: Parameters<Api['rollDice']>[2], label = 'Will') => {
    let r!: ReturnType<Api['rollDice']>;
    await act(async () => { r = api.rollDice(formula, label, options); });
    return r;
};
const land = async (id: string | undefined, values: number[]) => {
    await act(async () => { api.updateLastRollWith3DResults([{ sides: 20, rolls: values.map(value => ({ value, sides: 20 })) }], id); });
    return api.rolls[api.rolls.length - 1];
};

describe('rollDice con «tira due volte»', () => {
    it('una salvezza con la spunta «migliore»: la formula lancia due d20 e il tiro ne tiene uno solo', async () => {
        const r = await roll('1d20+5', { saveRoll: save('higher') });
        expect(r.formula).toBe('2d20+5');
        expect(r.rollTwice).toBe('higher');
        expect(r.rolls).toHaveLength(1);
        expect(r.rolls[0]).toMatchObject({ count: 1, sides: 20 });
        expect(r.rolls[0].results).toHaveLength(1);
        expect(r.rolls[0].discarded).toHaveLength(1);
        expect(r.rolls[0].results[0]).toBeGreaterThanOrEqual(r.rolls[0].discarded![0]);
        expect(r.total).toBe(r.rolls[0].results[0] + 5);
        expect(r.modifier).toBe(5);
    });
    it('«peggiore»: tiene il d20 minore', async () => {
        const r = await roll('1d20+5', { degreeRoll: { rules: [], dcLabel: 'dc', rollTwice: 'lower' } });
        expect(r.formula).toBe('2d20+5');
        expect(r.rolls[0].results[0]).toBeLessThanOrEqual(r.rolls[0].discarded![0]);
    });
    it('senza spunta il tiro è normale: un d20, nessun dado scartato', async () => {
        const r = await roll('1d20+5', { saveRoll: save() });
        expect(r.formula).toBe('1d20+5');
        expect(r.rollTwice).toBeUndefined();
        expect(r.rolls[0].results).toHaveLength(1);
        expect(r.rolls[0].discarded).toBeUndefined();
    });
    it('i dadi 3D atterrati: totale = d20 tenuto + modificatore, critico dal dado tenuto', async () => {
        const r = await roll('1d20+5', { saveRoll: save('higher') });
        const landed = await land(r.id, [20, 4]);
        expect(landed.total).toBe(25);
        expect(landed.rolls).toEqual([{ count: 1, sides: 20, results: [20], total: 20, discarded: [4] }]);
        expect(landed.isCritSuccess).toBe(true);
        expect(landed.landed).toBe(true);
    });
    it('con «peggiore» un 20 e un 1 danno il 1: fallimento critico naturale, non il 20', async () => {
        const r = await roll('1d20+5', { saveRoll: save('lower') });
        const landed = await land(r.id, [20, 1]);
        expect(landed.total).toBe(6);
        expect(landed.isCritFailure).toBe(true);
        expect(landed.isCritSuccess).toBe(false);
    });
    it('un attacco con la chiave `rollTwice` esplicita undefined (fortuna e sfortuna annullate) resta un solo d20 anche se i dati di grado portano «peggiore»', async () => {
        const r = await roll('1d20+5', { degreeRoll: { rules: [], dcLabel: 'ac', rollTwice: 'lower' }, rollTwice: undefined });
        expect(r.formula).toBe('1d20+5');
        expect(r.rollTwice).toBeUndefined();
    });
    it('un effetto acceso che dà la sfortuna da solo (Outcast\'s Curse): due d20, il peggiore, e l\'etichetta (e le parti per il log) dice da dove viene', async () => {
        const r = await roll('1d20+5', { degreeRoll: { rules: [], dcLabel: 'dc', rollTwice: 'lower', rollTwiceFrom: ["Outcast's Curse (Success)"] }, labelParts: [{ s: 'Deception Check' }] }, 'Deception Check');
        expect(r.formula).toBe('2d20+5');
        expect(r.rollTwice).toBe('lower');
        expect(r.label).toBe("Deception Check (Outcast's Curse (Success): roll twice, take the lower result)");
        expect(r.labelParts).toHaveLength(2);
        expect(r.labelParts![0]).toEqual({ s: 'Deception Check' });
        // la parte bilingue: il nome dell'effetto è localizzato per chi legge il log
        expect(r.labelParts![1]).toMatchObject({ en: " (Outcast's Curse (Success): roll twice, take the lower result)" });
        expect((r.labelParts![1] as { it: string }).it).toMatch(/: tira due volte, tieni il risultato peggiore\)$/);
    });
    it('fortuna armata + sfortuna dell\'effetto: tiro normale, l\'etichetta dice che si annullano (una volta sola)', async () => {
        const r = await roll('1d20+5', { degreeRoll: { rules: [], dcLabel: 'dc', rollTwiceCancelled: true, rollTwiceFrom: ['Outcast'] }, labelParts: [{ s: 'Check' }] }, 'Check');
        expect(r.formula).toBe('1d20+5');
        expect(r.rollTwice).toBeUndefined();
        expect(r.label).toBe('Check (fortune and misfortune cancel out: normal roll)');
        // già detto dal suffisso delle spunte: nessun doppione
        const said = await roll('1d20+5', { degreeRoll: { rules: [], dcLabel: 'dc', rollTwiceCancelled: true }, labelParts: [{ s: 'x' }] }, 'x (A: roll twice; fortune and misfortune cancel out: normal roll)');
        expect(said.label.match(/cancel out/g)).toHaveLength(1);
    });
    it('un tiro che non è un singolo d20 (danni) non viene toccato', async () => {
        const r = await roll('2d8+4', { saveRoll: save('higher') });
        expect(r.formula).toBe('2d8+4');
        expect(r.rollTwice).toBeUndefined();
    });
    it('Perfected Form (minimo del d20) non si somma al «tira due volte»: con il doppio tiro il minimo non agisce', async () => {
        const weaponData = { attackMinD20: 10 } as never;
        const r = await roll('1d20+5', { weaponData, rollTwice: 'higher' });
        expect(r.formula).toBe('2d20+5');
        const landed = await land(r.id, [3, 6]);
        expect(landed.rolls[0].results).toEqual([6]);
        expect(landed.total).toBe(11);
    });
});
