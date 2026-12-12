// @vitest-environment happy-dom
/**
 * Righe degli oggetti che lanciano, quello che il giocatore vede:
 * - la nota dell'oggetto stava solo nel `title` della riga (sul telefono non si legge): toccando la riga la scrive la finestra dell'incantesimo;
 * - lo stesso incantesimo a più ranghi con un uso in comune dava righe con la stessa chiave React;
 * - con un uso in comune la finestra dei dadi perdeva la CD stampata dall'oggetto.
 */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider, useDiceRoller } from '../../../hooks/useDiceRoller';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { getGear, getWeapons } from '../../../data/pf2e-loader';
import { getClassIdByName } from '../../../data/classMetadata';
import { loadContentTranslations } from '../../../data/i18n';
import { getContentNameIt } from '../../../data/translations';
import { getSpellGrantingItem } from '../../../data/spellGrantingItems';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../../types';
import { recalculateCharacter } from '../../../utils/characterRecalculator';
import { SpellsPanel } from '../SpellsPanel';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const catalog = () => getGear().find(i => i.name === 'Chalice of Ozem')!;
const holding = (): Character => {
    const item = { id: catalog().id, instanceId: 'i-item', name: 'Chalice of Ozem', bulk: 0, quantity: 1 } as EquippedItem;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 20, equipment: [item] } as Character);
};

let container: HTMLDivElement;
let root: Root | undefined;
let api: ReturnType<typeof useDiceRoller>;
const Probe = () => { api = useDiceRoller(); return null; };
const Sheet = ({ initial }: { initial: Character }) => {
    const [character, setCharacter] = useState(initial);
    return <SpellsPanel character={character} onCharacterUpdate={setCharacter} />;
};

async function open(character: Character): Promise<void> {
    localStorage.setItem('pf2e-language', 'it');
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root!.render(<LanguageProvider><DiceRollerProvider><Probe /><Sheet initial={character} /></DiceRollerProvider></LanguageProvider>); });
    const innate = Array.from(container.querySelectorAll<HTMLButtonElement>('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? ''));
    if (innate) await act(async () => { innate.click(); });
}
const detailNote = () => document.body.querySelector('[data-testid="spell-detail-item-note"]');

beforeAll(async () => { await loadContentTranslations(); });
afterEach(async () => {
    if (root) await act(async () => { root!.unmount(); });
    root = undefined;
    container?.remove();
    localStorage.clear();
});

describe('righe di un oggetto con lo stesso incantesimo a più ranghi e un uso in comune', () => {
    it.each([['Briar', 5], ['The Mountain Man', 2]] as const)('%s: %i righe, nessuna chiave React doppia', async (name, count) => {
        const errors = vi.spyOn(console, 'error');
        const entry = getWeapons().find(i => i.name === name) ?? getGear().find(i => i.name === name)!;
        const item = { id: entry.id, instanceId: 'i-item', name, bulk: 0, quantity: 1, invested: true, ...(name === 'Briar' ? { wielded: { hands: 1 } } : {}) } as EquippedItem;
        await open(recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 20, equipment: [item] } as Character));
        expect(container.querySelectorAll('.item-granted-spells .spell-row')).toHaveLength(count);
        expect(errors.mock.calls.filter(call => String(call[0]).includes('same key'))).toEqual([]);
        errors.mockRestore();
    });
});

describe('numeri stampati di una riga con un uso in comune', () => {
    it('Serithtial: Guarigione si tira con la CD 45 della spada, come scrive la riga', async () => {
        const sword = getWeapons().find(i => i.name === 'Serithtial')!;
        const item = { id: sword.id, instanceId: 'i-item', name: sword.name, bulk: 1, quantity: 1, wielded: { hands: 1 } } as EquippedItem;
        await open(recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Wizard')!, level: 20, equipment: [item] } as Character));
        const row = container.querySelector<HTMLElement>('.item-granted-spells .spell-row')!;
        expect(row.querySelector('.item-row-stats')!.textContent).toContain('45');
        await act(async () => { row.querySelector<HTMLButtonElement>('[data-testid="item-spell-cast"]')!.click(); });
        expect(api.pendingSpellData!.spellDC).toBe(45);
    });
});

describe('nota di un oggetto che lancia: si legge al tocco', () => {
    it('toccando la riga, la finestra dell\'incantesimo scrive la nota con il nome dell\'oggetto', async () => {
        await open(holding());
        expect(detailNote()).toBeNull();
        const row = container.querySelector<HTMLElement>('.item-granted-spells .spell-row')!;
        await act(async () => { row.click(); });
        const noteIt = getSpellGrantingItem(catalog().id)!.choices[0].descriptionIt!;
        expect(detailNote()?.textContent).toBe(`${getContentNameIt('equipment', 'Chalice of Ozem')}: ${noteIt}`);
    });
});
