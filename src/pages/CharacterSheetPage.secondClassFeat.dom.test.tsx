// @vitest-environment happy-dom
/**
 * Dual Class: lo slot del talento di classe della seconda classe nella pagina della scheda. La riga del piano apre il selettore
 * 'secondClassFeat': il FeatBrowser riceve la seconda classe (non la prima) e la scelta si salva con `slotType: 'secondClass'`.
 * Riaperto da un talento di quello slot, il selettore e' di nuovo quello della seconda classe. Componenti pesanti sostituiti da stub.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createEmptyCharacter } from '../types/character';
import type { Character } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { getClassIdByName } from '../data/classMetadata';
import { _resetCharacterStorageForTests, upsertCharacter } from '../utils/characterStorage';

const seen = vi.hoisted(() => ({ browserProps: null as null | Record<string, unknown>, character: null as null | Character }));

vi.mock('../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (k: string) => k, language: 'en' }),
    useLocalizedName: () => (e: { name: string }) => e.name,
}));
vi.mock('../hooks/useTurnEffects', () => ({ useTurnEffects: () => undefined }));
vi.mock('../hooks/useAllyEffectsReconcile', () => ({ useAllyEffectsReconcile: () => undefined }));
vi.mock('../components/desktop/SheetInitiativePanel', () => ({ SheetInitiativePanel: () => null }));
vi.mock('../components/desktop', () => {
    const Null = () => null;
    return {
        DesktopCharacterLayout: (p: { character: Character; onOpenSelection: (t: string, l?: number, s?: number) => void; onOpenFeatBrowser: (id: string, l?: number, i?: number) => void }) => {
            seen.character = p.character;
            const entryIndex = p.character.feats.findIndex(f => f.slotType === 'secondClass');
            return (
                <div>
                    <button data-testid="open-second-slot" onClick={() => p.onOpenSelection('secondClassFeat', 2, 0)} />
                    <button data-testid="open-second-entry" onClick={() => p.onOpenFeatBrowser(p.character.feats[entryIndex].featId, 2, entryIndex)} />
                </div>
            );
        },
        AncestryBrowser: Null, HeritageBrowser: Null, BackgroundBrowser: Null, ClassBrowser: Null, AbilityBoostModal: Null,
        SkillTrainingModal: Null, LevelUpBoostModal: Null, SkillIncreaseModal: Null, CustomSlotsModal: Null,
        TacticBrowser: Null, IntBonusSkillModal: Null, HeritageFeatModal: Null,
        FeatBrowser: (p: Record<string, unknown> & { onSelect: (f: unknown, s: string) => void }) => {
            seen.browserProps = p;
            return <button data-testid="pick" onClick={() => p.onSelect((globalThis as { __feat?: unknown }).__feat, 'class')} />;
        },
    };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const click = async (testId: string) => {
    await act(async () => { (container.querySelector(`[data-testid="${testId}"]`) as HTMLElement).click(); });
};

describe('CharacterSheetPage: slot del talento della seconda classe (Classe Doppia)', () => {
    beforeEach(async () => {
        localStorage.clear();
        _resetCharacterStorageForTests();
        seen.browserProps = null;
        const fighterFeat = getFeats().find(f => f.category === 'class' && f.level === 2 && f.traits.includes('fighter') && !f.traits.includes('archetype'))!;
        (globalThis as { __feat?: unknown }).__feat = fighterFeat;
        const base = createEmptyCharacter();
        upsertCharacter({
            ...base, id: 'pg-dc-slot', name: 'Prova', level: 3, classId: getClassIdByName('Cleric')!, secondaryClassId: getClassIdByName('Fighter')!,
            variantRules: { ...base.variantRules, dualClass: true },
        });
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        const { default: CharacterSheetPage } = await import('./CharacterSheetPage');
        await act(async () => {
            root.render(
                <MemoryRouter initialEntries={['/sheet/pg-dc-slot']}>
                    <Routes><Route path="/sheet/:id" element={<React.Suspense fallback={null}><CharacterSheetPage /></React.Suspense>} /></Routes>
                </MemoryRouter>,
            );
        });
    });

    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
        document.body.innerHTML = '';
        localStorage.clear();
        _resetCharacterStorageForTests();
    });

    it('la riga apre il selettore della seconda classe, la scelta va nello slot della seconda classe, riaperto dal talento torna li\'', async () => {
        const fighterId = getClassIdByName('Fighter');
        await click('open-second-slot');
        expect(seen.browserProps?.classId).toBe(fighterId);
        expect(seen.browserProps?.filterCategory).toBe('class');
        expect(seen.browserProps?.kindTitle).toBe('builder.secondClassFeat'.replace('{class}', 'Fighter'));
        // «Svuota» lavora sui posti della seconda classe (filterCategory 'class' direbbe quelli della prima)
        expect(seen.browserProps?.clearSlotType).toBe('secondClass');
        await click('pick');
        const feat = (globalThis as { __feat?: { id: string; rawId?: string } }).__feat!;
        const entry = seen.character!.feats.find(f => f.featId === (feat.rawId || feat.id));
        expect(entry).toMatchObject({ slotType: 'secondClass', level: 2, source: 'class' });
        // riaperto dal talento gia' scelto: selettore della seconda classe, non della prima
        seen.browserProps = null;
        await click('open-second-entry');
        const reopened = seen.browserProps as Record<string, unknown> | null;
        expect(reopened?.classId).toBe(fighterId);
        expect(reopened?.kindTitle).toBeDefined();
    });
});
