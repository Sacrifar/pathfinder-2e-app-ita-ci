// @vitest-environment happy-dom
/** La riga di un consumabile nella linguetta Innati: «Usa e consuma», e per la Gemma Elementale il rimando alle evocazioni */
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { DiceRollerProvider } from '../../../hooks/useDiceRoller';
import { LanguageProvider } from '../../../hooks/useLanguage';
import { getGear } from '../../../data/pf2e-loader';
import { getClassIdByName } from '../../../data/classMetadata';
import { loadContentTranslations } from '../../../data/i18n';
import { createEmptyCharacter, type Character, type EquippedItem } from '../../../types';
import { recalculateCharacter } from '../../../utils/characterRecalculator';
import { SpellsPanel } from '../SpellsPanel';

vi.mock('@3d-dice/dice-box', () => ({
    default: class { constructor() { /* niente 3D */ } init() { return Promise.reject(new Error('3D non disponibile nel test')); } clear() { /* niente */ } roll() { /* niente */ } },
}));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const carrying = (name: string, quantity = 1): Character => {
    const item = { id: getGear().find(i => i.name === name)!.id, instanceId: 'i-item', name, bulk: 0, quantity } as EquippedItem;
    return recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Fighter')!, level: 12, equipment: [item] } as Character);
};

let container: HTMLDivElement;
let root: Root | undefined;
let saved: Character;
const Sheet = ({ initial }: { initial: Character }) => {
    const [character, setCharacter] = useState(initial);
    saved = character;
    return <SpellsPanel character={character} onCharacterUpdate={setCharacter} />;
};

async function open(character: Character, language: 'it' | 'en' = 'it'): Promise<void> {
    localStorage.setItem('pf2e-language', language);
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => { root!.render(<LanguageProvider><DiceRollerProvider><Sheet initial={character} /></DiceRollerProvider></LanguageProvider>); });
    const innate = Array.from(container.querySelectorAll<HTMLButtonElement>('.subtab-btn')).find(b => /innat/i.test(b.textContent ?? ''));
    if (innate) await act(async () => { innate.click(); });
}
const row = () => container.querySelector<HTMLElement>('.item-granted-spells .spell-row')!;
const button = () => row().querySelector<HTMLButtonElement>('[data-testid="item-spell-cast"]');

beforeAll(async () => { await loadContentTranslations(); }, 90_000);
afterEach(async () => {
    if (root) await act(async () => { root!.unmount(); });
    root = undefined;
    container?.remove();
    localStorage.clear();
});

describe('righe degli oggetti monouso', () => {
    it('il tasto dice «Usa e consuma» e ne toglie una', async () => {
        await open(carrying('Invisibility Potion', 2));
        expect(button()!.textContent).toBe('Usa e consuma');
        expect(row().querySelector('.spell-row-uses')!.textContent).toBe('2/2');
        await act(async () => { button()!.click(); });
        expect(saved.equipment[0].quantity).toBe(1);
        expect(row().querySelector('.spell-row-uses')!.textContent).toBe('1/1');
    });

    it('in inglese «Use and consume»', async () => {
        await open(carrying('Invisibility Potion'), 'en');
        expect(button()!.textContent).toBe('Use and consume');
    });

    it('il Tridente del Fulmine mostra i 5d12 che ha scritto', async () => {
        await open(carrying('Trident of Lightning'));
        expect(row().querySelector('.spell-row-damage')!.textContent).toContain('5d12');
    });

    it('la Gemma Elementale si usa dalle evocazioni: nessun tasto sulla riga', async () => {
        await open(carrying('Elemental Gem'));
        expect(button()).toBeNull();
        expect(row().querySelector('[data-testid="item-spell-use-from-summon"]')!.textContent).toBe('si usa da Compagni › Aggiungi evocazione');
    });
});
