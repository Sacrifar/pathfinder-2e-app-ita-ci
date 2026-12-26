import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { makePrintTranslator } from '../../utils/printSheet';
import type { PrintPage4 as Page4Data, SpellPageLine } from '../../utils/printSpellPage';
import { PrintPage4 } from './PrintPage4';

const t = makePrintTranslator('it');

describe('pagina 4 della stampa: presentazione', () => {
    const col0: SpellPageLine[] = [
        { kind: 'entry', entryKind: 'class', tradition: 'divine', spellcastingType: 'prepared', keyAbility: 'wis', proficiency: 'trained', attack: 10, dc: 20 },
        { kind: 'heading', id: 'cantrips', count: '2/5' },
        { kind: 'spell', name: 'Luce', castCost: '2' },
        { kind: 'blank' },
        { kind: 'rank', rank: 1, boxes: { max: 3, spent: 1 }, known: '2/3' },
        { kind: 'spell', name: 'Benedizione', castCost: '1', slotBox: { spent: true } },
        { kind: 'spell', name: '', empty: true, slotBox: { spent: false } },
        { kind: 'spell', name: 'Paura', castText: 'Reazione', heightenedFrom: 1, signature: true },
        { kind: 'restricted', source: 'divine-font', rank: 3, max: 2, spent: 1, allowed: ['Guarire', 'Ferire'] }, // etichette gia' risolte da printSpellPage
    ];
    const col1: SpellPageLine[] = [
        { kind: 'heading', id: 'focus', points: { max: 2, spent: 1 } },
        { kind: 'stats', tradition: 'occult', keyAbility: 'cha', proficiency: 'expert', attack: 12, dc: 22 },
        { kind: 'spell', name: 'Luce innata', rank: 3, usage: { mode: 'unlimited' } },
        { kind: 'spell', name: 'Oscurità', rank: 2, usage: { mode: 'counted', left: 1, max: 3 }, note: 'Anello' },
        { kind: 'spell', name: 'Sempre', usage: { mode: 'constant' } },
    ];
    const data: Page4Data = { name: 'Prova', columns: { columns: [col0, col1], hidden: 0 }, additionalPages: [], blanksDropped: false };
    const html = renderToStaticMarkup(<PrintPage4 data={data} subtitle="Livello 5" t={t} />);

    it('voce di classe con tradizione, tipo, numeri e competenza; intestazioni e grado in italiano', () => {
        expect(html).toContain('class="ps-page ps-page-4" data-page="4"');
        expect(html).toContain('Divino · Preparato');
        expect(html).toContain('Sag · Attacco +10 · CD 20 · Addestrato');
        for (const label of ['Trucchetti', 'Grado 1', 'Incantesimi di focalizzazione', 'Punti Focalizzazione', 'Sorgente divina · Grado 3', 'Guarire / Ferire']) expect(html, label).toContain(label);
    });

    it('caselle: spese piene (slot esaurito, usi spesi), disponibili vuote; slot senza incantesimo e riga vuota da scrivere', () => {
        // rango 1: 3 caselle di cui 1 piena; slot Benedizione esaurito = piena; focus 1 su 2; Oscurità 2 usi spesi su 3
        expect(html.match(/ps-box ps-box-on/g)?.length).toBe(1 + 1 + 1 + 1 + 2);
        expect(html).toContain('ps-sp-line ps-sp-spell ps-sp-empty');
        expect(html).toContain('class="ps-sp-blank"');
    });

    it('azioni come simboli, libera/reazione a parole, grado accanto al nome, potenziato e firma segnati, usi senza tagli', () => {
        expect(html).toContain('◆◆</span>'); // Luce: 2 azioni
        expect(html).toContain('◆</span>');
        expect(html).toContain('Reazione');
        expect(html).toContain('↑G1');
        expect(html).toContain('★ Paura');
        expect(html).toContain('ps-sp-rank">G3<');
        expect(html).toContain('∞');
        expect(html).toContain('Costante');
        expect(html).toContain('Anello');
        expect(html).toContain('Occulto · Car'); // più fonti: la tradizione accanto ai numeri
        expect(html).not.toContain('ps-more');
    });

    it('FL-8: riga del nome lungo di un oggetto senza numeri propri: solo il nome, niente «CD undefined»', () => {
        const only: Page4Data = {
            name: 'Prova', blanksDropped: false, additionalPages: [],
            columns: { columns: [[{ kind: 'item-name', item: 'Bacchetta Magica (Incantesimo di 1° Grado)' }, { kind: 'spell', name: 'Luce' }], []], hidden: 0 },
        };
        const out = renderToStaticMarkup(<PrintPage4 data={only} subtitle="Livello 5" t={t} />);
        expect(out).toContain('<div class="ps-sp-stats">Bacchetta Magica (Incantesimo di 1° Grado)</div>');
        expect(out).not.toContain('undefined');
        expect(out).not.toContain('CD ');
    });
});
