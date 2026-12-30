import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { getReceivedEffects } from '../../data/effectLibrary';
import { GMEffectApplyPopover } from './GMEffectApplyPopover';

/* L-E5b-2. «Applica effetto…»: ricerca tra gli effetti subiti, bersaglio giocatore (regalo con id/grado/scelte) o creatura (riga nel commento). */
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key, language: 'en' }) }));
vi.mock('../../styles/gm-session.css', () => ({}));

let root: FakeRoot;
beforeEach(() => {
    Object.defineProperty(Object.prototype, 'focus', { configurable: true, enumerable: false, writable: true, value() { /* il DOM finto non ha focus() */ } });
});
afterEach(async () => {
    await act(async () => { await Promise.resolve(); });
    root?.unmount();
    delete (Object.prototype as { focus?: unknown }).focus;
});

const classOf = (node: FakeNode) => String(root.props(node).className ?? '').split(' ');
const byClass = (tag: string, cls: string) => root.find(tag).filter(node => classOf(node).includes(cls));
const clickAsync = (node: FakeNode) => act(async () => { await (root.props(node).onClick as () => Promise<void>)(); });
const change = (node: FakeNode, value: string) => act(() => { (root.props(node).onChange as (ev: unknown) => void)({ target: { value } }); });

const plain = getReceivedEffects().find(def => !def.rankable && def.choices.length === 0)!;

function mount(extra: Partial<React.ComponentProps<typeof GMEffectApplyPopover>> = {}) {
    const handlers = { onPlayerEffect: vi.fn(async () => undefined), onMonsterNote: vi.fn(async () => undefined) };
    root = mountFake();
    root.render(
        <GMEffectApplyPopover
            rows={[{ id: 'm1', name: 'Goblin', total: 14 }]}
            players={[{ uid: 'u1', characterName: 'Aria' }]}
            {...handlers}
            {...extra}
        />,
    );
    return handlers;
}
/** React puts a single text child in `textContent`; otherwise the text lives in the descendants */
const textOf = (node: FakeNode): string => (node.childNodes.length > 0 ? node.childNodes.map(textOf).join('') : node.textContent);
const rowButton = (name: string) => byClass('button', 'gm-effect-apply-row').find(node => textOf(node) === name)!;
/** The list shows the first 40 effects only: search by name first, as the GM does */
const pick = async (name: string) => { change(root.find('input')[0], name); await clickAsync(rowButton(name)); };

describe('GMEffectApplyPopover', () => {
    it('chiuso mostra solo il pulsante; aperto elenca gli effetti subiti e filtra con la ricerca', async () => {
        mount();
        expect(byClass('div', 'gm-effect-apply-panel')).toHaveLength(0);
        await clickAsync(byClass('button', 'gm-effect-apply-btn')[0]);
        expect(byClass('div', 'gm-effect-apply-panel')).toHaveLength(1);
        expect(byClass('button', 'gm-effect-apply-row').length).toBeGreaterThan(0);
        const search = root.find('input')[0];
        change(search, plain.name);
        expect(rowButton(plain.name)).toBeDefined();
        change(search, 'zzzz-nessuno');
        expect(byClass('button', 'gm-effect-apply-row')).toHaveLength(0);
    });

    it('scelto l\'effetto, un clic sul giocatore invia id (senza regole) al suo uid', async () => {
        const handlers = mount({ initialOpen: true });
        await pick(plain.name);
        const targets = byClass('button', 'gm-effect-apply-target');
        expect(targets.map(textOf)).toEqual(['Aria', 'Goblin · 14']);
        await clickAsync(targets[0]);
        expect(handlers.onPlayerEffect).toHaveBeenCalledWith('u1', { effectId: plain.id });
        expect(handlers.onMonsterNote).not.toHaveBeenCalled();
        expect(byClass('span', 'gm-effect-apply-state').length).toBe(1);
    });

    it('un clic sulla creatura scrive la riga «Effetto: nome» nel commento', async () => {
        const handlers = mount({ initialOpen: true });
        await pick(plain.name);
        await clickAsync(byClass('button', 'gm-effect-apply-target')[1]);
        // line in the GM's language (en here) plus the Italian render as an alternative: the dedup holds across GM languages
        const [, line, alternatives] = handlers.onMonsterNote.mock.calls[0] as unknown as [string, string, string[]];
        expect(line).toBe(`Effect: ${plain.name}`);
        expect(alternatives.every(alt => alt.startsWith('Effetto: '))).toBe(true);
        expect((handlers.onMonsterNote.mock.calls[0] as unknown as string[])[0]).toBe('m1');
        expect(handlers.onPlayerEffect).not.toHaveBeenCalled();
    });

    it('l\'effetto scelto resta scelto se si cambia la ricerca (anche se esce dall\'elenco filtrato)', async () => {
        const handlers = mount({ initialOpen: true });
        await pick(plain.name);
        change(root.find('input')[0], 'zzzz-nessuno');
        expect(byClass('button', 'gm-effect-apply-row')).toHaveLength(0);
        // the detail (chosen effect + targets) is still there and still sends the same effect
        expect(byClass('strong', 'gm-effect-apply-selected').map(textOf)).toEqual([plain.name]);
        await clickAsync(byClass('button', 'gm-effect-apply-target')[0]);
        expect(handlers.onPlayerEffect).toHaveBeenCalledWith('u1', { effectId: plain.id });
    });

    it('Tempest Touch: il menu della Velocita\' ha etichette distinte (grado di successo e unita\'), non «-5 / -10 / -10»', async () => {
        mount({ initialOpen: true });
        await pick('Tempest Touch');
        const labels = root.find('option').map(textOf).filter(label => label !== 'effects.choose');
        expect(labels).toHaveLength(2);
        expect(new Set(labels).size).toBe(labels.length);
        expect(labels.every(label => label.includes('ft'))).toBe(true);
        expect(labels.every(label => label.includes('situational.degree.'))).toBe(true);
    });

    it('un errore di scrittura si mostra sulla riga del bersaglio e non blocca gli altri', async () => {
        mount({ initialOpen: true, onPlayerEffect: vi.fn(async () => { throw new Error('permission-denied'); }) });
        await pick(plain.name);
        await clickAsync(byClass('button', 'gm-effect-apply-target')[0]);
        expect(textOf(byClass('button', 'gm-effect-apply-target')[0])).toContain('gm.effectApply.error');
        // the creature row is untouched and still usable
        expect(textOf(byClass('button', 'gm-effect-apply-target')[1])).toBe('Goblin · 14');
    });
});
