// @vitest-environment happy-dom
/**
 * Oracolo, linguetta Maledizione: il pulsante «Togli 1» ha lo stesso suggerimento di quello della Panoramica
 * (correzione a mano, Rifocalizzare dal Riposo lo abbassa già di 1).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { en } from '../../i18n/en';
import { getClassIdByName } from '../../data/classMetadata';
import { createEmptyCharacter } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { OracleModal } from './OracleModal';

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

describe('Oracolo: suggerimento di «Togli 1»', () => {
    it('Panoramica e linguetta Maledizione hanno lo stesso suggerimento', async () => {
        const c = createEmptyCharacter();
        const character = recalculateCharacter({
            ...c, id: 'oracle-hint', level: 5, classId: getClassIdByName('Oracle')!, classSpecializationId: 'mystery_flames',
        });
        await act(async () => {
            root.render(<LanguageProvider><OracleModal isOpen onClose={() => {}} character={character} onCharacterUpdate={() => {}} /></LanguageProvider>);
        });
        const removeButtons = () => Array.from(container.querySelectorAll('button')).filter(b => (b.textContent ?? '').trim() === 'Remove 1');
        const hint = en['oracle.curseCorrectionHint'];
        expect(removeButtons().length, 'Panoramica').toBeGreaterThan(0);
        expect(removeButtons()[0].getAttribute('title')).toBe(hint);
        const tab = Array.from(container.querySelectorAll('button.oracle-tab')).find(b => (b.textContent ?? '').includes('Curse')) as HTMLButtonElement;
        await act(async () => { tab.click(); });
        expect(removeButtons().length, 'linguetta Maledizione').toBeGreaterThan(0);
        for (const button of removeButtons()) expect(button.getAttribute('title')).toBe(hint);
    });
});
