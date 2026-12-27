import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { FeatBrowser } from './FeatBrowser';
import { detailModalDepth } from '../../utils/detailModalEscape';
import { createEmptyCharacter } from '../../types';
import type { Character } from '../../types';
import { en } from '../../i18n/en';
import { getClassIdByName } from '../../data/classMetadata';
import { recalculateCharacter } from '../../utils/characterRecalculator';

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

// The repo's tests run in node (no DOM): effects are run synchronously during the server render, against a fake document.
const fx = vi.hoisted(() => ({ active: false, cleanups: [] as Array<() => void> }));
vi.mock('react', async importOriginal => {
    const original = await importOriginal<typeof import('react')>();
    return {
        ...original,
        useEffect: (effect: () => void | (() => void), deps?: unknown[]) => {
            if (!fx.active) return original.useEffect(effect, deps);
            const cleanup = effect();
            if (typeof cleanup === 'function') fx.cleanups.push(cleanup);
        },
    };
});

const rogue = (level: number): Character => recalculateCharacter({ ...createEmptyCharacter(), classId: getClassIdByName('Rogue')!, level } as Character);

describe('FeatBrowser: Esc and list limit notice', () => {
    let listeners: Array<(e: unknown) => void> = [];
    beforeEach(() => {
        listeners = [];
        fx.active = true;
        vi.stubGlobal('Element', class {});
        vi.stubGlobal('document', {
            addEventListener: (_type: string, fn: (e: unknown) => void) => { listeners.push(fn); },
            removeEventListener: (_type: string, fn: (e: unknown) => void) => { listeners = listeners.filter(l => l !== fn); },
        });
    });
    afterEach(() => {
        fx.cleanups.splice(0).forEach(c => c());
        fx.active = false;
        vi.unstubAllGlobals();
    });

    it('Esc closes the picker once per key press; other keys and handled events do nothing', () => {
        const onClose = vi.fn();
        renderToStaticMarkup(<FeatBrowser onClose={onClose} onSelect={() => undefined} character={rogue(5)} characterLevel={5} filterCategory="class" />);
        expect(listeners).toHaveLength(1);
        listeners[0]({ key: 'Enter', defaultPrevented: false, target: {} });
        listeners[0]({ key: 'Escape', defaultPrevented: true, target: {} });
        expect(onClose).not.toHaveBeenCalled();
        listeners[0]({ key: 'Escape', defaultPrevented: false, target: {} });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('unregisters on unmount', () => {
        // Lo stack dei modali (utils/detailModalEscape) vive in cache tra i file del worker e altri test lasciano modali registrati:
        // si misura la differenza rispetto alla profondita' di partenza, non un valore assoluto.
        const before = detailModalDepth();
        renderToStaticMarkup(<FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={rogue(5)} characterLevel={5} filterCategory="class" />);
        expect(detailModalDepth()).toBe(before + 1);
        fx.cleanups.splice(0).forEach(c => c());
        expect(detailModalDepth()).toBe(before);
        expect(listeners).toHaveLength(0);
    });

    it('shows how many feats are listed when the list is cut at 300', () => {
        const html = renderToStaticMarkup(<FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={rogue(20)} characterLevel={20} />);
        expect(html).toMatch(/Showing 300 of \d+: refine the search/);
    });

    it('no notice when the whole list fits', () => {
        const html = renderToStaticMarkup(<FeatBrowser onClose={() => undefined} onSelect={() => undefined} character={rogue(5)} characterLevel={5} filterCategory="class" archetypeOnly />);
        expect(html).not.toContain('feat-list-truncated');
    });
});
