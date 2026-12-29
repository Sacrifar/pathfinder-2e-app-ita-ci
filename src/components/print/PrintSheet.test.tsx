import { describe, it, expect, beforeAll, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import fs from 'node:fs';
import path from 'node:path';
import { loadContentTranslations } from '../../data/i18n';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { getEffectByName, type EffectDef } from '../../data/effectLibrary';
import { createActiveEffect, defaultEffectChoices, defaultEffectRank } from '../../utils/effectInstances';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { getWeapons } from '../../data/pf2e-loader';
import { getPrintRoutePath } from '../../utils/printRoute';
import { LanguageProvider } from '../../hooks/useLanguage';

const stored: { character?: Character } = {};
vi.mock('../../utils/characterStorage', () => ({
    getCharacter: (id: string) => (stored.character && stored.character.id === id ? stored.character : undefined),
    flushCharacterStorage: vi.fn(),
}));

import PrintSheet from './PrintSheet';
import { useCharacterMenuActions } from '../../hooks/useCharacterMenuActions';
import { flushCharacterStorage } from '../../utils/characterStorage';

const FIXTURES = path.resolve(__dirname, '../../../scripts/qa/fixtures');

function render(id: string, language: 'en' | 'it'): string {
    vi.stubGlobal('localStorage', { getItem: (key: string) => (key === 'pf2e-language' ? language : null), setItem: () => {}, removeItem: () => {} });
    return renderToStaticMarkup(
        <MemoryRouter initialEntries={[getPrintRoutePath(id)]}>
            <LanguageProvider>
                <Routes><Route path="/sheet/:id/print" element={<PrintSheet />} /></Routes>
            </LanguageProvider>
        </MemoryRouter>,
    );
}

describe('rotta e componente PrintSheet (stampa, pagina 1)', () => {
    beforeAll(async () => {
        await loadContentTranslations();
        const raw = JSON.parse(fs.readFileSync(path.join(FIXTURES, 'G-chierico-L5.json'), 'utf8'));
        stored.character = prepareStoredCharacter(Array.isArray(raw) ? raw[0] : raw);
    });
    beforeEach(() => { vi.unstubAllGlobals(); });

    it('caselle di Morente e Ferito con Tenace attivo o sopra livello', () => {
        const original = stored.character!;
        try {
            for (const featId of ['diehard', 'I0BhPWqYf1bbzEYg']) {
                for (const level of [3, 6]) {
                    stored.character = prepareStoredCharacter({ ...original, feats: [...original.feats,
                        { featId, level, source: 'general', slotType: 'general' }] });
                    const track = render(original.id, 'it').split('class="ps-track"')[1].split('</div>')[0];
                    expect(track.split('ps-track-gap').map(part => part.match(/ps-box-lg/g)?.length)).toEqual(level === 3 ? [5, 4] : [4, 3]);
                }
            }
        } finally { stored.character = original; }
    });

    it('la rotta /sheet/:id/print esiste, e\' lazy e sta fuori da ResponsiveLayout', () => {
        const app = fs.readFileSync(path.resolve(__dirname, '../../App.tsx'), 'utf8');
        expect(app).toMatch(/const PrintSheet = lazy\(\(\) => import\('\.\/components\/print\/PrintSheet'\)\)/);
        const routeAt = app.indexOf('path="/sheet/:id/print"');
        expect(routeAt).toBeGreaterThan(-1);
        // la rotta sta prima della rotta con il layout (`/*`)
        expect(routeAt).toBeLessThan(app.indexOf('path="/*"'));
        expect(getPrintRoutePath('abc')).toBe('/sheet/abc/print');
        expect(getPrintRoutePath('abc', { autoPrint: true })).toBe('/sheet/abc/print?print=1');
    });

    it('il Menu della scheda apre la rotta di stampa in una scheda nuova (con la stampa automatica) dopo aver salvato', () => {
        const open = vi.fn(() => ({}));
        vi.stubGlobal('window', { open, print: vi.fn() });
        vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {}, removeItem: () => {} });
        let actions: ReturnType<typeof useCharacterMenuActions> | undefined;
        function Probe() {
            actions = useCharacterMenuActions(stored.character!);
            return null;
        }
        renderToStaticMarkup(<MemoryRouter><LanguageProvider><Probe /></LanguageProvider></MemoryRouter>);
        actions!.handlePrintPDF();
        expect(flushCharacterStorage).toHaveBeenCalled();
        expect(open).toHaveBeenCalledWith(`/sheet/${stored.character!.id}/print?print=1`, '_blank');
        // e il modulo del percorso non porta con se' i dati di stampa (resta nel chunk lazy della rotta)
        expect(getPrintRoutePath(stored.character!.id, { autoPrint: true })).toBe(`/sheet/${stored.character!.id}/print?print=1`);
    });

    it('chi non ha incantesimi stampa tre pagine fisse e nessuna pagina 4; chi li ha (chierico) ne stampa quattro', () => {
        const cleric = stored.character;
        try {
            stored.character = prepareStoredCharacter({ ...createEmptyCharacter(), id: 'vuoto', name: 'Vuoto' });
            const empty = render('vuoto', 'it');
            expect(empty.match(/<section /g)).toHaveLength(3);
            expect(empty).not.toContain('data-page="4"');
        } finally {
            stored.character = cleric;
        }
        const html = render(cleric!.id, 'it');
        expect(html.match(/<section /g)).toHaveLength(4);
        expect(html).toContain('class="ps-page ps-page-4" data-page="4"');
        // pagina 4: voce di classe (divino, preparato), attacco e CD del blocco di stampa, rango e slot
        expect(html).toContain('Divino · Preparato');
        expect(html).toMatch(/Sag · Attacco \+\d+ · CD \d+ · Addestrato/);
        expect(html).toContain('Grado 1');
    });

    it('la riga «Rigenerazione» della pagina 1 compare solo se il PG ha rigenerazione', () => {
        // il Chierico non ne ha: nessuna riga (e nessuna riga vuota in più)
        const plain = render(stored.character!.id, 'en');
        expect(plain).toContain('Fast healing:');
        expect(plain).not.toContain('Regeneration');
        // con l'effetto Rigenerazione (Regenerate): la riga c'e', col valore e cio' che la disattiva
        const cleric = stored.character;
        try {
            const def = getEffectByName('Regenerate') as EffectDef;
            const effect = createActiveEffect(def, `inst-${def.id}`, { rank: defaultEffectRank(def), choices: defaultEffectChoices(def) });
            stored.character = prepareStoredCharacter({ ...cleric!, id: 'rigenera', level: 10, activeEffects: [effect] });
            const regen = render('rigenera', 'en');
            expect(regen).toContain('Regeneration:');
            expect(regen).toContain('15 (deactivated by acid, fire)');
            expect(render('rigenera', 'it')).toContain('Rigenerazione:');
        } finally {
            stored.character = cleric;
        }
    });

    it('rende le tre pagine fisse (statistiche, livelli e inventario, biografia e azioni) anche col personaggio vuoto', () => {
        const html = render(stored.character!.id, 'it');
        for (const n of [1, 2, 3]) expect(html).toContain(`class="ps-page ps-page-${n}" data-page="${n}"`);
        // pagina 2: 20 righe di livello, etichette in italiano, slot non scelti come righe vuote, inventario e ricchezza
        expect(html.match(/class="ps-level-row"/g)).toHaveLength(20);
        for (const label of ['Inventario', 'Ricchezza', 'Volume', 'Talento di stirpe', 'ps-slot-empty']) expect(html, label).toContain(label);
        // pagina 3: riquadri della biografia (vuoti) e azioni
        for (const label of ['Schizzo del personaggio', 'Note di campagna', 'Alleati', 'Nemici', 'Organizzazioni', 'Azioni e attività', 'Etnia']) expect(html, label).toContain(label);
    });

    it('con il Chierico L5 rende il nome e quattro <section> (pagina 1 per prima, incantesimi per ultima)', () => {
        const html = render(stored.character!.id, 'en');
        expect(html).toContain('Chierico Protezione QA');
        expect(html.match(/<section /g)).toHaveLength(4);
        expect(html).toContain('class="ps-page ps-page-1"');
        // valori della scheda: CA 17, salvezze, percezione e Strike
        expect(html).toContain('class="ps-ac-total"');
        expect(html).toMatch(/aria-label="Armor Class">17</);
        expect(html).toMatch(/ps-save-name">Fortitude<\/span><span class="ps-save-total">\+9</);
        expect(html).toMatch(/ps-save-name">Reflex<\/span><span class="ps-save-total">\+7</);
        expect(html).toMatch(/ps-save-name">Will<\/span><span class="ps-save-total">\+10</);
        expect(html).toMatch(/ps-save-name">Perception<\/span><span class="ps-save-total">\+10</);
        expect(html).toContain('ps-strike-name">Fist<');
        expect(html).toContain('ps-strike-attack">+7/+3/-1<');
        expect(html).toContain('1d4 bludgeoning');
    });

    it('il persistente di una runa compare sotto il Colpo', () => {
        const cleric = stored.character;
        try {
            const sword = getWeapons().find(w => w.name === 'Longsword')!;
            stored.character = prepareStoredCharacter({
                ...cleric!, id: 'ferente',
                equipment: [{ id: sword.id, instanceId: 'spada', name: 'Longsword', quantity: 1, wielded: { hands: 1 }, runes: { potencyRune: 1, propertyRunes: ['wounding'] } }],
            } as unknown as Character);
            expect(render('ferente', 'it')).toMatch(/class="ps-strike-traits">[^<]*Danno persistente: 1d6 sanguinamento - Ferimento/);
        } finally {
            stored.character = cleric;
        }
    });

    it('in italiano le etichette fisse e i nomi delle abilita sono tradotti', () => {
        const html = render(stored.character!.id, 'it');
        for (const label of ['Classe armatura', 'Tiri salvezza', 'Tempra', 'Riflessi', 'Volontà', 'Percezione', 'Abilità', 'Colpi', 'Mischia', 'Pugno', 'Acrobazia', 'Atletica']) {
            expect(html, label).toContain(label);
        }
        expect(html).not.toContain('Acrobatics');
        expect(html).toContain('1d4 contundente');
    });

    it('un id sconosciuto mostra il messaggio e nessuna pagina', () => {
        const html = render('non-esiste', 'en');
        expect(html).toContain('Character not found.');
        expect(html).not.toContain('<section');
    });
});
