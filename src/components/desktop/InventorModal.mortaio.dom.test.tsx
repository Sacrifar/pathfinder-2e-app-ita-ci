// @vitest-environment happy-dom
/**
 * InventorModal, riga del lancio del Mortaio Leggero: il tipo base («contundente» / «bludgeoning», dentro la frase `lightMortar.launchText`)
 * è un'icona con title e aria-label = parola, come il tipo del potenziamento; il resto della frase resta testo.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { classes } from '../../data';
import { createEmptyCharacter, type Character } from '../../types/character';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { InventorModal } from './InventorModal';

const lang = vi.hoisted(() => ({ value: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ language: lang.value, t: (k: string) => (lang.value === 'it' ? itDict : en)[k] ?? k }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const MORTAR_ID = 'YbYrSnBL5VLGosxO';
let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
});

describe.each([['it', 'contundente'], ['en', 'bludgeoning']] as const)('Mortaio Leggero, lingua %s', (l, word) => {
    it(`la riga del lancio mostra l'icona del tipo base («${word}») e la frase resta testo`, async () => {
        lang.value = l;
        const c = recalculateCharacter({
            ...createEmptyCharacter(), classId: classes.find(x => x.name === 'Inventor')!.id, level: 3, classSpecializationId: MORTAR_ID,
        } as Character);
        await act(async () => { root.render(<InventorModal isOpen onClose={() => undefined} character={c} onCharacterUpdate={() => undefined} initialTab="innovation" />); });
        const li = Array.from(document.body.querySelectorAll('.inventor-light-mortar li')).find(x => /d6/.test(x.textContent ?? '') && x.querySelector('.damage-type-icon'));
        expect(li, 'riga del lancio con icona').toBeTruthy();
        const icon = li!.querySelector('.damage-type-icon')!;
        expect(icon.getAttribute('title')).toBe(word);
        expect(icon.querySelector('svg')?.getAttribute('aria-label')).toBe(word);
        expect(icon.querySelector('svg')?.getAttribute('data-icon')).toBe('hammer');
        expect(li!.textContent).not.toContain(word); // la parola non resta nel testo visibile
        expect(li!.textContent).toMatch(/d6/);
    });
});
