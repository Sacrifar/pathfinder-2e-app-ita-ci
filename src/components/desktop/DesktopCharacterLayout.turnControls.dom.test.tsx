// @vitest-environment happy-dom
// Senza sessione i comandi di turno stanno sulla scheda, sopra condizioni ed effetti: al computer e nella linguetta Difesa del telefono
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { settleSheetPanels, signedOutSheet, unmountSheet } from './sheetPanelTestUtils';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { migrateCharacter, type Character } from '../../types/character';
import { _resetCharacterStorageForTests } from '../../utils/characterStorage';
import { DesktopCharacterLayout } from './DesktopCharacterLayout';
import * as sheetPanels from './sheetPanels';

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
    vi.restoreAllMocks();
});

const fixture = (file: string): Character => migrateCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/${file}.json`, 'utf8')));
const mount = async (mobile: boolean) => {
    await act(async () => {
        root.render(<MemoryRouter><LanguageProvider><DiceRollerProvider>
            <DesktopCharacterLayout mobile={mobile} character={fixture('DC2-guerriero-mago-L5')} onCharacterUpdate={vi.fn()} onOpenSelection={vi.fn()} />
        </DiceRollerProvider></LanguageProvider></MemoryRouter>);
    });
    if (mobile) await settleSheetPanels();
};
const labels = () => [...container.querySelectorAll('.turn-controls button')].map(b => b.textContent);

describe('comandi di turno sulla scheda', () => {
    it('al computer, una volta sola', async () => {
        await mount(false);
        // I comandi sono fuori da Suspense: conta anche eventuali duplicati nel pannello Armi.
        await settleSheetPanels();
        expect(container.querySelector('.weapons-panel')).not.toBeNull();
        expect(labels()).toEqual(['Inizio turno', 'Fine turno', 'Fine incontro']);
    });

    it('al telefono, nella linguetta Difesa', async () => {
        // Solo la classica ospita i comandi di turno in Difesa.
        localStorage.setItem('pf2e-mobile-ui', 'attuale');
        // I tasti stanno nello stesso riquadro in attesa del pannello Difesa, chiesto a richiesta: dopo altri file della stessa
        // copia dei moduli quel caricamento può restare appeso. Qui il pannello non interessa: se ne mette uno vuoto
        vi.spyOn(sheetPanels as { DefensePanel: unknown }, 'DefensePanel', 'get').mockReturnValue(() => null);
        await mount(true);
        const tab = [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')].find(b => b.textContent === 'Difesa')!;
        await act(async () => { tab.click(); });
        expect(tab.getAttribute('aria-selected')).toBe('true');
        // Il contenuto della linguetta aspetta i pannelli caricati a richiesta: nella suite, col PC occupato, ci vogliono secondi
        for (let i = 0; i < 500 && labels().length === 0; i++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 50)); });
        expect(labels()).toEqual(['Inizio turno', 'Fine turno', 'Fine incontro']);
    }, 60000);

    it('sul telefono senza preferenza, una volta sola in Azioni', async () => {
        await mount(true);
        await settleSheetPanels();
        expect(labels()).toEqual([]);
        const actions = [...container.querySelectorAll<HTMLButtonElement>('.phone-dock button')].find(b => b.textContent === 'Azioni')!;
        await act(async () => { actions.click(); });
        await settleSheetPanels();
        expect(labels()).toEqual(['Inizio turno', 'Fine turno', 'Fine incontro']);
    });
});
