// @vitest-environment happy-dom
/**
 * QA n266 (fuori lista A): chiudendo «Dai oggetto» si finiva sempre sulla linguetta «Sessione», anche partendo da Libreria oggetti → «Dai a…»,
 * e la conferma di consegna restava nella linguetta nascosta. Ora si torna da dove si è partiti e la conferma si vede lì.
 */
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import * as auth from '../../services/firebaseSync';
import * as cloud from '../../services/gmItemLibraryCloud';
import * as monstersCloud from '../../services/gmMonstersCloud';
import * as gmSession from '../../services/gmSession';
import { createCustomEquippedItem, emptyCustomItemForm } from '../../utils/customItems';
import { addGMItemLibraryEntry, saveGMItemLibrary } from '../../utils/gmItemLibrary';

const h = vi.hoisted(() => ({
    // oggetto stabile: il manager lo usa come dipendenza degli effetti
    auth: { user: { uid: 'gm', displayName: 'GM', email: null }, login: () => Promise.resolve(), loading: false },
}));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => h.auth }));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: vi.fn(), addRoll: vi.fn(), rollDiceWithResults: vi.fn() }) }));
vi.mock('./SessionPanel', () => ({ SessionPanel: () => null }));
vi.mock('./GMEncounterDifficulty', () => ({ GMEncounterDifficulty: () => null }));
vi.mock('./GMEncounterLibrary', () => ({ GMEncounterLibrary: () => null }));
vi.mock('./GMEncounterNotes', () => ({ GMEncounterNotes: () => null }));

import { GMSessionManager } from './GMSessionManager';
import { readFileSync } from 'node:fs';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const SENT = 'Oggetto consegnato ai giocatori selezionati.';
let container: HTMLDivElement;
let root: Root;
let sendGift: MockInstance<typeof gmSession.sendSessionGift>;

const mount = async () => {
    await act(async () => { root.render(<LanguageProvider><GMSessionManager /></LanguageProvider>); });
};
const buttons = (within: ParentNode = container) => [...within.querySelectorAll('button')];
const click = async (element: HTMLElement | undefined) => {
    expect(element).toBeDefined();
    await act(async () => { element!.click(); });
};
const panel = (id: 'session' | 'library') => container.querySelector<HTMLElement>(`#gm-tabpanel-${id}`)!;
const openTab = () => (['session', 'library'] as const).filter(id => !panel(id).hidden);
const dialog = () => container.querySelector<HTMLElement>('[role="dialog"]');
/** Linguette (tabpanel) in cui compare la conferma di consegna */
const confirmedIn = () => [...container.querySelectorAll('[role="status"]')]
    .filter(el => el.textContent === SENT)
    .map(el => el.closest('[role="tabpanel"]')?.id);

const startFromLibrary = async () => {
    await click(container.querySelector<HTMLElement>('#gm-tab-library')!);
    await click(buttons(panel('library')).find(b => b.textContent === 'Dai a…'));
};
const startFromPlayer = async () => {
    await click(buttons(panel('session')).find(b => b.getAttribute('aria-label') === 'Dai oggetto: Seelah'));
};
const deliver = async () => {
    const box = dialog()!;
    const select = box.querySelector<HTMLSelectElement>('#gm-library-choice')!;
    if (!select.value) {
        await act(async () => {
            select.value = select.options[1].value;
            select.dispatchEvent(new Event('change', { bubbles: true }));
        });
    }
    const recipient = box.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    if (!recipient.checked) await click(recipient);
    await click(buttons(box).find(b => b.textContent === 'Dai oggetto'));
    expect(sendGift).toHaveBeenCalledTimes(1);
    expect(dialog()).toBeNull();
};
const close = async () => {
    await click(dialog()!.querySelector<HTMLElement>('.modal-close')!);
    expect(dialog()).toBeNull();
};

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    vi.spyOn(auth, 'subscribeToAuth').mockReturnValue(() => undefined);
    vi.spyOn(cloud, 'notifyGMItemLibraryChanged').mockImplementation(() => undefined);
    vi.spyOn(monstersCloud, 'syncGMMonstersThrottled').mockReturnValue(null);
    saveGMItemLibrary(addGMItemLibraryEntry([], createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Amuleto' })), false);
    const member = { uid: 'player', rollerName: 'Sacrifar', characterName: 'Seelah', perception: 0, connected: true, lastSeen: Date.now() } as unknown as gmSession.Member;
    vi.spyOn(gmSession, 'activeSession').mockReturnValue({ code: 'F3394477', uid: 'gm', gm: true });
    vi.spyOn(gmSession, 'watchSession').mockImplementation((_code, next) => {
        next({ gmUid: 'gm', monsters: [], hiddenPlayers: [], showRolls: false } as unknown as gmSession.Session);
        return () => undefined;
    });
    vi.spyOn(gmSession, 'watchMembers').mockImplementation((_code, next) => { next([member]); return () => undefined; });
    vi.spyOn(gmSession, 'watchRolls').mockImplementation((_code, _secret, next) => { next([]); return () => undefined; });
    vi.spyOn(gmSession, 'watchManualOrder').mockImplementation((_code, next) => { next([]); return () => undefined; });
    vi.spyOn(gmSession, 'watchMonsterStatsLocalOnly').mockReturnValue(() => undefined);
    sendGift = vi.spyOn(gmSession, 'sendSessionGift').mockResolvedValue(undefined);
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('«Dai oggetto»: si torna alla linguetta di partenza', () => {
    it('B2004: il personaggio è in evidenza e il nome Google resta secondario', async () => {
        await mount();
        expect(container.querySelector('.gm-member-name')!.textContent).toBe('Seelah');
        expect(container.querySelector('.gm-member-character')!.textContent).toContain('Sacrifar');
    });

    it('B2004: omonimi e senza nome restano distinti anche con il primo offline, consegna al secondo', async () => {
        const row = (uid: string, characterName: string, rollerName: string, connected = true) =>
            ({ uid, characterName, rollerName, connected, lastSeen: Date.now() }) as gmSession.Member;
        vi.mocked(gmSession.watchMembers).mockImplementation((_code, next) => {
            next([row('offline', 'Seelah', 'old@example.test', false), row('secondo', 'Seelah', 'secondo'),
                row('terzo', '', '  '), row('quarto', ' ', 'x@example.test')]);
            return () => undefined;
        });
        await mount();
        expect([...container.querySelectorAll('.gm-member-name')].map(e => e.textContent))
            .toEqual(['Seelah #1', 'Seelah #2', 'Giocatore #1', 'Giocatore #2']);
        expect(container.textContent).not.toMatch(/@|secondo/);
        await click(buttons(panel('session')).find(b => b.getAttribute('aria-label') === 'Dai oggetto: Seelah #2'));
        expect([...dialog()!.querySelectorAll('.gm-item-gift-recipient')].map(e => e.textContent?.trim()))
            .toEqual(['Seelah #2', 'Giocatore #1', 'Giocatore #2']);
        // GMSessionPage wraps the manager in .gm-session. Its generic label rule used to line up
        // adjacent recipients with zero margin on phones.
        container.classList.add('gm-session');
        const style = document.createElement('style');
        style.textContent = ['gm-session', 'gm-item-library'].map(name => readFileSync(`src/styles/${name}.css`, 'utf8')).join('\n');
        const viewport = (window as unknown as import('happy-dom').Window).happyDOM;
        const width = window.innerWidth;
        viewport.setViewport({ width: 375 });
        document.head.appendChild(style);
        try {
            const recipient = dialog()!.querySelector('.gm-item-gift-recipient')!;
            expect(getComputedStyle(recipient).minHeight).toBe('44px');
            expect(getComputedStyle(recipient).display).toBe('flex');
            await close();
            await click(container.querySelector<HTMLElement>('#gm-tab-treasure')!);
            const treasure = [...container.querySelectorAll('.gm-treasure .gm-item-gift-recipient')];
            expect(treasure).toHaveLength(5); // due modalità e tre destinatari online
            for (const label of treasure) expect(getComputedStyle(label).display).toBe('flex');
            await click(container.querySelector<HTMLElement>('#gm-tab-session')!);
            await click(buttons(panel('session')).find(b => b.getAttribute('aria-label') === 'Dai oggetto: Seelah #2'));
        } finally {
            style.remove();
            viewport.setViewport({ width });
        }
        await deliver();
        expect(sendGift.mock.calls[0][1]).toBe('secondo');
    });

    it('dalla Libreria, chiudendo si resta nella Libreria', async () => {
        await mount();
        await startFromLibrary();
        await close();
        expect(openTab()).toEqual(['library']);
    });

    it('dalla Libreria, dopo la consegna si resta nella Libreria e la conferma è lì', async () => {
        await mount();
        await startFromLibrary();
        await deliver();
        expect(openTab()).toEqual(['library']);
        expect(confirmedIn()).toEqual(['gm-tabpanel-library']);
    });

    it('dal giocatore, chiudendo si torna alla Sessione senza conferma', async () => {
        await mount();
        await startFromPlayer();
        expect(openTab()).toEqual(['library']);
        await close();
        expect(openTab()).toEqual(['session']);
        expect(confirmedIn()).toEqual([]);
    });

    it('dal giocatore, dopo la consegna si torna alla Sessione e la conferma è lì, non nella Libreria', async () => {
        await mount();
        await startFromPlayer();
        await deliver();
        expect(openTab()).toEqual(['session']);
        expect(confirmedIn()).toEqual(['gm-tabpanel-session']);
    });

    it('la conferma nella Sessione sparisce quando si cambia linguetta', async () => {
        await mount();
        await startFromPlayer();
        await deliver();
        await click(container.querySelector<HTMLElement>('#gm-tab-library')!);
        await click(container.querySelector<HTMLElement>('#gm-tab-session')!);
        expect(confirmedIn()).toEqual([]);
    });
});
