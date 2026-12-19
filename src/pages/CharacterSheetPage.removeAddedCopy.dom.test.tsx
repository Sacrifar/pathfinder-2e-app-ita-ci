// @vitest-environment happy-dom
/**
 * QA n255: «Rimuovi» da una riga «Talento aggiunto» di un talento ripetibile toglie la copia di quella riga, non quella nello slot.
 * Le righe sono quelle vere del piano (buildLevelSections); layout e browser dei talenti sono stub.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createEmptyCharacter, type Character } from '../types/character';
import { getClassIdByName } from '../data/classMetadata';
import { getBackgrounds } from '../data/pf2e-loader';
import { backgroundItemFeatIds } from '../utils/backgroundItemFeats';
import { _resetCharacterStorageForTests, upsertCharacter } from '../utils/characterStorage';

const seen = vi.hoisted(() => ({ character: null as unknown }));

vi.mock('../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (k: string) => k, language: 'en' }),
    useLocalizedName: () => (e: { name: string }) => e.name,
}));
vi.mock('../hooks/useTurnEffects', () => ({ useTurnEffects: () => undefined }));
vi.mock('../hooks/useAllyEffectsReconcile', () => ({ useAllyEffectsReconcile: () => undefined }));
vi.mock('../components/desktop/SheetInitiativePanel', () => ({ SheetInitiativePanel: () => null }));
vi.mock('../components/desktop', async () => {
    const { buildLevelSections } = await import('../components/desktop/levelSections');
    const Null = () => null;
    return {
        DesktopCharacterLayout: (p: { character: Character; onOpenFeatBrowser: unknown }) => {
            seen.character = p.character;
            const rows = buildLevelSections({
                character: p.character, t: (k: string) => k, language: 'en', getName: (e: { name: string }) => e.name,
                choiceSummary: () => '', ancestryName: '', className: '', secondaryClassName: null, backgroundName: '', heritageName: '',
                selectedAncestry: undefined, selectedBackground: undefined, selectedClass: undefined,
                onOpenSelection: () => undefined, onOpenFeatBrowser: p.onOpenFeatBrowser, openChoiceModal: () => undefined,
            } as unknown as Parameters<typeof buildLevelSections>[0]).flatMap(s => s.choices).filter(r => r.id.startsWith('addedFeat-'));
            const open = p.onOpenFeatBrowser as (id: string, level?: number, index?: number) => void;
            return <div>
                {rows.map((r, i) => <button key={r.id} data-testid={`added-${i}`} onClick={r.onClick} />)}
                {p.character.feats.map((f, i) => <button key={i} data-testid={`entry-${i}`} onClick={() => open(f.featId, undefined, i)} />)}
            </div>;
        },
        AncestryBrowser: Null, HeritageBrowser: Null, BackgroundBrowser: Null, ClassBrowser: Null, AbilityBoostModal: Null,
        SkillTrainingModal: Null, LevelUpBoostModal: Null, SkillIncreaseModal: Null, CustomSlotsModal: Null,
        TacticBrowser: Null, IntBonusSkillModal: Null, HeritageFeatModal: Null,
        FeatBrowser: (p: { preSelectedFeatId: string; onRemove: (id: string) => void; onClose: () => void }) => (
            <button data-testid="remove" onClick={() => { p.onRemove(p.preSelectedFeatId); p.onClose(); }} />
        ),
    };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const click = async (testId: string) => {
    await act(async () => { (container.querySelector(`[data-testid="${testId}"]`) as HTMLElement).click(); });
};
const picks = () => (seen.character as Character).feats.filter(f => f.featId === 'skill-training').map(f => f.choices?.[0]);

describe('CharacterSheetPage: «Rimuovi» su un talento ripetibile aggiunto', () => {
    beforeEach(async () => {
        localStorage.clear();
        _resetCharacterStorageForTests();
        const copy = (skill: string) => ({ featId: 'skill-training', level: 8, source: 'skill' as const, slotType: 'skill' as const, choices: [skill] });
        upsertCharacter({
            ...createEmptyCharacter(), id: 'pg-copie', name: 'Prova', classId: getClassIdByName('Fighter')!, level: 8,
            feats: [copy('acrobatics'), copy('arcana'), copy('athletics')],
        });
        container = document.createElement('div');
        document.body.appendChild(container);
        await mount();
    });

    async function mount() {
        root = createRoot(container);
        const { default: CharacterSheetPage } = await import('./CharacterSheetPage');
        await act(async () => {
            root.render(
                <MemoryRouter initialEntries={['/sheet/pg-copie']}>
                    <Routes><Route path="/sheet/:id" element={<React.Suspense fallback={null}><CharacterSheetPage /></React.Suspense>} /></Routes>
                </MemoryRouter>,
            );
        });
    }

    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        document.body.innerHTML = '';
        localStorage.clear();
        _resetCharacterStorageForTests();
    });

    it('dalla riga della copia del background «Rimuovi» toglie la copia del giocatore (quella di origine torna sempre)', async () => {
        const background = getBackgrounds().find(b => backgroundItemFeatIds(b).includes('assurance'))!;
        await act(async () => { root.unmount(); });
        _resetCharacterStorageForTests();
        localStorage.clear();
        upsertCharacter({
            ...createEmptyCharacter(), id: 'pg-copie', name: 'Prova', classId: getClassIdByName('Fighter')!, level: 2, backgroundId: background.id,
            feats: [
                { featId: 'assurance', level: 2, source: 'skill', slotType: 'skill', choices: ['arcana'] },
                { featId: 'assurance', level: 1, source: 'bonus' },
            ],
        });
        await mount();
        const sources = () => (seen.character as Character).feats.filter(f => f.featId === 'assurance').map(f => f.source);
        expect(sources()).toEqual(['skill', 'bonus']);
        await click('entry-1');
        await click('remove');
        expect(sources()).toEqual(['bonus']);
    });

    it.each([
        [0, ['acrobatics', 'athletics']],
        [1, ['acrobatics', 'arcana']],
    ])('la riga aggiunta %i toglie la sua copia', async (row, left) => {
        expect(picks()).toEqual(['acrobatics', 'arcana', 'athletics']);
        await click(`added-${row}`);
        await click('remove');
        expect(picks()).toEqual(left);
    });
});
