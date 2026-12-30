// @vitest-environment happy-dom
/**
 * Fine dell'incontro dalla sessione («Svuota iniziativa»): la Furia finisce («Rage lasts for 1 minute, until you fall unconscious,
 * or until the encounter ends», Player Core 2 p. 72). Il segnale è `initiativeClearedAt`, non il turno vuoto al round 1, che compare
 * anche quando esce il giocatore di turno. Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classSpecializations';
import { recalculateCharacter } from '../utils/characterRecalculator';
import { hasActiveRageState, startRaging } from '../utils/barbarianRage';
import * as authContext from '../contexts/AuthContext';
import * as gmSession from '../services/gmSession';
import { getEffectByName } from '../data/effectLibrary';
import { activateLibraryEffect } from '../utils/compositionDuration';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from '../utils/effectInstances';
import { sessionMemberSlot } from '../utils/sessionMemberStorage';
import { useTurnEffects } from './useTurnEffects';

// `vi.spyOn` e non `vi.mock`: con `isolate: false` l'hook può essere già in cache con i moduli veri (docs/lezioni)
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Stessi oggetti a ogni chiamata: l'hook li usa come dipendenze degli effetti
const auth = { user: null } as unknown as ReturnType<typeof authContext.useAuth>;
const active = { code: 'ABC', uid: 'me', gm: false } as unknown as NonNullable<ReturnType<typeof gmSession.activeSession>>;

let container: HTMLDivElement;
let root: Root;
let sheet: Character;
let push: (s: object) => void;

function Sheet({ start }: { start: Character }) {
    const [character, setCharacter] = useState(start);
    sheet = character;
    useTurnEffects(character, next => setCharacter(recalculateCharacter(next)));
    return null;
}

const raging = () => recalculateCharacter(startRaging(recalculateCharacter({
    ...createEmptyCharacter(), id: 'pg-incontro', level: 8, classId: getClassIdByName('Barbarian')!, classSpecializationId: 'instinct_fury',
})));
const open = (start: Character = raging()) => act(async () => { root.render(<Sheet start={start} />); });
/** Sempre Pronto speso e Furia finita da poco: sono le due cose che un nuovo combattimento restituisce */
const waiting = (): Character => ({ ...raging(), activeRage: undefined, guardianEverReadyUsed: true, rageTempHpLock: { roundsRemaining: 8 } });
const snapshot = (currentTurn: string, round: number, initiativeClearedAt?: number) =>
    act(async () => { push({ currentTurn, round, ...(initiativeClearedAt ? { initiativeClearedAt } : {}) }); });

describe('«Svuota iniziativa»: la Furia finisce', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.spyOn(authContext, 'useAuth').mockReturnValue(auth);
        vi.spyOn(gmSession, 'activeSession').mockReturnValue(active);
        vi.spyOn(gmSession, 'watchSession').mockImplementation((_code, next) => { push = next as (s: object) => void; return () => {}; });
        sessionMemberSlot().write(JSON.stringify({ uid: 'me', characterId: 'pg-incontro' }));
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        vi.restoreAllMocks();
        sessionMemberSlot().remove();
        localStorage.clear();
    });

    it('durante il combattimento di un altro: Furia finita, PF temporanei via, nessuna attesa per il prossimo', async () => {
        await open();
        await snapshot('altro', 3);
        await snapshot('', 1, 1000);
        expect(hasActiveRageState(sheet)).toBe(false);
        expect(sheet.hitPoints.temporary).toBe(0);
        expect(sheet.rageTempHpLock).toBeUndefined();
    });

    it('al round 1, durante il proprio turno: il conto di fine turno non la riaccende', async () => {
        await open();
        await snapshot('me', 1);
        await snapshot('', 1, 1000);
        expect(hasActiveRageState(sheet)).toBe(false);
        expect(sheet.hitPoints.temporary).toBe(0);
    });

    it('turni mai avviati (solo i tiri di iniziativa): finisce lo stesso', async () => {
        await open();
        await snapshot('', 1);
        await snapshot('', 1, 1000);
        expect(hasActiveRageState(sheet)).toBe(false);
    });

    const prepared = () => (['Bless', 'Heroism'] as const).reduce((character, name) => {
        const def = getEffectByName(name)!;
        return recalculateCharacter(activateLibraryEffect(character, createActiveEffect(def, `card-${name}`, { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) })));
    }, raging());

    it('le carte accese: dopo un proprio turno quella da 1 minuto finisce, quella da 10 minuti resta', async () => {
        await open(prepared());
        await snapshot('altro', 1);
        await snapshot('me', 1);
        await snapshot('altro', 2);
        expect(sheet.activeEffects?.map(e => e.id)).toEqual(['card-Bless', 'card-Heroism']);
        await snapshot('', 1, 1000);
        expect(sheet.activeEffects?.map(e => e.id)).toEqual(['card-Heroism']);
    });

    it('le carte accese prima di un proprio turno (scontro non ancora cominciato) restano', async () => {
        await open(prepared());
        await snapshot('', 1);
        await snapshot('', 1, 1000);
        expect(sheet.activeEffects?.map(e => e.id)).toEqual(['card-Bless', 'card-Heroism']);
    });

    it('turno vuoto senza «Svuota iniziativa» (esce il giocatore di turno): la Furia resta', async () => {
        await open();
        await snapshot('altro', 1, 500);
        await snapshot('', 1, 500);
        expect(hasActiveRageState(sheet)).toBe(true);
    });

    it('il GM toglie il giocatore di turno al round 1: Sempre Pronto resta speso e l\'attesa della Furia resta', async () => {
        await open(waiting());
        await snapshot('altro', 1, 500);
        await snapshot('', 1, 500);
        expect(sheet.guardianEverReadyUsed).toBe(true);
        expect(sheet.rageTempHpLock).toEqual({ roundsRemaining: 8 });
    });

    it('lo stesso in una sessione dove l\'iniziativa non è mai stata svuotata', async () => {
        await open(waiting());
        await snapshot('altro', 1);
        await snapshot('', 1);
        expect(sheet.guardianEverReadyUsed).toBe(true);
        expect(sheet.rageTempHpLock).toEqual({ roundsRemaining: 8 });
    });

    it('«Svuota iniziativa»: Sempre Pronto torna e l\'attesa si chiude', async () => {
        await open(waiting());
        await snapshot('altro', 1, 500);
        await snapshot('', 1, 1000);
        expect(sheet.guardianEverReadyUsed).toBe(false);
        expect(sheet.rageTempHpLock).toBeUndefined();
    });

    it('dal vivo due schede dello stesso browser contano una volta sola il primo turno dopo Svuota', async () => {
        const ascolti: typeof push[] = [];
        vi.mocked(gmSession.watchSession).mockImplementation((_code, next) => {
            ascolti.push(next as typeof push);
            return () => {};
        });
        // Due ascolti indipendenti, con la copia aggiornata del PG e i segni del browser in comune.
        function DueSchede() {
            const [pg, salva] = useState<Character>(() => ({
                ...waiting(), conditions: [{ id: 'frightened', value: 3 }],
                buffs: [{ id: 'difesa', name: 'Difesa', type: 'status', selector: 'ac', bonus: 1, duration: 100, initialDuration: 100, ownTurnEnded: true }],
            }));
            sheet = pg;
            const aggiorna = (next: Character) => salva(recalculateCharacter(next));
            useTurnEffects(pg, aggiorna);
            useTurnEffects(pg, aggiorna);
            return null;
        }
        vi.useFakeTimers();
        try {
            await act(async () => { root.render(<DueSchede />); });
            expect(ascolti).toHaveLength(2);
            act(() => ascolti.forEach(invia => invia({ currentTurn: 'altro', round: 1 })));
            const initiativeClearedAt = Date.now();
            for (const invia of ascolti) {
                act(() => invia({ currentTurn: 'me', round: 1, initiativeClearedAt }));
                act(() => invia({ currentTurn: 'altro', round: 2, initiativeClearedAt }));
                expect(sheet.buffs.find(b => b.id === 'difesa')?.duration).toBe(99);
                expect(sheet.conditions.find(c => c.id === 'frightened')?.value).toBe(2);
            }
        } finally { vi.useRealTimers(); }
    });

    it('la prima istantanea non chiude niente, anche se l\'iniziativa era già stata svuotata', async () => {
        await open();
        await snapshot('', 1, 1000);
        expect(hasActiveRageState(sheet)).toBe(true);
    });
});
