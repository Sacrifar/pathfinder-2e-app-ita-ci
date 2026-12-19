// @vitest-environment happy-dom
/**
 * Lotto H9c (difetto del QA di H9b a 375 px): con il chunk di una tab mancante (vecchia build dopo un deploy) il layout mobile non ha il boundary per tab del desktop: l'errore saliva
 * al boundary della rotta e il ripiego prendeva il posto di TUTTA la scheda (nessuna tab, nessun nome, nessun modo di cambiare tab). Ora il riquadro locale sta nel pannello della tab
 * (`resetKey` = tab attiva): barra delle tab e intestazione restano, le altre tab si aprono.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import React, { act, lazy, Suspense, type ComponentProps } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import type { Character } from '../../types';
import * as diceRollerModule from '../../hooks/useDiceRoller';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// La pagina non è «appena aperta»: niente ricaricamento da soli, vale il ripiego locale
vi.mock('../../utils/chunkRecoveryRuntime', async importOriginal => ({ ...(await importOriginal<object>()), reportChunkFailure: () => 'notice' }));
// Il chunk del modale del Guerriero manca (vecchia build dopo un deploy)
vi.mock('../desktop/lazyComponents', async importOriginal => {
    const { lazy } = await import('react');
    return { ...(await importOriginal<object>()), FighterModal: lazy(() => Promise.reject(new Error('Failed to fetch dynamically imported module: https://x/assets/js/FighterModal-abc.js'))) };
});

type Sheet = typeof import('./MobileCharacterSheet').MobileCharacterSheet;
type Mod = {
    MobileCharacterSheet: Sheet;
    LanguageProvider: React.FC<{ children: React.ReactNode }>;
    ChunkBoundary: typeof import('../common/ChunkBoundary').ChunkBoundary;
    createEmptyCharacter: () => Character;
    en: Record<string, string>;
};
let m: Mod;
let container: HTMLDivElement;
let root: Root;

beforeAll(async () => {
    const types = await import('../../types');
    const sheet = await import('./MobileCharacterSheet');
    const lang = await import('../../hooks/useLanguage');
    const en = await import('../../i18n/en');
    const boundary = await import('../common/ChunkBoundary');
    m = {
        MobileCharacterSheet: sheet.MobileCharacterSheet, LanguageProvider: lang.LanguageProvider, ChunkBoundary: boundary.ChunkBoundary,
        createEmptyCharacter: types.createEmptyCharacter as () => Character, en: en.en as Record<string, string>,
    };
}, 300_000);

beforeEach(() => {
    vi.spyOn(diceRollerModule, 'useDiceRoller').mockImplementation((() => ({ rollDice: vi.fn() })) as never);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try { localStorage.clear(); localStorage.setItem('pf2e-language', 'en'); } catch { /* nessun localStorage */ }
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    vi.restoreAllMocks();
    act(() => { root.unmount(); });
    container.remove();
    document.body.innerHTML = '';
    try { localStorage.clear(); } catch { /* nessun localStorage */ }
});

const hero = (): Character => ({ ...m.createEmptyCharacter(), id: 'h9c', name: 'Hero H9c', classId: 'some-class', level: 2, feats: [] } as unknown as Character);
const missingPanel = () => {
    const Missing = lazy(() => Promise.reject(new Error('Failed to fetch dynamically imported module: https://x/assets/js/ActionsPanel-abc.js')));
    return <Suspense fallback={null}><Missing /></Suspense>;
};
const tabButton = (key: string) => [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(b => b.textContent === m.en[`mobileSheet.tab.${key}`])!;

describe('Layout mobile: chunk di una tab mancante', () => {
    it('tab Azioni senza chunk: riquadro locale nel pannello, intestazione e barra delle tab restano, le altre tab si aprono', async () => {
        localStorage.setItem('pf2e-mobile-sheet-tabs',JSON.stringify([['h9c', 'actions']]));
        await act(async () => {
            // Come in App.tsx: un boundary della rotta sopra la scheda. Prima del fix il ripiego prendeva il posto di tutta la scheda.
            root.render(<MemoryRouter><m.LanguageProvider><m.ChunkBoundary resetKey="/sheet/h9c"><m.MobileCharacterSheet
                character={hero()} onCharacterUpdate={vi.fn()} onOpenSelection={vi.fn()} onMenuClick={vi.fn()} onClassClick={vi.fn()}
                onRest={vi.fn()} onAddCondition={vi.fn()} onAddBuff={vi.fn()} onSkillClick={vi.fn()}
                sections={[{ level: 2, choices: [] }]} skills={[]} ac={10} perception={0}
                panels={{ actions: missingPanel(), offense: <p data-testid="offense-panel">offense</p> }}
            /></m.ChunkBoundary></m.LanguageProvider></MemoryRouter>);
        });
        await act(async () => { await Promise.resolve(); });
        // il tab «Azioni» è quello attivo e il suo chunk manca
        expect(tabButton('actions')?.getAttribute('aria-selected'), 'tab Azioni attivo').toBe('true');
        expect(container.querySelector('.mobile-sheet-content [data-testid="chunk-fallback"]'), 'riquadro locale dentro il pannello della tab').toBeTruthy();
        expect(container.querySelector('.mobile-sheet-header h1')?.textContent, 'intestazione con il nome').toContain('Hero H9c');
        expect(container.querySelectorAll('[role="tab"]').length, 'barra delle tab').toBeGreaterThan(3);
        // un'altra tab si apre e il riquadro sparisce
        await act(async () => { tabButton('offense').click(); });
        expect(container.querySelector('[data-testid="offense-panel"]'), 'altra tab apribile').toBeTruthy();
        expect(container.querySelector('[data-testid="chunk-fallback"]')).toBeNull();
    });

    it('modale di classe (aperto dal tasto «Meccaniche di classe» di Creazione) senza chunk: la scheda resta, nessun riquadro intero', async () => {
        const { ClassModalHost } = await import('../desktop/ClassModalHost');
        const { getClassIdByName } = await import('../../data/classMetadata');
        const fighter = { ...hero(), classId: getClassIdByName('Fighter') } as Character;
        await act(async () => {
            root.render(<m.LanguageProvider><m.ChunkBoundary resetKey="/sheet/h9c">
                <div data-testid="sheet-rest">resto della scheda</div>
                <ClassModalHost character={fighter} isOpen onClose={vi.fn()} onCharacterUpdate={vi.fn()} />
            </m.ChunkBoundary></m.LanguageProvider>);
        });
        await act(async () => { await Promise.resolve(); });
        expect(container.querySelector('[data-testid="sheet-rest"]'), 'la scheda c\'è ancora').toBeTruthy();
        expect(container.querySelector('[data-testid="chunk-fallback"]'), 'nessun riquadro che prende il posto della scheda').toBeNull();
    });
});
