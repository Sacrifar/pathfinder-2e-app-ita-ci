// @vitest-environment happy-dom
/** La sedia indossata: la sua spunta è accesa di partenza; tolta e rimessa dal pannello montato cambia la Velocità. */
import { act, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEmptyCharacter, type Character } from '../../types';
import { getAncestries, getGear } from '../../data/pf2e-loader';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { SituationalEffectsPanel } from './SituationalEffectsPanel';

vi.mock('../../services/gmSession', async importOriginal => ({ ...await importOriginal<object>(), shareSessionRoll: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => { vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined, removeItem: () => undefined }); });
afterEach(() => { vi.unstubAllGlobals(); document.body.innerHTML = ''; });

describe('Pannello situazionale: la sedia da terra', () => {
    it('accesa di partenza; spenta torna la Velocità della stirpe, e resta spenta', async () => {
        const chair = getGear().find(g => g.name === 'Supramarine Chair')!;
        const initial = recalculateCharacter({
            ...createEmptyCharacter(), level: 5, ancestryId: getAncestries().find(a => a.name === 'Merfolk')!.id,
            equipment: [{ id: chair.id, instanceId: 'chair', name: chair.name, bulk: 1, invested: false, worn: true }],
        } as unknown as Character);
        const sheet = { current: initial };
        const Harness = () => {
            const [character, setCharacter] = useState(initial);
            sheet.current = character;
            return (
                <LanguageProvider><DiceRollerProvider>
                    <SituationalEffectsPanel character={character} onCharacterUpdate={next => setCharacter(recalculateCharacter(next))} />
                </DiceRollerProvider></LanguageProvider>
            );
        };
        const container = document.createElement('div');
        document.body.appendChild(container);
        const root = createRoot(container);
        await act(async () => { root.render(<Harness />); });
        const ticks = () => Array.from(container.querySelectorAll('label.situational-toggle')).filter(l => l.querySelector('strong')).map(l => l.querySelector('input') as HTMLInputElement);
        const click = async () => {
            expect(ticks()).toHaveLength(1);
            await act(async () => { ticks()[0].dispatchEvent(new MouseEvent('click', { bubbles: true })); });
        };
        expect([ticks()[0]?.checked, sheet.current.speed.land]).toEqual([true, 20]);
        await click();
        expect([ticks()[0].checked, sheet.current.speed.land, sheet.current.activeToggles]).toEqual([false, 5, ['off:in-the-chair']]);
        await click();
        expect([ticks()[0].checked, sheet.current.speed.land]).toEqual([true, 20]);
        expect(sheet.current.activeToggles).not.toContain('off:in-the-chair');
        await act(async () => { root.unmount(); });
    });
});
