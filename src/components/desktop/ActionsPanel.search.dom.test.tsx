// @vitest-environment happy-dom
/**
 * Fix QA giro H (E), riga 1c: la cerca del pannello Azioni trova «Sbilanciare» (Trip: Atletica, nessun addestramento richiesto) sia scrivendo il nome inglese «Trip» sia il nome
 * italiano della carta; la carta c'è per un personaggio nuovo con Atletica non addestrata.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { ancestries, getHeritages } from '../../data';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { ActionsPanel } from './ActionsPanel';
import { SkillActionsModal } from './SkillActionsModal';
import { loadFormerNames } from '../../data/formerItalianNames';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => { container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const fighter = (): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 1 } as Character);

const search = async (language: 'en' | 'it', query: string) => {
    localStorage.setItem('pf2e-language', language);
    await act(async () => { root.render(<LanguageProvider><ActionsPanel character={fighter()} onActionClick={() => undefined} /></LanguageProvider>); });
    const input = container.querySelector<HTMLInputElement>('input[type="text"], input[type="search"], input:not([type])')!;
    expect(input, 'campo di ricerca').toBeTruthy();
    await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, query);
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return Array.from(container.querySelectorAll('.action-card')).map(c => c.textContent ?? '');
};

it('Sussurro Incitante mostra l’icona di un’azione e segue il filtro per costo', async () => {
    await loadContentTranslations();
    localStorage.setItem('pf2e-language', 'it');
    const kitsune = { ...fighter(), ancestryId: ancestries.find(a => a.name === 'Kitsune')!.id,
        heritageId: getHeritages().find(h => h.name === 'Palace Echoes Kitsune')!.id };
    await act(async () => root.render(<LanguageProvider><ActionsPanel character={kitsune} onActionClick={() => undefined} /></LanguageProvider>));
    const cards = () => Array.from(container.querySelectorAll('.action-card')).filter(c => c.textContent?.includes('Sussurro Incitante'));
    const filter = (label: string) => container.querySelector<HTMLButtonElement>(`.filter-btn[aria-label="${label}"]`)!;
    expect(cards()).toHaveLength(1);
    expect.soft(cards()[0].querySelector('.action-cost-icon')?.getAttribute('aria-label')).toBe('1 Azione');
    await act(async () => filter('2 Azioni').click());
    expect(cards()).toHaveLength(0);
    await act(async () => filter('1 Azione').click());
    expect(cards()).toHaveLength(1);
});

describe('Cerca nel pannello Azioni: Sbilanciare (Trip)', () => {
    it('il nome precedente Sgambettare trova ancora Sbilanciare', async () => {
        await loadFormerNames();
        expect((await search('it', 'Sgambettare')).some(c => c.includes('Sbilanciare'))).toBe(true);
    });
    it('anche le azioni aggiunte a mano per Arcano indicano il tempo di preparazione', async () => {
        localStorage.setItem('pf2e-language', 'it');
        await act(async () => root.render(<LanguageProvider><SkillActionsModal isOpen onClose={() => undefined}
            skillName="Arcana" characterProficiency="trained" /></LanguageProvider>));
        const row = Array.from(container.querySelectorAll('.skill-action-card')).find(c => c.textContent?.includes('Attingere Incantesimo Arcano'));
        expect(row?.textContent).toContain('preparativi giornalieri');
        expect(row?.querySelector('.action-cost-badge')).toBeNull();
    });
    it.each([['it', 'Trip'], ['it', 'Sbilanc'], ['en', 'Trip']] as const)('lingua %s, cerca «%s»: la carta c\'è', async (language, query) => {
        const cards = await search(language, query);
        expect(cards.some(c => /Trip|Sbilanc/i.test(c)), cards.join(' | ')).toBe(true);
    });
});
