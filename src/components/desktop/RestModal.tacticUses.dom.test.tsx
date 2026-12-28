// @vitest-environment happy-dom
/** Riposo lungo: tornano tutte le tattiche a uso limitato; Rifocalizzare (10 minuti): solo quelle «ogni 10 minuti» */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import { getTactics } from '../../data/tactics';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import { createEmptyCharacter, type Character } from '../../types/character';
import { RestModal } from './RestModal';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => {} }));

let container: HTMLDivElement;
let root: Root;
beforeEach(() => { localStorage.setItem('pf2e-language', 'en'); container = document.createElement('div'); document.body.appendChild(container); root = createRoot(container); });
afterEach(() => { act(() => root.unmount()); container.remove(); localStorage.clear(); });

const id = (name: string) => getTactics().find(x => x.name === name)!.id;
const spent = (): Character => ({
    ...recalculateCharacter({ ...createEmptyCharacter(), id: 'rest', level: 19, classId: getClassIdByName('Commander')! }),
    usedTactics: [id("Valkyrie's Charge"), id('Roaring Charge')],
});
const button = (label: string) => Array.from(document.querySelectorAll('button')).find(b => b.textContent?.trim() === label)!;
const mount = async (character: Character, tab: 'short' | 'long' = 'short') => {
    const update = vi.fn<(c: Character) => void>();
    await act(async () => { root.render(<LanguageProvider><RestModal character={character} onClose={() => {}} onCharacterUpdate={update} initialTab={tab} /></LanguageProvider>); });
    return update;
};

describe('RestModal e usi delle tattiche', () => {
    it('riposo lungo: tornano tutte', async () => {
        const update = await mount(spent(), 'long');
        await act(async () => { button('Take Long Rest (8 hours)').click(); });
        expect(update).toHaveBeenCalled();
        expect(update.mock.calls.at(-1)![0].usedTactics).toBeUndefined();
    });

    it('Curare Ferite (10 minuti), senza riserva di Focalizzazione: torna quella da 10 minuti, resta quella giornaliera', async () => {
        const base = spent();
        const update = await mount({ ...base, skills: base.skills.map(s => (s.name.toLowerCase() === 'medicine' ? { ...s, proficiency: 'trained' as const } : s)) });
        const degree = document.querySelectorAll<HTMLSelectElement>('select.rest-select')[1];
        await act(async () => { degree.value = 'failure'; degree.dispatchEvent(new Event('change', { bubbles: true })); });
        await act(async () => { button('Apply Treat Wounds').click(); });
        expect(update.mock.calls.at(-1)![0].usedTactics).toEqual([id("Valkyrie's Charge")]);
    });

    it('Rifocalizzare: torna quella da 10 minuti, resta quella giornaliera', async () => {
        // Rifocalizzare c'è solo con una Riserva di Focalizzazione: un Bardo con la riserva spesa
        const bard = recalculateCharacter({ ...createEmptyCharacter(), id: 'rest-focus', level: 5, classId: getClassIdByName('Bard')! });
        const pool = bard.spellcasting!.focusPool!;
        const update = await mount({ ...bard, usedTactics: spent().usedTactics, spellcasting: { ...bard.spellcasting!, focusPool: { ...pool, current: 0 } } });
        await act(async () => { button('Refocus').click(); });
        expect(update.mock.calls.at(-1)![0].usedTactics).toEqual([id("Valkyrie's Charge")]);
    });
});
