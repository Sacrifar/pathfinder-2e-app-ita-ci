import { useLanguage } from '../../hooks/useLanguage';

/**
 * UX-01: shown to the players when the GM closed the table (roster and initiative stay; the GM may reopen it with the same code).
 * `text`: another message with the same look (FL-F1: the dice window, under a roll the closed session did not take).
 */
export function SessionClosedNotice({ closed, text }: { closed?: boolean; text?: string }) {
    const { t } = useLanguage();
    if (!closed) return null;
    return (
        <p role="status" className="session-closed-notice" style={{ margin: '8px 0', padding: '8px 10px', border: '1px solid #d49a37', borderRadius: 6, fontSize: '0.9rem' }}>
            {text ?? t('gm.sessionClosedNotice')}
        </p>
    );
}
