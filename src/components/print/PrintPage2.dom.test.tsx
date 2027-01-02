// @vitest-environment happy-dom
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { createEmptyCharacter } from '../../types';
import { buildPrintPage2 } from '../../utils/printPages';
import { layoutPage2 } from '../../utils/printLayoutPages';
import { makePrintTranslator } from '../../utils/printSheet';
import { printPageScaleFor } from '../../utils/printPageScale';
import { PrintPage2 } from './PrintPage2';

// happy-dom has no layout engine. Model the A4 heights separately from the scaled preview rectangles.
it.each([1440, 375])('B2088: a %i px la tabella conserva il corpo e recupera prima gli spazi, poi le righe inventario', async width => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    const style = document.head.appendChild(document.createElement('style'));
    style.textContent = readFileSync('src/styles/print-sheet.css', 'utf8');
    try {
        host.className = 'ps-pages';
        let scale = printPageScaleFor(width);
        host.style.setProperty('--ps-scale', String(scale));
        const data = buildPrintPage2(createEmptyCharacter(), 'it');
        for (const row of data.levels) {
            row.freeFeats.push('Talento extra del GM ' + row.level);
            row.slots.push({ type: 'class', name: 'Talento di classe', custom: true },
                { type: 'archetype', name: 'Talento di archetipo', custom: false });
        }
        data.inventory.groups = [{ id: 'worn', items: Array.from({ length: 34 }, (_, i) =>
            ({ key: String(i), name: 'Oggetto ' + i, quantity: 1, bulkLabel: '1', invested: false })) }];
        const render = async () => {
            const layout = layoutPage2(data.levels, data.inventory);
            await act(async () => root.render(<PrintPage2 data={data} layout={layout} subtitle="" t={makePrintTranslator('it')} />));
        };
        let compactHeight = 705;
        vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockImplementation(function (this: HTMLElement) {
            const lines = host.querySelectorAll('.ps-inv-col:first-child .ps-inv-line').length;
            if (this.matches('.ps-level-space')) return 750 + (17 - lines) * 13;
            if (this.matches('.ps-levels-dense')) return 870;
            if (this.matches('.ps-levels')) return this.matches('.ps-levels-compact') ? compactHeight : 840;
            if (this.matches('.ps-inv-cols')) return lines * 13;
            return 0;
        });
        vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
            return new DOMRect(0, 0, 720 * scale, this.offsetHeight * scale * Number(this.style.getPropertyValue('zoom') || 1));
        });
        await render();
        const table = host.querySelector<HTMLElement>('.ps-levels')!;
        const head = [...style.sheet!.cssRules].find(r => (r as CSSStyleRule).selectorText === '.ps-level-head') as CSSStyleRule;
        expect(head.style.fontSize).toBe('5.5pt');
        const fontPt = () => parseFloat(head.style.fontSize) * Number(table.style.getPropertyValue('zoom') || 1);
        expect.soft(fontPt()).toBeGreaterThanOrEqual(5);
        expect.soft(table.offsetHeight).toBeLessThanOrEqual(750);
        expect(host.querySelectorAll('.ps-inv-item')).toHaveLength(32);
        compactHeight = 780;
        await render();
        expect.soft(table.offsetHeight).toBeLessThanOrEqual(table.parentElement!.offsetHeight);
        const printed = host.querySelectorAll('.ps-inv-item').length;
        expect.soft(printed).toBeLessThan(32);
        expect(host.querySelector('[data-more="inventory"]')?.textContent).toBe('+' + (34 - printed) + ' altri');
        expect(table.textContent?.match(/Talento extra del GM /g)).toHaveLength(20);
        expect(host.querySelectorAll('.ps-page')).toHaveLength(1);
        const before = table.style.getPropertyValue('zoom');
        for (const viewport of [812, 375, 1440]) {
            window.dispatchEvent(new Event('resize'));
            scale = printPageScaleFor(viewport);
            host.style.setProperty('--ps-scale', String(scale));
            expect(table.getBoundingClientRect().height).toBeLessThanOrEqual(table.parentElement!.getBoundingClientRect().height);
            window.dispatchEvent(new Event('beforeprint'));
            expect.soft(table.style.getPropertyValue('zoom')).toBe(before);
            expect.soft(fontPt()).toBeGreaterThanOrEqual(5);
        }
        compactHeight = 1000;
        await render();
        expect(table.offsetHeight).toBeLessThanOrEqual(table.parentElement!.offsetHeight);
        expect(table.textContent?.match(/Talento extra del GM /g)).toHaveLength(20);
        expect(fontPt()).toBeGreaterThanOrEqual(5);
        compactHeight = 705;
        await render();
        expect(host.querySelectorAll('.ps-inv-item')).toHaveLength(32);
    } finally {
        act(() => root.unmount());
        host.remove();
        style.remove();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    }
});

it('B2089: nomi a capo, il cambio di scala agisce sul foglio già impaginato anche senza un altro resize', async () => {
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
        host.className = 'ps-pages';
        const table = host.querySelector<HTMLElement>('.ps-levels')!;
        const page = host.querySelector<HTMLElement>('.ps-page-2')!;
        expect(getComputedStyle(host).display).toBe('grid');
        for (const width of [375, 812, 375, 700, 375, 1000, 500]) {
            window.dispatchEvent(new Event('resize'));
            const scale = printPageScaleFor(width);
            host.style.setProperty('--ps-scale', String(scale));
            expect(getComputedStyle(page).transform).toBe(`scale(${scale})`);
            expect(table.style.getPropertyValue('zoom')).toBe('');
            expect(table.classList.contains('ps-levels-compact')).toBe(false);
        }
    } finally {
        act(() => root.unmount());
        host.remove();
        style.remove();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    }
});
