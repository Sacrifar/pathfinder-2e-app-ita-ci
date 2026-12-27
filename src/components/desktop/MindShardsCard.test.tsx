import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { createEmptyCharacter, type Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { withArchetypeFeats } from '../../utils/__fixtures__/archetypeFeats';
import { MindShardsCard } from './MindShardsCard';
import { en } from '../../i18n/en';
import { it as itStrings } from '../../i18n/it';

/* La carta delle Schegge Mentali nel pannello Azioni: dado per livello, tre tiri di danno (TS base). Lingua e dadi finti. */
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (key: string) => key, language: 'en' }) }));
const rollDice = vi.fn();
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

let root: FakeRoot | undefined;
beforeEach(() => { rollDice.mockReset(); });
afterEach(() => { root?.unmount(); root = undefined; });

const textOf = (node: FakeNode): string => (node.nodeType === 3 ? (node.nodeValue ?? node.textContent) : node.childNodes.length === 0 ? node.textContent : node.childNodes.map(textOf).join(' '));
function collect(node: FakeNode, tag: string, out: FakeNode[] = []) {
    if (node.nodeType === 1 && node.nodeName.toLowerCase() === tag) out.push(node);
    node.childNodes.forEach(c => collect(c, tag, out));
    return out;
}
const buttonWith = (text: string) => collect(root!.container, 'button').find(b => textOf(b).includes(text));
const click = (node: FakeNode | undefined) => { expect(node).toBeDefined(); act(() => { (root!.props(node!).onClick as () => void)(); }); };

const build = (level: number, withShards = true): Character => recalculateCharacter(withArchetypeFeats(
    { ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level } as Character,
    [{ feat: 'Mind Smith Dedication', level: 2, choices: ['d8', 'slashing'] }, ...(withShards ? [{ feat: 'Mind Shards', level: 6 }] : [])],
    { allowInactive: true },
));

function mount(character: Character) {
    root = mountFake();
    root.render(<MindShardsCard character={character} />);
    return () => textOf(root!.container);
}

describe('MindShardsCard', () => {
    it('senza il talento o sotto il 6° livello non mostra nulla', () => {
        expect(mount(build(10, false))()).toBe('');
        root?.unmount();
        expect(mount(build(5))()).toBe('');
    });

    it('a livello 9 mostra 5d6, TS Volontà base, CD e tira i tre danni', () => {
        const text = mount(build(9))();
        expect(text).toContain('5d6');
        // una chiave sola per il tiro base: in italiano «TS base su Volontà», non «TS su Volontà base» (revisione #479, B7)
        expect(text.replace(/\s+/g, ' ')).toContain('mindShards.saveBasic mindShards.dc');
        expect(itStrings['mindShards.saveBasic']).toBe('TS base su Volontà');
        expect(en['mindShards.saveBasic']).toBe('Will save basic');
        click(buttonWith('mindShards.failure'));
        expect(rollDice).toHaveBeenLastCalledWith('5d6', expect.any(String), expect.objectContaining({ element: 'mental', isCrit: false, halved: false }));
        click(buttonWith('mindShards.critFail'));
        expect(rollDice).toHaveBeenLastCalledWith('5d6', expect.any(String), expect.objectContaining({ element: 'mental', isCrit: true, multiply: expect.objectContaining({ factor: 2 }) }));
        click(buttonWith('mindShards.successHalf'));
        expect(rollDice).toHaveBeenLastCalledWith('5d6', expect.any(String), expect.objectContaining({ halved: true }));
    });
});
