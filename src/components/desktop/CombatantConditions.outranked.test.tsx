import { act, createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { en } from '../../i18n/en';
import { CombatantConditions } from './CombatantConditions';
import type { ConditionOp } from '../../services/gmCombatantConditions';

/* B476. Player Core p. 445: of the same type only the highest persistent damage applies. In the small form of the GM tracker a lower or equal one
 * is not written: the list stays as it is and the form says which damage stays («gm.persistent.outranked»). The ConditionBrowser (lazy) is a stub
 * that hands «Persistent Damage» over to the form; the portal renders in place (there is no document.body here). */
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => (en as Record<string, string>)[key] ?? key, language: 'en' }) }));
// Le icone dei tipi di danno (DamageFormula) valgono la loro parola (aria-label): il mock la rende come testo, le altre icone no
vi.mock('../common/Icon', () => ({ Icon: ({ label }: { label?: string }) => label ?? null }));
vi.mock('react-dom', async importOriginal => ({ ...(await importOriginal<typeof import('react-dom')>()), createPortal: (children: unknown) => children }));
vi.mock('./ConditionBrowser', () => ({
    ConditionBrowser: (props: { onAdd: (condition: { id: string }) => void }) => createElement('button', { 'data-stub-persistent': true, onClick: () => props.onAdd({ id: 'persistent-damage' }) }),
}));

let root: FakeRoot | undefined;
beforeEach(() => {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined, removeItem: () => undefined });
    // The component reads `document.body` as the portal target (the mocked portal ignores it)
    vi.stubGlobal('document', { body: {} });
    // The form input has `autoFocus` and the fake DOM nodes (plain objects) have no `focus`: removed again in afterEach
    Object.defineProperty(Object.prototype, 'focus', { value: () => undefined, configurable: true, enumerable: false, writable: true });
});
afterEach(() => {
    root?.unmount(); root = undefined; vi.unstubAllGlobals();
    delete (Object.prototype as { focus?: unknown }).focus;
});

const classOf = (node: FakeNode) => String(root!.props(node).className ?? '');
const byClass = (tag: string, cls: string) => root!.find(tag).find(n => classOf(n).split(' ').includes(cls))!;
const settle = () => act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); });
// Il tipo di danno è un'icona dentro uno span (DamageFormula): il testo si legge in profondità e si confronta senza spazi (il DOM finto separa i nodi)
const deepText = (n: FakeNode): string => (n.nodeType === 3 ? (n.nodeValue ?? n.textContent) : n.childNodes.length === 0 ? n.textContent : n.childNodes.map(deepText).join(''));
const squash = (s: string) => s.replace(/\s+/g, '');
const statusText = () => root!.find('small').filter(n => root!.props(n).role === 'status').map(n => squash(deepText(n))).join('|');

/** Opens the persistent damage form of a combatant that already has `2d6 fire`. */
async function openForm() {
    const onChange = vi.fn<(op: ConditionOp) => void>();
    root = mountFake();
    act(() => { root!.render(createElement(CombatantConditions, { name: 'Goblin', conditions: [{ id: 'persistent-damage', formula: '2d6', damageType: 'fire' }], onChange })); });
    act(() => { (root!.props(byClass('button', 'gm-condition-add')).onClick as () => void)(); });
    await settle();
    const stub = root.find('button').find(b => root!.props(b)['data-stub-persistent'])!;
    act(() => { (root!.props(stub).onClick as () => void)(); });
    return onChange;
}
const typeFormula = (value: string) => act(() => { (root!.props(root!.find('input')[0]).onChange as (e: unknown) => void)({ target: { value } }); });
const submit = () => act(() => { (root!.props(root!.find('form')[0]).onSubmit as (e: unknown) => void)({ preventDefault: () => undefined }); });

describe('CombatantConditions: danno persistente più basso (B476)', () => {
    it('1d4 fuoco con 2d6 fuoco già presente: nessuna scrittura, la lista non cambia e l\'avviso dice quale danno resta', async () => {
        const onChange = await openForm();
        expect(squash(root!.text())).toContain('PersistentDamage2d6fire');
        expect(root!.find('form')).toHaveLength(1);
        typeFormula('1d4');
        submit();
        expect(onChange).not.toHaveBeenCalled();
        expect(statusText()).toBe(squash('2d6 fire stays: the highest persistent damage of the same type applies.'));
        // la lista dei chip è quella di prima e il modulo resta aperto
        expect(squash(root!.text())).toContain('PersistentDamage2d6fire');
        expect(root!.find('form')).toHaveLength(1);
    });

    it('un danno più alto dello stesso tipo entra (nessun avviso); cambiare la formula toglie l\'avviso precedente', async () => {
        const onChange = await openForm();
        typeFormula('1d4');
        submit();
        expect(statusText()).not.toBe('');
        typeFormula('3d6');
        expect(statusText()).toBe('');
        submit();
        expect(onChange).toHaveBeenCalledTimes(1);
        expect(onChange).toHaveBeenCalledWith({ type: 'add', id: 'persistent-damage', formula: '3d6', damageType: 'fire' });
        expect(root!.find('form')).toHaveLength(0);
    });
});
