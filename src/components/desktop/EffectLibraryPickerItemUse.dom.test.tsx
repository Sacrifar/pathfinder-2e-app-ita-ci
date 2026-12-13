// @vitest-environment happy-dom
/**
 * Mantello del Pipistrello nel selettore degli effetti: con l'uso del giorno speso il tasto «Attiva» è spento e dice perché.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { ActiveEffect, Character, EquippedItem } from '../../types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Mod = {
    createEmptyCharacter: () => Character;
    EffectLibraryPicker: React.FC<{ character: Character; onActivate: (e: ActiveEffect) => void }>;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    cloakId: string;
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    const types = await import('../../types');
    const picker = await import('./EffectLibraryPicker');
    const lang = await import('../../hooks/useLanguage');
    const i18n = await import('../../data/i18n');
    const loader = await import('../../data/pf2e-loader');
    await i18n.loadContentTranslations();
    m = {
        createEmptyCharacter: types.createEmptyCharacter as () => Character, EffectLibraryPicker: picker.EffectLibraryPicker, LanguageProvider: lang.LanguageProvider,
        cloakId: loader.getGear().find(i => i.name === 'Cloak of the Bat')!.id,
    };
}, 90_000);

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
    try { localStorage.clear(); } catch { /* nessun localStorage */ }
});

/** Apre il selettore e sceglie le ali (suggerite dal mantello); `spent` = usi già spesi sul mantello */
async function openWings(spent: boolean): Promise<{ disabled: boolean; note: string }> {
    try { localStorage.setItem('pf2e-language', 'it'); } catch { /* ignorato */ }
    const cloak = { id: m.cloakId, instanceId: 'i-cloak', name: 'Cloak of the Bat', bulk: 0, quantity: 1, invested: true, ...(spent ? { grantedSpellCasts: { gfPjmG6Fe6D3MFjl: 1 } } : {}) } as EquippedItem;
    const character = { ...m.createEmptyCharacter(), equipment: [cloak] };
    await act(async () => { root.render(<m.LanguageProvider><m.EffectLibraryPicker character={character} onActivate={() => undefined} /></m.LanguageProvider>); });
    const row = container.querySelector<HTMLElement>('.effect-library-suggested .effect-library-row');
    expect(row, 'le ali fra i suggeriti').not.toBeNull();
    await act(async () => { row!.click(); });
    return {
        disabled: container.querySelector<HTMLButtonElement>('.form-actions .add-btn')!.disabled,
        note: container.querySelector('[data-testid="effect-item-spent"]')?.textContent ?? '',
    };
}

describe('ali del Mantello nel selettore degli effetti', () => {
    it('con l\'uso disponibile «Attiva» è acceso', async () => {
        expect(await openWings(false)).toEqual({ disabled: false, note: '' });
    });
    it('con l\'uso speso «Attiva» è spento e dice perché', async () => {
        expect(await openWings(true)).toEqual({ disabled: true, note: "L'uso giornaliero dell'oggetto è già speso" });
    });
});
