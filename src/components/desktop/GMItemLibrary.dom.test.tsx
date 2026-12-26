// @vitest-environment happy-dom
// QA n265: «Elimina» in Libreria oggetti cancellava l'oggetto personalizzato senza chiedere, a differenza degli scontri.
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import * as auth from '../../services/firebaseSync';
import * as cloud from '../../services/gmItemLibraryCloud';
import { createCustomEquippedItem, emptyCustomItemForm } from '../../utils/customItems';
import { addGMItemLibraryEntry, loadGMItemLibrary, saveGMItemLibrary } from '../../utils/gmItemLibrary';
import { GMItemLibrary } from './GMItemLibrary';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let container: HTMLDivElement;

const render = (language: 'it' | 'en') => {
    localStorage.setItem('pf2e-language', language);
    act(() => root.render(<LanguageProvider><GMItemLibrary members={[]} giftMember={null} onGiftClose={() => undefined} /></LanguageProvider>));
};
const button = (label: string, within: ParentNode = container) => [...within.querySelectorAll('button')].find(b => b.textContent === label)!;
const click = (element: HTMLElement) => act(() => { element.click(); });
const confirmBox = () => container.querySelector<HTMLElement>('[role="alertdialog"]');
const names = () => loadGMItemLibrary().map(entry => entry.item.name);

beforeEach(() => {
    localStorage.clear();
    vi.spyOn(auth, 'subscribeToAuth').mockReturnValue(() => undefined);
    vi.spyOn(cloud, 'notifyGMItemLibraryChanged').mockImplementation(() => undefined);
    saveGMItemLibrary(addGMItemLibraryEntry([], createCustomEquippedItem({ ...emptyCustomItemForm(), name: 'Amuleto' })), false);
    container = document.body.appendChild(document.createElement('div'));
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
    vi.restoreAllMocks();
});

describe('Libreria oggetti del GM: «Elimina» chiede conferma', () => {
    it('in inglese offre una nuova voce se la vecchia è stata eliminata altrove', () => {
        render('en');
        click(button('Edit'));
        saveGMItemLibrary([], false);
        click(button('Save'));
        expect(container.querySelector('[role=alert]')?.textContent).toContain('deleted in another tab');
        expect(names()).toEqual([]);
        click(button('Save as new'));
        expect(names()).toEqual(['Amuleto']);
    });
    it('«Annulla» non cancella', () => {
        render('it');
        click(button('Elimina'));
        expect(names()).toEqual(['Amuleto']);
        expect(confirmBox()?.textContent).toContain('Eliminare «Amuleto»? Non si può annullare.');

        click(button('Annulla', confirmBox()!));
        expect(confirmBox()).toBeNull();
        expect(names()).toEqual(['Amuleto']);
        expect(button('Duplica')).toBeDefined();
    });

    it('la conferma cancella', () => {
        render('it');
        click(button('Elimina'));
        click(button('Elimina', confirmBox()!));
        expect(names()).toEqual([]);
        expect(container.textContent).not.toContain('Amuleto');
    });

    it('in inglese la domanda è quella degli scontri', () => {
        render('en');
        click(button('Delete'));
        expect(confirmBox()?.textContent).toContain('Delete “Amuleto”? This cannot be undone.');
    });
});
