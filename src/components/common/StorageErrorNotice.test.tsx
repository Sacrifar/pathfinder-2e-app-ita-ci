import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';

// Niente jsdom/testing-library nel progetto: useSyncExternalStore e' sostituito da una lettura diretta dello store,
// cosi' il componente reale viene eseguito (render ripetuto dopo ogni cambio dello store).
vi.mock('react', async () => {
    const actual = await vi.importActual<typeof import('react')>('react');
    const useSyncExternalStore = <T,>(_subscribe: unknown, getSnapshot: () => T) => getSnapshot();
    return { ...actual, default: { ...actual, useSyncExternalStore }, useSyncExternalStore };
});
const reloadState = vi.hoisted(() => ({ pending: false }));
vi.mock('../../hooks/useLanguage', () => ({
    useLanguage: () => ({ t: (k: string) => en[k] ?? k }),
    isReloadPending: () => reloadState.pending,
    subscribeReloadPending: () => () => {},
}));
// L'export reale importa tutto il dataset di gioco: qui non serve
const exportMock = vi.hoisted(() => vi.fn());
vi.mock('../../utils/characterExport', () => ({ exportCharacterAsJSON: exportMock }));

const KEYS = ['title', 'quota', 'unavailable', 'hint', 'export', 'retry', 'retryShort', 'collapse', 'expand', 'compactTitle', 'customUnsaved', 'customUnsavedList', 'listAnd', 'customHint'].map((k) => `storageError.${k}`);

describe('StorageErrorNotice', () => {
    let failing: boolean;
    let mod: typeof import('./StorageErrorNotice');
    let storage: typeof import('../../utils/characterStorage');
    let safe: typeof import('../../utils/safeStorage');

    beforeEach(async () => {
        failing = true;
        vi.stubGlobal('localStorage', {
            getItem: () => null,
            setItem: () => { if (failing) throw new DOMException('full', 'QuotaExceededError'); },
            removeItem: () => {},
        });
        vi.stubGlobal('window', { dispatchEvent: vi.fn(), addEventListener: vi.fn() });
        vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn() });
        vi.spyOn(console, 'error').mockImplementation(() => {});
        storage = await import('../../utils/characterStorage');
        storage._resetCharacterStorageForTests();
        safe = await import('../../utils/safeStorage');
        safe._resetSafeStorageForTests();
        mod = await import('./StorageErrorNotice');
        mod._resetCollapsedNoticeForTests();
        exportMock.mockClear();
    });

    afterEach(() => {
        vi.useRealTimers();
        storage._resetCharacterStorageForTests();
        safe._resetSafeStorageForTests();
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('le stringhe esistono in inglese e italiano', () => {
        for (const key of KEYS) {
            expect(en[key], key).toBeTruthy();
            expect(italian[key], key).toBeTruthy();
        }
    });

    it('la vista mostra avviso, spiegazione e azioni (export, riprova)', () => {
        const html = renderToStaticMarkup(
            <mod.StorageErrorNoticeView error={{ reason: 'quota', error: null }} t={(k) => en[k] ?? k} onExport={() => {}} onRetry={() => {}} />,
        );
        expect(html).toContain('role="alert"');
        expect(html).toContain(en['storageError.title']);
        expect(html).toContain(en['storageError.quota']);
        expect(html).toContain(en['storageError.export']);
        expect(html).toContain(en['storageError.retry']);
    });

    it('la riga sulle traduzioni compare solo con il reload in sospeso', () => {
        const view = (reloadPending: boolean) => renderToStaticMarkup(
            <mod.StorageErrorNoticeView error={{ reason: 'quota', error: null }} t={(k) => en[k] ?? k} onExport={() => {}} onRetry={() => {}} reloadPending={reloadPending} />,
        );
        expect(view(false)).not.toContain(en['storageError.reloadPending']);
        expect(view(true)).toContain(en['storageError.reloadPending']);
        expect(en['storageError.reloadPending']).toBeTruthy();
        expect(italian['storageError.reloadPending']).toBeTruthy();
    });

    it('il componente compare con l\'errore di salvataggio e sparisce quando il salvataggio riesce', () => {
        expect(renderToStaticMarkup(<mod.StorageErrorNotice />)).toBe('');

        storage.saveCharacters([], { immediate: true });
        expect(renderToStaticMarkup(<mod.StorageErrorNotice />)).toContain(en['storageError.quota']);

        failing = false;
        storage.flushCharacterStorage();
        expect(renderToStaticMarkup(<mod.StorageErrorNotice />)).toBe('');
    });

    it('la vista ridotta e\' una barra di una riga con Riprova ed Espandi, senza il testo lungo; la vista piena ha Riduci', () => {
        const view = (collapsed: boolean) => renderToStaticMarkup(
            <mod.StorageErrorNoticeView error={{ reason: 'quota', error: null }} t={(k) => en[k] ?? k} onExport={() => {}} onRetry={() => {}} collapsed={collapsed} />,
        );
        const compact = view(true);
        expect(compact).toContain('role="alert"');
        expect(compact).toContain('storage-error-notice--compact');
        expect(compact).toContain(en['storageError.compactTitle']);
        expect(compact).toContain(en['storageError.retryShort']);
        expect(compact).toContain(en['storageError.expand']);
        expect(compact).not.toContain(en['storageError.hint']);
        expect(compact).not.toContain(en['storageError.export']);
        const full = view(false);
        expect(full).toContain(en['storageError.collapse']);
        expect(full).toContain(en['storageError.hint']);
        expect(full).not.toContain('storage-error-notice--compact');
    });

    it('Riduci -> barra compatta (Riprova ancora disponibile); errore di tipo diverso o dopo un salvataggio riuscito -> di nuovo espanso', () => {
        const render = () => renderToStaticMarkup(<mod.StorageErrorNotice />);
        storage.saveCharacters([], { immediate: true });
        expect(render()).toContain(en['storageError.hint']);

        const el = mod.StorageErrorNotice() as unknown as { props: { onCollapse: () => void; onRetry: () => void } };
        el.props.onCollapse();
        const compact = render();
        expect(compact).toContain('storage-error-notice--compact');
        expect(compact).toContain(en['storageError.retryShort']);
        expect(compact).not.toContain(en['storageError.hint']);

        // Espandi riporta la vista piena
        (mod.StorageErrorNotice() as unknown as { props: { onExpand: () => void } }).props.onExpand();
        expect(render()).toContain(en['storageError.hint']);

        // Riduci di nuovo; un altro salvataggio fallito con lo stesso errore non lo riespande
        (mod.StorageErrorNotice() as unknown as { props: { onCollapse: () => void } }).props.onCollapse();
        storage.saveCharacters([{ id: 'a' }] as never, { immediate: true });
        expect(render()).toContain('storage-error-notice--compact');

        // Salvataggio riuscito: l'avviso sparisce. Nuovo errore (stesso tipo): torna espanso.
        failing = false;
        storage.flushCharacterStorage();
        expect(render()).toBe('');
        failing = true;
        storage.saveCharacters([{ id: 'b' }] as never, { immediate: true });
        const again = render();
        expect(again).toContain(en['storageError.hint']);
        expect(again).not.toContain('storage-error-notice--compact');
    });

    it('isNoticeCollapsed: tipo di errore diverso o salvataggio riuscito nel frattempo -> espanso', () => {
        const quota = { reason: 'quota', error: null } as const;
        const unavailable = { reason: 'unavailable', error: null } as const;
        const collapsed = { reason: 'quota', savesAtCollapse: 3 } as const;
        expect(mod.isNoticeCollapsed(collapsed, quota, 3)).toBe(true);
        expect(mod.isNoticeCollapsed(collapsed, unavailable, 3)).toBe(false);
        expect(mod.isNoticeCollapsed(collapsed, quota, 4)).toBe(false);
        expect(mod.isNoticeCollapsed(collapsed, null, 3)).toBe(false);
        expect(mod.isNoticeCollapsed(null, quota, 3)).toBe(false);
    });

    describe('errore delle sole chiavi custom (oggetti, pacchetti, compagni)', () => {
        const render = () => renderToStaticMarkup(<mod.StorageErrorNotice />);
        const safeSetItem = (...args: Parameters<typeof safe.safeSetItem>) => safe.safeSetItem(...args);

        it('stato separato: i personaggi risultano salvati e l\'avviso usa il proprio testo, senza Esporta', () => {
            safeSetItem('pf2e-custom-gear', '{}');
            expect(storage.hasStorageSaveError()).toBe(false);
            const html = render();
            // names the failed category (custom items), not the generic text
            expect(html).toContain('custom items');
            expect(html).not.toContain(en['storageError.customUnsaved']);
            expect(html).toContain(en['storageError.customHint']);
            expect(html).not.toContain(en['storageError.quota']);
            expect(html).not.toContain(en['storageError.export']);
            expect(html).toContain(en['storageError.retry']);
        });

        it('ricarica del cambio lingua in sospeso: la frase compare anche nella variante custom', () => {
            const view = (reloadPending: boolean) => renderToStaticMarkup(
                <mod.StorageErrorNoticeView error={{ reason: 'quota', error: null }} variant="custom" t={(k) => en[k] ?? k} onExport={() => {}} onRetry={() => {}} reloadPending={reloadPending} />,
            );
            expect(view(false)).not.toContain(en['storageError.reloadPending']);
            expect(view(true)).toContain(en['storageError.reloadPending']);
            expect(view(true)).toContain(en['storageError.customUnsaved']);
        });

        it('Riduci non si riapre per salvataggi di personaggi riusciti', () => {
            safeSetItem('pf2e-custom-gear', '{}');
            (mod.StorageErrorNotice() as unknown as { props: { onCollapse: () => void } }).props.onCollapse();
            expect(render()).toContain('storage-error-notice--compact');
            failing = false;
            storage.saveCharacters([{ id: 'a' }] as never, { immediate: true });
            storage.saveCharacters([{ id: 'a' }, { id: 'b' }] as never, { immediate: true });
            expect(storage.hasStorageSaveError()).toBe(false);
            expect(render()).toContain('storage-error-notice--compact');
        });

        it('Riduci vale per UN errore: dopo un Riprova riuscito, un nuovo errore custom con lo stesso motivo compare espanso', () => {
            safeSetItem('pf2e-custom-gear', '{}');
            (mod.StorageErrorNotice() as unknown as { props: { onCollapse: () => void } }).props.onCollapse();
            expect(render()).toContain('storage-error-notice--compact');
            // Riprova riuscito: l'errore custom sparisce
            failing = false;
            (mod.StorageErrorNotice() as unknown as { props: { onRetry: () => void } }).props.onRetry();
            expect(render()).toBe('');
            // piu' tardi fallisce un'altra chiave custom, stesso motivo (quota)
            failing = true;
            safeSetItem('pf2e-custom-pets', '{}');
            const html = render();
            expect(html).not.toContain('storage-error-notice--compact');
            expect(html).toContain('custom companions');
            expect(html).toContain(en['storageError.collapse']);
        });

        it('Riprova (esplicito) scrive il valore ATTUALE della libreria e fa sparire l\'avviso', () => {
            let value = 'old';
            const written = new Map<string, string>();
            vi.stubGlobal('localStorage', {
                getItem: () => null,
                setItem: (k: string, v: string) => { if (failing) throw new DOMException('full', 'QuotaExceededError'); written.set(k, v); },
                removeItem: () => {},
            });
            safeSetItem('lib', value, () => value);
            value = 'new';
            failing = false;
            expect(render()).toContain(en['storageError.customUnsaved']);
            (mod.StorageErrorNotice() as unknown as { props: { onRetry: () => void } }).props.onRetry();
            expect(written.get('lib')).toBe('new');
            expect(render()).toBe('');
        });

        it('con personaggi E chiavi custom in errore compare l\'avviso dei personaggi', () => {
            safeSetItem('pf2e-custom-gear', '{}');
            storage.saveCharacters([], { immediate: true });
            const html = render();
            expect(html).toContain(en['storageError.quota']);
            expect(html).not.toContain(en['storageError.customUnsaved']);
            expect(html).not.toContain('custom items');
        });
    });

    it('spazio riservato in fondo ai pannelli scorrevoli: altezza dell\'avviso (barra o piena), 0 per misure non valide', () => {
        expect(mod.noticeReservedSpace({ height: 232 })).toBe(232);
        expect(mod.noticeReservedSpace({ height: 46.2 })).toBe(47);
        expect(mod.noticeReservedSpace({ height: 0 })).toBe(0);
        expect(mod.noticeReservedSpace({ height: Number.NaN })).toBe(0);
        expect(mod.noticeReservedSpace({ height: -5 })).toBe(0);
    });

    it('applyNoticeSpace scrive la variabile CSS e l\'attributo su <html> e li toglie quando l\'avviso sparisce', () => {
        const props = new Map<string, string>();
        const attrs = new Set<string>();
        const root = {
            style: { setProperty: (k: string, v: string) => { props.set(k, v); }, removeProperty: (k: string) => { props.delete(k); return ''; } },
            setAttribute: (k: string) => { attrs.add(k); },
            removeAttribute: (k: string) => { attrs.delete(k); },
        };
        mod.applyNoticeSpace(root, 232);
        expect(props.get(mod.NOTICE_SPACE_VAR)).toBe('232px');
        expect(attrs.has(mod.NOTICE_SPACE_ATTR)).toBe(true);
        mod.applyNoticeSpace(root, 46);
        expect(props.get(mod.NOTICE_SPACE_VAR)).toBe('46px');
        mod.applyNoticeSpace(root, null);
        expect(props.has(mod.NOTICE_SPACE_VAR)).toBe(false);
        expect(attrs.has(mod.NOTICE_SPACE_ATTR)).toBe(false);
    });

    it('il CSS riserva lo spazio in fondo ai pannelli scorrevoli della scheda (abilita\', piano livelli, mobile) con la stessa variabile', async () => {
        const fs = await import('node:fs');
        const css = fs.readFileSync(new URL('../../styles/storage-error-notice.css', import.meta.url), 'utf8');
        expect(css).toContain(mod.NOTICE_SPACE_VAR);
        expect(css).toContain(`[${mod.NOTICE_SPACE_ATTR}]`);
        for (const panel of ['.skills-list-box > .skills-list', '.level-sections-container', '.main-content-area', '.impulse-panel', '.mobile-sheet-content', '.spells-tab-content']) expect(css).toContain(panel);
        // Gear / Details panels must wrap their whole content (not `height:100%` with overflowing content), always: the rule moved
        // from this file (valid only while the notice was visible, B565) to desktop.css, so the spacer of `.main-content-area` sits at the end of the scroll
        const desktopCss = fs.readFileSync(new URL('../../styles/desktop.css', import.meta.url), 'utf8');
        expect(desktopCss).toMatch(/\.main-content-area > :is\(\.gear-panel, \.details-container\) \{\s*height: auto;\s*min-height: 100%;/);
        // the bare `.skills-list` (also used inside the Oracle / Rogue modals) must not be a target of the spacer
        const spacerSelector = css.slice(css.indexOf('html[data-storage-notice]'), css.indexOf('{', css.indexOf('html[data-storage-notice]')));
        expect(spacerSelector.replace('.skills-list-box > .skills-list', '')).not.toContain('.skills-list');
        // one spacer only: the outer containers skip it when an inner panel (Impulses, Spells list) scrolls by itself
        expect(spacerSelector).toContain(':is(.main-content-area, .mobile-sheet-content):not(:has(.impulse-panel, .spells-tab-content))');
    });

    it('l\'export e\' scaglionato: un download ogni EXPORT_STAGGER_MS', () => {
        vi.useFakeTimers();
        storage.saveCharacters([{ id: 'a' }, { id: 'b' }, { id: 'c' }] as never, { immediate: true });
        const el = mod.StorageErrorNotice() as unknown as { props: { onExport: () => void } };
        el.props.onExport();
        vi.advanceTimersByTime(0);
        expect(exportMock).toHaveBeenCalledTimes(1);
        vi.advanceTimersByTime(mod.EXPORT_STAGGER_MS);
        expect(exportMock).toHaveBeenCalledTimes(2);
        vi.advanceTimersByTime(mod.EXPORT_STAGGER_MS);
        expect(exportMock).toHaveBeenCalledTimes(3);
    });
});
