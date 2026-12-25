// @vitest-environment happy-dom
/**
 * Fix QA giro H (F): le tattiche del Commander (azioni con i tratti commander e tactic) hanno nome e descrizione in italiano già nei dati (nameIt, descriptionIt): il pannello delle tattiche
 * li usa in italiano, nella lista e nel dettaglio, come il resto della scheda; in inglese restano quelli inglesi.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getTactics } from '../../data/tactics';
import { loadContentTranslations } from '../../data/i18n';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter, type Character } from '../../types/character';
import { TacticsPanel } from './TacticsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
beforeEach(async () => { await loadContentTranslations(); container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const strip = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const tactic = () => getTactics().find(x => x.name === 'Coordinating Maneuvers')!;
const commander = (): Character => ({ ...createEmptyCharacter(), level: 1, classId: getClassIdByName('Commander'), tactics: { known: [tactic().id], prepared: [tactic().id] } } as unknown as Character);

const mount = async (language: 'en' | 'it') => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><TacticsPanel character={commander()} /></LanguageProvider>); });
};

describe('Pannello Tattiche del Commander: nome e descrizione localizzati', () => {
    it('italiano: nome e descrizione nella lista e nel dettaglio sono in italiano', async () => {
        const tc = tactic();
        expect(tc.descriptionIt, 'descrizione italiana nei dati').toBeTruthy();
        await mount('it');
        const card = container.querySelector('.tactic-card, .tactic-item') ?? container;
        const listText = card.textContent ?? '';
        expect(listText).toContain(tc.nameIt);
        expect(listText).not.toContain(strip(tc.description).slice(0, 40));
        expect(listText).toContain(strip(tc.descriptionIt!).slice(0, 40));
        // il dettaglio
        const open = container.querySelector<HTMLElement>('.tactic-card, .tactic-item')!;
        await act(async () => { open.click(); });
        const detail = document.querySelector('.tactic-detail')?.textContent ?? '';
        expect(detail).toContain(tc.nameIt);
        expect(detail).toContain(strip(tc.descriptionIt!).slice(0, 40));
        expect(detail).not.toContain(strip(tc.description).slice(0, 40));
    });
    it('inglese: nome e descrizione inglesi', async () => {
        const tc = tactic();
        await mount('en');
        const text = container.textContent ?? '';
        expect(text).toContain(tc.name);
        expect(text).toContain(strip(tc.description).slice(0, 40));
    });
});
