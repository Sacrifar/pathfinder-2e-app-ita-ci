// @vitest-environment happy-dom
/**
 * QA di ricontrollo 49c708b65: i tasti d'azione del Mago hanno la forma di un tasto, non di una linguetta (FL-A5);
 * nella carta dell'amp ogni numero ha la sua riga, con il suo «Tira danni» accanto (FL-A3).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { DRAIN_RESOURCE_ID } from '../../utils/wizardBond';
import { WizardModal } from './WizardModal';
import { PsychicAmpPanel } from './PsychicAmpPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));
vi.mock('../../hooks/useDiceRoller', () => ({ useDiceRoller: () => ({ rollDice: () => {} }) }));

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

const personaggio = (classe: string, extra: Partial<Character> = {}) =>
    recalculateCharacter({ ...createEmptyCharacter(), id: `layout-${classe}`, level: 5, classId: getClassIdByName(classe)!, ...extra });

describe('Mago: tasti di Prosciugare l\'Oggetto Legato', () => {
    it('hanno la classe di un tasto, non quella delle linguette', async () => {
        const character = personaggio('Wizard');
        expect((character.customResources || []).some(r => r.id === DRAIN_RESOURCE_ID)).toBe(true);
        await act(async () => {
            root.render(<LanguageProvider><WizardModal isOpen onClose={() => {}} character={character} onCharacterUpdate={() => {}} /></LanguageProvider>);
        });
        const tasti = [...container.querySelectorAll('[data-testid="wizard-bond"] button')];
        expect(tasti.length).toBeGreaterThan(0);
        for (const tasto of tasti) {
            expect(tasto.classList.contains('btn-secondary')).toBe(true);
            expect(tasto.classList.contains('wizard-tab')).toBe(false);
        }
    });
});

describe('Psichico: numeri dell\'amp', () => {
    it('ogni numero ha la sua riga, con testo e tasto separati', async () => {
        const character = personaggio('Psychic', { classSpecializationId: 'the-oscillating-wave' });
        await act(async () => {
            root.render(<LanguageProvider><PsychicAmpPanel character={character} onCharacterUpdate={() => {}} /></LanguageProvider>);
        });
        const tiri = [...container.querySelectorAll('.cantrip-item button')].filter(b => /roll/i.test(b.textContent ?? ''));
        expect(tiri.length).toBeGreaterThan(0);
        for (const tiro of tiri) {
            const riga = tiro.parentElement!;
            expect(riga.classList.contains('amp-numeric')).toBe(true);
            expect(riga.querySelectorAll('button')).toHaveLength(1);
            expect(riga.querySelector('.amp-numeric-text strong')).toBeTruthy();
        }
    });
});
