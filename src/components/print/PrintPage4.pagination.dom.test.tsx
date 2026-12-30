// @vitest-environment happy-dom
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getSpells } from '../../data';
import { SPELLCASTER_CLASSES } from '../../data/spellSlotProgression';
import { LanguageProvider } from '../../hooks/useLanguage';
import type { Character } from '../../types';
import { buildQaFixture, qaSpellId } from '../../utils/__fixtures__/qaFixtureBuilder';
import { prepareStoredCharacter } from '../../utils/prepareStoredCharacter';
import { getCantripsKnownLimit, getSpellsKnownLimits } from '../../utils/spellListData';
import { getSpellPrintData } from '../../utils/printSpells';
import { buildPrintPage4, buildSpellPageLines, layoutSpellPage, SPELL_COL_MM, spellLineMm, type SpellPageLine } from '../../utils/printSpellPage';
import { makePrintTranslator } from '../../utils/printSheet';
import { PrintPage4 } from './PrintPage4';
import PrintSheet from './PrintSheet';

const dir = join(process.cwd(), 'scripts/qa/fixtures');
const read = (file: string): Character[] => [JSON.parse(readFileSync(join(dir, file), 'utf8'))].flat();
const stored = vi.hoisted(() => ({ getCharacter: vi.fn() }));
vi.mock('../../utils/characterStorage', () => stored);
let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    localStorage.clear();
    localStorage.setItem('pf2e-language', 'it');
    host = document.createElement('div');
    document.body.appendChild(host);
    root = createRoot(host);
});
afterEach(() => {
    act(() => root.unmount());
    host.remove();
    stored.getCharacter.mockReset();
    localStorage.clear();
    vi.unstubAllGlobals();
});

function full(cls: string, ultimate = false) {
    const c = buildQaFixture({
        cls, level: 20, file: 'stampa', name: cls, no: 901,
        ...(ultimate && { specialization: 'muse_polymath', feats: [{ feat: 'Ultimate Polymath', level: 20 }] }),
    });
    const sc = c.spellcasting!;
    const limits = getSpellsKnownLimits(c, getSpells());
    const spells = getSpells().filter(s => !s.isRitual && s.traditions.includes(sc.tradition));
    const pick = (rank: number, n: number) => spells.filter(s => s.rank === rank).slice(0, n).map(s => s.id);
    const knownSpells = pick(0, getCantripsKnownLimit(c));
    const preparedSlots: typeof sc.preparedSlots = {};
    for (const [key, slot] of Object.entries(sc.spellSlots)) {
        const rank = Number(key);
        const ids = pick(rank, limits[rank] || slot.max);
        knownSpells.push(...ids);
        if (sc.spellcastingType === 'prepared') preparedSlots[rank] = ids.map(spellId => ({ spellId }));
    }
    return { ...c, spellcasting: { ...sc, knownSpells, preparedSlots } };
}

function checkPages(pages: SpellPageLine[][], expected: SpellPageLine[], file: string) {
    const titles = new Set(['entry', 'restricted', 'heading', 'rank']);
    const shown: SpellPageLine[] = [];
    let last: SpellPageLine | undefined;
    for (const [index, lines] of pages.entries()) {
        const next = expected[shown.length];
        let start = 0;
        if (index && next && !titles.has(next.kind) && (last?.kind === 'heading' || last?.kind === 'rank')) {
            const title = last.kind === 'heading' ? { kind: 'heading', id: last.id } : { kind: 'rank', rank: last.rank };
            expect(lines[0], file).toEqual(title);
            expect(lines[1], file).toBeDefined();
            expect(titles.has(lines[1].kind), file).toBe(false);
            start = 1;
        }
        for (const line of lines.slice(start)) {
            if (titles.has(line.kind)) last = line;
            shown.push(line);
        }
    }
    expect(shown, file).toEqual(expected);
}

it('la ripresa del titolo non nasconde un incantesimo doppio né un secondo titolo', () => {
    const title: SpellPageLine = { kind: 'heading', id: 'rituals' };
    const a: SpellPageLine = { kind: 'spell', name: 'A' };
    const b: SpellPageLine = { kind: 'spell', name: 'B' };
    const verify = (second: SpellPageLine[]) => checkPages([[title, a], second], [title, a, b], 'rituali');
    verify([title, b]);
    expect(() => verify([title, a, b])).toThrow();
    expect(() => verify([title, title, b])).toThrow();
    expect(() => verify([{ ...title, count: '1' }, b])).toThrow();
});

function check(c: Character, file: string) {
    const page = buildPrintPage4(c, 'it');
    const data = getSpellPrintData(c);
    const lines = buildSpellPageLines(data, 'it', c.level);
    if (!page) {
        expect(lines, file).toEqual([]);
        return;
    }
    const pages = [page.columns, ...page.additionalPages];
    if (data.entries.some(e => e.allSignature)) {
        const expanded = { ...data, entries: data.entries.map(e => ({ ...e, allSignature: false })) };
        const original = layoutSpellPage(buildSpellPageLines(expanded, 'it', c.level));
        if (!original.additionalPages.length) expect(pages, file).toEqual([original.columns]);
    }
    const columns = pages.flatMap(p => p.columns);
    const required = (l: typeof lines[number]) => !page.blanksDropped || l.kind !== 'blank';
    checkPages(pages.map(p => p.columns.flat().filter(required)), lines.filter(required), file);
    for (const col of columns) {
        expect(col.reduce((sum, l) => sum + spellLineMm(l), 0), file).toBeLessThanOrEqual(SPELL_COL_MM);
    }
    act(() => root.render(<PrintPage4 data={page} subtitle={file} t={makePrintTranslator('it')} />));
    expect(host.querySelectorAll('.ps-page-4'), file).toHaveLength(pages.length);
    expect(host.querySelectorAll('.ps-sp-col > div'), file).toHaveLength(columns.flat().length);
    expect([...host.querySelectorAll('.ps-sp-name')].map(e => e.textContent), file).toEqual(
        lines.flatMap(l => l.kind === 'spell' ? [l.miraculous ? makePrintTranslator('it')('spell.miraculousSlot')
            : (l.signature ? '★ ' : '') + l.name + (l.altName ? (l.combined ? ' + ' : ' / ') + l.altName : '')] : []),
    );
    expect(host.querySelector('.ps-more'), file).toBeNull();
    return page;
}

it('tutte le fixture QA e ogni classe incantatrice piena al 20° conservano le righe in ordine', () => {
    for (const f of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
        for (const c of read(f)) check(prepareStoredCharacter(c), f);
    }
    const rituals = getSpells().filter(s => s.isRitual).map(s => s.id);
    for (const { className } of SPELLCASTER_CLASSES) {
        const c = full(className);
        const page = check(c, className)!;
        expect(page.columns.columns.flat().some(l => l.kind === 'rank'), className).toBe(true);
        const long = check({ ...c, spellcasting: { ...c.spellcasting, rituals } }, className)!;
        expect(long.additionalPages.length, className).toBeGreaterThan(0);
    }
}, 120_000);

it('Supremo Eclettismo compatto conta anche Paura imparata al 3° ma stampata al 1°', () => {
    const c = full('Bard', true);
    const fear = qaSpellId('Fear');
    const rank3 = [qaSpellId('Slow'), qaSpellId('Haste')];
    c.spellcasting.knownSpells = [fear, ...rank3];
    c.spellcasting.heightenedSpells = [{ spellId: fear, heightenedLevel: 3 }];
    c.spellcasting.rituals = getSpells().filter(s => s.isRitual).map(s => s.id);
    const data = getSpellPrintData(c);
    expect(data.entries[0].ranks.find(r => r.rank === 3)).toMatchObject({ knownCount: 3, knownLimit: 3 });
    const lines = buildSpellPageLines(data, 'en', c.level);
    expect(lines).toContainEqual({ kind: 'all-signature' });
    expect(lines.filter(l => l.kind === 'spell' && l.name === 'Fear')).toHaveLength(1);
    const at = lines.findIndex(l => l.kind === 'rank' && l.rank === 3);
    expect(lines[at]).toMatchObject({ known: '3/3' });
    expect(lines.slice(at + 1, at + 4).map(l => l.kind)).toEqual(['spell', 'spell', 'rank']);
});

it('Supremo Eclettismo al 20° stampa ogni incantesimo una volta, con nota, slot di 10°, focus e innati', () => {
    const c = full('Bard', true);
    const sc = c.spellcasting;
    sc.innateSpells = [{ spellId: qaSpellId('Tangle Vine'), sourceType: 'feat', source: 'Test', uses: 1, maxUses: 1 }];
    const data = getSpellPrintData(c);
    const page = check(c, 'Bardo')!;
    expect(host.textContent?.match(/Tutto il repertorio è distintivo/g)).toHaveLength(1);
    expect(host.querySelectorAll('[data-rank="10"] .ps-box')).toHaveLength(sc.spellSlots[10].max);
    expect(host.querySelector('[data-heading="focus"] .ps-box')).toBeTruthy();
    for (const heading of ['focus', 'innate']) {
        expect(host.querySelector(`[data-heading="${heading}"] + .ps-sp-stats`)?.textContent).toMatch(/Attacco \+\d+ · CD \d+/);
    }
    for (const name of ['Contro Esibizione', 'Inno di Coraggio', 'Liana Intralciante']) expect(host.textContent).toContain(name);
    const ids = new Set(data.entries[0].ranks.flatMap(r => r.spells.map(s => s.spell.id)));
    expect(host.querySelectorAll('.ps-sp-spell')).toHaveLength(ids.size + data.entries[0].cantrips.spells.length
        + data.focus.groups.flatMap(g => g.spells).length + 1);
    expect(page.additionalPages).toEqual([]);
});

it('la rotta monta tutte le facciate con la stessa testata prima dei compagni', async () => {
    const [c] = read('DCP6-druido-squalo-rinoceronte-L8.json');
    const rituals = getSpells().filter(s => s.isRitual).map(s => s.id);
    stored.getCharacter.mockReturnValue({ ...c, spellcasting: { ...c.spellcasting, rituals } });
    await act(async () => root.render(
        <MemoryRouter initialEntries={['/sheet/test/print']}><LanguageProvider>
            <Routes><Route path="/sheet/:id/print" element={<PrintSheet />} /></Routes>
        </LanguageProvider></MemoryRouter>,
    ));
    const pages = [...host.querySelectorAll('.ps-page-4')];
    expect(pages.length).toBeGreaterThan(1);
    expect(pages[pages.length - 1].nextElementSibling?.classList.contains('ps-page-5')).toBe(true);
    for (const p of pages) expect(p.querySelector('.ps-subhead')?.textContent).toBe(pages[0].querySelector('.ps-subhead')?.textContent);
    expect(host.querySelectorAll('.ps-page-4 .ps-sp-name').length).toBeGreaterThanOrEqual(rituals.length);
    expect(host.querySelector('.ps-page-4 .ps-more')).toBeNull();
});

it('un grado senza nomi conserva gli slot e una scelta individuale non si comprime', () => {
    const c = full('Bard', true);
    const sc = c.spellcasting;
    sc.knownSpells = [qaSpellId('Fear')];
    sc.signatureSpells = [...sc.knownSpells];
    sc.rituals = getSpells().filter(s => s.isRitual).map(s => s.id);
    const render = (pg: Character) => {
        const page = buildPrintPage4(pg, 'en')!;
        act(() => root.render(<PrintPage4 data={page} subtitle="" t={makePrintTranslator('en')} />));
        return [...host.querySelectorAll('.ps-sp-name')].filter(e => e.textContent === '★ Fear');
    };
    expect(render(c)).toHaveLength(1);
    expect(host.textContent?.match(/Cast at any higher rank with a slot/g)).toHaveLength(1);
    for (const [rank, slot] of Object.entries(sc.spellSlots)) {
        expect(host.querySelectorAll(`[data-rank="${rank}"] .ps-box`)).toHaveLength(slot.max);
    }
    expect(render({ ...c, feats: [] })).toHaveLength(10);
    expect(host.textContent).not.toContain('Cast at any higher rank');
});
