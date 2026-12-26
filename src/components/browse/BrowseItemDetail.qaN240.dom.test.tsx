// @vitest-environment happy-dom
/**
 * QA n240 (FL-6, FL-7, FL-9): il dettaglio di Sfoglia mostra la descrizione come gli altri dettagli (RichDescription):
 * icone dei simboli d'azione al posto di «2» / «R», paragrafi separati, CD dei tiri salvezza, dadi dell'incantesimo al suo rango.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { it as itDict } from '../../i18n/it';
import { en } from '../../i18n/en';
import { loadContentTranslations } from '../../data/i18n';
import { clearDatasetCache, getDataset, type BrowseItem, type ContentCategory } from './browseData';
import { BrowseItemDetailBody } from './BrowseItemDetailModal';

const lang = vi.hoisted(() => ({ value: 'it' as 'it' | 'en' }));
vi.mock('../../hooks/useLanguage', async () => {
    const actual = await vi.importActual<typeof import('../../hooks/useLanguage')>('../../hooks/useLanguage');
    return { ...actual, useLanguage: () => ({ language: lang.value, t: (k: string) => (lang.value === 'it' ? itDict : en)[k] ?? k }) };
});

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const find = (category: ContentCategory, name: string): BrowseItem => {
    const item = getDataset(category).items.find(i => i.name === name);
    if (!item) throw new Error(`${name} non trovato in ${category}`);
    return item;
};
const render = async (item: BrowseItem, category: ContentCategory) => {
    await act(async () => { root.render(<BrowseItemDetailBody item={item} category={category} />); });
    const paragraphs = Array.from(container.querySelectorAll('.rich-description-p, .rich-description-li')).map(p => p.textContent ?? '');
    return { text: container.textContent ?? '', paragraphs, icons: container.querySelectorAll('.action-icon').length };
};

describe('QA n240: dettaglio di Sfoglia', () => {
    beforeAll(async () => {
        await loadContentTranslations();
        clearDatasetCache();
    });
    beforeEach(() => {
        lang.value = 'it';
        container = document.createElement('div');
        document.body.appendChild(container);
        root = createRoot(container);
    });
    afterEach(async () => {
        await act(async () => { root.unmount(); });
        container.remove();
    });

    it('Corno della Ruggine (IT): icone di azione, CD del Tetano e del tiro base, paragrafi separati', async () => {
        const { text, paragraphs, icons } = await render(find('equipment', 'Horn of Rust'), 'equipment');
        // due attivazioni a 2 azioni: icone, nessuna cifra nuda
        expect(icons).toBeGreaterThanOrEqual(2);
        expect(text).not.toMatch(/Attivazione 2 visualizzazione/);
        expect(paragraphs).toContain('Attivazione  visualizzazione, Interagire');
        expect(text).toContain('(tiro salvezza base su Riflessi CD 19)');
        expect(paragraphs.some(p => /^Tiro salvezza su Tempra CD 19$/.test(p.trim()))).toBe(true);
        // il rimando all'effetto era da solo nel suo paragrafo: non compare, e il blocco del Tetano resta a parte
        expect(paragraphs.some(p => p.startsWith('Corno della Ruggine'))).toBe(false);
        expect(paragraphs.some(p => p.startsWith('Tetano '))).toBe(true);
    });

    it('Corno della Ruggine (EN): «Activate» con l\'icona, la CD del tiro', async () => {
        lang.value = 'en';
        const { text, icons } = await render(find('equipment', 'Horn of Rust'), 'equipment');
        expect(icons).toBeGreaterThanOrEqual(2);
        expect(text).not.toMatch(/Activate 2 envision/);
        expect(text).toContain('DC 19');
    });

    it('Poltergeist Pernicioso (IT): dadi al rango base, spazi giusti, condizione concordata', async () => {
        const { text } = await render(find('spells', 'Pernicious Poltergeist'), 'spells');
        expect(text).toContain('infliggendo 4d10 danni da vuoto (tiro salvezza base su Tempra).');
        expect(text).toContain('subiscono 4d8 danni da forza (tiro salvezza base su Riflessi).');
        expect(text).toContain('tiro salvezza su Volontà, diventando Spaventate 2');
        expect(text).not.toMatch(/(?:grado|rango) dell'incantesimo|salvezzasu|\s[,)]/);
    });
});
