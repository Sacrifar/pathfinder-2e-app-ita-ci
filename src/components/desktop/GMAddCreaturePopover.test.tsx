import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import type { GMMonster } from '../../utils/gmMonsterStorage';
import { GMAddCreaturePopover } from './GMAddCreaturePopover';

/* F6 L16-6. «+ Creatura»: popover col Bestiario (ricerca, × N, Aggiungi, Tira iniziativa, Solo GM) e il combattente rapido.
 * Il DOM finto non ha `focus()`: viene messo (solo per questo file) su Object.prototype e registra a chi è stato chiesto. */
let lang = 'en';
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key, language: lang }) }));
vi.mock('../../styles/gm-session.css', () => ({}));

const goblin = { id: 'g1', name: 'Goblin Warrior', nameIt: 'Guerriero Goblin', level: -1 } as unknown as GMMonster;
const ogre = { id: 'o1', name: 'Ogre Warrior', nameIt: 'Guerriero Orco', level: 3 } as unknown as GMMonster;

let focused: unknown = null;
let root: FakeRoot;
beforeEach(() => {
    focused = null;
    lang = 'en';
    // eslint-disable-next-line @typescript-eslint/no-this-alias -- the stub has to remember which node was asked to take the focus
    Object.defineProperty(Object.prototype, 'focus', { configurable: true, enumerable: false, writable: true, value(this: unknown) { focused = this; } });
});
afterEach(async () => {
    await act(async () => { await Promise.resolve(); }); // lets the pending «Added» messages land before unmounting
    root?.unmount();
    delete (Object.prototype as { focus?: unknown }).focus;
});

const classOf = (node: FakeNode) => String(root.props(node).className ?? '').split(' ');
const byClass = (tag: string, cls: string) => root.find(tag).filter(node => classOf(node).includes(cls));
const click = (node: FakeNode) => act(() => { (root.props(node).onClick as () => void)(); });
/** Clic su un pulsante il cui gestore è asincrono («Aggiungi»): aspetta anche l'esito */
const clickAsync = (node: FakeNode) => act(async () => { await (root.props(node).onClick as () => Promise<void>)(); });
const change = (node: FakeNode, value: string) => act(() => { (root.props(node).onChange as (ev: unknown) => void)({ target: { value } }); });
const panel = () => root.find('div').find(node => root.props(node).id === 'gm-add-creature-panel');

function mount(extra: Partial<React.ComponentProps<typeof GMAddCreaturePopover>> = {}) {
    const handlers = { onAddCopies: vi.fn(async () => true), onRollInitiative: vi.fn(), onAddQuick: vi.fn(async () => true) };
    root = mountFake();
    root.render(<GMAddCreaturePopover monsters={[goblin, ogre]} {...handlers} {...extra} />);
    return handlers;
}
const toggle = () => byClass('button', 'gm-add-creature-btn')[0];
const rowOf = (name: string) => byClass('li', 'gm-add-creature-row').find(li => {
    const strong = (function find(node: FakeNode): FakeNode | undefined {
        if (node.nodeName.toLowerCase() === 'strong') return node;
        for (const child of node.childNodes) { const hit = find(child); if (hit) return hit; }
        return undefined;
    })(li);
    return strong?.textContent === name;
})!;
const buttonsIn = (li: FakeNode) => {
    const out: FakeNode[] = [];
    const walk = (node: FakeNode) => { if (node.nodeName.toLowerCase() === 'button') out.push(node); node.childNodes.forEach(walk); };
    walk(li);
    return out;
};
const inputIn = (li: FakeNode) => {
    const out: FakeNode[] = [];
    const walk = (node: FakeNode) => { if (node.nodeName.toLowerCase() === 'input') out.push(node); node.childNodes.forEach(walk); };
    walk(li);
    return out[0];
};

describe('«+ Creatura» (popover)', () => {
    it('combattente rapido: l’aiuto della casella PNG è una riga visibile (non solo title), legata alla casella', () => {
        mount();
        click(toggle());
        const hint = root.find('p').find(node => root.props(node).id === 'gm-quick-npc-hint')!;
        expect(hint.textContent).toBe('gm.npcToggleHint');
        const box = root.find('input').find(node => root.props(node).type === 'checkbox' && root.props(node)['aria-describedby'] === 'gm-quick-npc-hint');
        expect(box).toBeTruthy();
        expect(byClass('label', 'gm-add-creature-quick-npc').map(node => root.props(node).title)).toEqual(['gm.npcToggleHint']);
    });

    it('chiuso: c\'è solo il pulsante, con aria-expanded=false; aperto: compare il bestiario e il fuoco va sulla ricerca', () => {
        mount();
        expect(panel()).toBeUndefined();
        expect(root.props(toggle())['aria-expanded']).toBe(false);
        click(toggle());
        expect(panel()).toBeDefined();
        expect(root.props(toggle())['aria-expanded']).toBe(true);
        expect(byClass('li', 'gm-add-creature-row')).toHaveLength(2);
        expect(root.props(focused as FakeNode).type).toBe('search');
    });

    it('apri, × 2, Aggiungi → una chiamata con 2 copie di quel mostro; il popover resta aperto per aggiungerne altri', async () => {
        const { onAddCopies } = mount();
        click(toggle());
        const goblinRow = rowOf('Goblin Warrior');
        change(inputIn(goblinRow), '2');
        const add = buttonsIn(goblinRow).find(b => classOf(b).includes('gm-add-creature-add'))!;
        await clickAsync(add);
        expect(onAddCopies).toHaveBeenCalledTimes(1);
        expect(onAddCopies).toHaveBeenCalledWith(goblin, 2);
        expect(panel()).toBeDefined();
        // l'altra creatura parte da 1 copia
        await clickAsync(buttonsIn(rowOf('Ogre Warrior')).find(b => classOf(b).includes('gm-add-creature-add'))!);
        expect(onAddCopies).toHaveBeenLastCalledWith(ogre, 1);
        // un valore fuori misura viene riportato nei limiti
        change(inputIn(goblinRow), '999');
        await clickAsync(add);
        expect(onAddCopies).toHaveBeenLastCalledWith(goblin, 20);
    });

    it('la ricerca restringe l\'elenco; nessuna corrispondenza = messaggio', () => {
        mount();
        click(toggle());
        const search = root.find('input').find(i => root.props(i).type === 'search')!;
        change(search, 'goblin');
        expect(byClass('li', 'gm-add-creature-row')).toHaveLength(1);
        change(search, '  OGRE ');
        expect(byClass('li', 'gm-add-creature-row')).toHaveLength(1);
        change(search, 'orco'); // anche il nome italiano
        expect(byClass('li', 'gm-add-creature-row')).toHaveLength(1);
        change(search, '');
        expect(byClass('li', 'gm-add-creature-row')).toHaveLength(2);
        change(search, 'zzz');
        expect(byClass('li', 'gm-add-creature-row')).toHaveLength(0);
        expect(root.text()).toContain('gm.addCreature.none');
    });

    it('Pubblico e Solo GM chiamano il tiro (pubblico / segreto) e chiudono il popover', () => {
        const { onRollInitiative } = mount();
        click(toggle());
        // senza onSelectMonster i pulsanti della riga sono: Aggiungi, Pubblico, Solo GM
        const [, roll] = buttonsIn(rowOf('Goblin Warrior'));
        click(roll);
        expect(onRollInitiative).toHaveBeenLastCalledWith(goblin, false);
        expect(panel()).toBeUndefined();
        click(toggle());
        const [, , secret] = buttonsIn(rowOf('Ogre Warrior'));
        click(secret);
        expect(onRollInitiative).toHaveBeenLastCalledWith(ogre, true);
        expect(panel()).toBeUndefined();
    });

    it('Esc chiude il popover e riporta il fuoco sul pulsante «+ Creatura»', () => {
        mount();
        click(toggle());
        const wrap = byClass('div', 'gm-add-creature')[0];
        const stopPropagation = vi.fn();
        focused = null;
        act(() => { (root.props(wrap).onKeyDown as (ev: unknown) => void)({ key: 'Enter', stopPropagation }); });
        expect(panel()).toBeDefined();
        act(() => { (root.props(wrap).onKeyDown as (ev: unknown) => void)({ key: 'Escape', stopPropagation }); });
        expect(panel()).toBeUndefined();
        expect(focused).toBe(toggle());
        expect(stopPropagation).toHaveBeenCalledTimes(1);
    });

    const quickForm = () => {
        const form = root.find('form')[0];
        const name = root.find('input').find(i => classOf(i).includes('gm-quick-name'))!;
        const init = root.find('input').find(i => root.props(i).type === 'number' && root.props(i).placeholder === '0')!;
        const submit = buttonsIn(form).find(b => root.props(b).type === 'submit')!;
        const send = () => act(async () => { await (root.props(form).onSubmit as (ev: unknown) => Promise<void>)({ preventDefault: () => undefined }); });
        return { name, init, submit, send };
    };
    const status = () => byClass('p', 'gm-add-creature-status')[0].textContent;

    it('il combattente rapido sta nel popover: nome + iniziativa → onAddQuick, campi azzerati', async () => {
        const { onAddQuick } = mount();
        click(toggle());
        const { name, init, submit, send } = quickForm();
        expect(root.props(submit).disabled).toBe(true);
        change(name, '  Guardia  ');
        change(init, '14');
        expect(root.props(submit).disabled).toBe(false);
        await send();
        expect(onAddQuick).toHaveBeenCalledWith('Guardia', 14);
        expect(root.props(name).value).toBe('');
        expect(status()).toBe('gm.addCreature.added'); // `t` finto restituisce la chiave
        expect(focused).toBe(name); // il pulsante torna disabilitato: il fuoco resta nel modulo per il prossimo
    });

    it('PNG: la casella del combattente rapido (spenta di partenza) lo manda a onAddQuick come terzo argomento e torna spenta', async () => {
        const { onAddQuick } = mount();
        click(toggle());
        const { name, send } = quickForm();
        const box = () => root.find('input').find(i => root.props(i).type === 'checkbox')!;
        expect(root.props(box()).checked).toBe(false);
        change(name, 'Oste');
        await act(async () => { (root.props(box()).onChange as (ev: unknown) => void)({ target: { checked: true } }); });
        expect(root.props(box()).checked).toBe(true);
        await send();
        expect(onAddQuick).toHaveBeenLastCalledWith('Oste', 0, true);
        expect(root.props(box()).checked).toBe(false);
        change(name, 'Guardia');
        await send();
        expect(onAddQuick).toHaveBeenLastCalledWith('Guardia', 0); // senza la spunta il terzo argomento non c'è
    });

    it('se la scrittura fallisce niente «Aggiunto»: compare l\'errore e i campi del combattente rapido restano', async () => {
        const onAddQuick = vi.fn(async () => false);
        const onAddCopies = vi.fn(async () => false);
        mount({ onAddQuick, onAddCopies });
        click(toggle());
        const { name, send } = quickForm();
        change(name, 'Guardia');
        await send();
        expect(onAddQuick).toHaveBeenCalledTimes(1);
        expect(status()).toBe('gm.addCreature.failed');
        expect(root.props(name).value).toBe('Guardia');
        // stesso per «Aggiungi» di un mostro del Bestiario
        await act(async () => { await (root.props(buttonsIn(rowOf('Goblin Warrior')).find(b => classOf(b).includes('gm-add-creature-add'))!).onClick as () => Promise<void>)(); });
        expect(onAddCopies).toHaveBeenCalledTimes(1);
        expect(status()).toBe('gm.addCreature.failed');
    });

    it('«Aggiungi» riuscito: messaggio «Aggiunto» col nome nella lingua dell\'interfaccia (IT: nome italiano)', async () => {
        lang = 'it';
        mount();
        click(toggle());
        expect(rowOf('Guerriero Goblin')).toBeDefined();
        expect(rowOf('Goblin Warrior')).toBeUndefined();
        await act(async () => { await (root.props(buttonsIn(rowOf('Guerriero Goblin')).find(b => classOf(b).includes('gm-add-creature-add'))!).onClick as () => Promise<void>)(); });
        expect(status()).toBe('gm.addCreature.added');
    });

    describe('listener del documento', () => {
        type Listener = (ev: unknown) => void;
        const listeners: Record<string, Listener[]> = {};
        const setup = () => {
            for (const key of Object.keys(listeners)) delete listeners[key];
            mount();
            const doc = (toggle() as { ownerDocument: Record<string, unknown> }).ownerDocument;
            doc.addEventListener = (type: string, fn: Listener) => { (listeners[type] ??= []).push(fn); };
            doc.removeEventListener = (type: string, fn: Listener) => { listeners[type] = (listeners[type] ?? []).filter(x => x !== fn); };
            const wrap = byClass('div', 'gm-add-creature')[0];
            const inside = toggle();
            wrap.contains = (node: unknown) => node === inside || node === wrap;
            click(toggle());
            return { inside };
        };

        it('Esc sul documento (fuoco perso) chiude il popover e rimette il fuoco sul pulsante; altri tasti no', () => {
            setup();
            expect(listeners.keydown).toHaveLength(1);
            focused = null;
            act(() => listeners.keydown[0]({ key: 'a' }));
            expect(panel()).toBeDefined();
            act(() => listeners.keydown[0]({ key: 'Escape' }));
            expect(panel()).toBeUndefined();
            expect(focused).toBe(toggle());
            expect(listeners.keydown).toHaveLength(0); // listener tolti alla chiusura
            expect(listeners.pointerdown).toHaveLength(0);
        });

        it('un clic fuori dal popover lo chiude, un clic dentro no', () => {
            const { inside } = setup();
            act(() => listeners.pointerdown[0]({ target: inside }));
            expect(panel()).toBeDefined();
            act(() => listeners.pointerdown[0]({ target: { elsewhere: true } }));
            expect(panel()).toBeUndefined();
        });
    });

    it('«Vedi Stat Block» c\'è solo se la pagina passa onSelectMonster', () => {
        const onSelectMonster = vi.fn();
        mount({ onSelectMonster, selectedMonsterId: 'o1' });
        click(toggle());
        const view = buttonsIn(rowOf('Ogre Warrior')).find(b => classOf(b).includes('gm-add-creature-view'))!;
        expect(String(root.props(view)['aria-label'])).toContain('gm.viewStatBlock');
        click(view);
        expect(onSelectMonster).toHaveBeenCalledWith('o1');
        expect(classOf(rowOf('Ogre Warrior'))).toContain('selected');
        root.unmount();
        mount();
        click(toggle());
        expect(root.find('button').filter(b => classOf(b).includes('gm-add-creature-view'))).toHaveLength(0);
    });

    // Creature L0c: una copia dell'archivio (con fonte) si legge in italiano, la ricerca trova il nome mostrato, e al tracciato va il mostro com'è
    it('in italiano una copia dell\'archivio ha il nome della tabella, anche nella ricerca; un mostro a mano e l\'inglese restano com\'è', async () => {
        const rat = { id: 'r1', name: 'Giant Rat', nameIt: '', level: -1, source: 'Pathfinder Monster Core' } as unknown as GMMonster;
        const handMade = { id: 'h1', name: 'Giant Rat Boss', nameIt: '', level: 0 } as unknown as GMMonster;
        lang = 'it';
        const { onAddCopies } = mount({ monsters: [rat, handMade] });
        click(toggle());
        expect(byClass('li', 'gm-add-creature-row')).toHaveLength(2);
        expect(rowOf('Ratto Gigante')).toBeDefined();
        expect(rowOf('Giant Rat Boss')).toBeDefined();
        const search = root.find('input').find(i => root.props(i).type === 'search')!;
        change(search, 'ratto');
        expect(byClass('li', 'gm-add-creature-row')).toHaveLength(1);
        await clickAsync(buttonsIn(rowOf('Ratto Gigante')).find(b => classOf(b).includes('gm-add-creature-add'))!);
        expect(onAddCopies).toHaveBeenCalledWith(rat, 1);
        root.unmount();
        lang = 'en';
        mount({ monsters: [rat] });
        click(toggle());
        expect(rowOf('Giant Rat')).toBeDefined();
    });
});
