import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiceRoll } from '../types/dice';
import { awaitsPhysicalDice, createPendingRollTracker, hasPhysicalDice, isTotalHidden, PENDING_ROLL_FALLBACK_MS } from './rollPublishing';
import { createManualInitiativeRoll } from './initiativeSkill';

const roll = (id: string, total: number, formula = '1d20+5'): DiceRoll => ({
    id, formula, label: 'Iniziativa', total, modifier: 5, kind: 'initiative',
    rolls: [{ count: 1, sides: 20, results: [total - 5], total: total - 5 }],
    isCritSuccess: false, isCritFailure: false, timestamp: 1,
});

describe('rollPublishing', () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { vi.useRealTimers(); });

    it('Colpo Magico con Cerbottana: totale e pubblicazione attendono i soli dadi della magia', () => {
        const shot: DiceRoll = { ...roll('shot', 12, '7'), kind: 'roll', label: 'Cerbottana', rolls: [], modifier: 7, spellDamage: [
            { formula: '1d12', damageType: 'electricity', factor: 1 },
            { formula: '1d4', damageType: 'sonic', factor: 1 },
        ] };
        const publish = vi.fn();
        const tracker = createPendingRollTracker(publish);
        tracker.add(shot);
        expect.soft(isTotalHidden(true, shot)).toBe(true);
        expect.soft(publish).not.toHaveBeenCalled();
        const landed = { ...shot, landed: true, total: 15 };
        tracker.complete(landed);
        expect(isTotalHidden(true, landed)).toBe(false);
        expect(publish).toHaveBeenCalledTimes(1);
        expect(publish).toHaveBeenCalledWith(landed);
        expect(awaitsPhysicalDice({ ...shot, manual: true })).toBe(false);
    });

    it('riconosce i tiri che aspettano i dadi 3D', () => {
        expect(hasPhysicalDice('1d20+5')).toBe(true);
        expect(hasPhysicalDice('28')).toBe(false);
        expect(awaitsPhysicalDice(roll('a', 20))).toBe(true);
        expect(awaitsPhysicalDice({ formula: '1d20+5', manual: true })).toBe(false);
        expect(awaitsPhysicalDice({ formula: '28' })).toBe(false);
    });

    it('i tiri manuali d20 (dado fisico digitato) sono marcati come finali', () => {
        const manual = createManualInitiativeRoll('perception', 5, 15, 'Iniziativa', { id: 'm', timestamp: 1 }, 10);
        expect(manual.formula).toBe('1d20+5');
        expect(awaitsPhysicalDice(manual)).toBe(false);
    });

    it('un tiro con dadi 3D NON viene pubblicato col valore provvisorio, solo con quello finale', () => {
        const publish = vi.fn();
        const tracker = createPendingRollTracker(publish);
        tracker.add(roll('r1', 25)); // provvisorio: [20] = 25
        expect(publish).not.toHaveBeenCalled();
        expect(tracker.isPending('r1')).toBe(true);
        tracker.armPending();
        tracker.complete(roll('r1', 15)); // il dado 3D si ferma: [10] = 15
        expect(publish).toHaveBeenCalledTimes(1);
        expect(publish).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1', total: 15 }));
        expect(tracker.size).toBe(0);
        // il fallback non ripubblica il valore provvisorio
        vi.advanceTimersByTime(PENDING_ROLL_FALLBACK_MS * 2);
        expect(publish).toHaveBeenCalledTimes(1);
    });

    it('il tiro di gruppo "3d20": trattenuto finche i dadi non si fermano, poi pubblicato una sola volta (nessun valore provvisorio)', () => {
        const publish = vi.fn();
        const tracker = createPendingRollTracker(publish);
        const group = (results: number[]): DiceRoll => ({
            id: 'g1', formula: '3d20', label: 'Iniziativa di gruppo', total: results.reduce((a, b) => a + b, 0), modifier: 0, kind: 'initiative',
            rolls: [{ count: 3, sides: 20, results, total: results.reduce((a, b) => a + b, 0) }],
            isCritSuccess: false, isCritFailure: false, timestamp: 1,
        });
        expect(hasPhysicalDice('3d20')).toBe(true);
        tracker.add(group([20, 20, 20])); // valore provvisorio pre-tirato
        expect(publish).not.toHaveBeenCalled();
        expect(tracker.isPending('g1')).toBe(true);
        tracker.armPending();
        tracker.complete(group([4, 17, 9])); // i tre dadi 3D si fermano
        expect(publish).toHaveBeenCalledTimes(1);
        expect(publish).toHaveBeenCalledWith(expect.objectContaining({ id: 'g1', rolls: [expect.objectContaining({ results: [4, 17, 9] })] }));
        expect(tracker.size).toBe(0);
        vi.advanceTimersByTime(PENDING_ROLL_FALLBACK_MS * 2);
        expect(publish).toHaveBeenCalledTimes(1);
    });

    it('i tiri gia finali (manuali, formula senza dadi) vengono pubblicati subito', () => {
        const publish = vi.fn();
        const tracker = createPendingRollTracker(publish);
        tracker.add({ ...roll('m1', 15), manual: true });
        tracker.add({ ...roll('p1', 28, '28'), rolls: [], modifier: 0 });
        expect(publish).toHaveBeenCalledTimes(2);
        expect(tracker.size).toBe(0);
    });

    it('un tiro nuovo pubblica il valore pre-tirato dei precedenti il cui risultato 3D non arrivera piu', () => {
        const publish = vi.fn();
        const tracker = createPendingRollTracker(publish);
        tracker.add(roll('r1', 12));
        tracker.add(roll('r2', 18));
        expect(publish).toHaveBeenCalledTimes(1);
        expect(publish).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1', total: 12 }));
        expect(tracker.isPending('r2')).toBe(true);
    });

    it('settleAll (libreria 3D non caricata) pubblica il valore pre-tirato una volta sola', () => {
        const publish = vi.fn();
        const tracker = createPendingRollTracker(publish);
        tracker.add(roll('r1', 12));
        tracker.settleAll();
        tracker.settleAll();
        expect(publish).toHaveBeenCalledTimes(1);
        expect(publish).toHaveBeenCalledWith(expect.objectContaining({ id: 'r1', total: 12 }));
    });

    it('primo tiro a dadi NON ancora caricati: nessun timeout durante il caricamento, si pubblica solo il risultato fisico', () => {
        const publish = vi.fn();
        const tracker = createPendingRollTracker(publish);
        tracker.add(roll('first', 25)); // la libreria 3D sta ancora caricando: nessun dado lanciato, nessun armPending
        vi.advanceTimersByTime(PENDING_ROLL_FALLBACK_MS * 10); // anche un caricamento lentissimo non fa uscire il provvisorio
        expect(publish).not.toHaveBeenCalled();
        tracker.armPending(); // i dadi vengono lanciati
        tracker.complete(roll('first', 15)); // atterrano
        expect(publish).toHaveBeenCalledTimes(1);
        expect(publish).toHaveBeenCalledWith(expect.objectContaining({ id: 'first', total: 15 }));
    });

    it('tiro a dadi GIA caricati dopo un tiro precedente: il primo valore pubblicato e un tiro vero e non viene scartato', () => {
        const publish = vi.fn();
        const tracker = createPendingRollTracker(publish);
        tracker.add(roll('r1', 22));
        tracker.armPending();
        tracker.complete(roll('r1', 17)); // il giocatore aveva gia tirato: valore vero pubblicato
        tracker.add(roll('r2', 9)); // dadi gia caricati
        tracker.armPending();
        tracker.complete(roll('r2', 14));
        expect(publish.mock.calls.map(([r]) => [r.id, r.total])).toEqual([['r1', 17], ['r2', 14]]);
    });

    it('se i dadi sono stati lanciati ma il risultato non torna mai, dopo il ritardo di sicurezza si pubblica il pre-tirato', () => {
        const publish = vi.fn();
        const tracker = createPendingRollTracker(publish);
        tracker.add(roll('r1', 12));
        tracker.armPending();
        vi.advanceTimersByTime(PENDING_ROLL_FALLBACK_MS - 1);
        expect(publish).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        expect(publish).toHaveBeenCalledTimes(1);
        expect(tracker.size).toBe(0);
    });

    it('un risultato 3D arrivato dopo il fallback viene pubblicato come correzione dello stesso id', () => {
        const publish = vi.fn();
        const tracker = createPendingRollTracker(publish);
        tracker.add(roll('r1', 12));
        tracker.armPending();
        vi.advanceTimersByTime(PENDING_ROLL_FALLBACK_MS);
        tracker.complete(roll('r1', 9));
        expect(publish).toHaveBeenCalledTimes(2);
        expect(publish).toHaveBeenLastCalledWith(expect.objectContaining({ id: 'r1', total: 9 }));
    });
});
