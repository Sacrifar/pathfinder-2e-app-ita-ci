import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeRoot } from '../../hooks/fakeReactRoot';
import type { Character } from '../../types';

/* QA con login (fg), anomalia 5: in sessione da giocatore parla un solo personaggio (quello con cui si è entrati). Aprire un'altra scheda NON deve restare
 * silenziosamente sulla vecchia: il menu della scheda lo dice e offre «Usa questa scheda», che ricollega la sessione col personaggio aperto. */
const state = vi.hoisted(() => ({ role: 'other' as string, member: { uid: 'u1', rollerName: 'Sacrifar', characterId: 'old', characterName: 'Arsenale' } as Record<string, unknown> | null, session: { code: 'BAE76073', uid: 'u1', gm: false } as { code: string; uid: string; gm: boolean } | null }));
const joined = vi.hoisted(() => ({ calls: [] as Array<{ code: string; member: Record<string, unknown> }> }));
const auth = vi.hoisted(() => ({ user: { uid: 'u1', displayName: 'Sacrifar Account', email: 'x@example.test' } as { uid: string; displayName?: string; email?: string } | null }));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => ({ user: auth.user }) }));
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => (key === 'menu.sessionOtherSheet' ? 'menu.sessionOtherSheet {name}' : key), language: 'en' }) }));
vi.mock('../../hooks/useSessionCharacterRole', () => ({ useSessionCharacterRole: () => state.role }));
vi.mock('../../services/gmSession', () => ({
    activeSession: () => state.session,
    joinSession: async (code: string, member: Record<string, unknown>) => { joined.calls.push({ code, member }); },
}));
vi.mock('../../services/gmSessionCharacter', () => ({ getSessionCharacterStats: (c: Character) => ({ characterName: c.name, level: c.level }) }));
vi.mock('../../utils/sessionMemberStorage', () => ({
    sessionMemberSlot: () => ({ read: () => (state.member ? JSON.stringify(state.member) : null) }),
    joinWithSessionMember: async (_member: unknown, join: () => Promise<unknown>) => join(),
}));

let root: FakeRoot | undefined;
beforeEach(() => { auth.user = { uid: 'u1', displayName: 'Sacrifar Account', email: 'x@example.test' }; state.role = 'other'; state.member = { uid: 'u1', rollerName: 'Sacrifar', characterId: 'old', characterName: 'Arsenale' }; state.session = { code: 'BAE76073', uid: 'u1', gm: false }; joined.calls = []; });
afterEach(() => { root?.unmount(); root = undefined; });

const sheet = { id: 'new', name: 'Spadaccino', level: 16 } as unknown as Character;
const mount = async () => {
    const { SessionSheetSwitch } = await import('./SessionSheetSwitch');
    root = mountFake();
    root.render(createElement(SessionSheetSwitch, { character: sheet }));
};

describe('SessionSheetSwitch', () => {
    it('scheda diversa da quella della sessione: avviso col nome del personaggio in sessione e pulsante «Usa questa scheda»', async () => {
        await mount();
        expect(root!.text()).toContain('menu.sessionOtherSheet');
        expect(root!.text()).toContain('Arsenale');
        expect(root!.find('button')).toHaveLength(1);
    });

    it('il pulsante ricollega la sessione (stesso codice) con il personaggio aperto', async () => {
        await mount();
        const { act } = await import('react');
        await act(async () => { await (root!.props(root!.find('button')[0]).onClick as () => Promise<void>)(); });
        expect(joined.calls).toHaveLength(1);
        expect(joined.calls[0].code).toBe('BAE76073');
        expect(joined.calls[0].member).toMatchObject({ uid: 'u1', rollerName: 'Sacrifar', characterId: 'new', characterName: 'Spadaccino', connected: true });
    });

    it('B2001: senza rollerName salvato usa solo un vero nome Google o il PG, mai email o uid', async () => {
        state.member = { uid: 'u1', characterId: 'old', characterName: 'Arsenale' };
        const { act } = await import('react');
        const cases: Array<[{ uid: string; displayName?: string; email?: string }, string]> = [
            [{ uid: 'u1', displayName: 'Sacrifar Account', email: 'x@example.test' }, 'Sacrifar Account'],
            [{ uid: 'u1', displayName: '', email: 'sac@example.test' }, 'Spadaccino'],
            [{ uid: 'u1', displayName: '  Nome <sac@example.test> ' }, 'Spadaccino'],
            [{ uid: 'u1', displayName: ' u1 ' }, 'Spadaccino'],
            [{ uid: 'u1' }, 'Spadaccino'],
        ];
        for (const [user, expected] of cases) {
            auth.user = user;
            joined.calls = [];
            await mount();
            await act(async () => { await (root!.props(root!.find('button')[0]).onClick as () => Promise<void>)(); });
            expect(joined.calls[0].member.rollerName).toBe(expected);
            root!.unmount();
        }
    });

    it.each(['old@example.test', 'u1', 'Arsenale'])('B2001: il cambio scarta la vecchia firma %s', async rollerName => {
        state.member = { ...state.member, rollerName };
        auth.user = { uid: 'u1', email: 'x@example.test' };
        await mount();
        const { act } = await import('react');
        await act(async () => { await (root!.props(root!.find('button')[0]).onClick as () => Promise<void>)(); });
        expect(joined.calls[0].member.rollerName).toBe('Spadaccino');
    });

    it.each(['self', 'none', 'pending'])('ruolo «%s»: niente avviso', async (role) => {
        state.role = role;
        await mount();
        expect(root!.text()).toBe('');
        expect(root!.find('button')).toHaveLength(0);
    });

    it('il GM non ha un personaggio di sessione: niente avviso', async () => {
        state.session = { code: 'BAE76073', uid: 'u1', gm: true };
        await mount();
        expect(root!.find('button')).toHaveLength(0);
    });
});
