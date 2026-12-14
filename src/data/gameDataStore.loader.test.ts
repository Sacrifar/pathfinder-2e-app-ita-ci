// Processo isolato (vitest.isolated.config.ts): serve un loader con le cache vuote, che in un worker condiviso (isolate:false) sono
// gia' piene. Il setup di quel config imposta i dati: qui li togliamo prima di importare il loader.
import { describe, expect, it } from 'vitest';
import { clearGameData, GameDataNotReadyError, isGameDataReady, setGameData } from './gameDataStore';
import { data as blob } from './generated/pf2e-data.generated.js';

describe('pf2e-loader senza dati di gioco', () => {
    it('i getter lanciano GameDataNotReadyError prima di setGameData, poi funzionano', async () => {
        clearGameData();
        expect(isGameDataReady()).toBe(false);
        const loader = await import('./pf2e-loader');
        expect(() => loader.getFeats()).toThrow(GameDataNotReadyError);
        expect(() => loader.getSpells()).toThrow(/getSpells/);
        expect(() => loader.getGear()).toThrow(GameDataNotReadyError);
        expect(() => loader.getActions()).toThrow(GameDataNotReadyError);

        setGameData(blob);
        expect(loader.getFeats().length).toBe(6486);
        expect(loader.getSpells().length).toBe(2036);
        expect(loader.getGear().length).toBe(4626);
    });
});
