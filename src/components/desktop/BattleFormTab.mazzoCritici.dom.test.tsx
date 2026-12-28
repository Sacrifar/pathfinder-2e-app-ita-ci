// @vitest-environment happy-dom
/**
 * Mazzo dei critici sui tiri per colpire che non passano dalla finestra delle armi: i Colpi della forma da combattimento e la raffica
 * a tiro per colpire del barbaro dichiarano la riga delle carte sul tiro (`deckAttack`).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { createEmptyCharacter } from '../../types/character';
import type { Character } from '../../types/character';
import { getBattleForms } from '../../data/battleForms';
import { activateBattleForm } from '../../utils/battleFormState';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { classes } from '../../data';
import { BattleFormTab } from './BattleFormTab';
import { BarbarianBlastCards } from './BarbarianBlastCards';

const rollDice = vi.fn();
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => en[k] ?? k, language: 'en' }) }));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const withSpiderForm = (): Character => {
    const def = getBattleForms().find(f => f.name === 'Insect Form (Spider)')!;
    const base = { ...createEmptyCharacter(), level: 11, hitPoints: { current: 20, max: 20, temporary: 0 } } as unknown as Character;
    return activateBattleForm(base, { formId: def.id, rank: 3 });
};
const attackButton = (slug: string) => container.querySelector<HTMLButtonElement>(`[data-strike="${slug}"] .battle-form-strike-buttons button`)!;
/** Barbarian of the spirit instinct with Spirit's Wrath, raging: the one rage blast with an attack roll */
const ragingSpiritBarbarian = (): Character => ({
    ...recalculateCharacter({
        ...createEmptyCharacter(), level: 12, classId: classes.find(c => c.name === 'Barbarian')!.id, classSpecializationId: 'instinct_spirit',
        abilityScores: { str: 18, dex: 12, con: 16, int: 10, wis: 10, cha: 10 },
        feats: [{ featId: 'spirit\'s-wrath', level: 6, source: 'class', slotType: 'class' }],
    } as Character),
    activeRage: { damageBonus: 2, tempHP: 0, acPenalty: 0 },
} as Character);

beforeEach(() => {
    rollDice.mockReset();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await act(async () => { root.unmount(); });
    container.remove();
});

describe('mazzo dei critici: tiri per colpire fuori dalla finestra delle armi', () => {
    // Player Core, battle forms: «unarmed melee attacks specific to the battle form you choose, which are the only attacks you can use»;
    // as in the Weapons panel, an unarmed attack takes the «unarmed» fumble row even when it is ranged
    it('Colpo di forma: la riga del suo tipo di danno, fallimento «senz\'armi» anche per quello a distanza', async () => {
        await act(async () => { root.render(<BattleFormTab character={withSpiderForm()} onCharacterUpdate={() => undefined} />); });
        await act(async () => { attackButton('fangs').click(); });
        expect(rollDice.mock.calls[0][2]).toMatchObject({ deckAttack: { hit: 'piercing', fumble: 'unarmed' } });
        await act(async () => { attackButton('web').click(); });
        expect(rollDice.mock.calls[1][2].deckAttack.fumble).toBe('unarmed');
    });

    it('raffica del barbaro con tiro per colpire: «bomba o incantesimo», fallimento «a distanza»', async () => {
        await act(async () => { root.render(<BarbarianBlastCards character={ragingSpiritBarbarian()} onCharacterUpdate={() => undefined} />); });
        const button = [...container.querySelectorAll('button')].find(b => b.textContent?.includes(en['barbarian.blastRollAttack']))!;
        await act(async () => { button.click(); });
        expect(rollDice.mock.calls[0][2]).toMatchObject({ deckAttack: { hit: 'bombSpell', fumble: 'ranged' } });
    });
});
