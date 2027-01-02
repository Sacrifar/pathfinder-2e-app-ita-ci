// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import { buildPrintPage2 } from '../../utils/printPages';
import { layoutPage2 } from '../../utils/printLayoutPages';
import { makePrintTranslator } from '../../utils/printSheet';
import { PrintPage2 } from './PrintPage2';

it('pagina 2: nomi a capo e scala della sola tabella ricalcolata alla stampa', async () => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const host = document.body.appendChild(document.createElement('div'));
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = readFileSync('src/styles/print-sheet.css', 'utf8');
    const root = createRoot(host);
    try {
        const data = buildPrintPage2(createEmptyCharacter(), 'it');
        data.levels[0].slots.push({ type: 'class', name: 'Nome', nameWithChoices: 'Nome (' + 'scelta lunga '.repeat(8) + ')', custom: false });
        data.levels[0].features.push('Privilegio con scelta');
        const layout = layoutPage2(data.levels, data.inventory);
        await act(async () => root.render(<PrintPage2 data={data} layout={layout} subtitle="" t={makePrintTranslator('it')} />));
        for (const selector of ['.ps-slot-name:not(.ps-slot-empty)', '.ps-features']) {
            const text = host.querySelector(selector)!;
            expect(getComputedStyle(text.closest('.ps-cell-line')!).whiteSpace).not.toBe('nowrap');
            expect(getComputedStyle(text).textOverflow).not.toBe('ellipsis');
        }
        // happy-dom has no layout engine. Supply the two heights the fitting code reads.
        const table = host.querySelector<HTMLElement>('.ps-levels')!;
        const available = vi.spyOn(table.parentElement!, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 720, 750));
        vi.spyOn(table, 'getBoundingClientRect').mockImplementation(() =>
            new DOMRect(0, 0, 720, 800 * Number(table.style.getPropertyValue('zoom') || 1)));
        window.dispatchEvent(new Event('beforeprint'));
        expect(table.getBoundingClientRect().height).toBeLessThanOrEqual(750);
        expect(table.getBoundingClientRect().height).toBeGreaterThan(740);
        available.mockReturnValue(new DOMRect(0, 0, 720, 820));
        window.dispatchEvent(new Event('afterprint'));
        expect(table.getBoundingClientRect().height).toBe(800);
    } finally {
        act(() => root.unmount());
        host.remove();
        style.remove();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    }
});
