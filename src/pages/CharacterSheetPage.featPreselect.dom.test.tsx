// @vitest-environment happy-dom
/**
 * Basse C (rilievo 3): dopo aver scelto un talento dal browser aperto su un talento gia' scelto (preSelectedFeatId/Level),
 * il browser riaperto da un altro slot non deve ripartire dal talento/livello della scelta precedente.
 * Componenti pesanti sostituiti da stub: si osservano solo le props che la pagina passa al FeatBrowser.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { createEmptyCharacter } from '../types/character';
import { getFeats } from '../data/pf2e-loader';
import { _resetCharacterStorageForTests, upsertCharacter } from '../utils/characterStorage';

const seen = vi.hoisted(() => ({ browserProps: null as null | Record<string, unknown> }));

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
        DesktopCharacterLayout: (p: { onOpenSelection: (t: string, l?: number, s?: number) => void; onOpenFeatBrowser: (id: string, l?: number) => void }) => (
            <div>
                <button data-testid="open-feat" onClick={() => p.onOpenFeatBrowser((globalThis as { __featId?: string }).__featId as string, 4)} />
                <button data-testid="open-slot" onClick={() => p.onOpenSelection('classFeat', 2, 1)} />
                <button data-testid="open-slot-nolevel" onClick={() => p.onOpenSelection('classFeat')} />
            </div>
        ),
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

describe('CharacterSheetPage: preselezione del browser talenti dopo una scelta', () => {
    beforeEach(async () => {
        localStorage.clear();
        _resetCharacterStorageForTests();
        seen.browserProps = null;
        const feat = getFeats().find(f => f.category === 'class' && f.level === 1)!;
        (globalThis as { __featId?: string }).__featId = feat.id;
        (globalThis as { __feat?: unknown }).__feat = feat;
        upsertCharacter({ ...createEmptyCharacter(), id: 'pg-presel', name: 'Prova' });
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        const { default: CharacterSheetPage } = await import('./CharacterSheetPage');
        await act(async () => {
            root.render(
                <MemoryRouter initialEntries={['/sheet/pg-presel']}>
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

    it('aperto da un talento gia\' scelto il browser e\' preselezionato; dopo la scelta, da un altro slot riparte da zero', async () => {
        const featId = (globalThis as { __featId?: string }).__featId;
        await click('open-feat');
        expect(seen.browserProps?.preSelectedFeatId).toBe(featId);
        await click('pick');
        expect(container.querySelector('[data-testid="pick"]')).toBeNull();   // browser chiuso dalla scelta
        seen.browserProps = null;
        await click('open-slot');
        const reopened = seen.browserProps as Record<string, unknown> | null;
        expect(reopened).not.toBeNull();
        expect(reopened?.preSelectedFeatId).toBeNull();
    });

    // Il livello preselezionato (preSelectedFeatLevel) arriva al FeatBrowser solo come `titleLevel` (pickerTitleLevel), e quando lo slot ha un
    // livello (`selectionLevel`) questo vince su di lui: per osservarlo serve uno slot SENZA livello (test sotto). Qui si osserva il talento.
    it('aperto da un talento gia\' scelto e poi da uno slot SENZA chiudere (nessuna scelta): lo slot riparte da zero', async () => {
        const featId = (globalThis as { __featId?: string }).__featId;
        await click('open-feat');
        expect(seen.browserProps?.preSelectedFeatId).toBe(featId);
        await click('open-slot');   // il browser resta montato: si apre un altro slot al posto della preselezione
        expect(seen.browserProps?.preSelectedFeatId).toBeNull();
        // e riaprendo dal talento la preselezione torna (handleOpenFeatBrowser la imposta dopo)
        await click('open-feat');
        expect(seen.browserProps?.preSelectedFeatId).toBe(featId);
    });

    it('il livello della voce cliccata (titleLevel) non segue l\'utente a uno slot senza livello (nessuna scelta nel mezzo)', async () => {
        await click('open-feat');   // voce cliccata di livello 4 (nessuno slot con livello): il titolo porta quel livello
        expect(seen.browserProps?.titleLevel).toBe(4);
        await click('open-slot-nolevel');
        expect(seen.browserProps?.preSelectedFeatId).toBeNull();
        expect(seen.browserProps?.titleLevel).toBeNull();
    });
});
