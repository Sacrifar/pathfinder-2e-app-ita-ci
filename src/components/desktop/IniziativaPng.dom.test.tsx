// @vitest-environment happy-dom
/**
 * PNG (isNpc): la riga di un PNG nell'iniziativa ha un colore suo (classe) e la scritta «PNG» (non solo il colore), in tutte le viste:
 * tracciato del GM (SessionPanel, anche quello condiviso di una sessione senza GM), scheda del giocatore e telefono.
 * L'interruttore sulla riga è solo del GM e scrive il valore opposto; la riga di un mostro comune non cambia.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { en as enDict } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import type { Session } from '../../services/gmSession';
import type { InitiativeEntry } from '../../services/gmSessionLogic';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ui = vi.hoisted(() => ({ language: 'it' }));
const state = vi.hoisted(() => ({ session: null as unknown }));
const stable = vi.hoisted(() => ({ auth: { user: { uid: 'p1' } }, active: { code: 'ABCD1234', uid: 'p1', gm: false }, dictionaries: new Map<string, unknown>() }));

vi.mock('../../hooks/useLanguage', () => ({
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

import { SessionPanel } from './SessionPanel';
import { SheetInitiativePanel } from './SheetInitiativePanel';
import { MobileInitiativePanel } from '../mobile/MobileInitiativePanel';

const entry = (id: string, name: string, extra: Partial<InitiativeEntry> = {}): InitiativeEntry =>
    ({ id, name, total: 15, isMonster: true, dex: 1, order: 1, ...extra }) as InitiativeEntry;
const npc = entry('n1', 'Oste', { total: 18, isNpc: true });
const wolf = entry('w1', 'Lupo', { total: 14 });
const hero = { id: 'p1', name: 'Seelah', total: 12, isMonster: false, dex: 2, order: 2 } as InitiativeEntry;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    ui.language = 'it';
    localStorage.clear();
    localStorage.setItem('pf2e-sheet-init-min', 'false');
    state.session = { gmUid: 'gm', gmless: false, showRolls: true, hiddenPlayers: [], currentTurn: 'n1', round: 1, monsters: [npc, wolf] } as unknown as Session;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
});

async function mountPanel(options: { gm?: boolean; onNpc?: (id: string, isNpc: boolean) => void; language?: string } = {}) {
    ui.language = options.language ?? 'it';
    await act(async () => {
        root.render(<SessionPanel entries={[npc, wolf, hero]} currentTurn="n1" gm={options.gm ?? true} onTurn={() => undefined} rolls={[]} secretRollIds={[]}
            onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined}
            onRename={options.gm === false ? undefined : () => undefined} onNpc={options.onNpc} />);
    });
}
const rows = () => Array.from(container.querySelectorAll('.gm-combatant-row'));

describe('PNG nel tracciato (SessionPanel)', () => {
    it('il GM: la riga del PNG ha la classe del colore e il pulsante «PNG» premuto; il mostro comune il pulsante spento; il giocatore nessuno', async () => {
        await mountPanel({ onNpc: () => undefined });
        const [npcRow, wolfRow, heroRow] = rows();
        expect(npcRow.classList.contains('gm-combatant-npc')).toBe(true);
        expect(wolfRow.classList.contains('gm-combatant-npc')).toBe(false);
        expect(heroRow.classList.contains('gm-combatant-npc')).toBe(false);
        const on = npcRow.querySelector('.gm-npc-toggle');
        expect(on?.textContent).toBe('PNG');
        expect(on?.getAttribute('aria-pressed')).toBe('true');
        expect(on?.classList.contains('on')).toBe(true);
        expect(wolfRow.querySelector('.gm-npc-toggle')?.getAttribute('aria-pressed')).toBe('false');
        expect(heroRow.querySelector('.gm-npc-toggle, .gm-npc-tag')).toBeNull();
        // QA n250: «PNG» sostituisce «Mostro» (pillola e testo per il lettore di schermo), come nei pannelli della scheda
        expect(npcRow.querySelector('.gm-combatant-kind')).toBeNull();
        expect(npcRow.querySelector('.gm-combatant-id')?.textContent).not.toContain('Mostro');
        expect(npcRow.querySelector('[title="Mostro"]')).toBeNull();
        expect(wolfRow.querySelector('.gm-combatant-kind')?.classList.contains('monster')).toBe(true);
        expect(wolfRow.querySelector('.gm-combatant-id')?.textContent).toContain('Mostro');
    });

    it('l\'interruttore scrive il valore opposto, per riga', async () => {
        const onNpc = vi.fn();
        await mountPanel({ onNpc });
        const [npcRow, wolfRow] = rows();
        await act(async () => { (wolfRow.querySelector('.gm-npc-toggle') as HTMLButtonElement).click(); });
        expect(onNpc).toHaveBeenLastCalledWith('w1', true);
        await act(async () => { (npcRow.querySelector('.gm-npc-toggle') as HTMLButtonElement).click(); });
        expect(onNpc).toHaveBeenLastCalledWith('n1', false);
    });

    it('senza il gestore (vista di sola lettura) il PNG ha l\'etichetta semplice e il mostro comune niente', async () => {
        await mountPanel({ gm: false });
        const [npcRow, wolfRow] = rows();
        expect(npcRow.classList.contains('gm-combatant-npc')).toBe(true);
        expect(npcRow.querySelector('.gm-npc-tag')?.textContent).toBe('PNG');
        expect(npcRow.querySelector('.gm-combatant-kind')).toBeNull();
        expect(npcRow.querySelector('.gm-combatant-id')?.textContent).not.toContain('Mostro');
        expect(npcRow.querySelector('.gm-npc-toggle')).toBeNull();
        expect(wolfRow.querySelector('.gm-npc-tag, .gm-npc-toggle')).toBeNull();
    });

    it('in inglese l\'etichetta è «NPC»', async () => {
        await mountPanel({ onNpc: () => undefined, language: 'en' });
        expect(rows()[0].querySelector('.gm-npc-toggle')?.textContent).toBe('NPC');
    });

    it('un documento vecchio (nessun campo) disegna la riga di prima: nessuna classe, nessuna etichetta', async () => {
        await act(async () => {
            root.render(<SessionPanel entries={[wolf]} currentTurn="w1" gm={false} onTurn={() => undefined} rolls={[]} secretRollIds={[]}
                onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} />);
        });
        expect(container.querySelector('.gm-combatant-npc, .gm-npc-tag, .gm-npc-toggle')).toBeNull();
        expect(container.querySelector('.gm-combatant-kind')?.classList.contains('monster')).toBe(true);
    });

    it('un giocatore con un flag PNG di troppo non viene disegnato come PNG', async () => {
        await act(async () => {
            root.render(<SessionPanel entries={[{ ...hero, isNpc: true }]} currentTurn="p1" gm={false} onTurn={() => undefined} rolls={[]} secretRollIds={[]}
                onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} />);
        });
        expect(container.querySelector('.gm-combatant-npc, .gm-npc-tag')).toBeNull();
    });
});

describe('PNG nelle viste del giocatore', () => {
    it('scheda desktop: la riga del PNG ha la classe e «PNG» al posto di «Mostro»; il mostro comune resta «Mostro»', async () => {
        await act(async () => { root.render(<SheetInitiativePanel />); });
        const items = Array.from(container.querySelectorAll('.sheet-initiative-row'));
        const npcItem = items.find(row => row.textContent?.includes('Oste'))!;
        const wolfItem = items.find(row => row.textContent?.includes('Lupo'))!;
        expect(npcItem.classList.contains('sheet-initiative-row-npc')).toBe(true);
        expect(npcItem.querySelector('.sheet-initiative-npc-tag')?.textContent).toBe('PNG');
        expect(npcItem.querySelector('.sheet-initiative-monster-tag')).toBeNull();
        expect(wolfItem.classList.contains('sheet-initiative-row-npc')).toBe(false);
        expect(wolfItem.querySelector('.sheet-initiative-npc-tag')).toBeNull();
        expect(wolfItem.querySelector('.sheet-initiative-monster-tag')?.textContent?.trim()).toBe('Mostro');
    });

    it('telefono: la riga del PNG ha la classe e la scritta «PNG»; il mostro comune niente', async () => {
        await act(async () => { root.render(<MobileInitiativePanel active={stable.active} controls={null} />); });
        const items = Array.from(container.querySelectorAll('.mobile-initiative-row'));
        const npcItem = items.find(row => row.textContent?.includes('Oste'))!;
        const wolfItem = items.find(row => row.textContent?.includes('Lupo'))!;
        expect(npcItem.classList.contains('npc')).toBe(true);
        expect(npcItem.querySelector('.mobile-initiative-npc-tag')?.textContent).toContain('PNG');
        expect(wolfItem.classList.contains('npc')).toBe(false);
        expect(wolfItem.querySelector('.mobile-initiative-npc-tag')).toBeNull();
    });
});
