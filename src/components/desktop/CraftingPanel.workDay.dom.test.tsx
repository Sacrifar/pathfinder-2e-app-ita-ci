// @vitest-environment happy-dom
/**
 * Difetti 4g1, punto 8: nei progetti la competenza conta il livello intero e un giorno di lavoro vale l'importo della tabella «Income Earned» al livello e
 * grado del personaggio. Player Core p. 236: «This amount is determined using the Income Earned table (page 229), based on your proficiency rank in
 * Crafting and using your own level instead of a task level».
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { createEmptyCharacter, type Character, type Proficiency } from '../../types/character';
import { LanguageProvider } from '../../hooks/useLanguage';
import { earnIncome, type IncomeRank } from '../../data/gmCheatSheet';
import { CraftingPanel } from './CraftingPanel';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let language = 'it';
beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    language = 'it';
    vi.stubGlobal('alert', () => undefined);
    vi.stubGlobal('localStorage', { getItem: () => language, setItem: () => undefined });
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
});

const project = (over: object = {}) => ({ id: 'p1', name: 'Longsword', targetValue: 100_000, progress: 0, daysSpent: 0, isFinished: false, ...over });
function crafter(level: number, proficiency: Proficiency, over: object = {}, withoutLevel = false): Character {
    const c = createEmptyCharacter();
    return {
        ...c, level, skills: [{ name: 'Crafting', proficiency, ability: 'int' }], crafting: { dailyItems: [], projects: [project(over)] },
        variantRules: { ...c.variantRules, proficiencyWithoutLevel: withoutLevel },
    } as Character;
}
/** Apre la scheda Progetti: la riga dei numeri e un giorno di lavoro in più */
async function open(start: Character) {
    let current = start;
    const render = () => root.render(<LanguageProvider><CraftingPanel character={current} onCharacterUpdate={next => { current = next; }} /></LanguageProvider>);
    await act(async () => { render(); });
    await act(async () => { document.getElementById('crafting-projects-tab')!.click(); });
    const line = () => [...container.querySelectorAll('div')].map(d => d.textContent ?? '').filter(t => /^(Bonus competenza|Proficiency Bonus)/.test(t)).at(-1)!;
    return {
        line,
        day: async () => {
            const add = [...container.querySelectorAll('button')].find(b => /Aggiungi giorno di lavoro|Add Day of Work/.test(b.textContent ?? ''))!;
            await act(async () => { add.click(); });
            await act(async () => { render(); });
            return current.crafting!.projects[0];
        },
        become: async (next: Partial<Character>) => { current = { ...current, ...next }; await act(async () => { render(); }); },
    };
}

describe('progetti di Artigianato: un giorno di lavoro', () => {
    it.each([
        [1, 'trained', '+3', '2 ma', 2],
        [5, 'expert', '+9', '1 mo', 10],
        [6, 'trained', '+8', '1 mo, 5 ma', 15],
        [10, 'trained', '+12', '4 mo', 40],
        [10, 'expert', '+14', '5 mo', 50],
        [10, 'master', '+16', '6 mo', 60],
        [20, 'legendary', '+28', '200 mo', 2000],
        [10, 'untrained', '+0', '0 mo', 0],
    ] as const)('livello %i, %s: competenza %s, %s al giorno', async (level, rank, bonus, coins, silver) => {
        const panel = await open(crafter(level, rank));
        expect(panel.line()).toBe(`Bonus competenza: ${bonus} | Riduzione costo per giorno: ${coins}/giorno`);
        expect(await panel.day()).toMatchObject({ progress: silver, daysSpent: 1, isFinished: false });
        expect(await panel.day()).toMatchObject({ progress: 2 * silver, daysSpent: 2 });
    });

    it('in inglese le monete sono quelle inglesi', async () => {
        language = 'en';
        expect((await open(crafter(1, 'trained'))).line()).toBe('Proficiency Bonus: +3 | Cost Reduction per Day: 2 sp/day');
    });

    it('l\'importo è quello della tabella a ogni livello e grado, sempre in monete d\'argento intere', async () => {
        for (const rank of ['trained', 'expert', 'master', 'legendary'] as IncomeRank[]) {
            for (let level = 1; level <= 20; level++) expect(earnIncome({ taskLevel: level, rank }).success % 10).toBe(0);
        }
        const panel = await open(crafter(15, 'master'));
        expect((await panel.day()).progress * 10).toBe(earnIncome({ taskLevel: 15, rank: 'master' }).success);
    });

    it('variante senza livello: cambia la competenza, non l\'importo del giorno', async () => {
        expect((await open(crafter(10, 'master', {}, true))).line()).toBe('Bonus competenza: +6 | Riduzione costo per giorno: 6 mo/giorno');
    });

    it('un progetto salvato continua da dov\'è e si completa quando raggiunge il costo, senza superarlo', async () => {
        const panel = await open(crafter(5, 'expert', { targetValue: 65, progress: 50, daysSpent: 1 }));
        expect(await panel.day()).toMatchObject({ targetValue: 65, progress: 60, daysSpent: 2, isFinished: false });
        expect(await panel.day()).toMatchObject({ targetValue: 65, progress: 65, daysSpent: 3, isFinished: true });
    });

    it('scendendo al 1° e risalendo il giorno segue il livello, e il lavoro già fatto resta', async () => {
        const panel = await open(crafter(10, 'master'));
        expect((await panel.day()).progress).toBe(60);
        await panel.become({ level: 1 });
        expect((await panel.day()).progress).toBe(62);
        await panel.become({ level: 10 });
        expect((await panel.day()).progress).toBe(122);
    });
});
