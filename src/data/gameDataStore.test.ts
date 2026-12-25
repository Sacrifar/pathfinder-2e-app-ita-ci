import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { clearGameData, GameDataNotReadyError, getGameData, isGameDataReady, onGameDataSet, setGameData, type GameData } from './gameDataStore';
import { data as blob } from './generated/pf2e-data.generated.js';
import { getFeats, getGear, getSpells } from './pf2e-loader';
// Con isolate:false il worker puo' avere gia' i dati (src/testSetup.ts): ogni test parte da "non pronti" e li rimette dopo.
beforeEach(() => { clearGameData(); });
afterEach(() => { setGameData(blob); });

describe('gameDataStore', () => {
    it('prima di setGameData non e\' pronto e getGameData lancia con il nome del getter', () => {
        expect(isGameDataReady()).toBe(false);
        expect(() => getGameData('getFeats')).toThrow(GameDataNotReadyError);
        try {
            getGameData('getFeats');
        } catch (err) {
            expect((err as GameDataNotReadyError).getterName).toBe('getFeats');
            expect((err as Error).message).toContain('getFeats');
        }
    });

    it('dopo setGameData e\' pronto, ed e\' idempotente', () => {
        setGameData(blob);
        setGameData(blob);
        expect(isGameDataReady()).toBe(true);
        expect(getGameData('x')).toBe(blob);
    });

    it('B574: se un listener lancia dopo dati precedenti, i dati e gli array vivi tornano a quelli di prima', () => {
        // Il loader memoizza per categoria: per vedere i dati «B» serve una tabella viva riempita da un listener (come data/index.ts)
        const live: string[] = [];
        const fill = () => { live.splice(0, live.length, ...Object.keys(getGameData('probe').classes)); };
        const stopFill = onGameDataSet(fill);
        setGameData(blob);
        const before = [...live];
        expect(before.length).toBeGreaterThan(3);
        // dati «B»: stessa struttura ma solo 3 classi
        const other: GameData = { ...blob, classes: Object.fromEntries(Object.entries(blob.classes).slice(0, 3)) };
        const stopBad = onGameDataSet(() => { throw new Error('boom'); });
        try {
            expect(() => setGameData(other)).toThrow('boom');
        } finally {
            stopBad();
            stopFill();
        }
        expect(getGameData('test')).toBe(blob);
        expect(live.length).toBe(before.length);
        expect(live[0]).toBe(before[0]);
        expect(live).toEqual(before);
    });

    it('con i dati impostati i getter del loader restituiscono le liste complete', () => {
        setGameData(blob);
        expect(getFeats().length).toBe(6486);
        expect(getSpells().length).toBe(2036);
        expect(getGear().length).toBe(4626);
    });
});
