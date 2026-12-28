// @vitest-environment happy-dom
/**
 * Basse D (UX-L3): il badge «N scelte da fare» segue subito la scelta fatta con la tendina inline, senza aspettare che il
 * piano (che segue il personaggio in un render a bassa priorità) si aggiorni; a piano aggiornato conta di nuovo le righe vere.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { PlanChoice } from '../../utils/planChoiceTypes';
import { LevelSidebar, type BuildChoice } from './LevelSidebar';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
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

const slot = (id: string, value = ''): PlanChoice => ({
    id, parentId: 'feat-0', level: 1, label: id, prompt: id, value,
    options: [{ value: 'fort', label: 'Fortitude' }, { value: 'will', label: 'Will' }],
    select: vi.fn(character => character),
});
const row = (id: string, value = ''): BuildChoice => ({
    id, parentId: 'feat-0', type: 'generalFeat', label: id, value, choiceRequired: !value, required: true, onClick: vi.fn(), inlineChoice: slot(id, value),
});
const plan = (...rows: BuildChoice[]) => [{ level: 1, choices: rows }];

const badge = () => container.querySelector('.level-pending-badge')?.textContent?.trim() ?? '';
const selects = () => Array.from(container.querySelectorAll<HTMLSelectElement>('select.choice-inline-select'));
const pendingRows = () => container.querySelectorAll('[data-pending="true"]').length;

const mount = (sections: ReturnType<typeof plan>, planStale: boolean, onPick = vi.fn()) => act(() => {
    root.render(<LanguageProvider><LevelSidebar sections={sections} currentLevel={1} onPickPlanChoice={onPick} planStale={planStale} /></LanguageProvider>);
});
const pick = (select: HTMLSelectElement, value: string) => act(() => {
    select.value = value;
    select.dispatchEvent(new Event('change', { bubbles: true }));
});

describe('badge «N scelte da fare» e tendina inline', () => {
    it('due scelte da fare; dopo una scelta (piano ancora vecchio) il badge scende a 1 senza altre azioni', () => {
        const onPick = vi.fn();
        const old = plan(row('a'), row('b'));
        mount(old, false, onPick);
        expect(badge()).toContain('2 choices to make');
        expect(pendingRows()).toBe(2);
        pick(selects()[0], 'will');
        expect(onPick).toHaveBeenCalledTimes(1);
        // l'host ha applicato la scelta: il piano mostrato è ancora quello vecchio (planStale)
        mount(old, true, onPick);
        expect(badge()).toContain('1 choice to make');
        expect(pendingRows()).toBe(1);
        expect(selects()[0].value).toBe('will'); // la tendina mostra già il valore scelto
    });

    it('seconda scelta: il badge sparisce subito; col piano nuovo (a risposto, b no) conta le righe vere', () => {
        const old = plan(row('a'), row('b'));
        mount(old, false);
        pick(selects()[0], 'will');
        mount(old, true);
        pick(selects()[1], 'fort'); // ancora a piano vecchio, tendine disabilitate nella vita reale: il valore ottimistico c'è comunque
        expect(container.querySelector('.level-pending-badge')).toBeNull();
        // il piano si aggiorna: ora conta quello che dice il piano (a e b risposti)
        mount(plan(row('a', 'will'), row('b', 'fort')), false);
        expect(container.querySelector('.level-pending-badge')).toBeNull();
    });

    it('piano aggiornato ma una riga ancora aperta (scelta che ne apre un\'altra): il conteggio è quello del piano nuovo', () => {
        const old = plan(row('a'));
        mount(old, false);
        pick(selects()[0], 'will');
        mount(old, true);
        expect(container.querySelector('.level-pending-badge')).toBeNull();
        mount(plan(row('a', 'will'), row('a-child')), false);
        expect(badge()).toContain('1 choice to make');
    });

    it('senza scelte inline fatte, a piano vecchio il conteggio non cambia', () => {
        mount(plan(row('a'), row('b')), true);
        expect(badge()).toContain('2 choices to make');
    });
});
