// @vitest-environment happy-dom
/** Quello che il giocatore vede e fa nella scheda Compagni con le abilità del famiglio (causa N03) */
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { PetsPanel } from './PetsPanel';
import { LanguageProvider } from '../../hooks/useLanguage';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { createFamiliar } from '../../data/pets';
import { migrateCharacter, type Character, type FamiliarData } from '../../types/character';
import { buildReference } from '../../utils/__reference__/buildReference';
import { readSheet } from '../../utils/__reference__/readSheet';
import wizardSpec from '../../utils/__reference__/specs/wizard';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
beforeEach(() => { container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

async function mount(character: Character) {
    localStorage.setItem('pf2e-language', 'it');
    const state: { current: Character } = { current: character };
    const Harness = () => {
        const [value, setValue] = useState(character);
        state.current = value;
        return <PetsPanel character={value} onCharacterUpdate={setValue} />;
    };
    await act(async () => { root.render(<LanguageProvider><DiceRollerProvider><Harness /></DiceRollerProvider></LanguageProvider>); });
    return state;
}

const text = () => (container.textContent ?? '').replace(/\s+/g, ' ');
const click = (element: Element | null | undefined, what: string) => {
    expect(element, what).toBeTruthy();
    act(() => { (element as HTMLElement).click(); });
};
const button = (label: string) => [...container.querySelectorAll('button')]
    .find(b => b.textContent?.trim() === label || b.getAttribute('aria-label') === label);
const checkbox = (label: string) => [...container.querySelectorAll('label')]
    .find(l => l.textContent?.trim() === label)?.querySelector('input') ?? null;

const wizard = buildReference(wizardSpec, 7);

describe('carta del famiglio in italiano', () => {
    it('mostra Velocità, sensi, abilità e resistenze delle abilità scelte', async () => {
        const pet = createFamiliar('Pip', ['fam-flier', 'fam-scent', 'fam-skilled', 'fam-resistance'], undefined,
            { 'fam-skilled': ['arcana'], 'fam-resistance': ['fire', 'cold'] });
        await mount({ ...wizard, pets: [pet] });
        expect(text()).toContain('Velocità: 7,5 m, volo 7,5 m');
        expect(text()).toContain('Sensi: visione crepuscolare, fiuto (impreciso, 9 m)');
        expect(text()).toContain(`Arcano: +${7 + readSheet(wizard).mods.int}`);
        expect(text()).toContain('Resistenze: fuoco 3, freddo 3');
    });

    it('un salvataggio con un\'abilità inventata la segnala, e l\'avviso si toglie solo a richiesta', async () => {
        const saved = migrateCharacter({
            ...wizard,
            pets: [{ id: 'p1', name: 'Pip', type: 'familiar', data: { abilities: [], selectedAbilities: ['fam-babble'], masterAbilitiesCount: 2, familiarAbilitiesCount: 0 } }],
        });
        const state = await mount(saved);
        expect(container.querySelector('.familiar-unrecognized')?.textContent).toContain('Abilità non riconosciute: Borbottio');
        click(button('Togli l\'avviso'), 'pulsante per togliere l\'avviso');
        expect(container.querySelector('.familiar-unrecognized')).toBeNull();
        expect((state.current.pets![0].data as FamiliarData).unrecognizedAbilities).toBeUndefined();
    });

    it('nella finestra delle abilità si sceglie l\'abilità di Abile, e la scelta si salva', async () => {
        const state = await mount({ ...wizard, pets: [createFamiliar('Pip', [])] });
        click(button('Modifica'), 'matita del famiglio');
        click([...container.querySelectorAll('div')].find(d => d.textContent === 'Abile'), 'riga Abile');
        click(checkbox('Arcano'), 'Arcano');
        click(checkbox('Natura'), 'Natura');
        // Due abilità usano le due scelte del giorno: la terza è bloccata
        expect(checkbox('Religione')?.disabled).toBe(true);
        click(button('Applica'), 'Applica');
        const data = state.current.pets![0].data as FamiliarData;
        expect(data.selectedAbilities).toEqual(['fam-skilled']);
        expect(data.abilityChoices).toEqual({ 'fam-skilled': ['arcana', 'nature'] });
        expect(text()).toContain('Natura: +');
    });
});
