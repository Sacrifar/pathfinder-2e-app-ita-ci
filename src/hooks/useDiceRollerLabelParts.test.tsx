import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act } from 'react';
import { mountFake, createElement, type FakeRoot } from './fakeReactRoot';
import type { DiceRoll } from '../types/dice';
import { sessionRollPayload } from '../services/gmSessionLogic';
import { localizedRollLabel, manualRollLabel } from '../utils/rollLabel';
import { en as enDict } from '../i18n/en';
import { it as itDict } from '../i18n/it';

// SF2 basse J2 (rilievo 3 di sf2-basse-j): le parti {en, it} dell'etichetta (B486: «Tiro manuale d4») devono arrivare al registro di sessione
// condiviso e leggersi nella lingua di chi guarda, non solo nel display di chi tira. Catena reale: rollDice -> tracker -> shareSessionRoll
// (qui catturato) -> sessionRollPayload (payload di outbox/Firestore) -> localizedRollLabel (SessionPanel).
const shared: DiceRoll[] = [];
vi.mock('../services/sessionLazy', () => ({ shareSessionRollLazy: (roll: DiceRoll) => { shared.push(roll); } }));

import { DiceRollerProvider, useDiceRoller } from './useDiceRoller';

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
function Probe() { api = useDiceRoller(); return null; }

const dictOf = (language: 'en' | 'it') => (key: string) => (language === 'it' ? itDict : enDict)[key as keyof typeof enDict] ?? key;
/** Forma del risultato di DiceBox: un gruppo per tipo di dado */
const box = (sides: number, values: number[]) => [{ sides, rolls: values.map(value => ({ value })) }];
const identity = { uid: 'u1', rollerName: 'Roller', characterName: 'PG', perception: 0, visibility: 'public' as const };

describe('le parti dell\'etichetta arrivano al registro di sessione (SF2 J2, rilievo 3)', () => {
    let root: FakeRoot;
    beforeEach(() => {
        shared.length = 0;
        vi.stubGlobal('crypto', { randomUUID: () => 'uuid' });
        root = mountFake();
        root.render(createElement(DiceRollerProvider, null, createElement(Probe)));
    });
    afterEach(() => { root.unmount(); vi.unstubAllGlobals(); });
    const last = () => api.rolls[api.rolls.length - 1];
    /** Tira 1d4 con le parti, fa atterrare i dadi 3D e restituisce il tiro pubblicato */
    const rollAndLand = (label: string, labelParts: DiceRoll['labelParts']) => {
        act(() => { api.rollDice('1d4', label, { labelParts }); });
        const id = last().id!;
        // un tiro con dadi 3D non esce finché i dadi non atterrano
        expect(shared).toHaveLength(0);
        act(() => { api.updateLastRollWith3DResults(box(4, [3]), id); });
        expect(shared).toHaveLength(1);
        return shared[0];
    };

    it('parti {en, it} generiche: il tiro locale e quello pubblicato le conservano identiche, anche dopo i dadi 3D', () => {
        const parts = [{ en: 'X', it: 'Y' }, { s: ' d4' }];
        act(() => { api.rollDice('1d4', 'Y d4', { labelParts: parts }); });
        expect(last().labelParts).toEqual(parts);
        const published = rollAndLand('Y d4', parts);
        expect(published.labelParts).toEqual(parts);
        expect(published.label).toBe('Y d4');
    });

    it('il tiro rapido (manualRollLabel) parte da un giocatore italiano e il registro lo rende nella lingua di chi guarda', () => {
        const { label, labelParts } = manualRollLabel(4, dictOf('it'), 'it');
        expect(label).toBe('Tiro manuale d4');
        const published = rollAndLand(label, labelParts);
        // payload che va in outbox/Firestore: le parti sopravvivono alla clonazione JSON
        const stored = sessionRollPayload(published, identity);
        expect(stored.labelParts).toEqual([{ en: 'Manual Roll', it: 'Tiro manuale' }, { s: ' d4' }]);
        // cambio lingua del lettore: stessa voce, parte giusta
        expect(localizedRollLabel(stored, dictOf('en'), 'en')).toBe('Manual Roll d4');
        expect(localizedRollLabel(stored, dictOf('it'), 'it')).toBe('Tiro manuale d4');
    });

    it('e viceversa: un tiro inglese letto in italiano', () => {
        const { label, labelParts } = manualRollLabel(6, dictOf('en'), 'en');
        const stored = sessionRollPayload(rollAndLand(label, labelParts), identity);
        expect(stored.label).toBe('Manual Roll d6');
        expect(localizedRollLabel(stored, dictOf('it'), 'it')).toBe('Tiro manuale d6');
    });

    it('un tiro senza parti (client vecchio) resta leggibile col solo testo e non inventa parti', () => {
        act(() => { api.rollDice('1d4', 'Old label'); });
        expect(last().labelParts).toBeUndefined();
        act(() => { api.updateLastRollWith3DResults(box(4, [2]), last().id!); });
        expect(shared[0].labelParts).toBeUndefined();
        const stored = sessionRollPayload(shared[0], identity);
        expect(localizedRollLabel(stored, dictOf('it'), 'it')).toBe('Old label');
    });
});
