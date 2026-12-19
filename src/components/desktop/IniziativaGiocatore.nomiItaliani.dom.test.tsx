// @vitest-environment happy-dom
/**
 * Creature L0c: i pannelli dell'iniziativa del GIOCATORE (scheda desktop e telefono) leggono il nome del mostro nella lingua di chi legge.
 * Il nome salvato in sessione resta quello scritto; chi legge in inglese vede l'inglese.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { en as enDict } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import type { Member, Session } from '../../services/gmSession';
import type { InitiativeEntry } from '../../services/gmSessionLogic';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// Oggetti STABILI: gli effetti del pannello dipendono dall'utente e dalla sessione attiva (oggetti nuovi a ogni render = ciclo infinito)
const ui = vi.hoisted(() => ({ language: 'it' }));
const state = vi.hoisted(() => ({ session: null as unknown }));
const stable = vi.hoisted(() => ({ auth: { user: { uid: 'p1' } }, active: { code: 'ABCD1234', uid: 'p1', gm: false }, dictionaries: new Map<string, unknown>() }));

vi.mock('../../hooks/useLanguage', () => ({
    // anche `t` ha un'identità stabile per lingua: i pannelli la usano nelle dipendenze degli effetti
    useLanguage: () => {
        if (!stable.dictionaries.has(ui.language)) {
            stable.dictionaries.set(ui.language, { t: (key: string) => ((ui.language === 'it' ? itDict : enDict) as Record<string, string>)[key] ?? key, language: ui.language });
        }
        return stable.dictionaries.get(ui.language);
    },
}));
vi.mock('../../contexts/AuthContext', () => ({ useAuth: () => stable.auth }));
vi.mock('../../services/gmSession', async importOriginal => ({
    ...(await importOriginal<typeof import('../../services/gmSession')>()),
    activeSession: () => stable.active,
    watchSession: (_code: string, next: (s: unknown) => void) => { next(state.session); return () => undefined; },
    watchMembers: (_code: string, next: (m: unknown[]) => void) => { next([]); return () => undefined; },
    watchRolls: (_code: string, _gm: boolean, next: (r: unknown[]) => void) => { next([]); return () => undefined; },
    watchManualOrder: (_code: string, next: (ids: string[]) => void) => { next([]); return () => undefined; },
    saveManualOrder: () => Promise.resolve(),
}));

import { SheetInitiativePanel } from './SheetInitiativePanel';
import { MobileInitiativePanel } from '../mobile/MobileInitiativePanel';

const rat = { id: 'e1', name: 'Giant Rat 2', total: 17, isMonster: true, dex: 0, order: 1, monsterId: 'm-rat' } as InitiativeEntry;
const quick = { id: 'e2', name: 'Quick Rat', total: 12, isMonster: true, dex: 0, order: 2 } as InitiativeEntry;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    ui.language = 'it';
    localStorage.clear();
    localStorage.setItem('pf2e-sheet-init-min', 'false');
    state.session = { gmUid: 'gm', gmless: false, showRolls: true, hiddenPlayers: [], currentTurn: 'e1', round: 1, monsters: [rat, quick] } as unknown as Session;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
});

describe('iniziativa del giocatore: nomi dei mostri', () => {
    it.each([
        ['scheda desktop', () => <SheetInitiativePanel />, '.sheet-initiative-name'],
        ['telefono', () => <MobileInitiativePanel active={stable.active} controls={null} />, '.mobile-initiative-name'],
    ] as const)('%s: in italiano il mostro del bestiario è tradotto, il combattente veloce no', async (_label, view, selector) => {
        await act(async () => { root.render(view()); });
        const rows = Array.from(container.querySelectorAll(selector)).map(node => node.textContent ?? '');
        expect(rows.some(text => text.includes('Ratto Gigante 2'))).toBe(true);
        expect(rows.some(text => text.includes('Quick Rat'))).toBe(true);
        expect(rows.some(text => text.includes('Giant Rat'))).toBe(false);
    });

    it.each([
        ['scheda desktop', () => <SheetInitiativePanel />],
        ['telefono', () => <MobileInitiativePanel active={stable.active} controls={null} />],
    ] as const)('%s: chi legge in inglese vede l\'inglese', async (_label, view) => {
        ui.language = 'en';
        await act(async () => { root.render(view()); });
        expect(container.textContent).toContain('Giant Rat 2');
        expect(container.textContent).not.toContain('Ratto Gigante');
    });
});
