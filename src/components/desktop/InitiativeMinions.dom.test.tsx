// @vitest-environment happy-dom
/**
 * Righe dei tirapiedi sotto il PG nei tre tracciati (tabella del GM / senza GM, pannello della scheda, linguetta del telefono), in
 * italiano e in inglese: stanno dentro la riga del padrone, non hanno turno né frecce e non cambiano il numero dei combattenti.
 */
import { act, type ReactElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import * as languageModule from '../../hooks/useLanguage';
import * as authModule from '../../contexts/AuthContext';
import * as session from '../../services/gmSession';
import type { InitiativeEntry, Member, Session } from '../../services/gmSession';
import { it as italiano } from '../../i18n/it';
import { en as english } from '../../i18n/en';
import type { PublishedMinion } from '../../utils/sessionMinionsRead';
import { SharedInitiativeTable } from './SharedInitiativeTable';
import { SheetInitiativePanel } from './SheetInitiativePanel';
import { MobileInitiativePanel } from '../mobile/MobileInitiativePanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const CODE = 'ABCD1234';
const minions: PublishedMinion[] = [
    { id: 'c1', kind: 'companion', name: 'Zanna', type: 'Wolf', typeIt: 'Lupo', hp: 30, maxHp: 36 },
    { id: 'f1', kind: 'familiar', name: '', hp: 15, maxHp: 15 },
    { id: 's1', kind: 'summon', name: 'Skeleton Guard', hp: 4, maxHp: 4, tempHp: 2, sustained: false },
    { id: 's2', kind: 'summon', name: 'Zombie', hp: 0, maxHp: 20 },
    { id: 'g1', kind: 'spirit', name: '', type: 'Spiritual Guardian', typeIt: 'Guardiano Spirituale', hp: 40, maxHp: 50 },
    { id: 'more', kind: 'more', name: '', count: 3 },
];
const members = [{ uid: 'p1', characterName: 'Vera', dex: 2, minions }] as unknown as Member[];
const entries: InitiativeEntry[] = [{ id: 'p1', name: 'Vera', total: 18, isMonster: false, dex: 2, order: 0 }];
let language: 'it' | 'en' = 'it';
let gmless = false;
const table = (): Session => ({ gmUid: 'gm', gmless, showRolls: true, hiddenPlayers: [], currentTurn: 'p1', round: 2, monsters: [] }) as unknown as Session;

beforeAll(() => {
    // Spie e non vi.mock: con isolate:false il componente può essere già in cache
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({
        t: (key: string) => (language === 'it' ? italiano : english)[key] ?? key, language,
    })) as never);
    const auth = { user: { uid: 'p1' } };
    const active = { code: CODE, uid: 'p1', gm: false };
    vi.spyOn(authModule, 'useAuth').mockImplementation((() => auth) as never);
    vi.spyOn(session, 'activeSession').mockImplementation(() => active);
    vi.spyOn(session, 'watchSession').mockImplementation((_code, next) => { next(table()); return () => undefined; });
    vi.spyOn(session, 'watchMembers').mockImplementation((_code, next) => { next(members); return () => undefined; });
    vi.spyOn(session, 'watchRolls').mockImplementation(() => () => undefined);
    vi.spyOn(session, 'watchManualOrder').mockImplementation(() => () => undefined);
});
afterAll(() => { vi.restoreAllMocks(); });

let root: Root;
let container: HTMLDivElement;
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); localStorage.clear(); });

async function render(element: ReactElement) {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(element); });
}

const views = [
    ['tabella senza GM', async () => {
        gmless = true;
        await render(<SharedInitiativeTable code={CODE} session={table()} entries={entries} rolls={[]} manualOrder={false}
            onMove={() => undefined} onResetOrder={() => undefined} run={work => { void work; }}
            minions={new Map([['p1', minions]])} />);
    }],
    ['pannello della scheda', async () => {
        gmless = false;
        localStorage.setItem('pf2e-sheet-init-min', 'false');
        await render(<SheetInitiativePanel />);
    }],
    ['linguetta del telefono', async () => {
        gmless = false;
        await render(<MobileInitiativePanel active={{ code: CODE, uid: 'p1', gm: false }} controls={null} />);
    }],
] as const;

const lines = () => [...container.querySelectorAll('.initiative-minion')].map(li => [...li.children].map(c => c.textContent).join(' | '));

describe.each(views)('tirapiedi sotto il PG — %s', (_name, show) => {
    it('in italiano: nome, genere, PF, azioni; a 0 PF niente azioni; dentro la riga del padrone', async () => {
        language = 'it';
        await show();
        expect(lines()).toEqual([
            'Zanna | Compagno animale | PF 30/36 | 2 azioni',
            'Famiglio | PF 15/15 | 2 azioni',
            expect.stringContaining('Evocato | PF 4/4 (+2) | 2 azioni · Da sostenere'),
            expect.stringContaining('Evocato | PF 0/20'),
            // l'incantesimo spirituale non è un tirapiedi: niente azioni
            'Guardiano Spirituale | Incantesimo sostenuto | PF 40/50',
            '+3 non in elenco',
        ]);
        expect(lines()[3]).not.toContain('azioni');
        const list = container.querySelector('.initiative-minions')!;
        expect(list.getAttribute('aria-label')).toBe('Compagni ed evocazioni di Vera');
        // Dentro la riga del PG: nessun turno, freccia o numero proprio
        expect(list.querySelectorAll('button, input')).toHaveLength(0);
        expect(list.parentElement!.textContent).toContain('Vera');
    });

    it('in inglese', async () => {
        language = 'en';
        await show();
        expect(lines()[0]).toBe('Zanna | Animal companion | HP 30/36 | 2 actions');
        expect(lines()[2]).toBe('Skeleton Guard | Summoned | HP 4/4 (+2) | 2 actions · To Sustain');
        expect(lines()[4]).toBe('Spiritual Guardian | Sustained spell | HP 40/50');
        expect(lines()[5]).toBe('+3 not listed');
        expect(container.querySelector('.initiative-minions')!.getAttribute('aria-label')).toBe('Companions and summons of Vera');
    });
});
