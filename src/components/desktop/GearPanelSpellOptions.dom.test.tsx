// @vitest-environment happy-dom
/**
 * Il blocco «Opzioni Incantesimo» del dettaglio compariva solo per gli oggetti generici: armi, armature e scudi che lanciano
 * incantesimi non dicevano niente nell'inventario.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { getArmor, getGear, getShields, getWeapons } from '../../data/pf2e-loader';
import { loadContentTranslations } from '../../data/i18n';
import { getSpellGrantingItem } from '../../data/spellGrantingItems';
import { GearPanel } from './GearPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement | null = null;
let root: Root | null = null;
beforeAll(async () => { await loadContentTranslations(); });
afterEach(() => {
    if (root) act(() => { root!.unmount(); });
    root = null;
    container?.remove();
    container = null;
    document.body.innerHTML = '';
    localStorage.clear();
});

const catalog = (name: string) => [...getWeapons(), ...getArmor(), ...getShields(), ...getGear()].find(i => i.name === name)!;

const openDetail = (name: string) => {
    localStorage.setItem('pf2e-language', 'it');
    const entry = { id: catalog(name).id, instanceId: 'a', name, bulk: 1, quantity: 1, invested: false, worn: false } as EquippedItem;
    const character = { ...createEmptyCharacter(), level: 20, equipment: [entry] } as Character;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => { root!.render(<LanguageProvider><DiceRollerProvider><GearPanel character={character} onAddGear={() => undefined} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>); });
    act(() => { document.body.querySelector<HTMLElement>('.gear-item')!.click(); });
    return document.body.querySelector<HTMLElement>('.item-detail-content .spell-granting-config');
};

describe('inventario: opzioni sugli incantesimi', () => {
    it.each([
        ['arma', 'Spiral Athame'],
        ['armatura', 'Sorshen\'s Scintillating Garment'],
    ])('%s che lancia (%s): il dettaglio ha il blocco con la nota', (_kind, name) => {
        expect(openDetail(name)?.textContent).toContain(getSpellGrantingItem(catalog(name).id)!.choices[0].descriptionIt);
    });

    it('scudo che lancia: il dettaglio ha il blocco', () => {
        const shield = getShields().find(s => getSpellGrantingItem(s.id))!;
        expect(openDetail(shield.name)).not.toBeNull();
    });

    it('un artefatto da impugnare non chiede di investirlo e non ha un contatore di usi', () => {
        const block = openDetail('Serithtial')!;
        expect(block.querySelector('.investment-notice')).toBeNull();
        expect(block.querySelector('.daily-uses')).toBeNull();
    });

    it('un\'arma che non lancia non ha il blocco', () => {
        expect(openDetail('Longsword')).toBeNull();
    });
});
