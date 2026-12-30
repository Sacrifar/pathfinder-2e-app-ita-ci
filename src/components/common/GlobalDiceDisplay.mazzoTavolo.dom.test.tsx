// @vitest-environment happy-dom
/**
 * Mazzo del tavolo nella finestra dei dadi e nel pannello delle regole varianti: con una sessione la carta esce dal mazzo unico del
 * tavolo (le carte della scheda non si toccano); se il tavolo non risponde si pesca dal mazzo della scheda e lo si dice.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { loadContentTranslations } from '../../data/i18n';
import type { WeaponRollData } from '../../types/dice';
import { createEmptyCharacter, type Character, type CriticalDeckState } from '../../types/character';
import { clearArmedModifiers } from '../../utils/optionalRollStore';
import { setCriticalDeckHost } from '../../utils/criticalDeckHost';
import { TABLE_CLOSED, loadCriticalDeckIt } from '../../utils/criticalDeck';
import { setTableDeckDepsForTests, type TableDeckService } from '../../utils/criticalDeckTable';
import { VariantRulesPanel } from '../desktop/VariantRulesPanel';
import { GlobalDiceDisplay } from './GlobalDiceDisplay';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Api = ReturnType<typeof useDiceRoller>;
let api: Api;
let container: HTMLDivElement;
let root: Root;
let deck: CriticalDeckState | undefined;
let unregister: (() => void) | undefined;
let random: ReturnType<typeof vi.spyOn>;
const Probe = () => { api = useDiceRoller(); return null; };

const weapon: WeaponRollData = { weaponId: 'rapier', scopeKey: 'k', weaponName: 'Rapier', damage: '1d6+4', damageType: 'piercing', attackBonus: 10, isTwoHanded: false, isAgile: false, isRanged: false };

const pause = (ms = 150) => act(async () => { await new Promise(resolve => setTimeout(resolve, ms)); });
const mount = async (children?: React.ReactNode, language: 'en' | 'it' = 'it') => {
    localStorage.setItem('pf2e-language', language);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Probe /><GlobalDiceDisplay />{children}</DiceRollerProvider></LanguageProvider>); });
};
const openWindow = async () => {
    await act(async () => { api.openDiceBoxWithWeapon(weapon); });
    await pause();
};
const enableRule = () => { unregister = setCriticalDeckHost({ characterId: 'pg', read: () => deck, write: next => { deck = next; } }); };

const q = (selector: string) => container.querySelector(selector) as HTMLButtonElement | null;
const card = () => container.querySelector('.critical-deck-card') as HTMLElement | null;
const click = async (element: Element | null) => { expect(element).toBeTruthy(); await act(async () => { (element as HTMLButtonElement).click(); }); await pause(20); };

const service = (over: Partial<TableDeckService> = {}): TableDeckService => ({
    drawTableCard: vi.fn(async () => ({ number: 19, reshuffled: false, deck: { hit: [3, 4, 19], fumble: [] } })),
    watchTableDeck: vi.fn((_code, next) => { next({ deck: { hit: [3, 4], fumble: [9] }, closed: false }); return () => undefined; }),
    shuffleTableDeck: vi.fn(async () => undefined),
    ...over,
});
const atTable = (table: TableDeckService, over: Parameters<typeof setTableDeckDepsForTests>[0] = {}) =>
    setTableDeckDepsForTests({ hasSession: () => true, session: async () => ({ code: 'ABCD1234' }), service: async () => table, online: () => true, ...over });

beforeAll(async () => { await loadContentTranslations(); await loadCriticalDeckIt(); await import('./CriticalDeckSection'); });
beforeEach(() => { deck = undefined; random = vi.spyOn(Math, 'random').mockReturnValue(0); clearArmedModifiers(); });
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
    unregister?.();
    unregister = undefined;
    setTableDeckDepsForTests();
    clearArmedModifiers();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('finestra dei dadi con una sessione', () => {
    it('la carta esce dal mazzo del tavolo: le carte della scheda restano com\'erano', async () => {
        deck = { hit: [1], fumble: [2] };
        const table = service();
        atTable(table);
        enableRule();
        await mount();
        await openWindow();
        await click(q('button.critical-deck-manual-hit'));
        expect(table.drawTableCard).toHaveBeenCalledWith('ABCD1234', 'hit');
        expect(card()!.textContent).toContain('carta n. 19');
        expect(card()!.textContent).toContain('Mazzo del tavolo');
        expect(card()!.textContent).toContain('Carte rimaste nel mazzo: 50');
        expect(deck).toEqual({ hit: [1], fumble: [2], last: { kind: 'hit', number: 19, column: 'piercing', table: true } });
    });

    it('«ultima carta» riapre la carta del tavolo senza contare le carte della scheda', async () => {
        deck = { last: { kind: 'hit', number: 19, column: 'piercing', table: true } };
        atTable(service());
        enableRule();
        await mount();
        await openWindow();
        await click(q('button.critical-deck-last'));
        expect(card()!.textContent).toContain('Mazzo del tavolo');
        expect(card()!.textContent).not.toContain('Carte rimaste');
    });

    it('tavolo irraggiungibile: la carta esce dal mazzo della scheda e lo dice', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        atTable(service({ drawTableCard: async () => { throw new Error('timeout'); } }));
        enableRule();
        await mount();
        await openWindow();
        await click(q('button.critical-deck-manual-hit'));
        expect(card()!.textContent).toContain('carta n. 1');
        expect(card()!.textContent).toContain('non risponde');
        expect(card()!.textContent).not.toContain('Mazzo del tavolo ·');
        expect(deck!.hit).toEqual([1]);
        expect(deck!.last!.table).toBeUndefined();
    });

    it('tavolo chiuso: mazzo della scheda, con il suo avviso', async () => {
        atTable(service({ drawTableCard: async () => { throw new Error(TABLE_CLOSED); } }));
        enableRule();
        await mount();
        await openWindow();
        await click(q('button.critical-deck-manual-fumble'));
        expect(card()!.textContent).toContain('Il tavolo è chiuso');
        expect(deck!.fumble).toEqual([1]);
    });

    it('sessione salvata di un altro account: mazzo della scheda senza avvisi', async () => {
        atTable(service(), { session: async () => null });
        enableRule();
        await mount();
        await openWindow();
        await click(q('button.critical-deck-manual-hit'));
        expect(deck!.hit).toEqual([1]);
        expect(card()!.textContent).not.toContain('tavolo');
    });

    it('mentre si aspetta il tavolo i tasti sono fermi: due tocchi pescano una carta sola', async () => {
        let release: (() => void) | undefined;
        const draw = vi.fn(() => new Promise<{ number: number; reshuffled: boolean; deck: CriticalDeckState }>(resolve => {
            release = () => resolve({ number: 19, reshuffled: false, deck: { hit: [19] } });
        }));
        atTable(service({ drawTableCard: draw }));
        enableRule();
        await mount();
        await openWindow();
        await click(q('button.critical-deck-manual-hit'));
        expect(q('button.critical-deck-manual-hit')!.disabled).toBe(true);
        expect(q('button.critical-deck-manual-fumble')!.disabled).toBe(true);
        await click(q('button.critical-deck-manual-hit'));
        expect(draw).toHaveBeenCalledTimes(1);
        await act(async () => { release!(); });
        await pause(20);
        expect(card()!.textContent).toContain('carta n. 19');
        expect(q('button.critical-deck-manual-hit')!.disabled).toBe(false);
    });

    it('anche il tasto sul 20 naturale pesca dal tavolo', async () => {
        const table = service();
        atTable(table);
        enableRule();
        await mount(undefined, 'en');
        await openWindow();
        random.mockReturnValue(0.95);
        await click(container.querySelector('.weapon-actions-grid button.attack-btn'));
        random.mockReturnValue(0);
        await pause();
        await click(q('button.critical-deck-suggest'));
        expect(table.drawTableCard).toHaveBeenCalledWith('ABCD1234', 'hit');
        expect(card()!.textContent).toContain('Table deck');
    });
});

describe('pannello delle regole varianti con una sessione', () => {
    const sheet = (): Character => {
        const character = createEmptyCharacter();
        character.variantRules = { ...character.variantRules, criticalDeck: true };
        character.criticalDeck = { hit: [1, 2, 3, 4, 5], fumble: [] };
        return character;
    };
    const status = () => container.querySelector('.critical-deck-option-status') as HTMLElement;
    const shuffle = () => q('button.critical-deck-shuffle')!;
    const panel = async (character: Character, onUpdate: (next: Character) => void = () => undefined) => {
        await mount(<VariantRulesPanel character={character} onCharacterUpdate={onUpdate} onClose={() => undefined} />);
        await pause(20);
    };

    it('mostra le carte del tavolo e il rimescola vale per tutti, senza toccare la scheda', async () => {
        const table = service();
        atTable(table);
        const updates: Character[] = [];
        await panel(sheet(), next => updates.push(next));
        expect(status().textContent).toContain('Mazzo del tavolo');
        expect(status().textContent).toContain('51/53');
        expect(status().textContent).toContain('52/53');
        expect(shuffle().textContent).toBe('Rimescola per tutto il tavolo');
        await click(shuffle());
        expect(table.shuffleTableDeck).toHaveBeenCalledWith('ABCD1234');
        expect(updates).toEqual([]);
    });

    it('se il rimescolo del tavolo non riesce, lo dice', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => undefined);
        atTable(service({ shuffleTableDeck: async () => { throw new Error('timeout'); } }));
        await panel(sheet());
        await click(shuffle());
        expect(status().querySelector('[role="alert"]')!.textContent).toContain('Rimescolo non riuscito');
    });

    it('tavolo irraggiungibile: mazzo della scheda, con il suo avviso e il suo rimescola', async () => {
        atTable(service({ watchTableDeck: (_code, _next, error) => { error(new Error('permission-denied')); return () => undefined; } }));
        const updates: Character[] = [];
        await panel(sheet(), next => updates.push(next));
        expect(status().textContent).toContain('non risponde');
        expect(status().textContent).toContain('48/53');
        await click(shuffle());
        expect(updates[0].criticalDeck).toEqual({ hit: [], fumble: [] });
    });
});
