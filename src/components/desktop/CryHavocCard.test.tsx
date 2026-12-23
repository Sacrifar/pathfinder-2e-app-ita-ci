// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types';
import { LanguageProvider } from '../../hooks/useLanguage';
import { CryHavocCard } from './CryHavocCard';

const rollDice = vi.fn();
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice }) }));

describe('CryHavocCard', () => {
    let container: HTMLDivElement;
    let root: Root;
    beforeEach(() => {
        (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
        localStorage.clear();
        rollDice.mockClear();
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(() => { act(() => root.unmount()); container.remove(); });

    it('sceglie il numero di compagni, lo salva e tira i due danni', async () => {
        const base = { ...createEmptyCharacter(), abilityScores: { str: 10, dex: 10, con: 10, int: 18, wis: 10, cha: 10 } } as Character;
        const update = vi.fn();
        await act(async () => { root.render(<LanguageProvider><CryHavocCard character={base} onCharacterUpdate={update} /></LanguageProvider>); });
        const select = container.querySelector('select')!;
        expect(select.options).toHaveLength(6);
        await act(async () => { select.value = '3'; select.dispatchEvent(new Event('change', { bubbles: true })); });
        expect(update.mock.calls[0][0].cryHavocSquadmates).toBe(3);
        await act(async () => { root.render(<LanguageProvider><CryHavocCard character={update.mock.calls[0][0]} onCharacterUpdate={update} /></LanguageProvider>); });
        await act(async () => { container.querySelector('button')!.click(); });
        expect(rollDice.mock.calls[0][0]).toBe('8d6+8d6');
    });
});
