// @vitest-environment happy-dom
/**
 * Un progetto di artigianato salva il nome dell'oggetto nella lingua di allora e si ritrova per nome. I quattro oggetti «runa»
 * mitici hanno cambiato nome italiano (C13): un progetto salvato col nome di prima si riconosce ancora, si legge col nome nuovo
 * e si può completare.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter, type Character } from '../../types/character';
import { LanguageProvider } from '../../hooks/useLanguage';
import { CraftingPanel } from './CraftingPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(async () => { await loadContentTranslations(); });

let container: HTMLDivElement;
let root: Root;
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    vi.stubGlobal('alert', () => undefined);
    // Il provider vero (italiano), con la lingua letta da un localStorage finto
    vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined });
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
});

describe('progetto di artigianato salvato col nome di prima', () => {
    it.each([
        ['Colpo Potente Mitico', 'Poderosa (Mitica)', 'Mythic Striking'],
        ['Resiliente Mitico', 'Resiliente (Mitico)', 'Mythic Resilient'],
        ["Potenziamento dell'Arma Mitico", "Potenziamento dell'Arma (+4)", 'Mythic Weapon Potency'],
        ["Potenziamento dell'Armatura Mitico", "Potenziamento dell'Armatura (+4)", 'Mythic Armor Potency'],
        // Lotto 3b dei nomi ufficiali: «rango» → «grado», «primordiale» → «primevo»
        ['Bacchetta Arborea (Rango 2)', 'Bacchetta Arborea (Grado 2)', 'Arboreal Wand (Rank 2)'],
        ['Polline Primordiale', 'Polline Primevo', 'Primal Pollen'],
        // Lotto 5: il nome di prima, anche col grado (i nomi passati a un altro oggetto sono armi e scudi: formerItalianItemNames.test.ts)
        ['Colpo Potente (Superiore)', 'Poderosa (Superiore)', 'Striking (Greater)'],
        ['Pozione Curativa (Minore)', 'Pozione Guaritrice (Minore)', 'Healing Potion (Minor)'],
    ])('«%s» si legge «%s» e si completa', async (saved, shown, english) => {
        const updates: Character[] = [];
        const character = {
            ...createEmptyCharacter(), level: 20,
            crafting: { dailyItems: [], projects: [{ id: 'p1', name: saved, targetValue: 10, progress: 10, daysSpent: 4, isFinished: true }] },
        } as unknown as Character;
        await act(async () => { root.render(<LanguageProvider><CraftingPanel character={character} onCharacterUpdate={next => updates.push(next)} /></LanguageProvider>); });
        const tab = document.getElementById('crafting-projects-tab') as HTMLButtonElement;
        await act(async () => { tab.click(); });
        expect(container.textContent).toContain(shown);
        expect(container.textContent).not.toContain(saved);
        const complete = Array.from(container.querySelectorAll('button'))
            .find(b => b.textContent?.trim() === (itDict as Record<string, string>)['crafting.collectItem']);
        expect(complete, Array.from(container.querySelectorAll('button')).map(b => b.textContent).join(' | ')).toBeTruthy();
        await act(async () => { complete!.click(); });
        expect(updates.at(-1)?.crafting?.projects).toEqual([]);
        // FL-3: l'oggetto finito è nell'inventario (una voce, quella del catalogo col nome inglese del progetto)
        expect(updates.at(-1)?.equipment).toHaveLength(1);
        expect(updates.at(-1)?.equipment[0].name).toBe(english);
    });
});
