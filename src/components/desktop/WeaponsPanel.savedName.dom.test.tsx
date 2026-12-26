// @vitest-environment happy-dom
/** Il nome che il pannello delle armi scrive nella voce (Riponi, salvataggio delle opzioni): le rune di serie di un'arma specifica sono già nel suo nome (QA E1-8). */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter, type Character } from '../../types';
import { getWeapons } from '../../data/pf2e-loader';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { WeaponsPanel } from './WeaponsPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));
vi.mock('../common/OptionalModifierTicks', () => ({ OptionalModifierTicks: () => null, default: () => null }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'en', setItem: () => undefined, removeItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = ''; });

const spellcutter = () => getWeapons().find(w => w.name === 'Spellcutter')!;
const sheet = (): Character => recalculateCharacter({
    ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 16,
    // il nome salvato di partenza è un altro: così si vede che il pannello lo riscrive
    equipment: [{ id: spellcutter().id, name: 'nome di prima', bulk: 1, quantity: 1, wielded: { hands: 1 }, instanceId: 'w' }],
} as unknown as Character);

const panel = async (character: Character) => {
    const saved: Character[] = [];
    const container = document.createElement('div');
    document.body.appendChild(container);
    const root = createRoot(container);
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider><WeaponsPanel character={character} onCharacterUpdate={c => saved.push(c)} /></DiceRollerProvider></LanguageProvider>);
    });
    const click = async (selector: string, last = false) => {
        const all = [...document.querySelectorAll(selector)] as HTMLButtonElement[];
        const button = last ? all[all.length - 1] : all[0];
        expect(button, selector).toBeDefined();
        await act(async () => { button.dispatchEvent(new MouseEvent('click', { bubbles: true })); });
    };
    return { saved, click, close: () => act(async () => { root.unmount(); }) };
};
const storedName = (saved: Character[]) => saved[saved.length - 1]?.equipment.find(e => e.instanceId === 'w')?.name;

describe('WeaponsPanel: nome salvato di un’arma specifica', () => {
    it('Riponi', async () => {
        const c = sheet();
        expect(c.equipment[0].runes).toBeDefined();
        const { saved, click, close } = await panel(c);
        await click('.stow-weapon-btn');
        expect(storedName(saved)).toBe('Spellcutter');
        await close();
    });

    it('salvataggio delle opzioni', async () => {
        const { saved, click, close } = await panel(sheet());
        await click('.weapon-options-btn');
        await click('.give-btn', true);
        expect(storedName(saved)).toBe('Spellcutter');
        await close();
    });
});
