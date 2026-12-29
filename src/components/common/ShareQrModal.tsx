import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '../../hooks/useLanguage';
import { useBackToClose } from '../../hooks/useBackToClose';
import { renderQrSvg } from '../../utils/shareQr';
import '../../styles/share-qr.css';

interface ShareQrModalProps {
    url: string;
    onClose: () => void;
}

/** QR del link di condivisione, a tutto schermo, nero su bianco (leggibile da telefono anche con il tema scuro). */
export function ShareQrModal({ url, onClose }: ShareQrModalProps) {
    const { t } = useLanguage();
    const [svg, setSvg] = useState<string | null>(null);
    const [failed, setFailed] = useState(false);
    const closeRef = useRef<HTMLButtonElement>(null);
    const overlayRef = useRef<HTMLDivElement>(null);
    useBackToClose(true, onClose);

    // Focus: al pulsante di chiusura all'apertura; alla chiusura torna a chi lo aveva (o al pulsante del menu, se quello è sparito)
    useEffect(() => {
        const opener = document.activeElement as HTMLElement | null;
        closeRef.current?.focus();
        return () => {
            const target = opener && opener.isConnected && opener !== document.body ? opener : document.querySelector<HTMLElement>('.topbar-menu-btn');
            target?.focus();
        };
    }, []);

    // Esc chiude; Tab resta dentro l'overlay (gli elementi sono pochi: basta il pulsante di chiusura)
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') { event.preventDefault(); onClose(); return; }
            if (event.key !== 'Tab') return;
            const items = Array.from(overlayRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])') ?? []);
            if (items.length === 0) return;
            const first = items[0];
            const last = items[items.length - 1];
            const active = document.activeElement;
            if (!overlayRef.current?.contains(active)) { event.preventDefault(); first.focus(); }
            else if (event.shiftKey && active === first) { event.preventDefault(); last.focus(); }
            else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
    }, [onClose]);

    useEffect(() => {
        let alive = true;
        renderQrSvg(url).then(
            markup => { if (alive) setSvg(markup); },
            () => { if (alive) setFailed(true); },
        );
        return () => { alive = false; };
    }, [url]);

    return createPortal(
        <div ref={overlayRef} className="share-qr-overlay" role="dialog" aria-modal="true" aria-label={t('share.qr.title')}>
            <p className="share-qr-title">{t('share.qr.title')}</p>
            {failed
                ? <p className="share-qr-message" role="alert">{t('share.qr.error')}</p>
                : svg === null
                    ? <p className="share-qr-message">{t('share.qr.loading')}</p>
                    : <div className="share-qr-code" role="img" aria-label={t('share.qr.title')} dangerouslySetInnerHTML={{ __html: svg }} />}
            <p className="share-qr-hint">{t('share.qr.hint')}</p>
            <button ref={closeRef} type="button" className="share-qr-close" onClick={onClose}>{t('share.qr.close')}</button>
        </div>,
        document.body,
    );
}
