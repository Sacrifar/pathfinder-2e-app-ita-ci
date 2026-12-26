import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { getTactics } from '../data/tactics';
import { SIGNAL_TACTIC_IDS,collectTacticSignals, readTacticSignal } from './tacticSignal';

const NOW = 1_800_000_000_000;
const STRIKE = '73W3mBLXRPfeVl3G';
const RELOAD = 'NjS64g60oV74XZjq';
const member = (over: Record<string, unknown> = {}) => ({ uid: 'com', characterName: 'Mara', connected: true, lastSeen: NOW - 1000, ...over });
const signal = (n: string, tactic = STRIKE) => ({ tactic, n });

describe('tattiche che danno una reazione', () => {
    // Elenco esplicito (le tattiche dove un compagno deve agire subito): un filtro sulle descrizioni nasconderebbe quelle che non scrivono «reaction»
    it('la tabella: le tattiche dove un alleato agisce subito, con una reazione o un’azione gratuita', () => {
        const expected = [
            'Alley-Oop', 'Bloody Guillotine', 'Buckle-Cut Blitz', 'Coordinating Maneuvers', 'Corpse Crenellation', 'Cry Havoc!', 'Defensive Retreat', 'Demoralizing Charge',
            'Double Team', 'End It!', 'Executioner\'s Volley', 'Gather to Me!', 'Insta-Ballista', 'Mirrored Wall', 'Passage of Lines', 'Pincer Attack', 'Pop, Drop, and Lock',
            'Protective Screen', 'Ready, Aim, Fire!', 'Reload!', 'Roaring Charge', 'Sanguine Revitalization', 'Seek and Destroy', 'Shadows in the Moonlight', 'Shields Up!',
            'Slip and Sizzle', 'Strike Hard!', 'Stupefying Raid', 'Tactical Takedown', 'Take the High Ground', 'The Bigger They Are', 'Valkyrie\'s Charge',
        ];
        expect(getTactics().filter(t => SIGNAL_TACTIC_IDS.has(t.id)).map(t => t.name).sort()).toEqual(expected.sort());
        expect(SIGNAL_TACTIC_IDS.size).toBe(expected.length);
    });
});

describe('tattiche nuove', () => {
    it('ogni tattica che parla di reazione, azione gratuita o scambio di posto è nell’elenco o è esclusa con un motivo', () => {
        const excluded: Record<string, string> = {
            'Wait For It...': 'il bonus passa già dall’offerta agli alleati; la reazione dipende da un’azione Preparata',
        };
        const missing = getTactics()
            .filter(t => /reaction|free action|swap/i.test(t.description ?? '') && !SIGNAL_TACTIC_IDS.has(t.id) && !excluded[t.name])
            .map(t => t.name);
        expect(missing).toEqual([]);
    });
});

describe('involucro QA della sessione', () => {
    it('la sessione finta esporta anche sendTacticSignal', () => {
        expect(readFileSync('scripts/qa/sessione-finta.mjs', 'utf8')).toContain("'sendTacticSignal'");
    });
});

describe('turno di invio', () => {
    it('passa fino all’avviso; se è rovinato si scarta il turno, non il segnale', () => {
        expect(readTacticSignal({ ...signal('a1'), turn: '3|com' })).toEqual({ tactic: STRIKE, n: 'a1', turn: '3|com' });
        for (const bad of [3, '', 'com', `3|${'x'.repeat(200)}`]) expect(readTacticSignal({ ...signal('a1'), turn: bad })).toEqual({ tactic: STRIKE, n: 'a1' });
        const seen = new Map([['com', '']]);
        expect(collectTacticSignals([member({ tacticSignal: { ...signal('a1'), turn: '3|com' } })], 'me', NOW, seen)[0].turn).toBe('3|com');
    });
});

describe('readTacticSignal', () => {
    it('accetta solo un id della tabella e un numero d’invio corto', () => {
        expect(readTacticSignal(signal('a1'))).toEqual({ tactic: STRIKE, n: 'a1' });
        for (const bad of [null, 'ciao', [], {}, signal(''), signal('x'.repeat(41)), signal('a1', 'non-esiste'), { tactic: STRIKE, n: 3 }]) {
            expect(readTacticSignal(bad)).toBeUndefined();
        }
    });
});

describe('collectTacticSignals', () => {
    it('il segnale già presente al primo sguardo non avvisa; uno nuovo sì, una volta sola', () => {
        const seen = new Map<string, string>();
        expect(collectTacticSignals([member({ tacticSignal: signal('vecchio') })], 'io', NOW, seen)).toEqual([]);
        expect(collectTacticSignals([member({ tacticSignal: signal('vecchio') })], 'io', NOW, seen)).toEqual([]);
        const next = [member({ tacticSignal: signal('nuovo') })];
        expect(collectTacticSignals(next, 'io', NOW, seen)).toEqual([{ id: 'com:nuovo', fromUid: 'com', fromName: 'Mara', tactic: STRIKE }]);
        expect(collectTacticSignals(next, 'io', NOW, seen)).toEqual([]);
    });

    it('la stessa tattica segnalata due volte sono due avvisi', () => {
        const seen = new Map<string, string>();
        collectTacticSignals([member()], 'io', NOW, seen);
        expect(collectTacticSignals([member({ tacticSignal: signal('1', RELOAD) })], 'io', NOW, seen)).toHaveLength(1);
        expect(collectTacticSignals([member({ tacticSignal: signal('2', RELOAD) })], 'io', NOW, seen)).toHaveLength(1);
    });

    it('niente avvisi da se stessi né da un membro scollegato', () => {
        const seen = new Map<string, string>();
        collectTacticSignals([member(), member({ uid: 'io' })], 'io', NOW, seen);
        expect(collectTacticSignals([member({ uid: 'io', tacticSignal: signal('1') }), member({ connected: false, tacticSignal: signal('1') })], 'io', NOW, seen)).toEqual([]);
    });
});
