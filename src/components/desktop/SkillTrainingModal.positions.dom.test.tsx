// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { getClassIdByName } from '../../data/classMetadata';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { getSkillTrainingSlotPicks, getSkillTrainingSlots, setSkillTrainingSlotPick } from '../../utils/skillTrainingSlots';
import { SkillTrainingModal } from './SkillTrainingModal';

vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));
afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
});

it.each([
    ['senza modifiche', [], ['', '', 'Nature']],
    ['aggiungendo nella prima libera', ['Arcana'], ['Arcana', '', 'Nature']],
    ['svuotando la prima', ['Arcana', 'Arcana'], ['', '', 'Nature']],
] as const)('Applica conserva Natura nella Scelta 3 anche dopo la riapertura, %s', async (_, clicks, expected) => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'en');
    const base = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')! });
    const c = recalculateCharacter({ ...base, manualSkillTraining: setSkillTrainingSlotPick(base, 2, 'Nature') });
    const container = document.createElement('div');
    const root = createRoot(container);
    let saved: string[] | undefined;
    try {
        await act(async () => {
            root.render(<LanguageProvider><SkillTrainingModal character={c} onClose={() => undefined}
                onApply={(_, manual) => { saved = manual; }} /></LanguageProvider>);
        });
        expect(container.querySelector('.skill-info-row.selected .info-value')?.textContent).toBe(`1/${getSkillTrainingSlots(c).totalSlots}`);
        for (const name of clicks) {
            const button = Array.from(container.querySelectorAll<HTMLButtonElement>('.skill-option'))
                .find(b => b.querySelector('.skill-name')?.textContent === name)!;
            await act(async () => { button.click(); });
        }
        await act(async () => { container.querySelector<HTMLButtonElement>('.modal-btn-primary')!.click(); });
        expect(saved).toEqual(expected);
        const reopened = prepareStoredCharacter(JSON.parse(JSON.stringify({ ...c, manualSkillTraining: saved })));
        expect(getSkillTrainingSlotPicks(reopened)[2]).toBe('Nature');
        expect(reopened.skills.find(s => s.name === 'Nature')?.proficiency).toBe('trained');
    } finally {
        await act(async () => { root.unmount(); });
    }
});
