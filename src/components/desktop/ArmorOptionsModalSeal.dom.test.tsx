// @vitest-environment happy-dom
/**
 * Sigillo del Padre delle Forge (GM Core): «it takes the place of two property runes» e «can be etched only onto armor
 * that can bear two or more property runes». La finestra lo conta due posti.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type Character } from '../../types';
import { getArmor } from '../../data/pf2e-loader';
import { ARMOR_PROPERTY_RUNES } from '../../data/armorRunes';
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

const SEAL = ARMOR_PROPERTY_RUNES.forgefathersSeal.name;
const open = (potencyRune: number, propertyRunes: string[] = []) => {
    localStorage.setItem('pf2e-language', 'en');
    const armor = getArmor().find(a => a.name === 'Chain Mail')!;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => {
        root!.render(<LanguageProvider><ArmorOptionsModal character={createEmptyCharacter() as Character} armor={armor}
            equippedArmor={{ id: armor.id, name: armor.name, bulk: armor.bulk, runes: { potencyRune, propertyRunes } } as never}
            onClose={() => undefined} onSave={() => undefined} /></LanguageProvider>);
    });
};
const card = (name: string) => [...document.body.querySelectorAll<HTMLElement>('.property-rune-card')].find(c => c.querySelector('.rune-name')!.textContent === name)!;
const disabled = (name: string) => card(name).classList.contains('disabled');
const header = () => [...document.body.querySelectorAll('h3')].map(h => h.textContent).find(t => /\(\d+\/\d+\)/.test(t ?? ''))!;
const click = (name: string) => act(() => { card(name).click(); });
const OTHER = ARMOR_PROPERTY_RUNES.slick.name;

describe('Sigillo del Padre delle Forge: due posti di runa', () => {
    it('su un\'armatura +1 (un posto) non si può scegliere', () => {
        open(1);
        expect(disabled(SEAL)).toBe(true);
        click(SEAL);
        expect(header()).toContain('(0/1)');
    });

    it('su una +2 occupa tutti e due i posti', () => {
        open(2);
        click(SEAL);
        expect(header()).toContain('(2/2)');
        expect(disabled(OTHER)).toBe(true);
        click(OTHER);
        expect(header()).toContain('(2/2)');
    });

    it('su una +2 con un posto già preso non entra; su una +3 sì', () => {
        open(2, ['slick']);
        expect(disabled(SEAL)).toBe(true);
        act(() => { root!.unmount(); });
        root = null;
        document.body.innerHTML = '';
        open(3, ['slick']);
        click(SEAL);
        expect(header()).toContain('(3/3)');
    });
});
