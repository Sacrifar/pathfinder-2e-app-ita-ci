import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../hooks/useLanguage';
import { Icon } from '../common/Icon';
import { activeSessionLazy as activeSession } from '../../services/sessionLazy';
import { useSessionClosed } from '../../hooks/useSessionClosed';

/** Link back to the active remote session. The character sheet puts it in the top bar; other pages float it in the corner. */
export function SessionLink({ floating = false }: { floating?: boolean }) {
    const { t } = useLanguage();
    const [active, setActive] = useState(activeSession);

    useEffect(() => {
        const update = () => setActive(activeSession());
        update();
        window.addEventListener('pf2e-session', update);
        return () => window.removeEventListener('pf2e-session', update);
    }, []);

    const closed = useSessionClosed(active?.code);
    if (!active) return null;

    // QA #302 (2): a closed table never shows the green of a live link
    const dot = <span className={closed ? 'session-link-dot closed' : 'session-link-dot'} style={{ color: closed ? 'var(--desktop-text-secondary)' : '#10b981', fontSize: '10px' }}><Icon name="status-dot" /></span>;
    const label = closed ? `${t('mobileSheet.session.closed')} · ${active.code}` : `${t('gm.session')} · ${active.code}`;

    // The top bar is crowded on narrow panes: show only the code there, with the full label as tooltip.
    if (!floating) {
        return <Link to="/join" className="topbar-btn session-link" title={label}>{dot} {active.code}</Link>;
    }

    const content = <>
        {dot}
        <span>{label}</span>
    </>;

    return (
        <Link
            to="/join"
            style={{
                position: 'fixed',
                bottom: 12,
                right: 12,
                zIndex: 9999,
                background: 'rgba(20, 24, 33, 0.95)',
                border: '1px solid rgba(212, 154, 55, 0.5)',
                color: '#d49a37',
                padding: '4px 10px',
                borderRadius: '16px',
                fontSize: '11px',
                fontWeight: 'bold',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.5)',
                backdropFilter: 'blur(4px)',
            }}
        >
            {content}
        </Link>
    );
}
