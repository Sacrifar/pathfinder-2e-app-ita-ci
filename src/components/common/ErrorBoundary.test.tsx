import { describe, expect, it, vi } from 'vitest';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { en } from '../../i18n/en';
import { it as italian } from '../../i18n/it';
import { ErrorBoundary, ErrorFallback } from './ErrorBoundary';

vi.mock('../../hooks/useLanguage', () => ({ useLanguage: () => ({ t: (k: string) => en[k] ?? k }) }));

// Niente jsdom: il renderer server di React non supporta gli error boundary (l'errore esce da renderToString), quindi si pilota il
// ciclo di React a mano: render del figlio che lancia -> getDerivedStateFromError -> render() del boundary -> markup del fallback.
function Thrower(): ReactElement {
    throw new Error('GameDataNotReadyError (simulato)');
}

describe('ErrorBoundary', () => {
    it('senza errori rende i figli', () => {
        const boundary = new ErrorBoundary({ children: 'FIGLI' });
        expect(boundary.render()).toBe('FIGLI');
    });

    it('un figlio che lancia nel render mostra messaggio e «Ricarica», non una pagina vuota', () => {
        const err = vi.spyOn(console, 'error').mockImplementation(() => {});
        const boundary = new ErrorBoundary({ children: createElement(Thrower) });
        let thrown: unknown;
        try { renderToStaticMarkup(boundary.render() as ReactElement); } catch (e) { thrown = e; }
        expect(thrown).toBeInstanceOf(Error);

        boundary.state = ErrorBoundary.getDerivedStateFromError(thrown);
        boundary.componentDidCatch(thrown, { componentStack: '\n at Thrower' });
        expect(err).toHaveBeenCalled(); // l'errore resta in console

        const fallback = boundary.render() as ReactElement;
        expect(fallback.type).toBe(ErrorFallback);
        const html = renderToStaticMarkup(fallback);
        expect(html).toContain('role="alert"');
        expect(html).toContain(en['errorBoundary.title']);
        expect(html).toContain(en['errorBoundary.message']);
        expect(html).toContain(`>${en['errorBoundary.reload']}</button>`);
        err.mockRestore();
    });

    it('«Ricarica» chiama la funzione di ricarica (di default window.location.reload)', () => {
        const onReload = vi.fn();
        const boundary = new ErrorBoundary({ onReload });
        boundary.state = ErrorBoundary.getDerivedStateFromError(new Error('x'));
        const fallback = boundary.render() as ReactElement<{ onReload: () => void }>;
        fallback.props.onReload();
        expect(onReload).toHaveBeenCalledTimes(1);

        const reload = vi.fn();
        vi.stubGlobal('window', { location: { reload } });
        const plain = new ErrorBoundary({});
        plain.state = ErrorBoundary.getDerivedStateFromError(new Error('x'));
        (plain.render() as ReactElement<{ onReload: () => void }>).props.onReload();
        expect(reload).toHaveBeenCalledTimes(1);
    });

    it('le stringhe esistono in inglese e in italiano', () => {
        for (const key of ['errorBoundary.title', 'errorBoundary.message', 'errorBoundary.reload', 'gameData.loading']) {
            expect(en[key], key).toBeTruthy();
            expect(italian[key], key).toBeTruthy();
            expect(italian[key]).not.toBe(en[key]);
        }
    });
});
