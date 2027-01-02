// @vitest-environment happy-dom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../../hooks/useLanguage';
import { ShareQrModal } from './ShareQrModal';
import { MAX_QR_URL_LENGTH, canEncodeAsQr, renderQrSvg } from '../../utils/shareQr';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { document.body.innerHTML = ''; vi.unstubAllGlobals(); });

describe('QR del link di condivisione', () => {
    it('renderQrSvg produce un SVG scalabile', async () => {
        const svg = await renderQrSvg('https://pathfinder2e-ita.web.app/#s=abcdefghij');
        expect(svg).toContain('<svg');
        expect(svg).toContain('viewBox');
    });

    it('un link troppo lungo non si codifica', () => {
        expect(canEncodeAsQr('https://x.it/#s=abcdefghij')).toBe(true);
        expect(canEncodeAsQr('a'.repeat(MAX_QR_URL_LENGTH + 1))).toBe(false);
        expect(canEncodeAsQr('')).toBe(false);
    });

    it('il modale mostra il QR e si chiude con il pulsante', async () => {
        vi.stubGlobal('localStorage', { getItem: () => 'it', setItem: () => undefined });
        const onClose = vi.fn();
        const host = document.createElement('div');
        document.body.appendChild(host);
        const root = createRoot(host);
        await act(async () => {
            root.render(<LanguageProvider><ShareQrModal url="https://pathfinder2e-ita.web.app/#s=abcdefghij" onClose={onClose} /></LanguageProvider>);
        });
        await act(async () => { await new Promise(r => setTimeout(r, 50)); });
        const dialog = document.querySelector('.share-qr-overlay');
        expect(dialog).not.toBeNull();
        expect(dialog?.querySelector('.share-qr-code svg')).not.toBeNull();
        expect(dialog?.textContent).toContain('Codice QR della scheda');
        // il focus parte dal pulsante di chiusura; Tab e Maiusc+Tab restano dentro l'overlay
        const closeBtn = document.querySelector('.share-qr-close') as HTMLButtonElement;
        expect(document.activeElement).toBe(closeBtn);
        await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })); });
        expect(document.activeElement).toBe(closeBtn);
        await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })); });
        expect(document.activeElement).toBe(closeBtn);
        // Esc chiude
        await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
        expect(onClose).toHaveBeenCalledTimes(1);
        await act(async () => { closeBtn.click(); });
        expect(onClose).toHaveBeenCalledTimes(2);
        root.unmount();
    });
});
