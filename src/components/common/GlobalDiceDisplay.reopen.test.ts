import { describe, it, expect, vi } from 'vitest';
vi.mock('../../services/gmSession', () => ({}));
import { latestRollKey } from './GlobalDiceDisplay';

type R = { id?: string; timestamp: number };
const roll = (id: string, timestamp = 1000): R => ({ id, timestamp });

// Il pannello dei dadi si apre quando cambia la chiave del tiro in cima: un tiro libero fa clearRolls() + rollDice()
// nello stesso batch, quindi la lista passa da [vecchio] a [nuovo] con la stessa lunghezza.
describe('latestRollKey (riapertura del dice box)', () => {
    it('tiro libero → chiudi → tiro libero di nuovo: la chiave cambia anche se la lunghezza resta 1', () => {
        const before = [roll('a')];
        const after = [roll('b')];
        expect(after.length).toBe(before.length); // il vecchio dep (rolls.length) non vedeva il cambio
        expect(latestRollKey(after)).not.toBe(latestRollKey(before));
    });

    it('stesso dado due volte (stessa formula, stesso istante): id diversi, chiavi diverse', () => {
        const first = { ...roll('a', 5000), formula: '1d8' };
        const second = { ...roll('b', 5000), formula: '1d8' };
        expect(latestRollKey([second])).not.toBe(latestRollKey([first]));
    });

    it('un aggiornamento sul posto (risultato 3D) mantiene la chiave: i dadi non si rilanciano', () => {
        const provisional = { id: 'a', timestamp: 1000, total: 3 };
        const landed = { id: 'a', timestamp: 1000, total: 7 };
        expect(latestRollKey([landed])).toBe(latestRollKey([provisional]));
    });

    it('lista vuota: nessuna chiave; senza id ripiega sul timestamp', () => {
        expect(latestRollKey([])).toBeNull();
        expect(latestRollKey([{ timestamp: 42 }])).toBe('42');
    });

    it('un tiro che si aggiunge allo storico cambia la chiave', () => {
        expect(latestRollKey([roll('a'), roll('b')])).not.toBe(latestRollKey([roll('a')]));
    });
});
