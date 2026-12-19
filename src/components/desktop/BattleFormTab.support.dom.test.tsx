// @vitest-environment happy-dom
/**
 * Beneficio di supporto del compagno sui Colpi di una forma di battaglia: sono Colpi del personaggio (senz'armi), quindi il beneficio vale anche lì;
 * il +2 per dado del cavallo è di circostanza, il tipo di bonus che le statistiche della forma ammettono. Pragma valido solo per questo file.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { createEmptyCharacter } from '../../types/character';
import type { Character, Pet } from '../../types/character';
import { getBattleForms } from '../../data/battleForms';
import { createAnimalCompanion } from '../../data/pets';
import { activateBattleForm } from '../../utils/battleFormState';
import { BattleFormTab } from './BattleFormTab';

const rollDice = vi.fn();
vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => en[k] ?? k, language: 'en' }) }));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let saved: Character;

const pet = (type: string): Pet => ({ ...createAnimalCompanion('', type, 11), id: `pet-${type}` });
const spider = (pets: Pet[]): Character => {
    const def = getBattleForms().find(f => f.name === 'Insect Form (Spider)')!;
    const base = {
        ...createEmptyCharacter(), level: 11, pets,
        abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 },
        hitPoints: { current: 20, max: 20, temporary: 0 },
    } as unknown as Character;
    return activateBattleForm(base, { formId: def.id, rank: 3 });
};
const Harness = ({ start }: { start: Character }) => {
    const [character, setCharacter] = useState(start);
    saved = character;
    return <BattleFormTab character={character} onCharacterUpdate={setCharacter} />;
};
const open = async (character: Character) => { await act(async () => { root.render(<Harness start={character} />); }); };
const strike = (slug: string) => container.querySelector<HTMLElement>(`[data-strike="${slug}"]`)!;
const damageButton = () => Array.from(strike('fangs').querySelectorAll<HTMLButtonElement>('.battle-form-strike-buttons button')).at(-1)!;
const toggles = () => Array.from(container.querySelectorAll<HTMLInputElement>('[data-testid="companion-support-toggle"] input'));

describe('BattleFormTab: supporto del compagno sui Colpi della forma', () => {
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

    it('senza compagni animali non ci sono spunte', async () => {
        await open(spider([]));
        expect(toggles()).toHaveLength(0);
    });

    it('cinghiale: la spunta si salva e le fauci hanno il sanguinamento persistente', async () => {
        await open(spider([pet('boar')]));
        expect(strike('fangs').querySelector('[data-testid="strike-persistent-button"]')).toBeNull();
        await act(async () => { toggles()[0].click(); });
        expect(saved.companionSupport).toEqual(['pet-boar']);
        const button = strike('fangs').querySelector<HTMLButtonElement>('[data-testid="strike-persistent-button"]')!;
        expect(button.textContent).toContain('1d6');
        // la ragnatela non fa danni: niente supporto
        expect(strike('web').querySelector('[data-testid="strike-persistent-button"]')).toBeNull();
    });

    it('cavallo: spunta «+2 per dado» sul Colpo in mischia, che si somma al tiro dei danni', async () => {
        await open(spider([pet('horse')]));
        const before = damageButton().textContent!;
        const dice = Number(/(\d+)d\d+/.exec(before)![1]);
        await act(async () => { toggles()[0].click(); });
        const box = strike('fangs').querySelector<HTMLInputElement>('[data-support-bonus] input')!;
        expect(box.checked).toBe(false);
        await act(async () => { box.click(); });
        expect(damageButton().textContent).toBe(`${before}+${2 * dice}`);
        await act(async () => { damageButton().click(); });
        expect(rollDice.mock.calls[0][0]).toMatch(new RegExp(`\\+${2 * dice}$`));
    });
});
