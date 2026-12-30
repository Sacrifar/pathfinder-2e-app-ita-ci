// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { backgrounds } from '../../data';
import { getClassIdByName } from '../../data/classMetadata';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types';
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

it('Guerriero Leggendario: Acrobazia e Atletica sono fisse, i tre posti liberi e nessuna scelta di classe da fare', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    const c = recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, classSkillChoice: 'athletics',
        manualSkillTraining: ['Acrobatics'], fighterWarriorOfLegend: 'slashing',
    });
    const container = document.createElement('div');
    const root = createRoot(container);
    try {
        await act(async () => {
            root.render(<LanguageProvider><SkillTrainingModal character={c} onClose={() => undefined} onApply={() => undefined} /></LanguageProvider>);
        });
        const texts = (selector: string) => Array.from(container.querySelectorAll(selector)).map(e => e.textContent);
        expect(texts('.skill-info-row.selected .info-value')).toEqual(['0/3']);
        expect(texts('.skill-chip.auto-trained .skill-name')).toEqual(['Acrobazia', 'Atletica']);
        expect(texts('.skill-option.fixed .skill-name')).toEqual(['Acrobazia', 'Atletica']);
        expect(texts('.plan-choice-summary p')).toEqual([]);
    } finally {
        await act(async () => { root.unmount(); });
    }
});

describe('la fonte di un\'abilità cambia mentre la finestra è aperta', () => {
    const raider = backgrounds.find(b => b.name === 'Ulfen Raider')!.id;
    const free = recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, manualSkillTraining: ['Arcana', 'Intimidation'] });
    const withRaider = (c: Character) => recalculateCharacter({ ...c, backgroundId: raider });
    const withoutRaider = (c: Character) => recalculateCharacter({ ...c, backgroundId: '' });

    /** Passi: una scheda nuova arriva alla finestra aperta, oppure un clic su un'abilità; alla fine «Applica» */
    async function run(start: Character, ...steps: Array<string | ((c: Character) => Character)>) {
        vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
        localStorage.setItem('pf2e-language', 'en');
        const container = document.createElement('div');
        const root = createRoot(container);
        let c = start;
        const show = () => act(async () => {
            root.render(<LanguageProvider><SkillTrainingModal character={c} onClose={() => undefined}
                onApply={(...args) => { c = applySkillTraining(c, ...args); }} /></LanguageProvider>);
        });
        const selected = () => Array.from(container.querySelectorAll('.skill-option.selected .skill-name')).map(e => e.textContent);
        const seen: Array<Array<string | null>> = [];
        try {
            await show();
            for (const step of steps) {
                if (typeof step === 'string') {
                    await act(async () => { container.querySelector<HTMLButtonElement>(`[data-testid="train-${step}"]`)!.click(); });
                } else {
                    c = step(c);
                    await show();
                }
                seen.push(selected());
            }
            await act(async () => { container.querySelector<HTMLButtonElement>('.modal-btn-primary')!.click(); });
        } finally {
            await act(async () => { root.unmount(); });
        }
        return { saved: c, seen };
    }

    it('la fonte se ne va: la scelta nascosta ricompare e resta dopo «Applica»', async () => {
        const { saved, seen } = await run(withRaider(free), withoutRaider);
        expect(seen).toEqual([['Arcana', 'Intimidation']]);
        expect(saved.manualSkillTraining).toEqual(['Arcana', 'Intimidation']);
    });

    it('la fonte arriva: la scelta si nasconde e si salva una volta sola, anche con altre scelte cambiate', async () => {
        const { saved, seen } = await run(free, 'nature', withRaider);
        expect(seen[seen.length - 1]).toEqual(['Arcana', 'Nature']);
        expect(saved.manualSkillTraining).toEqual(['Arcana', 'Intimidation', 'Nature']);
    });

    it('la fonte arriva e se ne va: tutto com\'era, con le scelte fatte nel frattempo', async () => {
        const { saved } = await run(free, withRaider, 'nature', withoutRaider);
        expect(getSkillTrainingSlotPicks(saved).sort()).toEqual(['Arcana', 'Intimidation', 'Nature']);
    });

    it('una scelta tolta prima che la fonte arrivi non torna', async () => {
        const { saved } = await run(free, 'intimidation', withRaider);
        expect(saved.manualSkillTraining).toEqual(['Arcana']);
        expect(getSkillTrainingSlotPicks(withoutRaider(saved))).toEqual(['Arcana', '', '']);
    });

    it('le scelte arrivate da fuori restano, se nella finestra non si è toccato nulla', async () => {
        const { saved } = await run(free, c => recalculateCharacter({ ...c, manualSkillTraining: ['Medicine'] }));
        expect(saved.manualSkillTraining).toEqual(['Medicine']);
    });
});

it('tolta Religione, si può scegliere Acrobazia e applicare nella stessa finestra', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.setItem('pf2e-language', 'it');
    const rogue = recalculateCharacter({
        ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level: 1,
        classSpecializationId: 'racket_eldritch_trickster', abilityBaseScores: { int: 14 },
        eldritchTricksterArchetype: 'witch', manualSkillTraining: ['Religion'],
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
        expect(button('Religione').classList.contains('selected')).toBe(true);
        expect(button('Acrobazia').disabled).toBe(true);
        expect(container.querySelectorAll('.skill-option.selected')).toHaveLength(1);
        await act(async () => { button('Religione').click(); });
        expect(button('Acrobazia').disabled).toBe(false);
        await act(async () => { button('Acrobazia').click(); });
        await act(async () => { container.querySelector<HTMLButtonElement>('.modal-btn-primary')!.click(); });
        expect(apply).toHaveBeenCalledOnce();
        const saved = applySkillTraining(...apply.mock.calls[0]);
        expect(saved.manualSkillTraining).toEqual(['Acrobatics']);
        for (const name of ['Religion', 'Acrobatics']) {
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
