import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountFake, type FakeNode, type FakeRoot } from '../../hooks/fakeReactRoot';
import { createEmptyCharacter, type Character } from '../../types';
import { getClassIdByName } from '../../data/classMetadata';
import { getFeats } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { setFeatDailyPick } from '../../utils/featDailyPicks';
import { SpitAmbientMagicCard } from './SpitAmbientMagicCard';
import { en } from '../../i18n/en';
import { it as itStrings } from '../../i18n/it';

/* QA ondata 3, DIF-2: la carta di Sputare la Magia Ambientale nel pannello Azioni: dadi del livello, tipo scelto, tre tiri di danno (TS Riflessi base). Lingua e dadi finti. */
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

const feat = (name: string, level: number) => { const f = getFeats().find(x => x.name === name)!; return { featId: f.rawId || f.id, level, source: 'bonus' }; };
const build = (level: number, withDedication = true): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level,
    feats: withDedication ? [feat('Ostilli Host Dedication', 2), feat('Versatile Mutation', 4)] : [],
} as unknown as Character);

function mount(character: Character) {
    root = mountFake();
    root.render(<SpitAmbientMagicCard character={character} />);
    return () => textOf(root!.container);
}

describe('SpitAmbientMagicCard', () => {
    it('senza la Dedizione dell\'Ostilli non mostra nulla', () => {
        expect(mount(build(6, false))()).toBe('');
    });

    it('al 6° livello mostra 2d6 perforanti, TS Riflessi base, CD, e tira i tre danni', () => {
        const text = mount(build(6))();
        expect(text).toContain('2d6');
        expect(text).toContain('damage.piercing');
        // una chiave sola per il tiro base: in italiano «TS base su Riflessi», non «TS su Riflessi base» (revisione #479, B7)
        expect(text.replace(/\s+/g, ' ')).toContain('dragonet.saveBasic.reflex dragonet.dc');
        expect(itStrings['dragonet.saveBasic.reflex']).toBe('TS base su Riflessi');
        expect(en['dragonet.saveBasic.reflex']).toBe('Reflex save (basic)');
        click(buttonWith('dragonet.failure'));
        expect(rollDice).toHaveBeenLastCalledWith('2d6', expect.any(String), expect.objectContaining({ element: 'piercing', isCrit: false, halved: false }));
        click(buttonWith('dragonet.critFail'));
        expect(rollDice).toHaveBeenLastCalledWith('2d6', expect.any(String), expect.objectContaining({ element: 'piercing', isCrit: true, multiply: expect.objectContaining({ factor: 2 }) }));
        click(buttonWith('dragonet.successHalf'));
        expect(rollDice).toHaveBeenLastCalledWith('2d6', expect.any(String), expect.objectContaining({ halved: true }));
    });

    // QA g2 (G riga 1): la finestra dei dadi mostrava solo il titolo, senza «2d6» né il tipo; tra parentesi DamageLabel li rende come formula e icona
    it('l\'etichetta del tiro porta formula e tipo tra parentesi, nei tre tiri e nelle parti tradotte', () => {
        const c = build(10);
        mount(recalculateCharacter(setFeatDailyPick(c, c.feats[1].featId, 'versatileMutationDamage', 'bludgeoning')));
        for (const key of ['dragonet.failure', 'dragonet.critFail', 'dragonet.successHalf']) {
            click(buttonWith(key));
            const [, label, opts] = rollDice.mock.calls[rollDice.mock.calls.length - 1] as [string, string, { labelParts: Array<{ s?: string }> }];
            expect(label, key).toMatch(/\(3d6 bludgeoning\)$/);
            expect(opts.labelParts[opts.labelParts.length - 1], key).toEqual({ s: ' (3d6 bludgeoning)' });
        }
    });

    it('al 4° livello 1d6; con la scelta di Versatile Mutation il tiro ha il tipo scelto', () => {
        expect(mount(build(4))()).toContain('1d6');
        root?.unmount();
        const c = build(10);
        const picked = recalculateCharacter(setFeatDailyPick(c, c.feats[1].featId, 'versatileMutationDamage', 'bludgeoning'));
        mount(picked);
        click(buttonWith('dragonet.failure'));
        expect(rollDice).toHaveBeenLastCalledWith('3d6', expect.any(String), expect.objectContaining({ element: 'bludgeoning' }));
    });
});
