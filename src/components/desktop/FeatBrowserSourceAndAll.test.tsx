import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup as renderToStaticMarkupServer } from 'react-dom/server';
import { FeatBrowser } from './FeatBrowser';
import { getFeats } from '../../data/pf2e-loader';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { en } from '../../i18n/en';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';
import type { FeatKind } from '../../utils/featKinds';
import { nextTabForSearch } from './featBrowserLogic';

vi.mock('../../hooks/useLanguage', async importOriginal => {
    const actual = await importOriginal<typeof import('../../hooks/useLanguage')>();
    return {
        ...actual,
        useLanguage: () => ({ language: 'en' as const, t: (key: string) => (en as Record<string, string>)[key] || key }),
        useLocalizedName: () => (entity: { name: string }) => entity.name,
        useLocalizedDescription: () => (entity: { description?: string }) => entity.description ?? '',
        useLocalizedRawDescription: () => (entity: { description?: string }) => entity.description ?? '',
    };
});
vi.mock('../../hooks/useBackToClose', () => ({ useBackToClose: () => undefined }));

// A feat without publication source (every real feat has one): a copy of a real feat served under its own id
const NO_SOURCE_ID = 'test-feat-without-source';
vi.mock('../../data/pf2e-loader', async importOriginal => {
    const actual = await importOriginal<typeof import('../../data/pf2e-loader')>();
    return {
        ...actual,
        getFeatById: (id: string) => id === 'test-feat-without-source'
            ? { ...actual.getFeats().find(f => f.source)!, id, source: '' }
            : actual.getFeatById(id),
    };
});

// The repo's tests run in node (no DOM): effects run synchronously during the server render (so a pre-selected feat opens its
// detail), against a fake document.
const fx = vi.hoisted(() => ({ active: false, ran: new Set<string>() }));
vi.mock('react', async importOriginal => {
    const original = await importOriginal<typeof import('react')>();
    return {
        ...original,
        useEffect: (effect: () => void | (() => void), deps?: unknown[]) => {
            if (!fx.active) return original.useEffect(effect, deps);
            // each effect runs once per render call (a state set from an effect would otherwise loop forever)
            const key = effect.toString();
            if (fx.ran.has(key)) return;
            fx.ran.add(key);
            effect();
        },
    };
});

const renderToStaticMarkup = (el: Parameters<typeof renderToStaticMarkupServer>[0]) => { fx.ran.clear(); return renderToStaticMarkupServer(el); };

beforeEach(() => {
    fx.active = true;
    vi.stubGlobal('Element', class {});
    vi.stubGlobal('document', { addEventListener: () => undefined, removeEventListener: () => undefined });
});
afterEach(() => {
    fx.active = false;
    vi.unstubAllGlobals();
});

const rogue = (level: number): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level } as Character);
const noop = () => undefined;
const levelOptions = (markup: string): number[] => {
    const select = /<select class="level-filter"[^>]*>([\s\S]*?)<\/select>/.exec(markup)?.[1] ?? '';
    return [...select.matchAll(/<option value="(\d+)"/g)].map(m => Number(m[1]));
};
const rowLevels = (markup: string): number[] => [...markup.replace(/<!-- -->/g, '').matchAll(/class="item-level">[^<]*?(\d+)</g)].map(m => Number(m[1]));
const rowNames = (markup: string): string[] => markup.split(/<div\b[^>]*\sclass="browser-item(?=[ "])/).slice(1)
    .map(part => /class="item-name">(?:<span class="(?:level|prereq)-warning">[\s\S]*?<\/span>)?([^<]+)</.exec(part)?.[1] ?? '');

describe('FeatBrowser detail: source', () => {
    it('shows the source (publication) of the open feat', () => {
        const feat = getFeats().find(f => f.source)!;
        const markup = renderToStaticMarkup(<FeatBrowser onClose={noop} onSelect={noop} characterLevel={20} preSelectedFeatId={feat.id} />);
        expect(markup).toContain('class="detail-source"');
        expect(markup).toContain(`${en['browser.source']}:`);
        expect(markup).toContain(feat.source.replace(/&/g, '&amp;'));
    });
    it('shows no empty source row for a feat without source', () => {
        const markup = renderToStaticMarkup(<FeatBrowser onClose={noop} onSelect={noop} characterLevel={20} preSelectedFeatId={NO_SOURCE_ID} />);
        expect(markup).toContain('class="detail-header"');
        expect(markup).not.toContain('detail-source');
    });
});

describe('FeatBrowser level filter', () => {
    it('offers only the levels that have feats in the slot', () => {
        // a slot offering one level-1 and one level-3 feat: the old filter listed every level 0..5 of the whole feat list
        const feats = getFeats();
        const one = feats.find(f => f.level === 1)!;
        const three = feats.find(f => f.level === 3)!;
        const markup = renderToStaticMarkup(<FeatBrowser onClose={noop} onSelect={noop} characterLevel={5} allowedFeatIds={[one.id, three.id]} />);
        expect(levelOptions(markup)).toEqual([1, 3]);
    });
    it('level 2 class slot: every offered level has results and none is above the slot', () => {
        const markup = renderToStaticMarkup(<FeatBrowser onClose={noop} onSelect={noop} character={rogue(2)} characterLevel={2}
            filterCategory="class" classId={rogue(2).classId} initialKindTab="base" />);
        const options = levelOptions(markup);
        expect(options.length).toBeGreaterThan(0);
        for (const level of options) {
            expect(level).toBeLessThanOrEqual(2);
            // choosing the level filters the slot's feats: the list is not empty and holds only feats of that level
            const filtered = renderToStaticMarkup(<FeatBrowser onClose={noop} onSelect={noop} character={rogue(2)} characterLevel={2}
                filterCategory="class" classId={rogue(2).classId} initialKindTab="all" initialLevelFilter={level} />);
            const levels = rowLevels(filtered);
            expect(levels.length).toBeGreaterThan(0);
            expect(levels.every(l => l === level)).toBe(true);
            expect(filtered).not.toContain('feat-list-truncated');
        }
    });
    it('a level the slot does not offer is ignored: the list still shows results', () => {
        const markup = renderToStaticMarkup(<FeatBrowser onClose={noop} onSelect={noop} character={rogue(2)} characterLevel={2}
            filterCategory="class" classId={rogue(2).classId} initialKindTab="all" initialLevelFilter={19} />);
        expect(rowNames(markup).length).toBeGreaterThan(0);
        expect(markup).toMatch(/<option value="" selected/);
    });
});

describe('FeatBrowser: search jump between tabs', () => {
    const base = { searchQuery: 'dedication', kindsPresent: ['base', 'dedication'] as FeatKind[] };
    it('on the "All" tab nothing jumps, and a later hand-picked empty tab stays open', () => {
        const kindCounts = { base: 0, dedication: 3, all: 3 };
        const first = nextTabForSearch({ ...base, activeKind: 'all', jumpedFor: '', kindCounts });
        expect(first).toEqual({ jumpedFor: 'dedication', tab: null });
        // the user clicks the "Class" tab, which has 0 results for this search: no automatic jump
        const afterClick = nextTabForSearch({ ...base, activeKind: 'base', jumpedFor: first.jumpedFor, kindCounts });
        expect(afterClick.tab).toBeNull();
    });
    it('a new search with no result in the open tab still jumps to the first tab that has some', () => {
        const jump = nextTabForSearch({ ...base, activeKind: 'base', jumpedFor: '', kindCounts: { base: 0, dedication: 3, all: 3 } });
        expect(jump).toEqual({ jumpedFor: 'dedication', tab: 'dedication' });
    });
    it('clearing the search resets the memory', () => {
        expect(nextTabForSearch({ ...base, searchQuery: '', activeKind: 'base', jumpedFor: 'dedication', kindCounts: {} }))
            .toEqual({ jumpedFor: '', tab: null });
    });
});

describe('FeatBrowser: feats above the slot level', () => {
    it('stay listed in grey, open in the detail, and "Select" is disabled', () => {
        const high = getFeats().find(f => f.level === 5)!;
        const markup = renderToStaticMarkup(<FeatBrowser onClose={noop} onSelect={noop} characterLevel={1}
            allowedFeatIds={[high.id]} preSelectedFeatId={high.id} />);
        expect(markup).toContain('level-too-high');
        expect(markup).toContain('class="detail-header"');
        expect(/<button[^>]*modal-btn-primary[^>]*disabled/.test(markup)).toBe(true);
    });
    it('a feat within the slot level can be selected', () => {
        const low = getFeats().find(f => f.level === 1)!;
        const markup = renderToStaticMarkup(<FeatBrowser onClose={noop} onSelect={noop} characterLevel={5}
            allowedFeatIds={[low.id]} preSelectedFeatId={low.id} />);
        expect(/<button[^>]*modal-btn-primary[^>]*disabled/.test(markup)).toBe(false);
    });
});

describe('FeatBrowser "All" tab', () => {
    const renderAll = (extra: Partial<React.ComponentProps<typeof FeatBrowser>> = {}) => renderToStaticMarkup(
        <FeatBrowser onClose={noop} onSelect={noop} character={rogue(6)} characterLevel={6} filterCategory="class"
            classId={rogue(6).classId} initialKindTab="all" {...extra} />);

    it('is the last tab, after the kinds of the slot, and is the open one', () => {
        const markup = renderAll();
        const tabs = [...markup.matchAll(/<button[^>]*role="tab"[^>]*>([\s\S]*?)<span class="feat-kind-count">(\d+)<\/span>/g)];
        expect(tabs.length).toBeGreaterThanOrEqual(3);
        expect(tabs[tabs.length - 1][1]).toBe(en['feats.kind.all']);
        const allTab = /<button[^>]*role="tab"[^>]*aria-selected="true"[^>]*>([^<]*)</.exec(markup);
        expect(allTab?.[1]).toBe(en['feats.kind.all']);
        // the count of "All" is the sum of the others
        const counts = tabs.map(t => Number(t[2]));
        expect(counts[counts.length - 1]).toBe(counts.slice(0, -1).reduce((a, b) => a + b, 0));
    });
    it('lists feats of different kinds together (class feat and Dedication)', () => {
        const names = rowNames(renderAll());
        expect(names).toContain('Eldritch Archer Dedication');
        expect(names.some(n => n && n !== 'Eldritch Archer Dedication' && !n.endsWith('Dedication'))).toBe(true);
    });
    it('feats the character cannot take stay listed in grey and can be opened, but cannot be selected', () => {
        const markup = renderAll();
        const unmetRow = markup.split(/<div\b[^>]*\sclass="browser-item(?=[ "])/).slice(1).find(part => part.includes('prereq-unmet'));
        expect(unmetRow).toBeDefined();
        const name = rowNames(`<div class="browser-item${unmetRow}`)[0];
        const feat = getFeats().find(f => f.name === name)!;
        expect(feat).toBeDefined();
        const opened = renderAll({ preSelectedFeatId: feat.id });
        expect(opened).toContain('class="detail-header"');
        expect(opened).toContain(`<h3>${name}</h3>`);
        expect(/<button[^>]*modal-btn-primary[^>]*disabled/.test(opened)).toBe(true);
    });
});
