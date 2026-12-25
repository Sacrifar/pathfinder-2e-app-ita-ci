import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { PersistentDamageReminder } from './PersistentDamageReminder';
import type { PersistentDamageItem } from '../../utils/gmTurnEnd';

/* B476. Il promemoria dei danni persistenti: tiro del danno, prova semplice CD 15 (CD 10 con aiuto), «Applica ai PF» una volta sola e rimozione
 * della sola istanza riuscita. Si monta col DOM finto del progetto; la lingua e il registro dei dadi sono finti (i dadi «atterrano» subito). */
const STRINGS: Record<string, string> = {
    'gm.persistent.title': 'Persistent damage: {name}',
    'gm.persistent.roll': 'Roll {formula}',
    'gm.persistent.total': '{total} damage ({type})',
    'gm.persistent.flat': 'Flat DC {dc}',
    'gm.persistent.apply': 'Apply to HP',
    'gm.persistent.applied': 'Applied',
    'gm.persistent.remove': 'Remove this persistent damage',
    'gm.persistent.ends': 'ends',
    'gm.persistent.continues': 'continues',
    'gm.persistent.playerHp': 'player HP note',
    'gmCheat.flat.outcome': 'rolled {roll} vs DC {dc}',
    'gm.damageType.fire': 'fire',
    'gm.damageType.bleed': 'bleed',
};
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => STRINGS[key] ?? key, language: 'en' }) }));
// Le icone dei tipi di danno (DamageFormula) valgono la loro parola (aria-label): il mock la rende come testo, le altre icone no
vi.mock('../common/Icon', () => ({ Icon: ({ label }: { label?: string }) => label ?? null }));

interface FakeRoll { id: string; formula: string; total: number; rolls: { sides: number; results: number[] }[]; landed: boolean; visibility?: string }
const dice = {
    rolls: [] as FakeRoll[],
    /** What the next roll of that formula gives */
    next: { '1d6': 4, '1d4': 3, '1d20': 15 } as Record<string, number>,
    rollDiceWithResults: vi.fn(),
    addRoll: vi.fn(),
};
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => dice }));

let root: FakeRoot | undefined;
let counter = 0;
beforeEach(() => {
    counter = 0;
    dice.rolls = [];
    dice.next = { '1d6': 4, '1d4': 3, '1d20': 15 };
    dice.rollDiceWithResults.mockReset().mockImplementation((formula: string) => {
        const sides = Number(formula.split('d')[1]);
        const value = dice.next[formula];
        return { id: `roll-${++counter}`, formula, total: value, rolls: [{ sides, results: [value] }], landed: true };
    });
    dice.addRoll.mockReset().mockImplementation((roll: FakeRoll) => { dice.rolls.push(roll); });
});
afterEach(() => {
    root?.unmount();
    root = undefined;
    vi.unstubAllGlobals();
});

const fire: PersistentDamageItem = { key: 'persistent-damage:fire', formula: '1d6', damageType: 'fire' };
const bleed: PersistentDamageItem = { key: 'persistent-damage:bleed', formula: '1d4', damageType: 'bleed' };

// React updates a text node through `nodeValue`, which the fake DOM does not mirror into `textContent`: read the current one
const textOf = (node: FakeNode): string => (node.nodeType === 3 ? (node.nodeValue ?? node.textContent) : node.childNodes.length === 0 ? node.textContent : node.childNodes.map(textOf).join(' '));
const buttonWith = (text: string, within?: FakeNode) => {
    const pool = within ? collect(within, 'button') : root!.find('button');
    return pool.find(b => textOf(b).includes(text));
};
function collect(node: FakeNode, tag: string, out: FakeNode[] = []) {
    if (node.nodeType === 1 && node.nodeName.toLowerCase() === tag) out.push(node);
    node.childNodes.forEach(c => collect(c, tag, out));
    return out;
}
const rows = () => root!.find('div').filter(d => String(root!.props(d).className ?? '') === 'gm-persistent-row');
const click = (node: FakeNode | undefined) => { expect(node).toBeDefined(); act(() => { (root!.props(node!).onClick as () => void)(); }); };

function mount(items: PersistentDamageItem[], extra: Partial<{ onEnd: (i: PersistentDamageItem) => void; onApplyDamage: (n: number) => void; shownName: string }> = {}) {
    const onEnd = extra.onEnd ?? vi.fn();
    const onDismiss = vi.fn();
    root = mountFake();
    const mounted = root;
    mounted.text = () => textOf(mounted.container);
    root.render(<PersistentDamageReminder name="Goblin" shownName={extra.shownName} items={items} onEnd={onEnd} onApplyDamage={extra.onApplyDamage} onDismiss={onDismiss} />);
    return { onEnd, onDismiss };
}

describe('PersistentDamageReminder: tiro del danno', () => {
    it('«Tira 1d6» fa un tiro solo-GM e mostra il totale con il tipo', () => {
        mount([fire], { onApplyDamage: vi.fn() });
        click(buttonWith('Roll 1d6'));
        expect(dice.rollDiceWithResults).toHaveBeenCalledWith('1d6', expect.stringContaining('Goblin'));
        expect(dice.addRoll).toHaveBeenCalledTimes(1);
        expect(dice.addRoll.mock.calls[0][0]).toMatchObject({ visibility: 'gm', formula: '1d6' });
        // il tipo è un'icona (DamageFormula) con la parola per aria-label: il DOM finto separa i nodi, quindi si confronta senza spazi
        expect(root!.text().replace(/\s+/g, '')).toContain('4damage(fire)');
    });

    // Creature L0c: il titolo è nella lingua di chi legge, il tiro (che va nel registro) porta il nome salvato
    it('con un nome mostrato diverso il titolo usa quello e il tiro e la prova semplice portano il nome salvato', () => {
        mount([fire], { onApplyDamage: vi.fn(), shownName: 'Folletto' });
        expect(root!.text()).toContain('Persistent damage: Folletto');
        click(buttonWith('Roll 1d6'));
        expect(dice.rollDiceWithResults).toHaveBeenLastCalledWith('1d6', expect.stringContaining('Goblin'));
        expect(String(dice.rollDiceWithResults.mock.calls.at(-1)?.[1])).not.toContain('Folletto');
        click(buttonWith('Flat DC 15'));
        expect(String(dice.rollDiceWithResults.mock.calls.at(-1)?.[1])).toContain('Goblin');
        expect(String(dice.rollDiceWithResults.mock.calls.at(-1)?.[1])).not.toContain('Folletto');
    });

    it('i tiri di un mostro del bestiario portano monsterId e il nome salvato (il registro li traduce alla resa); quelli di un giocatore no', () => {
        const mountWith = (monsterId?: string) => {
            root = mountFake();
            root.render(<PersistentDamageReminder name="Goblin" shownName="Folletto" monsterId={monsterId} items={[fire]} onEnd={vi.fn()} onApplyDamage={vi.fn()} onDismiss={vi.fn()} />);
        };
        mountWith('m-gob');
        click(buttonWith('Roll 1d6'));
        click(buttonWith('Flat DC 15'));
        expect(dice.addRoll).toHaveBeenCalledTimes(2);
        for (const [roll] of dice.addRoll.mock.calls) expect(roll).toMatchObject({ visibility: 'gm', monsterId: 'm-gob', monsterName: 'Goblin' });
        root?.unmount();
        dice.addRoll.mockClear();
        mountWith(undefined);
        click(buttonWith('Roll 1d6'));
        expect(dice.addRoll.mock.calls[0][0]).not.toHaveProperty('monsterId');
        expect(dice.addRoll.mock.calls[0][0]).not.toHaveProperty('monsterName');
    });

    it('«Applica ai PF» toglie quel totale una volta sola', () => {
        const onApplyDamage = vi.fn();
        mount([fire], { onApplyDamage });
        click(buttonWith('Roll 1d6'));
        const apply = buttonWith('Apply to HP')!;
        click(apply);
        expect(onApplyDamage).toHaveBeenCalledTimes(1);
        expect(onApplyDamage).toHaveBeenCalledWith(4);
        // dopo il clic il pulsante dice «Applied» ed è disabilitato: non si può applicare due volte
        const after = buttonWith('Applied')!;
        expect(root!.props(after).disabled).toBe(true);
        expect(buttonWith('Apply to HP')).toBeUndefined();
        // un nuovo tiro riabilita l'applicazione (è un altro danno)
        click(buttonWith('Roll 1d6'));
        expect(root!.props(buttonWith('Apply to HP')!).disabled).toBe(false);
    });

    it('un giocatore (senza onApplyDamage): niente «Applica» e la nota sui suoi PF', () => {
        mount([fire]);
        click(buttonWith('Roll 1d6'));
        expect(buttonWith('Apply to HP')).toBeUndefined();
        expect(root!.text()).toContain('player HP note');
    });
});

describe('PersistentDamageReminder: prova semplice', () => {
    it('CD 15: 15 → finisce e compare «Rimuovi»; 14 → continua, nessun «Rimuovi»', () => {
        const { onEnd } = mount([fire]);
        dice.next['1d20'] = 14;
        click(buttonWith('Flat DC 15'));
        expect(root!.text()).toContain('rolled 14 vs DC 15');
        expect(root!.text()).toContain('continues');
        expect(buttonWith('Remove this persistent damage')).toBeUndefined();
        dice.next['1d20'] = 15;
        click(buttonWith('Flat DC 15'));
        expect(root!.text()).toContain('rolled 15 vs DC 15');
        expect(root!.text()).toContain('ends');
        click(buttonWith('Remove this persistent damage'));
        expect(onEnd).toHaveBeenCalledTimes(1);
        expect(onEnd).toHaveBeenCalledWith(fire);
    });

    it('con aiuto adatto la CD è 10: 10 basta, e 9 no', () => {
        mount([fire]);
        const checkbox = root!.find('input').find(i => root!.props(i).type === 'checkbox')!;
        act(() => { (root!.props(checkbox).onChange as (ev: unknown) => void)({ target: { checked: true } }); });
        expect(buttonWith('Flat DC 10')).toBeDefined();
        dice.next['1d20'] = 9;
        click(buttonWith('Flat DC 10'));
        expect(root!.text()).toContain('continues');
        dice.next['1d20'] = 10;
        click(buttonWith('Flat DC 10'));
        expect(root!.text()).toContain('rolled 10 vs DC 10');
        expect(root!.text()).toContain('ends');
        expect(buttonWith('Remove this persistent damage')).toBeDefined();
    });

    it('con due danni (fuoco e sanguinamento) si rimuove solo l\'istanza riuscita', () => {
        const { onEnd } = mount([fire, bleed]);
        const [fireRow, bleedRow] = rows();
        expect(rows()).toHaveLength(2);
        dice.next['1d20'] = 20;
        click(buttonWith('Flat DC 15', fireRow));
        dice.next['1d20'] = 3;
        click(buttonWith('Flat DC 15', bleedRow));
        // solo la riga del fuoco ha «Rimuovi»; quella del sanguinamento continua
        expect(buttonWith('Remove this persistent damage', bleedRow)).toBeUndefined();
        click(buttonWith('Remove this persistent damage', fireRow));
        expect(onEnd).toHaveBeenCalledTimes(1);
        expect(onEnd).toHaveBeenCalledWith(fire);
        expect(onEnd).not.toHaveBeenCalledWith(bleed);
    });
});
