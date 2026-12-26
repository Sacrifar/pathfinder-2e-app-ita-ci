// @vitest-environment happy-dom
/**
 * Basse D (UX-L2): il contatore «disponibili/totali» degli slot compare anche negli slot ristretti (Fonte divina…) e, negli
 * slot d'archetipo, sta FUORI dall'area cliccabile: un clic sul contatore non spende lo slot, un clic sulle icone sì.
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
    localStorage.setItem('pf2e-language', 'en');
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
        ...base, id: 'pg-basse-d', level: 5, classId: getClassIdByName('Cleric')!,
        spellcasting: {
            ...base.spellcasting!, spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained',
            spellSlots: { 1: { max: 3, used: 0 }, 2: { max: 3, used: 0 }, 3: { max: 2, used: 0 } },
            restrictedSlots: [{ source: 'divine-font', rank: 3, max: 3, used: 1, allowed: ['heal'] }],
        },
    };
}

function bardWithArchetype(): Character {
    const base = createEmptyCharacter();
    const entry: ArchetypeSpellcastingEntry = {
        archetype: 'Wizard', archetypeSlug: 'wizard-dedication', tradition: 'arcane', spellcastingType: 'prepared',
        keyAbility: 'int', proficiency: 'trained', spellSlots: { 1: { max: 2, used: 0 } }, knownSpells: [], cantrips: 0,
    };
    return {
        ...base, id: 'pg-basse-d2', level: 4, classId: getClassIdByName('Bard')!,
        spellcasting: { ...base.spellcasting!, spellcastingType: 'spontaneous', keyAbility: 'cha', proficiency: 'trained', spellSlots: { 1: { max: 3, used: 0 } }, archetypeEntry: entry },
    };
}

async function mount(character: Character, onCharacterUpdate: (c: Character) => void) {
    await act(async () => {
        root.render(<LanguageProvider><DiceRollerProvider><SpellsPanel character={character} onCharacterUpdate={onCharacterUpdate} /></DiceRollerProvider></LanguageProvider>);
    });
}

describe('slot ristretti: contatore «disponibili/totali»', () => {
    it('Fonte divina 3 slot di cui 1 usato: mostra «2/3» accanto alle icone, e il clic sul contatore non spende nulla', async () => {
        const onCharacterUpdate = vi.fn();
        await mount(cleric(), onCharacterUpdate);
        const group = container.querySelector('.restricted-slot-group')!;
        expect(group).not.toBeNull();
        const counter = group.querySelector<HTMLElement>('[data-testid="slot-count"]');
        expect(counter?.textContent).toBe('2/3');
        expect(group.querySelectorAll('.slot-icon')).toHaveLength(3);
        await act(async () => { counter!.click(); });
        expect(onCharacterUpdate).not.toHaveBeenCalled();
        await act(async () => { group.querySelector<HTMLElement>('.slot-icon.available')!.click(); });
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        expect(onCharacterUpdate.mock.calls[0][0].spellcasting.restrictedSlots[0].used).toBe(2);
    });

    it('stesso formato del contatore degli slot normali', async () => {
        await mount(cleric(), vi.fn());
        const normal = Array.from(container.querySelectorAll('.spell-level-group:not(.restricted-slot-group) [data-testid="slot-count"]')).map(el => el.textContent);
        expect(normal).toContain('3/3');
        expect(container.querySelector('.restricted-slot-group [data-testid="slot-count"]')?.className).toBe('slot-count');
    });
});

describe('slot d\'archetipo: il contatore sta fuori dall\'area cliccabile', () => {
    it('il clic sul contatore non spende lo slot; il clic su un\'icona sì', async () => {
        const onCharacterUpdate = vi.fn();
        await mount(bardWithArchetype(), onCharacterUpdate);
        const section = container.querySelector('.archetype-spellcasting-section')!;
        const counter = section.querySelector<HTMLElement>('[data-testid="slot-count"]')!;
        expect(counter.textContent).toBe('2/2');
        expect(counter.closest('.slot-icon')).toBeNull();
        expect(counter.getAttribute('role')).toBeNull();
        await act(async () => { counter.click(); });
        expect(onCharacterUpdate).not.toHaveBeenCalled();
        const icon = section.querySelector<HTMLElement>('.slot-icon')!;
        expect(icon.getAttribute('role')).toBe('button');
        await act(async () => { icon.click(); });
        expect(onCharacterUpdate).toHaveBeenCalledTimes(1);
        expect(onCharacterUpdate.mock.calls[0][0].spellcasting.archetypeEntry.spellSlots[1].used).toBe(1);
    });
});
