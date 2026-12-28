// @vitest-environment happy-dom
/**
 * Il GM che ha già aggiunto a mano un'evocazione fra i mostri la vedeva due volte. Non c'è un legame fra le due righe (il mostro non
 * salva PG né evocazione): lo dice il GM, «Nascondi (è già tra i mostri)» sulla riga sotto il PG, e può annullare. Il giocatore non
 * vede nessuna differenza.
 */
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import * as authModule from '../../contexts/AuthContext';
import * as dice from '../../hooks/useDiceRoller';
import * as auth from '../../services/firebaseSync';
import * as monstersCloud from '../../services/gmMonstersCloud';
import * as session from '../../services/gmSession';
import type { InitiativeEntry, Member, Session } from '../../services/gmSession';
import type { PublishedMinion } from '../../utils/sessionMinionsRead';
import { SheetInitiativePanel } from './SheetInitiativePanel';
import { GMSessionManager } from './GMSessionManager';
import { MobileInitiativePanel } from '../mobile/MobileInitiativePanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const CODE = 'ABCD1234';
const minions: PublishedMinion[] = [
    { id: 's1', kind: 'summon', name: 'Wolf', hp: 24, maxHp: 24 },
    { id: 'c1', kind: 'companion', name: 'Zanna', hp: 30, maxHp: 36 },
    { id: 'g1', kind: 'spirit', name: '', type: 'Spiritual Guardian', typeIt: 'Guardiano Spirituale', hp: 40, maxHp: 50 },
];
const members = [{ uid: 'p1', rollerName: 'Anna', characterName: 'Vera', dex: 2, perception: 0, connected: true, lastSeen: Date.now(), minions }] as unknown as Member[];
const entries: InitiativeEntry[] = [];
let hidden: string[] = [];
let asGm = true;
const table = (): Session => ({ gmUid: 'gm', showRolls: false, hiddenPlayers: [], currentTurn: '', round: 2, monsters: entries, hiddenMinions: hidden }) as unknown as Session;
const user = { user: { uid: 'gm', displayName: 'GM', email: null }, login: () => Promise.resolve(), loading: false };
const gmSession = { code: CODE, uid: 'gm', gm: true };
const playerSession = { code: CODE, uid: 'p1', gm: false };
const setHidden = vi.fn(async () => undefined);

beforeEach(() => {
    hidden = [];
    asGm = true;
    setHidden.mockClear();
    localStorage.setItem('pf2e-language', 'it');
    localStorage.setItem('pf2e-sheet-init-min', 'false');
    // Spie e non vi.mock: con isolate:false i moduli possono essere già in cache
    vi.spyOn(authModule, 'useAuth').mockImplementation((() => user) as never);
    vi.spyOn(dice, 'useDiceRoller').mockReturnValue({ rollDice: vi.fn(), addRoll: vi.fn(), rollDiceWithResults: vi.fn() } as never);
    vi.spyOn(auth, 'subscribeToAuth').mockReturnValue(() => undefined);
    vi.spyOn(monstersCloud, 'syncGMMonstersThrottled').mockReturnValue(null);
    vi.spyOn(session, 'activeSession').mockImplementation(() => asGm ? gmSession : playerSession);
    vi.spyOn(session, 'watchSession').mockImplementation((_code, next) => { next(table()); return () => undefined; });
    vi.spyOn(session, 'watchMembers').mockImplementation((_code, next) => { next(members); return () => undefined; });
    vi.spyOn(session, 'watchRolls').mockImplementation((_code, _gm, next) => { next([]); return () => undefined; });
    vi.spyOn(session, 'watchManualOrder').mockImplementation((_code, next) => { next([]); return () => undefined; });
    vi.spyOn(session, 'watchMonsterStatsLocalOnly').mockReturnValue(() => undefined);
    vi.spyOn(session, 'setSessionMinionsHidden').mockImplementation(setHidden);
});

let root: Root;
let container: HTMLDivElement;
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
    vi.restoreAllMocks();
});

async function render(element: ReactElement) {
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider>{element}</LanguageProvider>); });
}

const names = () => [...container.querySelectorAll('.initiative-minion .initiative-minion-name')].map(el => el.textContent);
const buttons = () => [...container.querySelectorAll<HTMLButtonElement>('.initiative-minions button')];
const button = (label: string) => buttons().find(b => (b.getAttribute('aria-label') ?? b.textContent) === label);
const click = async (el: HTMLElement) => { await act(async () => { el.click(); }); };

const gmViews = [
    ['tracciato di /gm/monsters', () => render(<GMSessionManager />)],
    ['pannello della scheda', () => render(<SheetInitiativePanel />)],
    ['linguetta del telefono', () => render(<MobileInitiativePanel active={gmSession} controls={null} />)],
] as const;

describe.each(gmViews)('evocazione già tra i mostri — %s', (_name, show) => {
    it('il GM ha «Nascondi» su evocazioni e compagni, non sull’incantesimo spirituale; salva l’id stabile', async () => {
        await show();
        expect(names()).toEqual(['Lupo', 'Zanna', 'Guardiano Spirituale']);
        expect(buttons().map(b => b.getAttribute('aria-label'))).toEqual([
            'Nascondi (è già tra i mostri): Lupo', 'Nascondi (è già tra i mostri): Zanna',
        ]);
        expect(buttons()[0].textContent).toBe('Nascondi (è già tra i mostri)');
        await click(buttons()[0]);
        expect(setHidden).toHaveBeenCalledWith(CODE, ['p1:summon:s1'], true);
    });

    it('una riga nascosta non si vede; «Mostra nascosti» la riporta e toglie anche le chiavi vecchie di quel PG', async () => {
        hidden = ['p1:summon:s1', 'p1:summon:vecchia', 'p2:summon:s1'];
        await show();
        expect(names()).toEqual(['Zanna', 'Guardiano Spirituale']);
        await click(button('Mostra nascosti (1)')!);
        expect(setHidden).toHaveBeenCalledWith(CODE, ['p1:summon:s1', 'p1:summon:vecchia'], false);
    });
});

describe('il giocatore non vede nessuna differenza', () => {
    it.each([
        ['pannello della scheda', () => render(<SheetInitiativePanel />)],
        ['linguetta del telefono', () => render(<MobileInitiativePanel active={playerSession} controls={null} />)],
    ] as const)('%s: tutte le righe e nessun tasto, anche con righe nascoste dal GM', async (_name, show) => {
        asGm = false;
        hidden = ['p1:summon:s1'];
        await show();
        expect(names()).toEqual(['Lupo', 'Zanna', 'Guardiano Spirituale']);
        expect(buttons()).toEqual([]);
    });
});
