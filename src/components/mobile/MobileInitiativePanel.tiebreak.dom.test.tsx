// @vitest-environment happy-dom
/**
 * MobileInitiativePanel: il segnaposto «Vince i pareggi» compare solo per chi ha la priorita' nei pareggi (Elven Instincts, Ambush
 * Awareness, Chronoskimmer) e, a parita' di totale, quel giocatore sta prima del mostro. I servizi della sessione sono simulati.
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import type { Member, Session } from '../../services/gmSession';
import type { InitiativeEntry, SessionRoll } from '../../services/gmSessionLogic';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const state = vi.hoisted(() => ({
    session: null as unknown, members: [] as unknown[], rolls: [] as unknown[],
    fail: vi.fn<(error: Error) => void>(), removed: vi.fn<() => Promise<boolean>>(),
}));

vi.mock('../../services/gmSession', async importOriginal => ({
    ...(await importOriginal<typeof import('../../services/gmSession')>()),
    watchSession: (_code: string, next: (s: unknown) => void) => { next(state.session); return () => undefined; },
    isRemovalFailure: state.removed,
    watchMembers: (_code: string, next: (m: unknown[]) => void, fail: (error: Error) => void) => {
        state.fail.mockImplementation(fail);
        next(state.members);
        return () => undefined;
    },
    watchRolls: (_code: string, _gm: boolean, next: (r: unknown[]) => void) => { next(state.rolls); return () => undefined; },
    watchManualOrder: (_code: string, next: (ids: string[]) => void) => { next([]); return () => undefined; },
    saveManualOrder: () => Promise.resolve(),
}));

import { MobileInitiativePanel } from './MobileInitiativePanel';

const member = (uid: string, name: string, tiebreakFirst?: boolean) => ({
    uid, rollerName: name, characterId: uid, connected: true, characterName: name, level: 5, dex: 1, perception: 5, ac: 20,
    classDC: [], fortitudeDC: 15, reflexDC: 15, willDC: 15, ...(tiebreakFirst !== undefined ? { tiebreakFirst } : {}),
}) as unknown as Member;
const roll = (uid: string, total: number) => ({ id: `r-${uid}`, uid, kind: 'initiative', total, timestamp: 10 }) as unknown as SessionRoll;
const goblin = { id: 'gob', name: 'Goblin', total: 17, isMonster: true, dex: 0, order: 1 } as InitiativeEntry;

// Lingua di default del provider nei test: inglese; l'italiano e' coperto dal controllo delle chiavi
const BADGE = (en as Record<string, string>)['gm.sessionTiebreakFirst'];

let container: HTMLDivElement;
let root: Root;

async function render(members: Member[]): Promise<HTMLElement[]> {
    state.session = { gmUid: 'gm', gmless: false, showRolls: true, hiddenPlayers: [], currentTurn: '', monsters: [goblin] } as unknown as Session;
    state.members = members;
    state.rolls = members.map(m => roll(m.uid, 17));
    await act(async () => {
        root.render(
            <LanguageProvider>
                <MobileInitiativePanel active={{ code: 'ABC123', uid: 'a', gm: false }} controls={null} />
            </LanguageProvider>,
        );
    });
    return Array.from(container.querySelectorAll<HTMLElement>('.mobile-initiative-row'));
}

describe('MobileInitiativePanel: priorita\' nei pareggi', () => {
    beforeEach(() => {
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        state.fail.mockReset();
        state.removed.mockReset();
        vi.restoreAllMocks();
    });

    it('QA28 bis: il diniego dopo la rimozione non finisce in console, quello sul tavolo attivo sì', async () => {
        await render([member('a', 'Aria')]);
        const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const denied = Object.assign(new Error('denied'), { code: 'permission-denied' });
        state.removed.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
        await act(async () => { state.fail(denied); });
        expect(container.querySelector('[role="alert"]')).toBeNull();
        expect(log).not.toHaveBeenCalled();
        await act(async () => { state.fail(denied); });
        expect(log).toHaveBeenCalledWith('Session initiative unavailable', denied);
        expect(container.querySelector('[role="alert"]')).toBeTruthy();
    });

    it('chi ha la priorita\' vede il segnaposto e sta prima del mostro a parita\' di totale; gli altri no', async () => {
        const rows = await render([member('a', 'Aria'), member('b', 'Brin', true)]);
        const names = rows.map(r => r.querySelector('.mobile-initiative-name')?.textContent ?? '');
        // Brin (priorita'), poi il mostro, poi Aria
        expect(names[0]).toContain('Brin');
        expect(names[0]).toContain(BADGE);
        expect(names[1]).toContain('Goblin');
        expect(names[2]).toContain('Aria');
        expect(names.filter(n => n.includes(BADGE))).toHaveLength(1);
    });

    it('il testo del segnaposto esiste in italiano', () => {
        expect((italian as Record<string, string>)['gm.sessionTiebreakFirst']).toBe('Vince i pareggi');
    });

    it('senza nessun giocatore con priorita\' il segnaposto non c\'e\' (membri vecchi senza il campo inclusi)', async () => {
        const rows = await render([member('a', 'Aria'), member('b', 'Brin', false)]);
        expect(rows.map(r => r.textContent).join(' ')).not.toContain(BADGE);
        expect(rows[0].textContent).toContain('Goblin');
    });
});
