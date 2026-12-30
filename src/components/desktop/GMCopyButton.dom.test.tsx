// @vitest-environment happy-dom
/**
 * QA ondata 3 giro 3, FL-G3-1 e riga G-7: le copie del codice di sessione e del link d'invito. Con gli appunti negati (pannello del
 * browser, telefono senza permesso) la UI non diceva niente; ora l'etichetta dice «Copia non riuscita», visibile anche a 375
 * (`data-done` toglie il ritaglio dell'etichetta, come per «Codice copiato!»). Gli appunti non si possono provare nel pannello del browser:
 * questo test chiude la riga G-7.
 */
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { it as itDict } from '../../i18n/it';
import { en as enDict } from '../../i18n/en';
import * as languageModule from '../../hooks/useLanguage';
import { GMCopyButton } from './GMCopyButton';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const context = { language: 'it' as 'it' | 'en' };
let container: HTMLDivElement;
let root: Root;
const originalClipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');

const setClipboard = (value: unknown) => Object.defineProperty(navigator, 'clipboard', { value, configurable: true });

beforeEach(() => {
    vi.spyOn(languageModule, 'useLanguage').mockImplementation((() => ({
        language: context.language, t: (key: string) => ((context.language === 'it' ? itDict : enDict) as Record<string, string>)[key] ?? key,
    })) as never);
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.useFakeTimers();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
});
afterEach(() => {
    act(() => { root.unmount(); });
    container.remove();
    vi.useRealTimers();
    vi.restoreAllMocks();
    if (originalClipboard) Object.defineProperty(navigator, 'clipboard', originalClipboard);
    else delete (navigator as { clipboard?: unknown }).clipboard;
    context.language = 'it';
});

const renderButton = async () => {
    await act(async () => {
        root.render(<GMCopyButton text="ABCD1234" icon="copy" label={itDict['gm.copyCode']} doneLabel={itDict['gm.sessionCodeCopied']} />);
    });
    return container.querySelector('button') as HTMLButtonElement;
};
const click = async (button: HTMLButtonElement) => { await act(async () => { button.click(); await Promise.resolve(); }); };

describe('copia del codice di sessione', () => {
    it('riuscita: «Codice copiato!» con data-done, poi torna «Copia codice»', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined);
        setClipboard({ writeText });
        const button = await renderButton();
        expect(button.textContent?.trim()).toBe(itDict['gm.copyCode']);
        expect(button.hasAttribute('data-done')).toBe(false);
        await click(button);
        expect(writeText).toHaveBeenCalledWith('ABCD1234');
        expect(button.textContent?.trim()).toBe(itDict['gm.sessionCodeCopied']);
        expect(button.hasAttribute('data-done')).toBe(true);
        expect(button.hasAttribute('data-failed')).toBe(false);
        await act(async () => { vi.advanceTimersByTime(2100); });
        expect(button.textContent?.trim()).toBe(itDict['gm.copyCode']);
    });

    it('appunti negati: «Copia non riuscita» visibile (data-done) e annunciato, poi torna «Copia codice»', async () => {
        setClipboard({ writeText: vi.fn().mockRejectedValue(new DOMException('Write permission denied.', 'NotAllowedError')) });
        const button = await renderButton();
        await click(button);
        expect(button.textContent?.trim()).toBe('Copia non riuscita');
        expect(button.hasAttribute('data-done')).toBe(true);
        expect(button.hasAttribute('data-failed')).toBe(true);
        expect(button.querySelector('.gm-ctl-label')?.getAttribute('aria-live')).toBe('polite');
        await act(async () => { vi.advanceTimersByTime(4100); });
        expect(button.textContent?.trim()).toBe(itDict['gm.copyCode']);
    });

    it('senza API degli appunti (pagina non sicura): niente errore non gestito, «Copia non riuscita»', async () => {
        setClipboard(undefined);
        const button = await renderButton();
        await click(button);
        expect(button.textContent?.trim()).toBe('Copia non riuscita');
    });

    it('in inglese: «Copy failed»', async () => {
        context.language = 'en';
        setClipboard({ writeText: vi.fn().mockRejectedValue(new Error('denied')) });
        const button = await renderButton();
        await click(button);
        expect(button.textContent?.trim()).toBe('Copy failed');
    });
});
