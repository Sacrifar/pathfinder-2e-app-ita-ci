// @vitest-environment happy-dom
/**
 * Mago, Grimorio: la sezione «Incantesimi Distintivi» mostra il nome dell'incantesimo, non il suo identificativo grezzo (QA F-6).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { getSpells } from '../../data/pf2e-loader';
import { createEmptyCharacter } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { WizardModal } from './WizardModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'en');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

describe('Mago: incantesimi distintivi nel Grimorio', () => {
    it('mostrano il nome localizzato, non l\'ID grezzo', async () => {
        const spell = getSpells().find(s => s.name === 'Fireball')!;
        const storedId = spell.id;
        const c = createEmptyCharacter();
        const character = recalculateCharacter({
            ...c, id: 'wizard-sig', level: 5, classId: getClassIdByName('Wizard')!,
            wizardSpellbook: { spells: [], signatureSpells: [storedId] },
        });
        await act(async () => {
            root.render(<LanguageProvider><WizardModal isOpen onClose={() => {}} character={character} onCharacterUpdate={() => {}} /></LanguageProvider>);
        });
        const tab = Array.from(container.querySelectorAll('button.wizard-tab')).find(b => /Spellbook/i.test(b.textContent ?? '')) as HTMLButtonElement;
        expect(tab, 'linguetta Grimorio').toBeTruthy();
        await act(async () => { tab.click(); });
        const items = Array.from(container.querySelectorAll('.signature-item')).map(e => e.textContent);
        expect(items).toEqual(['Fireball']);
        expect(storedId).not.toBe('Fireball');
    });
});
