// @vitest-environment happy-dom
/**
 * DIF-1 (QA ondata 3, giro 2, gruppo H): un non incantatore con bastone, bacchetta o pergamena vede la linguetta «Incantesimi»
 * sulla scheda desktop (1440) e su quella del telefono (375); senza oggetti con incantesimi la linguetta non c'è.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { settleSheetPanels, signedOutSheet, unmountSheet } from './sheetPanelTestUtils';
import { readFileSync } from 'node:fs';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { migrateCharacter, type Character } from '../../types/character';
import { _resetCharacterStorageForTests } from '../../utils/characterStorage';
import { DesktopCharacterLayout } from './DesktopCharacterLayout';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(signedOutSheet);
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    _resetCharacterStorageForTests();
    window.matchMedia = window.matchMedia ?? ((() => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined })) as unknown as typeof window.matchMedia);
    Element.prototype.scrollIntoView = vi.fn();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    await unmountSheet(root);
    container.remove();
    localStorage.clear();
    _resetCharacterStorageForTests();
});

const fixture = (file: string): Character => migrateCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/${file}.json`, 'utf8')));

async function mount(character: Character, mobile: boolean) {
    await act(async () => {
        root.render(<MemoryRouter><LanguageProvider><DiceRollerProvider>
            <DesktopCharacterLayout character={character} onCharacterUpdate={vi.fn()} onOpenSelection={vi.fn()} mobile={mobile} />
        </DiceRollerProvider></LanguageProvider></MemoryRouter>);
    });
    if (mobile) await settleSheetPanels();
}
const tabLabels = (): string[] => Array.from(container.querySelectorAll('button, [role="tab"]')).map(b => (b.textContent ?? '').trim());

describe('linguetta «Incantesimi» per chi ha solo oggetti con incantesimi (DIF-1)', () => {
    for (const file of ['Q24-ladro-ingannare-oggetto-magico-L5', 'BP3-ladro-ingannare-oggetti-L5', 'BP4-guerriero-senza-talento-L5']) {
        for (const mobile of [false, true]) {
            it(`${file} — ${mobile ? 'telefono' : 'desktop'}`, async () => {
                // La linguetta «Incantesimi» appartiene alla classica.
                if (mobile) localStorage.setItem('pf2e-mobile-ui', 'attuale');
                await mount(fixture(file), mobile);
                expect(tabLabels()).toContain('Incantesimi');
            });
        }
        it(`${file} — telefono, nuova`, async () => {
            await mount(fixture(file), true);
            expect(tabLabels()).toContain('Magia');
        });
    }
    it('senza oggetti con incantesimi, desktop: nessuna linguetta «Incantesimi»', async () => {
        const c = fixture('BP4-guerriero-senza-talento-L5');
        await mount({ ...c, equipment: [] }, false);
        expect(tabLabels()).toContain('Difesa');
        expect(tabLabels()).not.toContain('Incantesimi');
    });
});
