// @vitest-environment happy-dom
/** Rune Resistente all'Energia / Assorbi Energia: il tipo di danno si sceglie nella finestra dell'armatura e si salva nella voce d'inventario. */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../types';
import { getArmor } from '../../data/pf2e-loader';
import { ArmorOptionsModal } from './ArmorOptionsModal';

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

describe('tipo di danno della runa di energia', () => {
    it('la scelta compare solo per le rune di energia e finisce nell’armatura salvata', () => {
        localStorage.setItem('pf2e-language', 'it');
        const armor = getArmor().find(a => a.name === 'Chain Mail')!;
        let saved: EquippedItem | undefined;
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
        act(() => {
            root!.render(<LanguageProvider><ArmorOptionsModal character={createEmptyCharacter() as Character} armor={armor}
                equippedArmor={{ id: armor.id, name: armor.name, bulk: armor.bulk, runes: { potencyRune: 2, propertyRunes: ['energyResistant', 'slick'] } } as never}
                onClose={() => undefined} onSave={item => { saved = item; }} /></LanguageProvider>);
        });
        const selects = [...document.body.querySelectorAll<HTMLSelectElement>('select[id^="armor-rune-energy-"]')];
        expect(selects.map(s => s.id)).toEqual(['armor-rune-energy-energyResistant']);
        expect([...selects[0].options].map(o => o.textContent)).toEqual(['—', 'Acido', 'Freddo', 'Elettricità', 'Fuoco']);
        act(() => {
            selects[0].value = 'cold';
            selects[0].dispatchEvent(new Event('change', { bubbles: true }));
        });
        act(() => { document.body.querySelector<HTMLButtonElement>('.give-btn')!.click(); });
        expect(saved?.runes).toMatchObject({ energyTypes: { energyResistant: 'cold' } });
    });
});
