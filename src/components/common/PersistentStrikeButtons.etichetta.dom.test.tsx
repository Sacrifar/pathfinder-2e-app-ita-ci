// @vitest-environment happy-dom
/** La riga del tiro è «… : <Colpo> - <fonte>»: quando la fonte è il Colpo stesso (persistente e schizzo di una bomba) il nome si scrive una volta sola. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import type { OptionalRollModifier } from '../../utils/situationalEffects';
import { PersistentStrikeButtons } from './PersistentStrikeButtons';

const rollDice = vi.hoisted(() => vi.fn());
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ language: 'it', t: (k: string) => itDict[k] ?? k }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const BOMB = "Fuoco dell'Alchimista (Inferiore)";
const mod = (id: string, source: string, sourceIt: string): OptionalRollModifier => ({
    id, name: source, source, sourceIt, bonus: 0, bonusType: 'untyped', selectors: ['damage'], conditions: [],
    persistentRoll: { base: '1', multiplies: false, damageType: 'fire', criticalOnly: false, nonCriticalOnly: false },
});

let container: HTMLDivElement;
let root: Root;

async function rolled(modifier: OptionalRollModifier) {
    await act(async () => { root.render(<PersistentStrikeButtons mods={[modifier]} strikeName={BOMB} />); });
    await act(async () => { container.querySelector('button')!.click(); });
    const [, label, options] = rollDice.mock.calls[0] as [string, string, { labelParts: Array<{ k?: string; s?: string }> }];
    return { label, parts: options.labelParts.map(p => p.s ?? '').join('') };
}

describe('riga del tiro del danno persistente', () => {
    beforeEach(() => {
        rollDice.mockClear();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
    });

    it('fonte uguale al Colpo: il nome una volta sola', async () => {
        const { label, parts } = await rolled(mod('bomb:persistent', "Alchemist's Fire (Lesser)", BOMB));
        expect(label).toBe(`Danno persistente: ${BOMB}`);
        expect(parts).toBe(`: ${BOMB}`);
    });

    it('fonte diversa: Colpo e fonte', async () => {
        const { label, parts } = await rolled(mod('boost', 'Persistent Boost', 'Potenziamento Persistente'));
        expect(label).toBe(`Danno persistente: ${BOMB} - Potenziamento Persistente`);
        expect(parts).toBe(`: ${BOMB} - Potenziamento Persistente`);
    });
});
