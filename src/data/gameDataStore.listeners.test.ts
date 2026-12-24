/**
 * `setGameData` e i listener (fase 8, lotto 2, correttivo dalla revisione): un listener che lancia non deve lasciare i dati
 * «pronti» con le tabelle vive riempite a meta' (il gate rende i figli con `isGameDataReady()` vero, e «Riprova» li renderebbe
 * con array incompleti). Tutti i listener girano comunque; se uno ha lanciato i dati tornano a quelli di prima, l'errore
 * risale a `loadGameData()` (il gate mostra «Riprova») e il tentativo successivo rifa' girare tutto.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearGameData, getGameData, isGameDataReady, onGameDataSet, setGameData, type GameData } from './gameDataStore';

let real: GameData;
const stops: (() => void)[] = [];
beforeEach(() => { real = getGameData('test'); clearGameData(); });
afterEach(() => { stops.splice(0).forEach(stop => stop()); setGameData(real); });

describe('setGameData con listener che lanciano', () => {
    it('i listener successivi girano comunque, i dati restano «non pronti» e l\'errore risale', () => {
        const calls: string[] = [];
        stops.push(onGameDataSet(() => { calls.push('a'); }));
        const stopBad = onGameDataSet(() => { calls.push('bad'); throw new Error('boom'); });
        stops.push(onGameDataSet(() => { calls.push('c'); }));
        expect(() => setGameData(real)).toThrow('boom');
        expect(calls).toEqual(['a', 'bad', 'c']);
        expect(isGameDataReady()).toBe(false);

        // Secondo tentativo (come «Riprova»): con il listener a posto riempie tutto e i dati diventano pronti
        stopBad();
        calls.length = 0;
        setGameData(real);
        expect(calls).toEqual(['a', 'c']);
        expect(isGameDataReady()).toBe(true);
    });

    it('se c\'erano dati precedenti, un fallimento li ripristina', () => {
        setGameData(real);
        const other = { ...real } as GameData; // dati «diversi» (nuovo oggetto)
        stops.push(onGameDataSet(() => { throw new Error('boom'); }));
        expect(() => setGameData(other)).toThrow('boom');
        expect(getGameData('test')).toBe(real);
    });

    it('con gli stessi dati non avvisa nessuno (idempotente)', () => {
        setGameData(real);
        let n = 0;
        stops.push(onGameDataSet(() => { n++; }));
        setGameData(real);
        expect(n).toBe(0);
    });
});
