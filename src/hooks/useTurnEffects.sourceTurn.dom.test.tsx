// @vitest-environment happy-dom
/**
 * Chatterer of Follies, «Confounding Chatter»: «Until the end of your turn, that creature takes a –1 status penalty to Will saves»,
 * where «your» is the wielder. The card is on the target's sheet: it falls when the turn during which it was lit passes, not at the
 * end of the target's own next turn. Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character } from '../types/character';
import { getEffectLibrary } from '../data/effectLibrary';
import { createActiveEffect } from '../utils/effectInstances';
import { activateLibraryEffect } from '../utils/compositionDuration';
import { recalculateCharacter } from '../utils/characterRecalculator';
import * as authContext from '../contexts/AuthContext';
import * as gmSession from '../services/gmSession';
import { sessionMemberSlot } from '../utils/sessionMemberStorage';
import { useTurnEffects } from './useTurnEffects';

// `vi.spyOn` e non `vi.mock`: con `isolate: false` l'hook può essere già in cache con i moduli veri (docs/lezioni)
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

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

const lit = (...names: string[]) => names.reduce((c, name) => {
    const def = getEffectLibrary().find(d => d.name === name)!;
    return activateLibraryEffect(c, createActiveEffect(def, `t-${name}`, {}));
}, recalculateCharacter({ ...createEmptyCharacter(), id: 'pg-bersaglio', level: 8 }));
const cards = () => (sheet.activeEffects ?? []).map(e => e.id);
const open = (start: Character) => act(async () => { root.render(<Sheet start={start} />); });
const snapshot = (currentTurn: string, round: number) => act(async () => { push({ currentTurn, round }); });

describe('effetto «fino alla fine del turno» di un altro', () => {
    beforeEach(() => {
        localStorage.clear();
        vi.spyOn(authContext, 'useAuth').mockReturnValue(auth);
        vi.spyOn(gmSession, 'activeSession').mockReturnValue(active);
        vi.spyOn(gmSession, 'watchSession').mockImplementation((_code, next) => { push = next as (s: object) => void; return () => {}; });
        sessionMemberSlot().write(JSON.stringify({ uid: 'me', characterId: 'pg-bersaglio' }));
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

    it('Chatterer of Follies cade quando passa il turno di chi impugna, anche se non tocca ancora al bersaglio', async () => {
        await open(lit('Chatterer of Follies'));
        await snapshot('mostro', 2);
        expect(cards()).toEqual(['t-Chatterer of Follies']);
        await snapshot('altro', 2);
        expect(cards()).toEqual([]);
    });

    it('anche quando il turno passa al bersaglio; gli altri effetti a turno restano', async () => {
        await open(lit('Chatterer of Follies', 'Sulfur Bomb'));
        await snapshot('mostro', 2);
        await snapshot('me', 2);
        expect(cards()).toEqual(['t-Sulfur Bomb']);
    });

    it('uno scontro a un solo partecipante: passa al round dopo', async () => {
        await open(lit('Chatterer of Follies'));
        await snapshot('mostro', 2);
        await snapshot('mostro', 3);
        expect(cards()).toEqual([]);
    });

    it('la stessa istantanea ripetuta non la toglie', async () => {
        await open(lit('Chatterer of Follies'));
        await snapshot('mostro', 2);
        await snapshot('mostro', 2);
        expect(cards()).toEqual(['t-Chatterer of Follies']);
    });
});
