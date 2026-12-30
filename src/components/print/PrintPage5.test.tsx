/**
 * Pagina dei compagni della scheda stampabile, come esce dalla rotta /sheet/:id/print: c'è solo se il personaggio ha un compagno, e porta a
 * schermo i numeri e i testi della carta (PF, CA, tiri salvezza, Percezione, Velocità, Colpi, capacità) nella lingua dell'interfaccia.
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import fs from 'node:fs';
import path from 'node:path';
import { loadContentTranslations } from '../../data/i18n';
import type { Character } from '../../types';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { getPrintRoutePath } from '../../utils/printRoute';
import { LanguageProvider } from '../../hooks/useLanguage';

const stored: { character?: Character } = {};
vi.mock('../../utils/characterStorage', () => ({
    getCharacter: (id: string) => (stored.character && stored.character.id === id ? stored.character : undefined),
    flushCharacterStorage: vi.fn(),
}));

import PrintSheet from './PrintSheet';
import { PrintPage5 } from './PrintPage5';
import { getPrintCompanions, layoutCompanions } from '../../utils/printCompanions';
import { makePrintTranslator } from '../../utils/printSheet';

const FIXTURES = path.resolve(__dirname, '../../../scripts/qa/fixtures');
function load(file: string): Character {
    const raw = JSON.parse(fs.readFileSync(path.join(FIXTURES, file), 'utf8'));
    return prepareStoredCharacter(Array.isArray(raw) ? raw[0] : raw);
}

function render(character: Character, language: 'en' | 'it'): string {
    stored.character = character;
    vi.stubGlobal('localStorage', { getItem: (key: string) => (key === 'pf2e-language' ? language : null), setItem: () => {}, removeItem: () => {} });
    return renderToStaticMarkup(
        <MemoryRouter initialEntries={[getPrintRoutePath(character.id)]}>
            <LanguageProvider>
                <Routes><Route path="/sheet/:id/print" element={<PrintSheet />} /></Routes>
            </LanguageProvider>
        </MemoryRouter>,
    );
}

/** Il testo della pagina dei compagni, senza i tag */
function companionsPage(html: string): string | null {
    const start = html.indexOf('data-page="5"');
    if (start < 0) return null;
    return html.slice(start).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, '\'').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
}

describe('PrintSheet: pagina dei compagni', () => {
    beforeAll(async () => { await loadContentTranslations(); });
    beforeEach(() => { vi.unstubAllGlobals(); });

    it('un personaggio senza compagni non ha la pagina', () => {
        expect(companionsPage(render(load('G-chierico-L5.json'), 'it'))).toBeNull();
    });

    it('DCP6 in italiano: le tre carte con PF, CA, tiri salvezza, Percezione, Velocità, Colpi e capacità', () => {
        const page = companionsPage(render(load('DCP6-druido-squalo-rinoceronte-L8.json'), 'it'))!;
        expect(page).not.toBeNull();
        // rinoceronte «Corno»
        expect(page).toContain('Compagno animale · Rinoceronte · Grande · Agile');
        expect(page).toMatch(/PF\s+\/ 96 · CA 24 · Percezione \+15/);
        expect(page).toContain('Tempra +17 · Riflessi +16 · Volontà +15');
        expect(page).toMatch(/Velocità: 9 m/);
        expect(page).toMatch(/Corno \+15\/\+10\/\+5 2d8\+7 perforante/);
        expect(page).toContain('Carica del Rinoceronte (+2d8)');
        expect(page).toContain('Manovra Avanzata: Carica del Rinoceronte');
        // squalo di classe: il nome del tipo, la Velocità di nuoto, Dilaniare
        expect(page).toMatch(/Velocità: nuoto 12 m/);
        expect(page).toContain('Dilaniare: 2d8 tagliente');
        expect(page).not.toMatch(/\bfeet\b|\bft\b|piercing|slashing/);
    });

    it('DCP6 in inglese: stessi numeri, testi inglesi', () => {
        const page = companionsPage(render(load('DCP6-druido-squalo-rinoceronte-L8.json'), 'en'))!;
        expect(page).toContain('Animal Companion · Rhinoceros · Large · Nimble');
        expect(page).toMatch(/HP\s+\/ 96 · AC 24 · Perception \+15/);
        expect(page).toMatch(/Horn \+15\/\+10\/\+5 2d8\+7 piercing/);
        expect(page).toContain('Rhinoceros Charge (+2d8)');
        expect(page).toMatch(/Speed: swim 40 ft/);
    });

    it('eidolon (DCP9): i PF sono quelli dell\'evocatore, senza casella da riempire, e il danno porta il +1 fuoco', () => {
        const summoner = load('DCP9-evocatore-elementale-fuoco-L5.json');
        const page = companionsPage(render(summoner, 'it'))!;
        expect(page).toContain(`PF ${summoner.hitPoints.max} · CA 21`);
        expect(page).toContain('Condivide un unico gruppo di PF con il Convocatore');
        expect(page).toMatch(/Pugno \+13\/\+8\/\+3 1d8\+4 contundente \+ 1 fuoco/);
    });

    it('danni d\'area e cura come sulla carta: soffio dell\'eidolon drago (DCP16), Soffio di Fuoco del draghetto (DCP17), unicorno (DCP18)', () => {
        const eidolon = companionsPage(render(load('DCP16-evocatore-drago-L17.json'), 'it'))!;
        expect(eidolon).toMatch(/Soffio del Drago \d+d6 \S+ · Tiro salvezza base su Riflessi, CD \d+/);
        const drake = companionsPage(render(load('DCP17-druido-draghetto-classe-L8.json'), 'it'))!;
        expect(drake).toContain('Soffio di Fuoco 4d6 fuoco · Tiro salvezza base su Riflessi, CD 24');
        expect(drake).toContain('cono di 9 m; una volta all\'ora');
        const unicorn = companionsPage(render(load('DCP18-druido-unicorno-rinoceronte-L10.json'), 'it'))!;
        expect(unicorn).toContain('Nobiltà Rinvigorente Guarigione 2d8+10');
    });

    it('pagina piena: le capacità e le carte che non entrano sono contate in «+N altri», non tagliate', () => {
        const [card] = getPrintCompanions(load('DCP6-druido-squalo-rinoceronte-L8.json'), 'it');
        const ability = { name: 'Capacità', cost: '' as const, text: 'Testo.' };
        const huge = { ...card, key: 'huge', abilities: Array.from({ length: 120 }, () => ability) };
        const many = [huge, ...Array.from({ length: 12 }, (_, i) => ({ ...card, key: `c-${i}` }))];
        const data = { name: 'Prova', ...layoutCompanions(many) };
        const html = renderToStaticMarkup(<PrintPage5 data={data} subtitle="" t={makePrintTranslator('it')} />);
        expect(data.hidden).toBeGreaterThan(0);
        expect(html).toContain(`data-more="companions">+${data.hidden} altri`);
        expect(html).toMatch(/data-more="abilities">\+\d+ altri/);
    });

    it('la pagina dei compagni viene dopo le altre: le pagine 1-3 restano come prima', () => {
        const html = render(load('DCP6-druido-squalo-rinoceronte-L8.json'), 'it');
        const order = [...html.matchAll(/data-page="(\d)"/g)].map(m => m[1]);
        expect(order.slice(0, 3)).toEqual(['1', '2', '3']);
        expect(order.at(-1)).toBe('5');
    });
});
