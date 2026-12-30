// @vitest-environment happy-dom
/**
 * Ordine vero del Tab nei browser montati (FeatBrowser, browser degli incantesimi di SpellsPanel): ricerca, poi «Filtri» (mobile), poi
 * la casella «lista completa» del Mago. BrowserFiltersToggle.dom.test.tsx controlla solo il markup del toggle, non i browser reali.
 */
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { tabbablesIn } from '../../hooks/useEscapeToClose';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter, type Character } from '../../types/character';
import { FeatBrowser } from './FeatBrowser';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const css = readFileSync('src/styles/browser-filters-toggle.css', 'utf8');
let container: HTMLDivElement;
let root: Root;
let style: HTMLStyleElement;
let host: HTMLDivElement;

beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    // modalità mobile: il toggle «Filtri» è nel giro del Tab
    host = document.createElement('div');
    host.className = 'mobile-sheet-host';
    document.body.appendChild(host);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    host.remove();
    style.remove();
    localStorage.clear();
});

function wizard(): Character {
    const base = createEmptyCharacter();
    return {
        ...base, id: 'pg-taborder', level: 3, classId: getClassIdByName('Wizard')!,
        spellcasting: { ...base.spellcasting!, spellcastingType: 'prepared', keyAbility: 'int', proficiency: 'trained', spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 2, used: 0 } }, knownSpells: [] },
    };
}

describe('ordine del Tab nei browser', () => {
    it('FeatBrowser: ricerca prima del toggle «Filtri»', async () => {
        await act(async () => {
            root.render(<LanguageProvider><FeatBrowser onClose={() => undefined} onSelect={() => undefined} filterCategory="general" characterLevel={1} /></LanguageProvider>);
        });
        const overlay = container.querySelector('.modal-overlay') as HTMLElement;
        const order = tabbablesIn(overlay);
        const search = overlay.querySelector('.browser-search') as HTMLElement;
        const check = overlay.querySelector('.browser-filters-check') as HTMLElement;
        expect(order.indexOf(search)).toBeGreaterThanOrEqual(0);
        expect(order.indexOf(search)).toBeLessThan(order.indexOf(check));
    });

    it('browser degli incantesimi del Mago: ricerca, poi «Filtri», poi «lista completa»', async () => {
        await act(async () => {
            root.render(<LanguageProvider><DiceRollerProvider><SpellsPanel character={wizard()} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>);
        });
        const slot = Array.from(container.querySelectorAll<HTMLElement>('.spell-row.placeholder')).find(r => /Not prepared/.test(r.textContent ?? ''))!;
        expect(slot, 'uno slot vuoto da aprire').toBeTruthy();
        await act(async () => { slot.click(); });
        const overlay = container.querySelector('.spell-browser-modal')!.closest('.modal-overlay') as HTMLElement;
        const search = overlay.querySelector('input.search-input') as HTMLElement;
        const check = overlay.querySelector('.browser-filters-check') as HTMLElement;
        const full = overlay.querySelector('.browser-full-list-toggle input') as HTMLElement;
        expect(full, 'la casella «lista completa» c\'è per il Mago in modalità slot').toBeTruthy();
        // «Filtri» chiuso nasconde i fratelli che lo seguono: lo si apre per vedere la casella nel giro del Tab
        await act(async () => { (check as HTMLInputElement).click(); });
        const order = tabbablesIn(overlay);
        const [iSearch, iCheck, iFull] = [order.indexOf(search), order.indexOf(check), order.indexOf(full)];
        expect(iSearch).toBeGreaterThanOrEqual(0);
        expect(iSearch).toBeLessThan(iCheck);
        expect(iCheck).toBeLessThan(iFull);
        // il testo della label viene dopo la casella
        expect(full.closest('label')!.firstElementChild).toBe(full);
        expect(full.closest('label')!.textContent?.trim()).toBeTruthy();
    });
});
