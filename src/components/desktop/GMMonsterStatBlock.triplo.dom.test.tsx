// @vitest-environment happy-dom
/**
 * «Triplo (×3)» sugli attacchi dei mostri nel GM: il clic passa da roll() -> criticalRoller -> doubleRollTotal con fattore 3.
 * Il tiro dei dadi è finto (ogni gruppo di dadi vale il suo massimo) per avere totali esatti; il critico resta ×2.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createGMMonster } from '../../data/gmMonsters';
import type { DiceRoll } from '../../types/dice';
import { rollDiceText } from '../../utils/gmRollsLog';

vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (key: string) => key, language: 'en' }),
    useLocalizedName: () => (entity: { name: string }) => entity.name,
    useLocalizedRawDescription: () => (entity: { description: string; rawDescription?: string }) => entity.rawDescription || entity.description,
}));

/** Tiro finto: ogni gruppo NdS vale N*S (massimo), il modificatore si somma; `rolls` con un gruppo per termine di dadi. */
function fakeRoll(formula: string): DiceRoll {
    const rolls: DiceRoll['rolls'] = [];
    let modifier = 0;
    for (const m of formula.replace(/\s+/g, '').matchAll(/([+-]?)(\d+)(?:d(\d+))?/g)) {
        const sign = m[1] === '-' ? -1 : 1;
        if (m[3]) { const count = Number(m[2]); const sides = Number(m[3]); rolls.push({ count, sides, results: Array(count).fill(sides), total: count * sides }); }
        else modifier += sign * Number(m[2]);
    }
    return { id: 'r', formula, label: 'x', total: rolls.reduce((s, d) => s + d.total, 0) + modifier, modifier, rolls, isCritSuccess: false, isCritFailure: false, timestamp: 1 };
}

const published: DiceRoll[] = [];
vi.mock('../../hooks/useDiceRoller', () => ({
    useDiceRoller: () => ({ rolls: [], rollDiceWithResults: (formula: string) => fakeRoll(formula), addRoll: () => undefined }),
}));
vi.mock('../../services/gmSession', () => ({
    rollSessionMonster: vi.fn((dice: { rollDiceWithResults: (f: string, l?: string) => DiceRoll }, _monster: unknown, _name: string, formula: string, label: string) => {
        const roll = dice.rollDiceWithResults(formula, label);
        published.push(roll);
        return roll;
    }),
}));

import { GMMonsterStatBlock } from './GMMonsterStatBlock';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const monster = {
    ...createGMMonster(), id: 'test-triplo', name: 'Test Archer',
    attacks: [{ name: 'Bow', bonus: 10, damage: '1d8+4 piercing plus 1d6 persistent bleed', traits: 'deadly-d10' }],
};

beforeEach(async () => {
    published.length = 0;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root.render(<GMMonsterStatBlock monster={monster} />); });
});
afterEach(async () => { await act(async () => { root.unmount(); }); container.remove(); });

const buttons = (cls: string) => Array.from(container.querySelectorAll<HTMLButtonElement>(`button.${cls}`));
const lastRoll = () => published[published.length - 1];

describe('GMMonsterStatBlock: Triplo (×3) accanto al Critico', () => {
    it('Colpo italiano, sanguinamento e spargimento si tirano separatamente e Afferrare ha la spiegazione', async () => {
        const damage = '1d8+4 tagliente più 1d6 Sanguinamento più 1d4 fuoco a spargimento più Afferrare';
        const custom = { ...monster, attacks: [{ ...monster.attacks[0], damage }] };
        await act(async () => root.render(<GMMonsterStatBlock monster={custom} />));
        expect(container.querySelector('.gm-glossary-strike')).not.toBeNull();
        for (const button of buttons('gm-damage-button')) await act(async () => button.click());
        expect(published.map(roll => roll.formula)).toEqual(['1d8+4', '1d6', '1d4']);
    });
    it('i tasti ci sono: uno sul Colpo e uno sul persistente, come il Critico', () => {
        expect(buttons('gm-triple-button')).toHaveLength(2);
        expect(buttons('gm-crit-button:not(.gm-triple-button)')).toHaveLength(2);
    });

    it('Colpo letale: (1d8+4)×3 con il d10 letale sommato dopo; il Critico resta ×2', async () => {
        await act(async () => { buttons('gm-triple-button')[0].click(); });
        // 1d8+4 al massimo = 12 -> 36, piu' 1d10 (10) non moltiplicato
        expect(lastRoll().formula).toBe('1d8+4+1d10');
        expect(lastRoll().total).toBe(12 * 3 + 10);
        expect(lastRoll().doubled).toBe(true);
        expect(lastRoll().damageFactor).toBe(3);
        expect(lastRoll().undoubledDice).toBe(1);
        // il registro del GM scrive il dettaglio con il dado letale FUORI dal moltiplicato
        expect(lastRoll().undoubledText).toBe('+1d10');
        expect(rollDiceText(lastRoll())).toMatch(/^\(1d8\+4\) ×3 \+ 1d10 = 46 /);
        await act(async () => { buttons('gm-crit-button:not(.gm-triple-button)')[0].click(); });
        expect(lastRoll().total).toBe(12 * 2 + 10);
        expect(lastRoll().damageFactor).toBeUndefined();
        expect(lastRoll().undoubledText).toBe('+1d10');
        expect(rollDiceText(lastRoll())).toMatch(/^\(1d8\+4\) ×2 \+ 1d10 = 34 /);
    });

    it('persistente: ×3 (come il critico lo raddoppia); lo schizzo non ha tasti moltiplicati', async () => {
        await act(async () => { buttons('gm-triple-button')[1].click(); });
        expect(lastRoll().formula).toBe('1d6');
        expect(lastRoll().total).toBe(6 * 3);
        expect(lastRoll().damageFactor).toBe(3);
        await act(async () => { buttons('gm-crit-button-inline:not(.gm-triple-button)')[0].click(); });
        expect(lastRoll().total).toBe(6 * 2);
    });
});
