// @vitest-environment happy-dom
/**
 * Mutageno Persistente sulla carta dell'effetto attivo (spunta «una volta al giorno») e fine dei mutageni con le preparazioni giornaliere
 * (Riposo lungo).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getEffectByName } from '../../data/effectLibrary';
import { getFeats } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { ActiveConditions } from './ActiveConditions';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
beforeAll(async () => { await loadContentTranslations(); });
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

const juggernaut = () => getEffectByName('Juggernaut Mutagen (Lesser)')!;
function alchemist(extra: Partial<Character> = {}): Character {
    const found = getFeats().find(f => f.id === 'persistent-mutagen')!;
    return recalculateCharacter({
        ...createEmptyCharacter(), id: 'alc', classId: getClassIdByName('Alchemist')!, classSpecializationId: 'tvdb1jkjl2bRZjSp', level: 16,
        feats: [{ featId: found.rawId || found.id, level: 16, source: 'class', slotType: 'class' }],
        ...extra,
    } as Character);
}

const noop = () => {};
async function card(c: Character, onMutagenAction: (id: string, action: string, checked?: boolean) => void): Promise<HTMLElement> {
    await act(async () => {
        // Senza tiri: i controlli sulla carta chiamano il padre, che li esegue
        root.render(<LanguageProvider><ActiveConditions character={c} onRemoveCondition={noop} onUpdateConditionValue={noop} onRemoveBuff={noop}
            onUpdateBuffDuration={noop} onMutagenAction={onMutagenAction} /></LanguageProvider>);
    });
    return container.querySelector('.library-effect-card') as HTMLElement;
}

describe('carta del mutageno: Mutageno Persistente', () => {
    it('la spunta chiede di estenderlo; accesa, la durata è «fino alle prossime preparazioni»', async () => {
        const set = vi.fn<(id: string, action: string, checked?: boolean) => void>();
        const drunk = alchemist({ activeEffects: [{ id: 'jug', effectId: juggernaut().id, roundsRemaining: 10 }] });
        let el = await card(drunk, set);
        expect(el.textContent).toContain('Mutageno Persistente');
        const box = el.querySelector('input[type="checkbox"]') as HTMLInputElement;
        expect(box.checked).toBe(false);
        await act(async () => { box.click(); });
        expect(set).toHaveBeenCalledWith('jug', 'persistent', true);

        el = await card(alchemist({ persistentMutagenUsed: true, activeEffects: [{ id: 'jug', effectId: juggernaut().id, persistent: true }] }), set);
        expect((el.querySelector('input[type="checkbox"]') as HTMLInputElement).checked).toBe(true);
        expect(el.textContent).toContain('Fino alle prossime preparazioni giornaliere');
        expect(el.textContent).not.toContain('1 minuto');
    });

    it('già usato oggi: la spunta è spenta e disattivata', async () => {
        const el = await card(alchemist({ persistentMutagenUsed: true, activeEffects: [{ id: 'jug', effectId: juggernaut().id, roundsRemaining: 10 }] }), vi.fn());
        const box = el.querySelector('input[type="checkbox"]') as HTMLInputElement;
        expect(box.disabled).toBe(true);
        expect(el.textContent).toContain('già usato oggi');
    });
});

describe('Riposo lungo', () => {
    it('chiude il mutageno persistente e ridà l\'uso', async () => {
        localStorage.setItem('pf2e-language', 'en');
        const onUpdate = vi.fn<(c: Character) => void>();
        const c = alchemist({ persistentMutagenUsed: true, activeEffects: [{ id: 'jug', effectId: juggernaut().id, persistent: true }] });
        await act(async () => { root.render(<LanguageProvider><RestModal character={c} onClose={noop} onCharacterUpdate={onUpdate} initialTab="long" /></LanguageProvider>); });
        const btn = Array.from(container.querySelectorAll('button')).find(b => /Take Long Rest/i.test(b.textContent ?? '')) as HTMLButtonElement;
        await act(async () => { btn.click(); });
        const after = onUpdate.mock.calls[0][0];
        expect(after.activeEffects ?? []).toEqual([]);
        expect(after.persistentMutagenUsed).toBeFalsy();
    });
});
