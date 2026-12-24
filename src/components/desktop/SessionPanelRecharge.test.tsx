import type React from 'react';
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import type { InitiativeEntry } from '../../services/gmSessionLogic';

/* F6 L17-6b. Chip delle ricariche nella riga del mostro («Breath 2», «Breath ✓»), clic = apre lo statblock, e avviso «ora disponibile»
 * quando il contatore del mostro di turno scende da 1 a pronto (il tick del cambio di turno). */
vi.mock('../../utils/initiativeSkill', () => ({ getInitiativeSkillName: (id: string) => id }));
vi.mock('../../utils/rollLabel', () => ({ localizedRollLabel: (roll: { label: string }) => roll.label }));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({
        language: 'en',
        t: (key: string) => ({ 'gm.recharge.available': '{name} now available', 'gm.recharge.waiting.one': 'Recharging: {count} round', 'gm.recharge.waiting.other': 'Recharging: {count} rounds', 'gm.recharge.ready': 'Ready', 'gm.recharge.chipOpen': 'Open {name}' } as Record<string, string>)[key] ?? key,
    }),
}));
vi.mock('../../styles/gm-session.css', () => ({}));

// Import statico dopo i vi.mock: il setup (src/testSetup.ts) rivaluta da solo i moduli UI prima di un file con mock.
import { SessionPanel as SessionPanelImport } from './SessionPanel';

type Panel = React.FC<Record<string, unknown>>;
const SessionPanel = SessionPanelImport as unknown as Panel;
let root: FakeRoot | null = null;
afterEach(() => { root?.unmount(); root = null; });

const dragon = (cooldowns?: InitiativeEntry['cooldowns']): InitiativeEntry => ({ id: 'd1', name: 'Dragon', total: 20, isMonster: true, dex: 2, order: 0, ...(cooldowns ? { cooldowns } : {}) });
const goblin = (): InitiativeEntry => ({ id: 'g1', name: 'Goblin', total: 10, isMonster: true, dex: 2, order: 1 });
const element = (entries: InitiativeEntry[], currentTurn: string, round: number, extra: Record<string, unknown> = {}) => (
    <SessionPanel entries={entries} currentTurn={currentTurn} round={round} gm onTurn={() => undefined} rolls={[]} secretRollIds={[]}
        onMonsterRoll={() => undefined} manualOrder={false} onMove={() => undefined} onResetOrder={() => undefined} {...extra} />
);
const mount = (entries: InitiativeEntry[], currentTurn: string, round: number, extra: Record<string, unknown> = {}) => {
    const r = mountFake();
    root = r;
    r.render(element(entries, currentTurn, round, extra));
    return r;
};
const classes = (r: FakeRoot, node: FakeNode) => String(r.props(node).className ?? '').split(' ');
const textOf = (node: FakeNode): string => (node.childNodes.length === 0 ? node.textContent : node.childNodes.map(textOf).join(''));
const chips = (r: FakeRoot) => r.find('button').filter(n => classes(r, n).includes('gm-recharge-chip'));

describe('chip delle ricariche nel tracker', () => {
    it('«Breath 2» e «Breath ✓»; clic = apre lo statblock di quella riga; il goblin senza contatori non ha chip', () => {
        const open = vi.fn();
        const r = mount([dragon({ Breath: { left: 2 }, Roar: { left: 0, ready: true }, Spit: { left: 0, used: 2 } }), goblin()], 'g1', 1, { onOpenStatBlock: open });
        expect(chips(r).map(textOf)).toEqual(['Breath 2', 'Roar ✓']);
        act(() => { (r.props(chips(r)[0]).onClick as () => void)(); });
        expect(open).toHaveBeenCalledTimes(1);
        expect(open.mock.calls[0][0]).toMatchObject({ id: 'd1' });
    });
    it('senza il collegamento allo statblock (nessuna sessione col GM) i chip non compaiono', () => {
        const r = mount([dragon({ Breath: { left: 2 } })], 'd1', 1);
        expect(chips(r)).toHaveLength(0);
    });
});

describe('avviso «ora disponibile» all\'inizio del turno', () => {
    it('compare quando il mostro di turno passa da 1 a pronta; sparisce al turno dopo; non compare se era gia\' pronta', () => {
        const r = mount([dragon({ Breath: { left: 1, tickedRound: 2 } }), goblin()], 'd1', 3, { onOpenStatBlock: () => undefined });
        expect(r.text()).not.toContain('now available');
        r.render(element([dragon({ Breath: { left: 0, ready: true, tickedRound: 3 } }), goblin()], 'd1', 3, { onOpenStatBlock: () => undefined }));
        expect(r.text()).toContain('Breath now available');
        r.render(element([dragon({ Breath: { left: 0, ready: true, tickedRound: 3 } }), goblin()], 'g1', 3, { onOpenStatBlock: () => undefined }));
        expect(r.text()).not.toContain('now available');
        // gia' pronta: un nuovo rendering con gli stessi contatori non rimostra l'avviso nel turno successivo
        r.render(element([dragon({ Breath: { left: 0, ready: true, tickedRound: 3 } }), goblin()], 'd1', 4, { onOpenStatBlock: () => undefined }));
        expect(r.text()).not.toContain('now available');
    });
    it('«−» fino a 0 o «Ricarica ora» sul mostro di turno (tickedRound invariato) non fanno comparire l\'avviso', () => {
        const r = mount([dragon({ Breath: { left: 1, tickedRound: 2 } }), goblin()], 'd1', 3);
        r.render(element([dragon({ Breath: { left: 0, ready: true, tickedRound: 2 } }), goblin()], 'd1', 3));
        expect(r.text()).not.toContain('now available');
    });
    it('un mostro che non e\' di turno non fa comparire l\'avviso', () => {
        const r = mount([dragon({ Breath: { left: 1 } }), goblin()], 'g1', 3);
        r.render(element([dragon({ Breath: { left: 0, ready: true } }), goblin()], 'g1', 3));
        expect(r.text()).not.toContain('now available');
    });
});
