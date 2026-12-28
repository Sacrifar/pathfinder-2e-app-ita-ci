import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { SessionPanel } from './SessionPanel';
import type { InitiativeEntry } from '../../services/gmSession';
import type { ConditionOp, PlayerConditions } from '../../services/gmCombatantConditions';

/* B475/B476. Il collegamento del fine turno nel tracker del GM: «Turno successivo» chiede il calo di Spaventato allo scrittore giusto (mostro o
 * giocatore) e apre il promemoria dei danni persistenti; «Turno precedente» chiede di restituire il punto solo quando serve. I componenti figli sono
 * finti: qui conta solo cosa il pannello chiede di scrivere. */
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key, language: 'en' }) }));
vi.mock('../common/Icon', () => ({ Icon: () => null }));
vi.mock('./InitiativeMoveButtons', () => ({ InitiativeMoveButtons: () => null }));
vi.mock('./StealthDetectionInfo', () => ({ StealthDetectionInfo: () => null }));
vi.mock('./CombatantStatsEditor', () => ({ CombatantStatsEditor: () => null }));
vi.mock('./CombatantHealthBadge', () => ({ CombatantHealthBadge: () => null }));
vi.mock('./CombatantConditions', () => ({ CombatantConditions: () => null }));
// What the panel passes to the reminder (the combatant, the items, the callbacks it wires up), read from the last render of the stub
const shown = vi.hoisted(() => ({ props: undefined as Record<string, unknown> | undefined }));
vi.mock('./PersistentDamageReminder', async () => {
    const { createElement: h } = await import('react');
    return { PersistentDamageReminder: (props: Record<string, unknown>) => { shown.props = props; return h('section', { 'data-reminder': true }); } };
});

let root: FakeRoot | undefined;
beforeEach(() => { shown.props = undefined; vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined }); });
afterEach(() => {
    root?.unmount();
    root = undefined;
    vi.unstubAllGlobals();
});

const entry = (id: string, isMonster: boolean, extra: Partial<InitiativeEntry> = {}): InitiativeEntry => ({ id, name: id === 'g' ? 'Goblin' : 'Pippo', total: isMonster ? 20 : 10, isMonster, dex: 2, order: isMonster ? 0 : 1, ...extra });

interface Setup {
    entries: InitiativeEntry[];
    currentTurn: string;
    round?: number;
    playerConditions?: PlayerConditions;
    gm?: boolean;
    withHp?: boolean;
    initiativeClearedAt?: number;
}
function mount(setup: Setup) {
    const spies = {
        onTurn: vi.fn(),
        onConditions: vi.fn<(id: string, op: ConditionOp) => void>(),
        onPlayerConditions: vi.fn<(uid: string, op: ConditionOp) => void>(),
        onStats: vi.fn(),
    };
    root = mountFake();
    const render = (next: Partial<Setup> = {}) => {
        const s = { ...setup, ...next };
        root!.render(createElement(SessionPanel, {
            entries: s.entries, currentTurn: s.currentTurn, round: s.round ?? 1, gm: s.gm ?? true,
            onTurn: spies.onTurn, rolls: [], secretRollIds: [], onMonsterRoll: vi.fn(), manualOrder: false, onMove: vi.fn(), onResetOrder: vi.fn(),
            onConditions: spies.onConditions, onPlayerConditions: spies.onPlayerConditions, playerConditions: s.playerConditions,
            ...(s.withHp ? { onStats: spies.onStats } : {}),
            initiativeClearedAt: s.initiativeClearedAt,
        }));
    };
    render();
    return { ...spies, render };
}
const classOf = (node: FakeNode) => String(root!.props(node).className ?? '');
const button = (cls: string) => root!.find('button').find(b => classOf(b).split(' ').includes(cls))!;
const click = (cls: string) => act(() => { (root!.props(button(cls)).onClick as () => void)(); });
/** The props of the reminder while it is on screen, `undefined` when it is not */
const reminder = () => (root!.find('section').some(s => root!.props(s)['data-reminder']) ? shown.props : undefined);
const T = (round: number, id: string) => `${round}:${id}`;

const goblin2 = entry('g', true, { conditions: [{ id: 'frightened', value: 2 }] });
const pippo = entry('p', false);

describe('SessionPanel: Turno successivo (B475)', () => {
    it('mostro: chiede il calo di Spaventato allo scrittore dei mostri, col turno «round:id»', () => {
        const m = mount({ entries: [goblin2, pippo], currentTurn: 'g', round: 3 });
        click('gm-next-turn-btn');
        expect(m.onConditions).toHaveBeenCalledTimes(1);
        expect(m.onConditions).toHaveBeenCalledWith('g', { type: 'turnEnd', id: 'frightened', turn: T(3, 'g') });
        expect(m.onPlayerConditions).not.toHaveBeenCalled();
        expect(m.onTurn).toHaveBeenCalledWith('p', 3);
    });

    it('giocatore: usa lo scrittore dei giocatori (condizioni in playerConditions)', () => {
        const m = mount({ entries: [goblin2, pippo], currentTurn: 'p', round: 1, playerConditions: { p: [{ id: 'frightened', value: 1 }] } });
        click('gm-next-turn-btn');
        expect(m.onPlayerConditions).toHaveBeenCalledWith('p', { type: 'turnEnd', id: 'frightened', turn: T(1, 'p') });
        expect(m.onConditions).not.toHaveBeenCalled();
        // l'ultimo del round: si passa al round dopo
        expect(m.onTurn).toHaveBeenCalledWith('g', 2);
    });

    it('niente Spaventato, o turno già marcato → nessuna scrittura', () => {
        const none = mount({ entries: [entry('g', true, { conditions: [{ id: 'sickened', value: 2 }] }), pippo], currentTurn: 'g' });
        click('gm-next-turn-btn');
        expect(none.onConditions).not.toHaveBeenCalled();
        root!.unmount();
        const marked = mount({ entries: [entry('g', true, { conditions: [{ id: 'frightened', value: 1, droppedAt: T(1, 'g') }] }), pippo], currentTurn: 'g' });
        click('gm-next-turn-btn');
        expect(marked.onConditions).not.toHaveBeenCalled();
    });

    it('un giocatore del tavolo (non GM) non scrive nulla', () => {
        const m = mount({ entries: [goblin2, pippo], currentTurn: 'g', gm: false });
        // senza GM non ci sono i pulsanti di turno: nulla da cliccare e nessuna scrittura
        expect(root!.find('button').some(b => classOf(b).includes('gm-next-turn-btn'))).toBe(false);
        expect(m.onConditions).not.toHaveBeenCalled();
    });
});

describe('SessionPanel: promemoria dei danni persistenti (B476)', () => {
    const burning = entry('g', true, { conditions: [{ id: 'persistent-damage', formula: '1d6', damageType: 'fire' }] });

    it('a fine turno con danni persistenti si apre il promemoria di quel combattente; senza, no', () => {
        const m = mount({ entries: [burning, pippo], currentTurn: 'g' });
        expect(reminder()).toBeUndefined();
        click('gm-next-turn-btn');
        const rem = reminder()!;
        expect(rem).toBeDefined();
        expect(rem.name).toBe('Goblin');
        expect(rem.items).toEqual([{ key: 'persistent-damage:fire', formula: '1d6', damageType: 'fire' }]);
        expect(m.onTurn).toHaveBeenCalledWith('p', 1);
        // il turno del giocatore, senza danni persistenti: il promemoria si chiude
        m.render({ currentTurn: 'p' });
        click('gm-next-turn-btn');
        expect(reminder()).toBeUndefined();
    });

    it('«Turno precedente» chiude il promemoria', () => {
        const m = mount({ entries: [burning, pippo], currentTurn: 'g' });
        click('gm-next-turn-btn');
        expect(reminder()).toBeDefined();
        m.render({ currentTurn: 'p' });
        click('gm-prev-turn-btn');
        expect(reminder()).toBeUndefined();
    });

    it('mostro: «Applica ai PF» scrive il danno sui PF e «Rimuovi» toglie solo quel tipo; giocatore: nessun «Applica»', () => {
        const m = mount({ entries: [burning, pippo], currentTurn: 'g', withHp: true });
        click('gm-next-turn-btn');
        const props = reminder()!;
        (props.onApplyDamage as (n: number) => void)(5);
        expect(m.onStats).toHaveBeenCalledWith('g', { kind: 'hp', expression: { kind: 'damage', amount: 5 } });
        (props.onEnd as (item: unknown) => void)({ key: 'persistent-damage:fire', formula: '1d6', damageType: 'fire' });
        expect(m.onConditions).toHaveBeenCalledWith('g', { type: 'remove', id: 'persistent-damage', damageType: 'fire' });

        root!.unmount();
        const player = mount({ entries: [goblin2, pippo], currentTurn: 'p', withHp: true, playerConditions: { p: [{ id: 'persistent-damage', formula: '1d4', damageType: 'bleed' }] } });
        click('gm-next-turn-btn');
        const playerProps = reminder()!;
        expect(playerProps.name).toBe('Pippo');
        expect(playerProps.onApplyDamage).toBeUndefined();
        (playerProps.onEnd as (item: unknown) => void)({ key: 'persistent-damage:bleed', formula: '1d4', damageType: 'bleed' });
        expect(player.onPlayerConditions).toHaveBeenCalledWith('p', { type: 'remove', id: 'persistent-damage', damageType: 'bleed' });
        expect(player.onConditions).not.toHaveBeenCalled();
    });
});

describe('SessionPanel: Turno precedente (B475)', () => {
    it('col marcatore di quel turno nel dato (anche dopo una ricarica) chiede di rida il punto', () => {
        const marked = entry('g', true, { conditions: [{ id: 'frightened', value: 1, droppedAt: T(1, 'g') }] });
        const m = mount({ entries: [marked, pippo], currentTurn: 'p', round: 1 });
        click('gm-prev-turn-btn');
        expect(m.onConditions).toHaveBeenCalledWith('g', { type: 'turnEndUndo', id: 'frightened', turn: T(1, 'g') });
        expect(m.onTurn).toHaveBeenCalledWith('g', 1);
    });

    it('senza marcatore e senza storia di questa sessione → nessuna scrittura (Indietro non toglie né rida nulla)', () => {
        const m = mount({ entries: [goblin2, pippo], currentTurn: 'p', round: 1 });
        click('gm-prev-turn-btn');
        expect(m.onConditions).not.toHaveBeenCalled();
        expect(m.onTurn).toHaveBeenCalledWith('g', 1);
        // marcatore di un altro turno: nemmeno
        root!.unmount();
        const other = mount({ entries: [entry('g', true, { conditions: [{ id: 'frightened', value: 1, droppedAt: T(2, 'g') }] }), pippo], currentTurn: 'p', round: 1 });
        click('gm-prev-turn-btn');
        expect(other.onConditions).not.toHaveBeenCalled();
    });

    it('Avanti e subito Indietro con le props ancora vecchie: l\'annullo parte lo stesso (Spaventato 1 → rimosso torna a 1)', () => {
        const one = entry('g', true, { conditions: [{ id: 'frightened', value: 1 }] });
        const m = mount({ entries: [one, pippo], currentTurn: 'g', round: 1 });
        click('gm-next-turn-btn');
        m.render({ currentTurn: 'p' }); // il turno è passato, ma lo snapshot del dato non è ancora arrivato
        click('gm-prev-turn-btn');
        expect(m.onConditions.mock.calls.map(c => c[1])).toEqual([
            { type: 'turnEnd', id: 'frightened', turn: T(1, 'g') },
            { type: 'turnEndUndo', id: 'frightened', turn: T(1, 'g'), restoreRemoved: true },
        ]);
        // la storia è consumata: un secondo Indietro (altro giro) non scrive più
        m.onConditions.mockClear();
        m.render({ currentTurn: 'p' });
        click('gm-prev-turn-btn');
        expect(m.onConditions).not.toHaveBeenCalled();
    });

    it('il GM toglie il combattente di turno (turno vuoto, stesso scontro): la storia resta e Indietro rida il punto', () => {
        const one = entry('g', true, { conditions: [{ id: 'frightened', value: 1 }] });
        const gone = entry('g', true, { conditions: [] });
        const third = entry('q', false, { total: 5, order: 2 });
        const m = mount({ entries: [one, pippo, third], currentTurn: 'g', round: 1, initiativeClearedAt: 100 });
        click('gm-next-turn-btn');
        // il GM toglie Pippo, che è di turno: nessun turno corrente, ma «Azzera iniziativa» non c'è stato
        m.render({ entries: [gone, third], currentTurn: '' });
        m.render({ entries: [gone, third], currentTurn: 'q' });
        m.onConditions.mockClear();
        click('gm-prev-turn-btn');
        expect(m.onConditions).toHaveBeenCalledWith('g', { type: 'turnEndUndo', id: 'frightened', turn: T(1, 'g'), restoreRemoved: true });
    });

    it('Azzera iniziativa (nessun turno corrente) svuota la storia: nel nuovo scontro Indietro non rida un Spaventato mai avuto (scenario B)', () => {
        // primo scontro: il turno di Pippo (giocatore, uid stabile) finisce nel round 1 con Spaventato 1 → rimosso: resta solo la storia di sessione
        const one = entry('p', false, { total: 20 });
        const other = entry('q', false, { total: 10, order: 2 });
        const m = mount({ entries: [one, other], currentTurn: 'p', round: 1, playerConditions: { p: [{ id: 'frightened', value: 1 }] } });
        click('gm-next-turn-btn');
        expect(m.onPlayerConditions).toHaveBeenCalledWith('p', { type: 'turnEnd', id: 'frightened', turn: T(1, 'p') });
        // «Azzera iniziativa»: il tavolo non ha più un turno corrente e segna quando (`initiativeClearedAt`), poi un nuovo scontro dal round 1
        m.render({ currentTurn: '', round: 1, playerConditions: undefined, initiativeClearedAt: 200 });
        m.render({ currentTurn: 'q', round: 1, playerConditions: undefined, initiativeClearedAt: 200 });
        m.onPlayerConditions.mockClear();
        click('gm-prev-turn-btn');
        expect(m.onPlayerConditions).not.toHaveBeenCalled();
        expect(m.onTurn).toHaveBeenLastCalledWith('p', 1);
    });
});
