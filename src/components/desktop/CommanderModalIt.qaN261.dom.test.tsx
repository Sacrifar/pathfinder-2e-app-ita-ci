// @vitest-environment happy-dom
/**
 * QA n261: la Panoramica del Comandante aveva frasi a calco («ogni bit così cruciali», «per routare») e la linguetta dello
 * Stendardo il termine inglese «Squadmate». Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getTactics } from '../../data/tactics';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { CommanderModal } from './CommanderModal';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement | null = null;
let root: Root | null = null;
afterEach(() => {
    if (root) act(() => { root!.unmount(); });
    root = null;
    container?.remove();
    container = null;
    document.body.innerHTML = '';
    localStorage.clear();
});

describe('QA n261: testi italiani della finestra del Comandante', () => {
    it('Panoramica e Stendardo in italiano', () => {
        localStorage.setItem('pf2e-language', 'it');
        const character = { ...createEmptyCharacter(), level: 8 } as Character;
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        act(() => { root!.render(<LanguageProvider><CommanderModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} /></LanguageProvider>); });

        const overview = document.body.querySelector('.class-description')!.textContent!;
        expect(overview).toContain('tattica e strategia contano quanto la forza bruta o il numero');
        expect(overview).not.toMatch(/ogni bit|routare/);

        const banner = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.commander-tab')).find(b => b.textContent!.includes('Stendardo'))!;
        act(() => { banner.click(); });
        const text = document.body.querySelector('.banner-management')!.textContent!;
        expect(text).toContain('Compagni di squadra (0 / ');
        expect(text).not.toMatch(/squadmate/i);
    });

    // La categoria e' quella del resto dell'app (commander.offensive: «Offensiva», come «tattica offensiva»)
    it.each([['it', 'Tattiche', 'Offensiva', 'Mobilità'], ['en', 'Tactics', 'Offensive', 'Mobility']] as const)('%s: filtro e riga della tattica dicono la categoria come il resto dell’app', (language, tabName, offensive, mobility) => {
        localStorage.setItem('pf2e-language', language);
        const ids = ['Strike Hard!', 'Gather to Me!'].map(name => getTactics().find(t => t.name === name)!.id);
        const character = { ...createEmptyCharacter(), level: 8, classId: getClassIdByName('Commander')!, tactics: { known: ids, prepared: ids } } as Character;
        const texts = (selector: string) => Array.from(document.body.querySelectorAll(selector), e => e.textContent);
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        act(() => { root!.render(<LanguageProvider><CommanderModal isOpen onClose={() => undefined} character={character} onCharacterUpdate={() => undefined} /></LanguageProvider>); });

        // Panoramica: le tattiche preparate
        expect(texts('.tactic-category')).toEqual([offensive, mobility]);

        const tab = Array.from(document.body.querySelectorAll<HTMLButtonElement>('.commander-tab')).find(b => b.textContent!.includes(tabName))!;
        act(() => { tab.click(); });
        expect(texts('option[value="offensive"]')).toEqual([offensive]);
        expect(texts('option[value="mobility"]')).toEqual([mobility]);
        expect(texts('.tactic-category-badge')).toEqual([offensive, mobility]);
    });
});
