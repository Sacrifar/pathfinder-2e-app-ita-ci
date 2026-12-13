import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { makePrintTranslator } from '../../utils/printSheet';
import type { PrintPage2 as Page2Data, PrintPage3 as Page3Data } from '../../utils/printPages';
import type { PrintPage2Layout } from '../../utils/printLayoutPages';
import { layoutActions } from '../../utils/printLayoutPages';
import { PrintPage2 } from './PrintPage2';
import { PrintPage3 } from './PrintPage3';

const t = makePrintTranslator('it');

describe('pagine 2 e 3 della stampa: presentazione', () => {
    it('un talento tenuto ma non valido e\' barrato con «(non valido)»; uno slot vuoto e\' una riga da scrivere; «+N altri» in cella', () => {
        const data = { name: 'Prova', levels: [], inventory: { groups: [], bulk: { current: 1.5, encumberedAfter: 5, max: 10, label: '1; 5 L' }, invested: { count: 2, max: 10 }, wealth: { cp: 1, sp: 2, gp: 3, pp: 4, totalGp: 0 } } } as unknown as Page2Data;
        const layout: PrintPage2Layout = {
            levels: {
                usedMm: 10,
                rows: [{
                    level: 1, heightMm: 8,
                    left: [
                        { kind: 'slot', slot: { type: 'ancestry', custom: false, name: 'Talento Altrui', invalid: 'ancestry' }, items: 1 },
                        { kind: 'slot', slot: { type: 'general', custom: false, name: '' }, items: 1 },
                        { kind: 'slot', slot: { type: 'class', custom: false, name: 'Talento Futuro', planned: true }, items: 1 },
                    ],
                    right: [{ kind: 'features', names: ['Uno', 'Due'], items: 2 }, { kind: 'more', hidden: 3, items: 0 }],
                }],
            },
            inventory: { columns: [[{ kind: 'group', id: 'worn' }, { kind: 'item', row: { key: 'k', name: 'Zaino', quantity: 2, bulkLabel: 'L', invested: true, container: 'Sacca' } }], [{ kind: 'more', hidden: 4 }]], hidden: 4 },
            usedMm: 0,
        };
        const html = renderToStaticMarkup(<PrintPage2 data={data} layout={layout} subtitle="Livello 1" t={t} />);
        expect(html).toMatch(/ps-slot-name ps-slot-struck">Talento Altrui<\/span><span class="ps-slot-invalid">\(non valido\)/);
        expect(html).toContain('ps-slot-name ps-slot-empty');
        // talento pianificato (sopra il livello del PG): corsivo, e' una classe a parte dal «non valido»
        expect(html).toContain('ps-slot-name ps-slot-planned">Talento Futuro');
        expect(html).not.toMatch(/ps-slot-struck ps-slot-planned|ps-slot-planned[^>]*ps-slot-struck/);
        expect(html).toContain('Uno, Due');
        expect(html).toContain('+3 altri');
        expect(html).toContain('Zaino ×2');
        expect(html).toContain('(Sacca)');
        expect(html).toContain('+4 altri');
        expect(html).toContain('4 MP · 3 MO · 2 MA · 1 MR');
        expect(html).toContain('sovraccarico oltre 5 · max 10');
    });

    it('talenti gratuiti salvati sopra il livello del PG: solo i loro nomi in corsivo nella riga «a, b, c»', () => {
        const data = { name: 'Prova', levels: [], inventory: { groups: [], bulk: { current: 0, encumberedAfter: 5, max: 10, label: '0' }, invested: { count: 0, max: 10 }, wealth: { cp: 0, sp: 0, gp: 0, pp: 0, totalGp: 0 } } } as unknown as Page2Data;
        const layout: PrintPage2Layout = {
            levels: { usedMm: 10, rows: [{ level: 7, heightMm: 8, left: [], right: [{ kind: 'features', names: ['Uno', 'Futuro', 'Tre'], planned: ['Futuro'], items: 3 }] }] },
            inventory: { columns: [[], []], hidden: 0 }, usedMm: 0,
        };
        const html = renderToStaticMarkup(<PrintPage2 data={data} layout={layout} subtitle="" t={t} />);
        expect(html).toContain('<span>Uno</span><span>, <span class="ps-slot-planned">Futuro</span></span><span>, Tre</span>');
    });

    it('azioni: simbolo (◆ per 1-3 azioni, parola per libera/reazione), tratti, innesco e testo; senza azioni il riquadro e\' vuoto', () => {
        const mk = (id: string, cost: '1' | '2' | 'free' | 'reaction', extra = {}) => ({ id, name: id, cost, costLabel: { '1': '1', '2': '2', free: 'Gratuita', reaction: 'Reazione' }[cost], traits: ['attack'], descriptionPlain: 'Testo dell\'azione.', ...extra });
        const actions = layoutActions([mk('Colpo', '1'), mk('Doppio', '2'), mk('Gratis', 'free'), mk('Parata', 'reaction', { trigger: 'Un nemico ti colpisce' })]);
        const data = { name: 'Prova', biography: {}, deity: null, notes: '', actions: [] } as unknown as Page3Data;
        data.biography = { ethnicity: '', nationality: '', birthplace: '', age: '', genderPronouns: '', height: '', weight: '', appearance: '', attitude: '', beliefs: '', likes: '', dislikes: '', catchphrases: '', allies: '', enemies: '', organizations: '' };
        const html = renderToStaticMarkup(<PrintPage3 data={data} actions={actions} subtitle="" language="it" t={t} />);
        expect(html).toContain('data-cost="1">◆<');
        expect(html).toContain('data-cost="2">◆◆<');
        expect(html).toContain('data-cost="free">Gratuita<');
        expect(html).toContain('data-cost="reaction">Reazione<');
        expect(html).toContain('Innesco:</strong> Un nemico ti colpisce');
        // i tratti escono nella lingua della scheda («Attacco»), non come slug
        expect(html).toContain('ps-act-traits">Attacco<');
        expect(html).not.toContain('>attack<');
        const empty = renderToStaticMarkup(<PrintPage3 data={data} actions={layoutActions([])} subtitle="" language="it" t={t} />);
        expect(empty).not.toContain('class="ps-act"');
        expect(empty).not.toContain('data-more="actions"');
    });
});
