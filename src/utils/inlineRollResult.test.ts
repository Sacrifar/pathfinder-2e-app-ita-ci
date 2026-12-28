import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { naturalD20 } from '../data/gmCheatSheet';
import type { DiceRoll } from '../types/dice';
import { flatNaturalFor, inlineTotalText, isRollFinal, markRollLanded, PENDING_RESULT_MARK, settledNatural, withoutLanded } from './inlineRollResult';
import { recomputeRollFrom3DResults } from './rollFrom3DResults';
import { awaitsPhysicalDice, createPendingRollTracker, PENDING_ROLL_FALLBACK_MS } from './rollPublishing';

const d20 = (total: number, extra: { landed?: boolean; manual?: boolean } = {}) => ({
    formula: '1d20', total, rolls: [{ sides: 20, results: [total] }], ...extra,
});

describe('isRollFinal', () => {
    it('un tiro con dadi 3D non ancora fermi è in attesa', () => {
        expect(isRollFinal(d20(3))).toBe(false);
        expect(isRollFinal(undefined)).toBe(false);
    });

    it('è definitivo a dadi fermi, oppure se manuale o senza dadi da lanciare', () => {
        expect(isRollFinal(d20(3, { landed: true }))).toBe(true);
        expect(isRollFinal(d20(3, { manual: true }))).toBe(true);
        expect(isRollFinal({ formula: '+5' })).toBe(true);
    });
});

describe('inlineTotalText', () => {
    it('mostra «…» finche` il risultato 3D non e` arrivato, poi solo il totale finale', () => {
        expect(inlineTotalText(d20(3))).toBe(PENDING_RESULT_MARK);
        // il totale provvisorio (3) non si vede mai; arrivano i dadi veri: 17
        expect(inlineTotalText(d20(17, { landed: true }))).toBe('17');
    });
});

describe('settledNatural (esito della prova semplice)', () => {
    it('con tiro in attesa l`esito e` «in attesa» (undefined), e cambia solo col risultato finale', () => {
        const provisional = d20(11); // CD 11: il provvisorio sarebbe «successo»
        expect(settledNatural(provisional, naturalD20)).toBeUndefined();
        const landed = d20(4, { landed: true }); // i dadi veri danno 4: «fallimento»
        expect(settledNatural(landed, naturalD20)).toBe(4);
    });

    it('senza tiro non c`e` esito', () => {
        expect(settledNatural(undefined, naturalD20)).toBeUndefined();
    });
});

// Prova del cablaggio di useDiceRoller: ogni percorso che pubblica il valore definitivo deve segnare `landed`.
describe('landed su ogni percorso di pubblicazione', () => {
    const pendingRoll = (id: string, total: number): DiceRoll => ({
        id, formula: '1d20', label: 'Prova', total, modifier: 0, rolls: [{ count: 1, sides: 20, results: [total], total }],
        isCritSuccess: false, isCritFailure: false, timestamp: 1,
    });
    let list: DiceRoll[];
    let published: DiceRoll[];
    const tracker = () => createPendingRollTracker(roll => {
        published.push(roll);
        if (!roll.landed && awaitsPhysicalDice(roll)) list = markRollLanded(list, roll);
    });
    beforeEach(() => { vi.useFakeTimers(); list = []; published = []; });
    afterEach(() => { vi.useRealTimers(); });

    it('dadi 3D fermi: il tiro ricalcolato porta landed e il totale cambia solo allora', () => {
        const t = tracker();
        const r = pendingRoll('a', 11);
        list = [r];
        t.add(r);
        expect(isRollFinal(list[0])).toBe(false);
        const landed = recomputeRollFrom3DResults(r, [{ sides: 20, rolls: [{ value: 4 }] }], { dice: [{ count: 1, sides: 20 }], modifier: 0 })!;
        expect(landed.landed).toBe(true);
        t.complete(landed);
        list = [landed];
        expect(isRollFinal(list[0])).toBe(true);
        expect(list[0].total).toBe(4);
        expect(withoutLanded(published[0]).landed).toBeUndefined();
    });

    it('fallback: i dadi non rispondono entro il timeout, il valore pre-tirato diventa definitivo', () => {
        const t = tracker();
        const r = pendingRoll('b', 15);
        list = [r];
        t.add(r);
        t.armPending();
        expect(isRollFinal(list[0])).toBe(false);
        vi.advanceTimersByTime(PENDING_ROLL_FALLBACK_MS);
        expect(published).toHaveLength(1);
        expect(isRollFinal(list[0])).toBe(true);
        expect(list[0].total).toBe(15);
    });

    it('3D non disponibili (libreria fallita): settleAll lo rende definitivo subito', () => {
        const t = tracker();
        const r = pendingRoll('c', 9);
        list = [r];
        t.add(r);
        t.settleAll();
        expect(isRollFinal(list[0])).toBe(true);
    });

    it('un tiro piu` nuovo sostituisce i dadi del precedente: il vecchio diventa definitivo, il nuovo resta in attesa', () => {
        const t = tracker();
        const a = pendingRoll('d', 7);
        const b = pendingRoll('e', 13);
        list = [a];
        t.add(a);
        list = [a, b];
        t.add(b);
        expect(isRollFinal(list[0])).toBe(true);
        expect(isRollFinal(list[1])).toBe(false);
    });

    it('tiri manuali o senza dadi: nessun cambiamento alla lista e definitivi da subito', () => {
        const manual = { ...pendingRoll('f', 12), manual: true };
        const same = [manual];
        expect(markRollLanded(same, manual)).toBe(same);
        expect(isRollFinal(manual)).toBe(true);
    });

    it('withoutLanded toglie solo landed', () => {
        const r = { ...pendingRoll('g', 5), landed: true };
        const out = withoutLanded(r);
        expect('landed' in out).toBe(false);
        expect(out.total).toBe(5);
    });
});

describe('registro svuotato prima che i dadi si fermino (prova semplice del promemoria)', () => {
    const provisional = d20(11);

    it('tiro in attesa → registro vuoto → esito visibile col valore pre-tirato', () => {
        // nel registro: provvisorio, nessun esito
        expect(flatNaturalFor(d20(11), undefined, provisional, naturalD20)).toBeUndefined();
        // «Cancella tutto»: il registro non ha più il tiro → il pre-tirato è l'esito
        expect(flatNaturalFor(undefined, undefined, provisional, naturalD20)).toBe(11);
    });

    it('se l`esito definitivo era gia` stato visto, vale quello e non il provvisorio', () => {
        expect(flatNaturalFor(undefined, 4, provisional, naturalD20)).toBe(4);
    });

    it('con i dadi fermi nel registro decide il registro', () => {
        expect(flatNaturalFor(d20(4, { landed: true }), undefined, provisional, naturalD20)).toBe(4);
    });

    it('senza nulla (mai lanciato) non c`e` esito', () => {
        expect(flatNaturalFor(undefined, undefined, undefined, naturalD20)).toBeUndefined();
    });
});

describe('pannello dadi chiuso prima del lancio', () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); });
    const pending = (id: string): DiceRoll => ({
        id, formula: '1d20', label: 'Prova', total: 13, modifier: 0, rolls: [{ count: 1, sides: 20, results: [13], total: 13 }],
        isCritSuccess: false, isCritFailure: false, timestamp: 1,
    });

    const wired = () => {
        const state = { list: [] as DiceRoll[], published: [] as DiceRoll[] };
        const tracker = createPendingRollTracker(roll => {
            state.published.push(roll);
            if (!roll.landed && awaitsPhysicalDice(roll)) state.list = markRollLanded(state.list, roll);
        });
        return { state, tracker };
    };

    it('tiro in attesa, pannello chiuso prima del lancio → landed col valore pre-tirato', () => {
        const { state, tracker } = wired();
        const roll = pending('u');
        state.list = [roll];
        tracker.add(roll); // i dadi non sono mai stati lanciati (nessun armPending)
        expect(isRollFinal(state.list[0])).toBe(false);
        tracker.settleUnarmed(); // handleClose
        expect(isRollFinal(state.list[0])).toBe(true);
        expect(state.list[0].total).toBe(13);
        expect(state.published.map(r => r.id)).toEqual(['u']);
    });

    it('un tiro con i dadi gia` lanciati non viene toccato dalla chiusura: resta il suo fallback', () => {
        const { state, tracker } = wired();
        const roll = pending('t');
        state.list = [roll];
        tracker.add(roll);
        tracker.armPending();
        tracker.settleUnarmed();
        expect(state.published).toHaveLength(0);
        expect(isRollFinal(state.list[0])).toBe(false);
        vi.advanceTimersByTime(PENDING_ROLL_FALLBACK_MS);
        expect(isRollFinal(state.list[0])).toBe(true);
    });
});
