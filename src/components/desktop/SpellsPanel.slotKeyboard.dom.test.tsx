// @vitest-environment happy-dom
/**
 * Basse L-a: le icone degli slot d'archetipo e degli slot ristretti si usano anche da tastiera. Ogni icona e' un controllo a se'
 * (role="button", tabIndex 0, nome accessibile localizzato); il focus la raggiunge e Invio / Spazio fanno la stessa cosa del clic.
 * L'anello di focus (`.slot-icon[role="button"]:focus-visible`, desktop.css) si guarda nel browser.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { getClassIdByName } from '../../data/classMetadata';
import { DiceRollerProvider } from '../../hooks/useDiceRoller';
import { LanguageProvider } from '../../hooks/useLanguage';
import { createEmptyCharacter, type ArchetypeSpellcastingEntry, type Character } from '../../types/character';
import { SpellsPanel } from './SpellsPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
    localStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    localStorage.clear();
});

function cleric(): Character {
    const base = createEmptyCharacter();
    return {
        ...base, id: 'pg-basse-la', level: 5, classId: getClassIdByName('Cleric')!,
        spellcasting: {
            ...base.spellcasting!, spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained',
            spellSlots: { 1: { max: 3, used: 0 } },
            restrictedSlots: [{ source: 'divine-font', rank: 3, max: 3, used: 1, allowed: ['heal'] }],
        },
    };
}

function bardWithArchetype(archetypeUsed = 0): Character {
    const base = createEmptyCharacter();
    const entry: ArchetypeSpellcastingEntry = {
        archetype: 'Wizard', archetypeSlug: 'wizard-dedication', tradition: 'arcane', spellcastingType: 'prepared',
        keyAbility: 'int', proficiency: 'trained', spellSlots: { 1: { max: 2, used: archetypeUsed } }, knownSpells: [], cantrips: 0,
    };
    return {
        ...base, id: 'pg-basse-la2', level: 4, classId: getClassIdByName('Bard')!,
        spellcasting: { ...base.spellcasting!, spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: { 1: { max: 3, used: 0 } }, archetypeEntry: entry },
    };
}

async function mount(character: Character, onCharacterUpdate: (c: Character) => void, language: 'en' | 'it' = 'en') {
    localStorage.setItem('pf2e-language', language);
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider><SpellsPanel character={character} onCharacterUpdate={onCharacterUpdate} /></DiceRollerProvider></LanguageProvider>);
    });
}

const press = async (el: HTMLElement, key: string) => {
    await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); });
};

describe('slot d\'archetipo: icone da tastiera', () => {
    it('l\'icona e\' un pulsante focalizzabile con nome localizzato; Invio e Spazio spendono lo slot come il clic', async () => {
        const onCharacterUpdate = vi.fn();
        await mount(bardWithArchetype(), onCharacterUpdate, 'en');
        const section = container.querySelector('.archetype-spellcasting-section')!;
        const icons = Array.from(section.querySelectorAll<HTMLElement>('.slot-icon'));
        expect(icons).toHaveLength(2);
        for (const icon of icons) {
            expect(icon.getAttribute('role')).toBe('button');
            expect(icon.tabIndex).toBe(0);
            expect(icon.getAttribute('aria-label')).toBe('Slot available: use');
        }
        act(() => { icons[0].focus(); });
        expect(document.activeElement).toBe(icons[0]);
        await press(icons[0], 'Enter');
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        const afterEnter = onCharacterUpdate.mock.calls[0][0].spellcasting.archetypeEntry.spellSlots[1].used;
        expect(afterEnter).toBe(1);
        await press(icons[1], ' ');
        expect(onCharacterUpdate).toHaveBeenCalledTimes(2);
        expect(onCharacterUpdate.mock.calls[1][0].spellcasting.archetypeEntry.spellSlots[1].used).toBe(afterEnter);
        // il clic fa lo stesso dell'Invio
        await act(async () => { icons[0].click(); });
        expect(onCharacterUpdate.mock.calls[2][0].spellcasting.archetypeEntry.spellSlots[1].used).toBe(afterEnter);
    });

    it('un altro tasto non fa nulla; il nome accessibile e\' in italiano con la lingua italiana', async () => {
        const onCharacterUpdate = vi.fn();
        await mount(bardWithArchetype(), onCharacterUpdate, 'it');
        const icon = container.querySelector<HTMLElement>('.archetype-spellcasting-section .slot-icon')!;
        expect(icon.getAttribute('aria-label')).toBe('Slot disponibile: usa');
        await press(icon, 'a');
        await press(icon, 'Tab');
        expect(onCharacterUpdate).not.toHaveBeenCalled();
    });

    it.each([
        ['en', ['Slot available: use', 'Slot used: restore']],
        ['it', ['Slot disponibile: usa', 'Slot usato: ripristina']],
    ] as const)('2 slot di rango 1, 1 usato (%s): le due icone hanno nome e tooltip diversi che dicono lo stato e l\'azione', async (language, labels) => {
        await mount(bardWithArchetype(1), vi.fn(), language);
        const icons = Array.from(container.querySelectorAll<HTMLElement>('.archetype-spellcasting-section .slot-icon'));
        expect(icons).toHaveLength(2);
        expect(icons.map(i => i.getAttribute('aria-label'))).toEqual(labels);
        expect(icons.map(i => i.getAttribute('title'))).toEqual(labels);
        expect(icons.map(i => i.classList.contains('available'))).toEqual([true, false]);
    });

    it('attivare fa esattamente cio\' che l\'etichetta dice: l\'icona libera spende UNO slot, quella usata ne ripristina UNO (non tutto il rango)', async () => {
        const onCharacterUpdate = vi.fn();
        // 3 slot, 2 usati: la libera -> used 3; una usata -> used 1 (non 0)
        const ch = bardWithArchetype(0);
        ch.spellcasting!.archetypeEntry!.spellSlots = { 1: { max: 3, used: 2 } };
        await mount(ch, onCharacterUpdate, 'en');
        const icons = Array.from(container.querySelectorAll<HTMLElement>('.archetype-spellcasting-section .slot-icon'));
        expect(icons.map(i => i.getAttribute('aria-label'))).toEqual(['Slot available: use', 'Slot used: restore', 'Slot used: restore']);
        await press(icons[0], 'Enter');
        expect(onCharacterUpdate.mock.calls[0][0].spellcasting.archetypeEntry.spellSlots[1].used).toBe(3);
        await act(async () => { icons[1].click(); });
        expect(onCharacterUpdate.mock.calls[1][0].spellcasting.archetypeEntry.spellSlots[1].used).toBe(1);
        await press(icons[2], ' ');
        expect(onCharacterUpdate.mock.calls[2][0].spellcasting.archetypeEntry.spellSlots[1].used).toBe(1);
    });

    it('rango pieno (tutti usati): ogni icona dice «ripristina» e ne ripristina uno solo', async () => {
        const onCharacterUpdate = vi.fn();
        await mount(bardWithArchetype(2), onCharacterUpdate, 'en');
        const icons = Array.from(container.querySelectorAll<HTMLElement>('.archetype-spellcasting-section .slot-icon'));
        expect(icons.map(i => i.getAttribute('aria-label'))).toEqual(['Slot used: restore', 'Slot used: restore']);
        await press(icons[0], 'Enter');
        expect(onCharacterUpdate.mock.calls[0][0].spellcasting.archetypeEntry.spellSlots[1].used).toBe(1);
    });
});

describe('slot ristretti: icone da tastiera', () => {
    it('icona disponibile: «Slot available: use» e Invio spende; icona usata: «Slot used: restore» e Spazio ripristina', async () => {
        const onCharacterUpdate = vi.fn();
        await mount(cleric(), onCharacterUpdate, 'en');
        const group = container.querySelector('.restricted-slot-group')!;
        const icons = Array.from(group.querySelectorAll<HTMLElement>('.slot-icon'));
        expect(icons).toHaveLength(3);
        expect(icons.map(i => i.getAttribute('role'))).toEqual(['button', 'button', 'button']);
        expect(icons.map(i => i.tabIndex)).toEqual([0, 0, 0]);
        expect(icons.map(i => i.getAttribute('aria-label'))).toEqual(['Slot available: use', 'Slot available: use', 'Slot used: restore']);
        expect(icons.map(i => i.getAttribute('title'))).toEqual(['Slot available: use', 'Slot available: use', 'Slot used: restore']);
        act(() => { icons[0].focus(); });
        expect(document.activeElement).toBe(icons[0]);
        await press(icons[0], 'Enter');
        expect(onCharacterUpdate.mock.calls[0][0].spellcasting.restrictedSlots[0].used).toBe(2);
        await press(icons[2], ' ');
        expect(onCharacterUpdate.mock.calls[1][0].spellcasting.restrictedSlots[0].used).toBe(0);
        // il contatore non e' un controllo
        expect(group.querySelector('[data-testid="slot-count"]')?.getAttribute('role')).toBeNull();
    });
});
