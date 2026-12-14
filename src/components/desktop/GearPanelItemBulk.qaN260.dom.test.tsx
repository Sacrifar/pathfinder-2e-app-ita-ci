// @vitest-environment happy-dom
/**
 * QA n260: il dettaglio di un'arma Grande diceva «Ingombro: 1» (quello di catalogo) mentre zaino e stampa dicevano 2.
 * Il dettaglio legge la voce di inventario, come zaino e stampa. Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createEmptyCharacter } from '../../types';
import type { Character, EquippedItem } from '../../types';
import { getWeapons } from '../../data/pf2e-loader';
import { getLargeWeaponBulk } from '../../utils/weaponCustomOptions';
import { getInventoryGroups } from '../../utils/printInventory';
import { GearPanel } from './GearPanel';

vi.mock('../../services/gmSession', () => ({ shareSessionRoll: vi.fn() }));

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

const openLargeLongsword = (language: 'it' | 'en') => {
    localStorage.setItem('pf2e-language', language);
    const sword = getWeapons().find(w => w.name === 'Longsword')!;
    expect(sword.bulk).toBe(1);
    // La voce come la salva la finestra delle opzioni con «Arma Grande»
    const entry = { id: sword.id, instanceId: 'a', name: sword.name, bulk: getLargeWeaponBulk(sword.bulk), invested: false, worn: false, customization: { isLarge: true } } as EquippedItem;
    const character = { ...createEmptyCharacter(), level: 8, equipment: [entry] } as Character;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    act(() => { root!.render(<LanguageProvider><DiceRollerProvider><GearPanel character={character} onAddGear={() => undefined} onCharacterUpdate={() => undefined} /></DiceRollerProvider></LanguageProvider>); });
    const row = document.body.querySelector<HTMLElement>('.gear-item')!;
    const rowBulk = row.querySelector('.gear-bulk')!.textContent;
    act(() => { row.click(); });
    return { character, rowBulk, detail: document.body.querySelector<HTMLElement>('.item-detail-content .item-bulk')!.textContent };
};

describe('QA n260: Ingombro dell\'arma Grande nel dettaglio', () => {
    it.each([['it', 'Ingombro: 2'], ['en', 'Bulk: 2']] as const)('%s: dettaglio, zaino e stampa dicono 2', (language, expected) => {
        const { character, rowBulk, detail } = openLargeLongsword(language);
        expect(rowBulk).toBe('2');
        const printed = getInventoryGroups(character, language).groups.flatMap(g => g.items);
        expect(printed.map(r => r.bulkLabel)).toEqual(['2']);
        expect(detail).toBe(expected);
    });
});
