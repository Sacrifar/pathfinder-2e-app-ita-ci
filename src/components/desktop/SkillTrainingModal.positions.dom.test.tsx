// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { getClassIdByName } from '../../data/classMetadata';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter } from '../../types';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { getFeatPlanChoices } from '../../utils/featPlanChoices';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { applySkillTraining } from '../../utils/skillActions';
import { getSkillTrainingSlotPicks, getSkillTrainingSlots, setSkillTrainingSlotPick } from '../../utils/skillTrainingSlots';
import { SkillTrainingModal } from './SkillTrainingModal';

vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));
afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
});

it('tolta Società, si può scegliere Acrobazia e applicare nella stessa finestra', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    const rogue = recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 1,
        classSpecializationId: 'racket_eldritch_trickster', abilityBaseScores: { int: 14 },
        eldritchTricksterArchetype: 'witch', manualSkillTraining: ['Society'],
    });
    const labels = { language: 'en' as const, t: (key: string) => key, getName: (e: { name: string }) => e.name };
    const patron = getFeatPlanChoices(rogue, labels).find(b => b.id.endsWith('-patron'))!.select(rogue, 'choir-politic');
    const c = getFeatPlanChoices(patron, labels).find(b => b.id.endsWith('-grantPick_0'))!.select(patron, 'Acrobatics');
    const container = document.createElement('div');
    const root = createRoot(container);
    const button = (name: string) => Array.from(container.querySelectorAll<HTMLButtonElement>('.skill-option'))
        .find(b => b.querySelector('.skill-name')?.textContent === name)!;
    const apply = vi.fn<typeof applySkillTraining>();
    try {
        await act(async () => {
            root.render(<LanguageProvider><SkillTrainingModal character={c} onClose={() => undefined}
                onApply={(...args) => apply(c, ...args)} /></LanguageProvider>);
        });
        expect(button('Società').classList.contains('selected')).toBe(true);
        expect(button('Acrobazia').disabled).toBe(true);
        expect(container.querySelectorAll('.skill-option.selected')).toHaveLength(1);
        await act(async () => { button('Società').click(); });
        expect(button('Acrobazia').disabled).toBe(false);
        await act(async () => { button('Acrobazia').click(); });
        await act(async () => { container.querySelector<HTMLButtonElement>('.modal-btn-primary')!.click(); });
        expect(apply).toHaveBeenCalledOnce();
        const saved = applySkillTraining(...apply.mock.calls[0]);
        expect(saved.manualSkillTraining).toEqual(['Acrobatics']);
        for (const name of ['Society', 'Acrobatics']) {
            expect(saved.skills.find(s => s.name === name)?.proficiency).toBe('trained');
        }
    } finally {
        await act(async () => { root.unmount(); });
    }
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
