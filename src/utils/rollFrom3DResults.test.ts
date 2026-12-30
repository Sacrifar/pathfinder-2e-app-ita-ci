import { describe, expect, it } from 'vitest';
import type { DiceRoll } from '../types/dice';
import { applyThrowResult, parseDiceFormula, recomputeRollFrom3DResults } from './rollFrom3DResults';
import { createPendingRollTracker, isTotalHidden } from './rollPublishing';

// Con il parser vero della formula (lo stesso dell'hook)
const recompute = (roll: DiceRoll, result: unknown) => recomputeRollFrom3DResults(roll, result, parseDiceFormula(roll.formula));

// Forma del risultato di DiceBox: un gruppo per tipo di dado, con i valori in `rolls`
const box = (...groups: Array<[number, number[]]>) => groups.map(([sides, values]) => ({ sides, rolls: values.map(value => ({ value })) }));

const base: DiceRoll = {
    id: 'r', formula: '2d8+4', label: 'x', total: 0, modifier: 4, isCritSuccess: false, isCritFailure: false, timestamp: 1, rolls: [],
};
const parsed = (dice: Array<[number, number]>, modifier: number) => ({ dice: dice.map(([count, sides]) => ({ count, sides })), modifier });

it('somma i tipi diretti anche dopo parti persistenti o da spargimento, tirabili da sole', () => {
    expect(parseDiceFormula('1d6 fire + 2 persistent fire + 3d6 bludgeoning + 1d4 splash acid')).toEqual(parsed([[1, 6], [3, 6]], 0));
    expect(parseDiceFormula('1d6 persistent fire + 2 splash acid + 2d8+3 cold')).toEqual(parsed([[2, 8]], 3));
    expect(parseDiceFormula('1d4 persistent fire')).toEqual(parsed([[1, 4]], 0));
    expect(parseDiceFormula('2 splash acid')).toEqual(parsed([], 2));
    expect(parseDiceFormula('1d4 piercing +1d4 fire')).toEqual(parsed([[1, 4], [1, 4]], 0));
    expect(parseDiceFormula('1d4+1d4+2 piercing -2')).toEqual(parsed([[1, 4], [1, 4]], 0));
});

it('somma tutti i gruppi 3D anche quando la formula indica il tipo dopo ogni gruppo', () => {
    const roll = { ...base, formula: '1d6 fire + 3d6 bludgeoning', modifier: 0, landed: false };
    expect(applyThrowResult([roll], roll.id, box([6, [1, 2, 3, 4]])).applied?.total).toBe(10);
});

describe('un tiro silenzioso aggiunto mentre i dadi volano (UX-02, revisione di #297)', () => {
    it('il risultato 3D va al tiro lanciato, non al silenzioso in coda, che resta com\'è', () => {
        const thrown: DiceRoll = { ...base, id: 'thrown' };
        const quiet: DiceRoll = { ...base, id: 'quiet', quiet: true, manual: true, total: 3 };
        const { rolls, applied } = applyThrowResult([thrown, quiet], 'thrown', box([8, [5, 6]]));
        expect(applied?.id).toBe('thrown');
        expect(applied?.total).toBe(15);
        expect(rolls.map(r => r.id)).toEqual(['thrown', 'quiet']);
        expect(rolls[1]).toBe(quiet);
    });
});

describe('updateLastRollWith3DResults - ricalcolo dopo i dadi 3D (recomputeRollFrom3DResults)', () => {
    it('tiro senza flag: il totale e\' dadi + modificatore, invariato', () => {
        const result = recomputeRollFrom3DResults(base, box([8, [5, 6]]), parsed([[2, 8]], 4))!;
        expect(result.total).toBe(15);
        expect(result.rolls[0].results).toEqual([5, 6]);
    });

    it('tiro con doubled: il totale ricalcolato dai dadi 3D resta raddoppiato', () => {
        const result = recomputeRollFrom3DResults({ ...base, doubled: true }, box([8, [5, 6]]), parsed([[2, 8]], 4))!;
        expect(result.total).toBe(30);
        expect(result.doubled).toBe(true);
        expect(result.formula).toBe('2d8+4');
    });

    it('doubled con dado letale: l\'ultimo gruppo si somma dopo il raddoppio', () => {
        const lethal = { ...base, formula: '2d8+4+1d10', doubled: true, undoubledDice: 1 };
        const result = recomputeRollFrom3DResults(lethal, box([8, [5, 6]], [10, [7]]), parsed([[2, 8], [1, 10]], 4))!;
        expect(result.total).toBe((5 + 6 + 4) * 2 + 7);
    });

    it('triplo (damageFactor 3): il ricalcolo dei dadi 3D resta ×3, con il dado letale sommato dopo', () => {
        const plain = recomputeRollFrom3DResults({ ...base, doubled: true, damageFactor: 3 }, box([8, [5, 6]]), parsed([[2, 8]], 4))!;
        expect(plain.total).toBe((5 + 6 + 4) * 3);
        expect(plain.damageFactor).toBe(3);
        const lethal = { ...base, formula: '2d8+4+1d10', doubled: true, undoubledDice: 1, damageFactor: 3 as const };
        expect(recomputeRollFrom3DResults(lethal, box([8, [5, 6]], [10, [7]]), parsed([[2, 8], [1, 10]], 4))!.total).toBe((5 + 6 + 4) * 3 + 7);
    });

    it('fatale d12 su 2d12+4+1d12: i dadi della stessa taglia prendono risultati diversi, in ordine', () => {
        const fatal = { ...base, formula: '2d12+4+1d12', doubled: true, undoubledDice: 1 };
        const result = recomputeRollFrom3DResults(fatal, box([12, [3, 9, 11]]), parsed([[2, 12], [1, 12]], 4))!;
        expect(result.rolls.map(die => die.results)).toEqual([[3, 9], [11]]);
        expect(result.total).toBe((3 + 9 + 4) * 2 + 11);
    });

    it('halved con `unhalvedDice`: gli ultimi gruppi di dadi restano interi', () => {
        const roll = { ...base, formula: '3d6+2d8', halved: true, unhalvedDice: 1 };
        const result = recomputeRollFrom3DResults(roll, [...box([6, [5, 4, 4]]), ...box([8, [7, 2]])], parsed([[3, 6], [2, 8]], 0))!;
        expect(result.total).toBe(6 + 9);
    });

    it('halved resta com\'era; un risultato 3D di forma inattesa non cambia il tiro (null)', () => {
        const half = recomputeRollFrom3DResults({ ...base, halved: true }, box([8, [5, 6]]), parsed([[2, 8]], 4))!;
        expect(half.total).toBe(7);
        expect(recomputeRollFrom3DResults(base, [], parsed([[2, 8]], 4))).toBeNull();
        expect(recomputeRollFrom3DResults(base, 'x', parsed([[2, 8]], 4))).toBeNull();
    });
});

describe('recomputeRollFrom3DResults con il parser vero della formula', () => {
    const d20 = { ...base, formula: '1d20-2', modifier: -2 };

    it('parseDiceFormula: dadi in ordine, modificatori sommati, tipo di danno ignorato', () => {
        expect(parseDiceFormula('1d20-2')).toEqual({ dice: [{ count: 1, sides: 20 }], modifier: -2 });
        expect(parseDiceFormula('2d12+4+1d12')).toEqual({ dice: [{ count: 2, sides: 12 }, { count: 1, sides: 12 }], modifier: 4 });
        expect(parseDiceFormula('1d10+4 untyped')).toEqual({ dice: [{ count: 1, sides: 10 }], modifier: 4 });
    });

    it('1d20-2: il modificatore negativo si sottrae', () => {
        const result = recompute(d20, box([20, [13]]))!;
        expect(result.total).toBe(11);
        expect(result.isCritSuccess).toBe(false);
        expect(result.isCritFailure).toBe(false);
    });

    it('attackMinD20: un d20 sotto il minimo vale il minimo (dado mostrato e totale)', () => {
        const weapon = { ...d20, weaponData: { attackMinD20: 10 } as unknown as DiceRoll['weaponData'] };
        const low = recompute(weapon, box([20, [3]]))!;
        expect(low.rolls[0].results).toEqual([10]);
        expect(low.total).toBe(8);
        // sopra il minimo non cambia; la regola vale solo per un d20 singolo in testa alla formula
        expect(recompute(weapon, box([20, [15]]))!.total).toBe(13);
        const damage = recompute({ ...weapon, formula: '2d8+4' }, box([8, [1, 2]]))!;
        expect(damage.total).toBe(7);
    });

    it('Perfected Form + sfortuna (rollTwiceCancelled): i due effetti si annullano, il d20 NON viene portato al minimo', () => {
        const weapon = { ...d20, weaponData: { attackMinD20: 10 } as unknown as DiceRoll['weaponData'] };
        // senza il flag il minimo agirebbe (3 -> 10)
        expect(recompute(weapon, box([20, [3]]))!.rolls[0].results).toEqual([10]);
        // con fortuna e sfortuna annullate il tiro è normale: dado e totale restano quelli usciti
        const cancelled = recompute({ ...weapon, rollTwiceCancelled: true }, box([20, [3]]))!;
        expect(cancelled.rolls[0].results).toEqual([3]);
        expect(cancelled.total).toBe(1);
        expect(cancelled.isCritFailure).toBe(false);
        // il flag non cambia un tiro senza minimo né il d20 già sopra il minimo
        expect(recompute({ ...weapon, rollTwiceCancelled: true }, box([20, [15]]))!.total).toBe(13);
        expect(recompute({ ...d20, rollTwiceCancelled: true }, box([20, [3]]))!.total).toBe(1);
    });

    it('critOnNatural: 19 e\' critico solo se la soglia e\' 19; 20 sempre; 1 e\' fallimento critico', () => {
        const keen = { ...d20, critOnNatural: 19 };
        expect(recompute(keen, box([20, [19]]))!.isCritSuccess).toBe(true);
        expect(recompute(keen, box([20, [18]]))!.isCritSuccess).toBe(false);
        expect(recompute(d20, box([20, [19]]))!.isCritSuccess).toBe(false);
        expect(recompute(d20, box([20, [20]]))!.isCritSuccess).toBe(true);
        expect(recompute(d20, box([20, [1]]))!.isCritFailure).toBe(true);
    });

    it('fatale con due gruppi di d12 (2d12+4+1d12): risultati in ordine, extra dopo il raddoppio', () => {
        const fatal: DiceRoll = { ...base, formula: '2d12+4+1d12', doubled: true, undoubledDice: 1 };
        const result = recompute(fatal, box([12, [2, 7, 12]]))!;
        expect(result.rolls.map(die => die.results)).toEqual([[2, 7], [12]]);
        expect(result.total).toBe((2 + 7 + 4) * 2 + 12);
        expect(result.doubled).toBe(true);
    });

    it('letale 2d8 (2d8+4+2d8): l\'ultimo gruppo di 2 dadi resta fuori dal raddoppio', () => {
        const lethal: DiceRoll = { ...base, formula: '2d8+4+2d8', doubled: true, undoubledDice: 1 };
        const result = recompute(lethal, box([8, [1, 2, 4, 5]]))!;
        expect(result.total).toBe((1 + 2 + 4) * 2 + (4 + 5));
    });
});

describe('tiro chiuso a meta\' volo e tiro successivo (D3): i dadi di un lancio chiuso non si applicano a un altro tiro', () => {
    const rollA: DiceRoll = { ...base, id: 'A', formula: '1d20+3', modifier: 3, total: 11 };
    const rollB: DiceRoll = { ...base, id: 'B', formula: '1d20+3', modifier: 3, total: 17 };
    const diceOfA = box([20, [8]]);
    const diceOfB = box([20, [14]]);

    it('A lanciato, pannello chiuso, B avviato: il completamento tardivo di A non cambia B e non lo rende definitivo', () => {
        const published: DiceRoll[] = [];
        const tracker = createPendingRollTracker(r => published.push(r));
        tracker.add(rollA);
        tracker.armPending();
        // il pannello si chiude (token del lancio azzerato) e parte B: A viene chiuso col suo valore provvisorio
        tracker.add(rollB);
        let rolls: DiceRoll[] = [rollA, rollB];

        // A completa in ritardo mentre B e' avviato ma non ancora lanciato: il token della chiusura e' azzerato
        const late = applyThrowResult(rolls, null, diceOfA);
        expect(late.applied).toBeNull();
        expect(late.rolls).toBe(rolls);
        expect(rolls[1].landed).toBeUndefined();
        expect(rolls[1].total).toBe(17);
        expect(tracker.isPending('B')).toBe(true);
        expect(published.map(r => r.id)).toEqual(['A']); // solo A (provvisorio chiuso), B ancora in attesa

        // B completa con i suoi dadi
        const done = applyThrowResult(rolls, 'B', diceOfB);
        expect(done.applied).not.toBeNull();
        rolls = done.rolls;
        expect(rolls[1].landed).toBe(true);
        expect(rolls[1].total).toBe(14 + 3);
        expect(rolls[1].rolls[0].results).toEqual([14]);
        tracker.complete(done.applied!);
        expect(published.map(r => r.id)).toEqual(['A', 'B']);
        expect(published[1].total).toBe(17);
    });

    it('il token dell\'ultimo lancio deve essere quello dell\'ultimo tiro: A (token vecchio) non si applica a B', () => {
        const res = applyThrowResult([rollA, rollB], 'A', diceOfA);
        expect(res.applied).toBeNull();
        expect(res.rolls[1]).toBe(rollB);
    });

    it('senza token (nessun lancio in corso) nessun risultato viene applicato', () => {
        expect(applyThrowResult([rollB], null, diceOfB).applied).toBeNull();
        expect(applyThrowResult([rollB], undefined, diceOfB).applied).toBeNull();
        expect(applyThrowResult([], 'B', diceOfB).applied).toBeNull();
    });

    it('un tiro gia\' definitivo (landed) non viene toccato da un secondo completamento', () => {
        const landed: DiceRoll = { ...rollB, landed: true, total: 17 };
        expect(applyThrowResult([landed], 'B', box([20, [2]])).applied).toBeNull();
    });

    it('risultato incompleto (dadi del tiro nuovo ancora in volo, valore mancante o fuori taglia): scartato', () => {
        const inFlight = [{ sides: 20, rolls: [{ value: undefined }] }];
        expect(applyThrowResult([rollB], 'B', inFlight).applied).toBeNull();
        expect(applyThrowResult([rollB], 'B', box([20, [0]])).applied).toBeNull();
        expect(applyThrowResult([rollB], 'B', box([20, [21]])).applied).toBeNull();
        expect(applyThrowResult([rollB], 'B', box([6, [3]])).applied).toBeNull(); // dado di un'altra taglia
        expect(applyThrowResult([rollB], 'B', box([20, [4, 5]])).applied).toBeNull(); // dadi di troppo
        expect(applyThrowResult([rollB], 'B', box([20, [14]])).applied?.total).toBe(17);
    });

    it('formula con piu\' gruppi (2d12+4+1d12): servono tutti e 3 i dadi', () => {
        const fatal: DiceRoll = { ...base, id: 'F', formula: '2d12+4+1d12' };
        expect(applyThrowResult([fatal], 'F', box([12, [3, 9]])).applied).toBeNull();
        expect(applyThrowResult([fatal], 'F', box([12, [3, 9, 11]])).applied).not.toBeNull();
    });
});

describe('chiusura del pannello a meta\' volo e tiro senza dadi fisici (revisione D3)', () => {
    const rollA: DiceRoll = { ...base, id: 'A', formula: '1d20+3', modifier: 3, total: 11 };

    it('chiusura a meta\' volo: il tiro armato diventa definitivo e va in sessione subito col valore calcolato (settleAll), una volta sola', () => {
        const published: DiceRoll[] = [];
        const tracker = createPendingRollTracker(r => published.push(r));
        tracker.add(rollA);
        tracker.armPending(); // dadi lanciati
        expect(published).toHaveLength(0);
        tracker.settleAll(); // handleClose
        expect(published.map(r => [r.id, r.total])).toEqual([['A', 11]]);
        expect(tracker.isPending('A')).toBe(false);
        // il completamento tardivo e' scartato (istanza chiusa / token azzerato) e non ripubblica
        expect(applyThrowResult([rollA], null, box([20, [8]])).applied).toBeNull();
        expect(published).toHaveLength(1);
    });

    it('isTotalHidden: nascosto solo finche\' il tiro a schermo aspetta davvero i suoi dadi', () => {
        expect(isTotalHidden(true, rollA)).toBe(true);
        expect(isTotalHidden(false, rollA)).toBe(false);
        expect(isTotalHidden(true, { ...rollA, landed: true })).toBe(false); // gia' definitivo
        expect(isTotalHidden(true, { ...rollA, manual: true })).toBe(false); // iniziativa manuale: nessun dado da lanciare
        expect(isTotalHidden(true, { ...rollA, formula: '+5' })).toBe(false); // solo modificatore piatto
        expect(isTotalHidden(true, undefined)).toBe(false);
    });
});
