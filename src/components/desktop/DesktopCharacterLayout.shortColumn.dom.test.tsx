// @vitest-environment happy-dom
/**
 * Finestre basse da 1024 px in su: col pannello situazionale alto, al corpo delle linguette restavano 0-250 px (Cineta 1024x660: 32, impulsi 0).
 * La colonna destra prende `is-short` quando sopra le linguette non restano almeno SHORT_COLUMN_MIN_TAB_HEIGHT px: allora scorre lei sola
 * (CSS in desktop.css). happy-dom non fa layout: le altezze sono finte, ResizeObserver pure.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { migrateCharacter, type Character } from '../../types/character';
import { _resetCharacterStorageForTests } from '../../utils/characterStorage';
import { DesktopCharacterLayout } from './DesktopCharacterLayout';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let columnHeight: number;
/** Altezza di ogni blocco sopra il corpo delle linguette (intestazione, linguette…) */
let blockHeight: number;
let observers: Array<() => void>;

class FakeResizeObserver {
    constructor(callback: () => void) { observers.push(callback); }
    observe() { /* le misure sono finte */ }
    unobserve() { /* non serve */ }
    disconnect() { /* non serve */ }
}

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    _resetCharacterStorageForTests();
    window.matchMedia = window.matchMedia ?? ((() => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined, addListener: () => undefined, removeListener: () => undefined })) as unknown as typeof window.matchMedia);
    Element.prototype.scrollIntoView = vi.fn();
    observers = [];
    columnHeight = 800;
    blockHeight = 100;
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('desktop-content') ? columnHeight : 0;
    });
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
        if (!this.parentElement?.classList.contains('desktop-content')) return 0;
        // il corpo delle linguette non conta: in modalita' bassa e' alto quanto il contenuto
        return this.classList.contains('tab-content') ? 5000 : blockHeight;
    });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(async () => {
    // I pannelli chiesti a richiesta finiscono di caricare prima che il file chiuda: lasciati a metà, con `isolate: false`
    // il file dopo non li riceve più («Timeout calling fetch»)
    await act(async () => { await vi.dynamicImportSettled(); });
    await act(async () => { root.unmount(); });
    container.remove();
    localStorage.clear();
    _resetCharacterStorageForTests();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

const fixture = (file: string): Character => migrateCharacter(JSON.parse(readFileSync(`scripts/qa/fixtures/${file}.json`, 'utf8')));
const mount = async () => {
    await act(async () => {
        root.render(<MemoryRouter><LanguageProvider><DiceRollerProvider>
            <DesktopCharacterLayout character={fixture('DC2-guerriero-mago-L5')} onCharacterUpdate={vi.fn()} onOpenSelection={vi.fn()} />
        </DiceRollerProvider></LanguageProvider></MemoryRouter>);
    });
};
const column = () => container.querySelector('.desktop-content')!;
const blocksAbove = () => Array.from(column().children).filter(c => !c.classList.contains('tab-content')).length;
const resize = async () => { await act(async () => { observers.forEach(notify => notify()); }); };

describe('colonna destra: `is-short` quando al corpo delle linguette resta poco spazio', () => {
    it('con spazio a sufficienza la colonna resta com\'era', async () => {
        columnHeight = 1000;
        await mount();
        expect(column().classList.contains('is-short')).toBe(false);
    });

    it('con meno di 300 px sotto i blocchi in alto la colonna è bassa; a 300 esatti no', async () => {
        await mount();
        columnHeight = blocksAbove() * blockHeight + 299;
        await resize();
        expect(column().classList.contains('is-short')).toBe(true);
        columnHeight += 1;
        await resize();
        expect(column().classList.contains('is-short')).toBe(false);
    });

    it('un pannello in alto che cresce (effetti situazionali, condizioni) la rende bassa, e torna com\'era quando si richiude', async () => {
        columnHeight = 1000;
        await mount();
        blockHeight = 400;
        await resize();
        expect(column().classList.contains('is-short')).toBe(true);
        blockHeight = 100;
        await resize();
        expect(column().classList.contains('is-short')).toBe(false);
    });

    it('da scorsi, cambiando linguetta si riparte dall\'inizio del nuovo contenuto (le linguette restano in cima)', async () => {
        columnHeight = 300;
        await mount();
        const tabs = column().querySelector('.character-tabs')!;
        const aboveTabs = Array.from(column().children).indexOf(tabs) * blockHeight;
        const click = async (label: string) => {
            const button = Array.from(tabs.querySelectorAll('button')).find(b => b.textContent?.trim() === label)!;
            await act(async () => { button.click(); });
        };
        // la posizione va scritta PRIMA che il contenuto cambi: col pannello in caricamento Chrome taglia lo scorrimento e poi ripristina
        // l'ultimo scritto (scritta dopo, si tornava a metà della lista nuova)
        const element = column();
        const writes: Array<[number, string]> = [];
        let value = 900;
        Object.defineProperty(element, 'scrollTop', {
            configurable: true,
            get: () => value,
            set: (next: number) => { value = next; writes.push([next, tabs.querySelector('.active')!.textContent!.trim()]); },
        });
        await click('Difesa');
        expect(writes).toEqual([[aboveTabs, 'Armi']]);
        // chi non ha scorso oltre le linguette resta dov'è
        value = 40;
        await click('Note');
        expect(value).toBe(40);
    });

    it('colonna non disegnata (altezza 0): non è bassa', async () => {
        columnHeight = 0;
        await mount();
        expect(column().classList.contains('is-short')).toBe(false);
    });
});
