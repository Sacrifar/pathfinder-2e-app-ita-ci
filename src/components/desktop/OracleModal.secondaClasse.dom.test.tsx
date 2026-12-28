// @vitest-environment happy-dom
/**
 * Voce 5 di docs/report/fix-concessioni-residui.md: la finestra dell'Oracolo per un Oracolo come seconda classe. La si apre da
 * ClassModalHost, come in scheda, che le passa la proiezione sulla seconda classe (secondaryClassModalView).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Character } from '../../types';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
type Mod = {
    ClassModalHost: typeof import('./ClassModalHost').ClassModalHost;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    build: (first: string, second: string | undefined, extra: Partial<Character>) => Character;
};
let m: Mod;

beforeAll(async () => {
    const host = await import('./ClassModalHost');
    await import('./OracleModal'); // the host loads it lazily: already there when the menu is clicked
    const lang = await import('../../hooks/useLanguage');
    const types = await import('../../types');
    const meta = await import('../../data/classMetadata');
    const { recalculateCharacter } = await import('../../utils/characterRecalculator');
    const { initializeSpellcastingForClass } = await import('../../utils/spellcastingInitializer');
    const build = (first: string, second: string | undefined, extra: Partial<Character>) => {
        const c = types.createEmptyCharacter();
        return recalculateCharacter(initializeSpellcastingForClass({
            ...c, id: 'pg', level: 3, classId: meta.getClassIdByName(first)!,
            ...(second ? { secondaryClassId: meta.getClassIdByName(second)!, variantRules: { ...c.variantRules, dualClass: true } } : {}),
            ...extra,
        }));
    };
    m = { ClassModalHost: host.ClassModalHost, LanguageProvider: lang.LanguageProvider, build };
}, 300_000);

beforeEach(() => {
    try { localStorage.clear(); localStorage.setItem('pf2e-language', 'en'); } catch { /* nessun localStorage */ }
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    // With isolate: false the DOM files of a worker share the storage: the language must not reach the next one
    try { localStorage.clear(); } catch { /* nessun localStorage */ }
});

/** The skill badges of the Oracle window's Overview, opened as the sheet does (`menu`: two class windows, so one is chosen first) */
async function skillsShown(character: Character, menu: boolean) {
    await act(async () => {
        root.render(<m.LanguageProvider><m.ClassModalHost character={character} isOpen onClose={() => undefined} onCharacterUpdate={() => undefined} /></m.LanguageProvider>);
    });
    const button = [...document.body.querySelectorAll('button')].find(b => b.textContent === 'Oracle');
    expect(!!button, 'menu delle finestre di classe').toBe(menu);
    if (button) await act(async () => { button.click(); });
    await act(async () => { await new Promise(r => setTimeout(r, 0)); });
    expect(document.body.querySelector('.oracle-modal-content'), 'finestra aperta').toBeTruthy();
    return [...document.body.querySelectorAll('.skill-badge')].map(e => (e.textContent ?? '').replace(/, /g, ''));
}

describe('finestra dell\'Oracolo, seconda classe', () => {
    const lored = { oracleMysteryLore: 'Warfare' };

    it.each(['Fighter', 'Sorcerer'])('%s + Oracolo: elenca il mistero della seconda classe e la Lore scelta', async first => {
        const c = m.build(first, 'Oracle', { secondaryClassSpecializationId: 'mystery_lore', ...lored });
        expect(await skillsShown(c, true)).toEqual(['Occultism', 'Warfare Lore']);
    });

    it('Oracolo come prima classe: come prima', async () => {
        const c = m.build('Oracle', undefined, { classSpecializationId: 'mystery_lore', ...lored });
        expect(await skillsShown(c, false)).toEqual(['Occultism', 'Warfare Lore']);
    });
});
