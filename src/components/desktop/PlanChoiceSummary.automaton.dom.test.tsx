// @vitest-environment happy-dom
/**
 * B601 (DOM reale): le sotto-scelte di Lesser Augmentation (abilità di Automaton Lore, resistenza di Magical Resistance)
 * compaiono solo dopo aver scelto la miglioria; prima c'è solo la scelta della miglioria.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Character } from '../../types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Mod = {
    build: (choices: string[]) => Character;
    PlanChoiceSummary: React.FC<{ character: Character; featSlugs?: string[] }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    const types = await import('../../types');
    const data = await import('../../data');
    const loader = await import('../../data/pf2e-loader');
    const recalc = await import('../../utils/characterRecalculator');
    const summary = await import('./PlanChoiceSummary');
    const lang = await import('../../hooks/useLanguage');
    const feat = (name: string) => loader.getFeats().find(f => f.name === name)!;
    const entry = (name: string, level: number, choices: string[]) => ({
        featId: feat(name).rawId || feat(name).id, level, source: 'ancestry' as const, slotType: 'ancestry' as const, choices,
    });
    m = {
        build: choices => recalc.recalculateCharacter({
            ...types.createEmptyCharacter(),
            classId: data.classes.find(c => c.name === 'Fighter')!.id,
            ancestryId: data.ancestries.find(a => a.name === 'Automaton')!.id,
            level: 9,
            feats: [entry('Magical Resistance', 5, ['cold']), entry('Lesser Augmentation', 9, choices)],
        } as Character),
        PlanChoiceSummary: summary.PlanChoiceSummary,
        LanguageProvider: lang.LanguageProvider,
    };
});
beforeEach(() => {
    try { localStorage.setItem('language', 'en'); } catch { /* sin localStorage */ }
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => { act(() => root.unmount()); container.remove(); });

const rows = async (choices: string[]) => {
    await act(async () => {
        root.render(<m.LanguageProvider><m.PlanChoiceSummary character={m.build(choices)} featSlugs={['lesser-augmentation']} /></m.LanguageProvider>);
    });
    // The plan is warmed in slices: wait until the slots are there
    for (let i = 0; i < 40 && !container.querySelector('.plan-choice-summary strong'); i++) {
        await act(async () => { await new Promise(r => setTimeout(r, 50)); });
    }
    return container.querySelectorAll('.plan-choice-summary p strong').length;
};

describe('Lesser Augmentation: sub-choices follow the picked enhancement', () => {
    it('no pick: only the enhancement choice is listed', async () => {
        expect(await rows([])).toBe(1);
    });
    it('Magical Resistance picked: its resistance sub-choice appears, Automaton Lore sub-choice stays hidden', async () => {
        expect(await rows(['magical-resistance'])).toBe(2);
        expect(container.textContent).not.toContain('Automaton Lore');
    });
});
