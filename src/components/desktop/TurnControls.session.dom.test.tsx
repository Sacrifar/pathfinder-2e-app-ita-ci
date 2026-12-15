// @vitest-environment happy-dom
/**
 * Il personaggio entrato nella sessione: i tasti di turno ci sono finché l'iniziativa non ha un turno in corso, e un passo fatto
 * a mano non scatta una seconda volta quando poi l'iniziativa parte. Hook e tasti veri; finta è solo la sessione.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../../types/character';
import { getConditions } from '../../data/pf2e-loader';
import * as authContext from '../../contexts/AuthContext';
import * as gmSession from '../../services/gmSession';
import { LanguageProvider } from '../../hooks/useLanguage';
import { useTurnEffects } from '../../hooks/useTurnEffects';
import { sessionMemberSlot } from '../../utils/sessionMemberStorage';
import { TurnControls } from './TurnControls';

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
    useTurnEffects(character, setCharacter);
    return <TurnControls character={character} onCharacterUpdate={setCharacter} />;
}

const frightened = () => getConditions().find(c => c.name === 'Frightened')!.id;
const pc = (scared: number): Character => ({
    ...createEmptyCharacter(), id: 'pg-turni', level: 5,
    conditions: [{ id: frightened(), value: scared }],
    buffs: [{ id: 'b', name: 'Test', duration: 3, ownTurnEnded: true }],
} as unknown as Character);
const fear = () => sheet.conditions.find(c => c.id === frightened())?.value ?? 0;
const rounds = () => sheet.buffs[0]?.duration ?? 0;

const open = (scared = 3) => act(async () => { root.render(<LanguageProvider><Sheet start={pc(scared)} /></LanguageProvider>); });
const snapshot = (currentTurn: string, round: number, extra: object = {}) =>
    act(async () => { push({ currentTurn, round, ...extra }); });
const labels = () => [...container.querySelectorAll('button')].map(b => b.textContent);
const press = (label: string) => {
    const button = [...container.querySelectorAll('button')].find(b => b.textContent === label);
    expect(button, label).toBeTruthy();
    act(() => { button!.click(); });
};

describe('comandi di turno in sessione', () => {
    beforeEach(() => {
        localStorage.clear();
        localStorage.setItem('pf2e-language', 'it');
        vi.spyOn(authContext, 'useAuth').mockReturnValue(auth);
        vi.spyOn(gmSession, 'activeSession').mockReturnValue(active);
        vi.spyOn(gmSession, 'watchSession').mockImplementation((_code, next) => { push = next as (s: object) => void; return () => {}; });
        sessionMemberSlot().write(JSON.stringify({ uid: 'me', characterId: 'pg-turni' }));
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

    it('ci sono solo quando l\'iniziativa non ha un turno in corso', async () => {
        await open();
        expect(labels(), 'sessione non ancora letta').toEqual([]);
        await snapshot('', 1);
        expect(labels()).toEqual(['Inizio turno', 'Fine turno', 'Fine incontro']);
        await snapshot('altro', 1);
        expect(labels()).toEqual([]);
        // «Svuota iniziativa»
        await snapshot('', 1, { initiativeClearedAt: 1000 });
        expect(labels()).toHaveLength(3);
        // Tavolo chiuso dal GM col turno ancora segnato: nessuno fa più avanzare i turni
        await snapshot('altro', 2, { closed: true });
        expect(labels()).toHaveLength(3);
    });

    // A tracker a riposo il tavolo è al round 1: un turno giocato a mano è fuori dal combattimento che verrà
    it('«Fine turno» a tracker a riposo: il primo turno dell\'iniziativa conta per intero (Spaventato 2 → 1 → sparisce)', async () => {
        await open(2);
        await snapshot('', 1);
        press('Fine turno');
        expect(fear()).toBe(1);
        await snapshot('me', 1);
        await snapshot('altro', 1);
        expect(fear()).toBe(0);
    });

    it('«Inizio turno» a tracker a riposo: l\'inizio del primo turno dell\'iniziativa conta', async () => {
        await open();
        await snapshot('', 1);
        press('Inizio turno');
        expect(rounds()).toBe(2);
        await snapshot('me', 1);
        expect(rounds()).toBe(1);
    });

    it('tavolo chiuso sul proprio turno: «Fine turno» a mano non scatta di nuovo se poi l\'iniziativa va avanti', async () => {
        await open();
        await snapshot('me', 1);
        await snapshot('me', 1, { closed: true });
        press('Fine turno');
        expect(fear()).toBe(2);
        await snapshot('me', 1);
        await snapshot('altro', 1);
        expect(fear()).toBe(2);
        // Dal round dopo conta l'iniziativa
        await snapshot('me', 2);
        await snapshot('altro', 2);
        expect(fear()).toBe(1);
    });

    it('tavolo chiuso sul turno di un altro: i passi a mano non tolgono nulla al proprio turno, quando l\'iniziativa riprende', async () => {
        await open();
        await snapshot('altro', 1);
        await snapshot('altro', 1, { closed: true });
        press('Inizio turno');
        press('Fine turno');
        const [left, value] = [rounds(), fear()];
        await snapshot('altro', 1);
        await snapshot('me', 1);
        expect(rounds()).toBe(left - 1);
        await snapshot('altro', 1);
        expect(fear()).toBe(value - 1);
    });

    it('«Fine incontro» a mano: il primo turno dell\'incontro dopo conta per intero', async () => {
        await open();
        await snapshot('', 1);
        press('Inizio turno');
        press('Fine turno');
        press('Fine incontro');
        press('Conferma fine incontro');
        const [left, value] = [rounds(), fear()];
        await snapshot('me', 1);
        expect(rounds()).toBe(left - 1);
        await snapshot('altro', 1);
        expect(fear()).toBe(value - 1);
    });
});
