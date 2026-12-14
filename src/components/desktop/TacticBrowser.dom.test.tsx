// @vitest-environment happy-dom
/**
 * TacticBrowser (SF2 talenti-classe, F2 del QA SF2-1): nomi e descrizioni delle tattiche nella lingua dell'interfaccia,
 * come sulla scheda (nameIt/descriptionIt dai dati); in inglese invariato.
 * Pragma valido solo per questo file (vitest.config.ts: node).
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { en } from '../../i18n/en';
import { it as itDict } from '../../i18n/it';
import { loadContentTranslations } from '../../data/i18n';
import { getTactics } from '../../data/tactics';
import { TacticBrowser } from './TacticBrowser';

const lang = vi.hoisted(() => ({ value: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({
        language: lang.value,
        t: (k: string) => (lang.value === 'it' ? itDict : en)[k] ?? k,
    }),
}));
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeAll(async () => { await loadContentTranslations(); });

let container: HTMLDivElement;
let root: Root;

async function render(): Promise<void> {
    await act(async () => {
        root.render(<TacticBrowser onClose={() => undefined} onSelect={() => undefined} characterLevel={1} />);
    });
}

const names = () => Array.from(container.querySelectorAll('.browser-item .item-name')).map(n => n.textContent?.trim());
const click = async (el: Element) => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); };

beforeEach(() => {
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => root.unmount());
    container.remove();
});

describe('TacticBrowser: tetto di 2 esperte della Dedizione', () => {
    it('con due esperte nel folio, la terza ha «Seleziona» spento e la nota che dice perché', async () => {
        lang.value = 'en';
        const experts = getTactics().filter(t => t.tacticTier === 'expert');
        await act(async () => {
            root.render(<TacticBrowser onClose={() => undefined} onSelect={() => undefined} characterLevel={8} allowedTiers={['basic', 'expert']}
                maxExpert={2} maxSelections={6} knownTactics={[experts[0].id, experts[1].id]} />);
        });
        const pick = async (name: string) => click(Array.from(container.querySelectorAll('.browser-item')).find(i => i.textContent?.includes(name))!);
        await pick(experts[2].name);
        expect((container.querySelector('.modal-footer .modal-btn-primary') as HTMLButtonElement).disabled).toBe(true);
        expect(container.textContent).toContain(en['commander.expertCap']);
        await pick(getTactics().find(t => t.tacticTier === 'basic')!.name);
        expect(container.textContent).not.toContain(en['commander.expertCap']);
    });
});

describe('TacticBrowser: lingua di nomi e descrizioni', () => {
    const known = () => ['Coordinating Maneuvers', 'Defensive Retreat'].map(n => getTactics().find(t => t.name === n)!);

    it('i due dati di prova hanno la traduzione italiana', () => {
        for (const t of known()) {
            expect(t.nameIt).toBeTruthy();
            expect(t.descriptionIt).toBeTruthy();
        }
    });

    it('IT: elenco e pannello di dettaglio in italiano, non in inglese', async () => {
        lang.value = 'it';
        await render();
        const list = names();
        expect(list).toContain('Coordinare le Manovre');
        expect(list).toContain('Ritirata Difensiva');
        expect(list).not.toContain('Coordinating Maneuvers');
        expect(list).not.toContain('Defensive Retreat');

        const [coord] = known();
        const item = Array.from(container.querySelectorAll('.browser-item')).find(i => i.textContent?.includes('Coordinare le Manovre'))!;
        await click(item);
        expect(container.querySelector('.browser-detail h3')?.textContent).toBe('Coordinare le Manovre');
        const detail = container.querySelector('.browser-detail .detail-description')!;
        expect(detail.innerHTML).toBe(coord.descriptionIt);
        expect(detail.innerHTML).not.toBe(coord.description);
    });

    it('IT: la ricerca cerca nel testo italiano mostrato', async () => {
        lang.value = 'it';
        await render();
        const input = container.querySelector('input.browser-search') as HTMLInputElement;
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
        await act(async () => {
            setter.call(input, 'ritirata difensiva');
            input.dispatchEvent(new Event('input', { bubbles: true }));
        });
        expect(names()).toEqual(['Ritirata Difensiva']);
    });

    it('EN: nomi e descrizione inglesi invariati', async () => {
        lang.value = 'en';
        await render();
        const list = names();
        expect(list).toContain('Coordinating Maneuvers');
        expect(list).toContain('Defensive Retreat');
        expect(list).not.toContain('Coordinare le Manovre');

        const [coord] = known();
        const item = Array.from(container.querySelectorAll('.browser-item')).find(i => i.textContent?.includes('Coordinating Maneuvers'))!;
        await click(item);
        expect(container.querySelector('.browser-detail h3')?.textContent).toBe('Coordinating Maneuvers');
        expect(container.querySelector('.browser-detail .detail-description')?.innerHTML).toBe(coord.description);
    });
});
