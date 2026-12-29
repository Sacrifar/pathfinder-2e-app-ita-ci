import { describe, it, expect } from 'vitest';
import { resolveRollTwice, rollTwiceOf, twiceD20Formula, applyRollTwice, weaponRollTwice, rollTwiceNote, rollTwiceCancelled, rollTwiceCancelNote } from './rollTwice';
import { parseDiceFormula, recomputeRollFrom3DResults } from './rollFrom3DResults';
import type { DiceRoll } from '../types/dice';

const group = (results: number[], sides = 20): DiceRoll['rolls'][number] => ({ count: results.length, sides, results, total: results.reduce((a, b) => a + b, 0) });

describe('resolveRollTwice: fortuna e sfortuna (Player Core, «Fortune and misfortune»)', () => {
    it('nessun effetto: tiro normale', () => {
        expect(resolveRollTwice([])).toEqual({ keep: null, cancelled: false });
    });
    it('una fortuna: tira due volte, tieni il migliore', () => {
        expect(resolveRollTwice(['higher'])).toEqual({ keep: 'higher', cancelled: false });
    });
    it('una sfortuna: tira due volte, tieni il peggiore', () => {
        expect(resolveRollTwice(['lower'])).toEqual({ keep: 'lower', cancelled: false });
    });
    it('due fortune non si sommano: si usa una sola (un solo dado in più)', () => {
        expect(resolveRollTwice(['higher', 'higher'])).toEqual({ keep: 'higher', cancelled: false });
    });
    it('due sfortune: si applica il peggio, mai tre dadi', () => {
        expect(resolveRollTwice(['lower', 'lower'])).toEqual({ keep: 'lower', cancelled: false });
    });
    it('fortuna + sfortuna si annullano: tiro normale', () => {
        expect(resolveRollTwice(['higher', 'lower'])).toEqual({ keep: null, cancelled: true });
        expect(resolveRollTwice(['lower', 'higher'])).toEqual({ keep: null, cancelled: true });
    });
    it('più fortune + una sfortuna: si annullano comunque (non «due contro una»)', () => {
        expect(resolveRollTwice(['higher', 'higher', 'lower'])).toEqual({ keep: null, cancelled: true });
        expect(resolveRollTwice(['higher', 'lower', 'lower'])).toEqual({ keep: null, cancelled: true });
    });
});

describe('rollTwiceOf: dalle spunte usate dal tiro', () => {
    it('legge solo le spunte con rollTwice', () => {
        expect(rollTwiceOf([{ rollTwice: 'higher' }, {}])).toBe('higher');
        expect(rollTwiceOf([{}, {}])).toBeUndefined();
        expect(rollTwiceOf([])).toBeUndefined();
    });
    it('fortuna + sfortuna spuntate insieme: nessun doppio tiro', () => {
        expect(rollTwiceOf([{ rollTwice: 'higher' }, { rollTwice: 'lower' }])).toBeUndefined();
    });
});

describe('twiceD20Formula', () => {
    it('1d20 diventa 2d20 e il modificatore resta', () => {
        expect(twiceD20Formula('1d20+5')).toBe('2d20+5');
        expect(twiceD20Formula('1d20-2')).toBe('2d20-2');
        expect(twiceD20Formula(' 1d20 + 5')).toBe('2d20+5');
    });
    it('una formula che non è un singolo d20 resta com\'è (danni, già 2d20)', () => {
        expect(twiceD20Formula('2d8+4')).toBe('2d8+4');
        expect(twiceD20Formula('2d20+1')).toBe('2d20+1');
        expect(twiceD20Formula('1d20+1d6')).toBe('1d20+1d6');
    });
    it('la formula a due dadi è letta dal parser come due d20 (il motore 3D lancia due dadi, nessun \'kh1\' da interpretare)', () => {
        expect(parseDiceFormula(twiceD20Formula('1d20+5'))).toEqual({ dice: [{ count: 2, sides: 20 }], modifier: 5 });
    });
});

describe('applyRollTwice: i due d20 diventano un d20 tenuto + uno scartato', () => {
    it('higher tiene il maggiore', () => {
        const out = applyRollTwice([group([7, 15])], 'higher');
        expect(out).toEqual([{ count: 1, sides: 20, results: [15], total: 15, discarded: [7] }]);
    });
    it('lower tiene il minore', () => {
        const out = applyRollTwice([group([7, 15])], 'lower');
        expect(out).toEqual([{ count: 1, sides: 20, results: [7], total: 7, discarded: [15] }]);
    });
    it('pareggio: un dado tenuto, uno scartato dello stesso valore', () => {
        expect(applyRollTwice([group([12, 12])], 'higher')[0]).toMatchObject({ results: [12], total: 12, discarded: [12] });
    });
    it('non tocca gli altri dadi né i gruppi che non sono due d20', () => {
        const rolls = [group([4, 9], 20), group([3], 6)];
        const out = applyRollTwice(rolls, 'higher');
        expect(out[1]).toEqual(rolls[1]);
        expect(applyRollTwice([group([9])], 'higher')).toEqual([group([9])]);
        expect(applyRollTwice([group([3, 5], 6)], 'higher')).toEqual([group([3, 5], 6)]);
    });
    it('senza keep restituisce i dadi invariati', () => {
        const rolls = [group([4, 9])];
        expect(applyRollTwice(rolls, undefined)).toBe(rolls);
    });
    it('non modifica l\'ingresso', () => {
        const rolls = [group([4, 9])];
        applyRollTwice(rolls, 'higher');
        expect(rolls[0].results).toEqual([4, 9]);
    });
});

describe('weaponRollTwice: Perfected Form (fortuna) sullo stesso tiro d\'attacco', () => {
    it('solo Perfected Form: il minimo resta, nessun doppio tiro', () => {
        expect(weaponRollTwice([], 10)).toEqual({ keep: undefined, attackMinD20: 10, cancelled: false });
    });
    it('Perfected Form + «tira due volte, migliore»: due fortune, se ne usa una sola (il doppio tiro; il minimo non si somma)', () => {
        expect(weaponRollTwice([{ rollTwice: 'higher' }], 10)).toEqual({ keep: 'higher', attackMinD20: undefined, cancelled: false });
    });
    it('Perfected Form + sfortuna: si annullano, tiro normale e senza minimo', () => {
        expect(weaponRollTwice([{ rollTwice: 'lower' }], 10)).toEqual({ keep: undefined, attackMinD20: undefined, cancelled: true });
    });
    it('senza Perfected Form: come rollTwiceOf', () => {
        expect(weaponRollTwice([{ rollTwice: 'lower' }], undefined)).toEqual({ keep: 'lower', attackMinD20: undefined, cancelled: false });
        expect(weaponRollTwice([], undefined)).toEqual({ keep: undefined, attackMinD20: undefined, cancelled: false });
        expect(weaponRollTwice([{ rollTwice: 'higher' }, { rollTwice: 'lower' }], undefined)).toEqual({ keep: undefined, attackMinD20: undefined, cancelled: true });
    });
});

describe('nota di annullamento', () => {
    it('rollTwiceCancelled: solo con una fortuna e una sfortuna tra le spunte', () => {
        expect(rollTwiceCancelled([{ rollTwice: 'higher' }, { rollTwice: 'lower' }])).toBe(true);
        expect(rollTwiceCancelled([{ rollTwice: 'higher' }, { rollTwice: 'higher' }])).toBe(false);
        expect(rollTwiceCancelled([{ rollTwice: 'lower' }])).toBe(false);
        expect(rollTwiceCancelled([])).toBe(false);
    });
    it('testo in inglese e in italiano', () => {
        expect(rollTwiceCancelNote('en')).toBe('fortune and misfortune cancel out: normal roll');
        expect(rollTwiceCancelNote('it')).toBe('fortuna e sfortuna si annullano: tiro normale');
    });
});

describe('rollTwiceNote: testo del tiro', () => {
    it('indica il verso e il dado scartato', () => {
        expect(rollTwiceNote('higher', 'en')).toMatch(/twice.*higher/i);
        expect(rollTwiceNote('lower', 'it')).toMatch(/due volte.*peggiore/i);
        expect(rollTwiceNote('higher', 'it')).toMatch(/due volte.*migliore/i);
    });
});

describe('recomputeRollFrom3DResults: i due d20 lanciati dal motore 3D', () => {
    const landed = (values: number[]) => [{ sides: 20, rolls: values.map(value => ({ value, sides: 20 })) }];
    const pending = (rollTwice: 'higher' | 'lower'): DiceRoll => ({
        id: 'r1', formula: '2d20+5', label: 'Will', total: 0, rolls: [], modifier: 5,
        isCritSuccess: false, isCritFailure: false, timestamp: 0, rollTwice,
    });
    it('higher: il totale usa il d20 maggiore, l\'altro è scartato', () => {
        const parsed = parseDiceFormula('2d20+5');
        const roll = recomputeRollFrom3DResults(pending('higher'), landed([3, 14]), parsed)!;
        expect(roll.total).toBe(19);
        expect(roll.rolls).toEqual([{ count: 1, sides: 20, results: [14], total: 14, discarded: [3] }]);
    });
    it('lower: il totale usa il d20 minore', () => {
        const parsed = parseDiceFormula('2d20+5');
        const roll = recomputeRollFrom3DResults(pending('lower'), landed([3, 14]), parsed)!;
        expect(roll.total).toBe(8);
    });
    it('i flag di critico seguono il dado TENUTO, non quello scartato', () => {
        const parsed = parseDiceFormula('2d20+5');
        // 20 e 1: con «migliore» è un 20 naturale, con «peggiore» un 1 naturale
        const best = recomputeRollFrom3DResults(pending('higher'), landed([1, 20]), parsed)!;
        expect(best.isCritSuccess).toBe(true);
        expect(best.isCritFailure).toBe(false);
        const worst = recomputeRollFrom3DResults(pending('lower'), landed([1, 20]), parsed)!;
        expect(worst.isCritSuccess).toBe(false);
        expect(worst.isCritFailure).toBe(true);
    });
    it('un tiro senza rollTwice con due d20 resta com\'è (iniziativa di gruppo)', () => {
        const parsed = parseDiceFormula('2d20+5');
        const plain: DiceRoll = { ...pending('higher'), rollTwice: undefined };
        const roll = recomputeRollFrom3DResults(plain, landed([3, 14]), parsed)!;
        expect(roll.total).toBe(22);
    });
});
